BEGIN;
ALTER TABLE public.event_areas
ADD COLUMN deputy_id uuid REFERENCES public.profiles(id),
ADD COLUMN confidential boolean NOT NULL DEFAULT false,
ADD COLUMN show_on_posting boolean NOT NULL DEFAULT true;
ALTER TABLE public.event_template_areas
ADD COLUMN confidential boolean NOT NULL DEFAULT false;
UPDATE public.event_template_areas
SET confidential = true
WHERE name IN ('Kassa', 'Sponsoring');
ALTER TABLE public.event_activity_log
ADD COLUMN area_id uuid REFERENCES public.event_areas(id) ON DELETE SET NULL,
ADD COLUMN area_name text;
CREATE INDEX idx_event_activity_log_area ON public.event_activity_log(area_id);
CREATE TABLE public.event_area_members (
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
area_id uuid NOT NULL REFERENCES public.event_areas(id) ON DELETE CASCADE,
user_id uuid NOT NULL REFERENCES public.profiles(id),
status text NOT NULL DEFAULT 'angefragt' CHECK (status IN ('angefragt','bestaetigt','abgelehnt')),
requested_at timestamptz NOT NULL DEFAULT now(),
decided_by uuid REFERENCES public.profiles(id),
decided_at timestamptz,
created_at timestamptz NOT NULL DEFAULT now(),
UNIQUE (area_id, user_id)
);
CREATE INDEX idx_event_area_members_event ON public.event_area_members(event_id);
CREATE INDEX idx_event_area_members_user ON public.event_area_members(user_id);
CREATE TABLE public.event_member_contacts (
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
user_id uuid NOT NULL REFERENCES public.profiles(id),
phone text NOT NULL,
consent_at timestamptz,
created_at timestamptz NOT NULL DEFAULT now(),
updated_at timestamptz NOT NULL DEFAULT now(),
UNIQUE (event_id, user_id)
);
CREATE INDEX idx_event_member_contacts_event ON public.event_member_contacts(event_id);
CREATE TABLE public.event_area_stats (
area_id uuid PRIMARY KEY REFERENCES public.event_areas(id) ON DELETE CASCADE,
event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
task_count integer NOT NULL DEFAULT 0,
done_count integer NOT NULL DEFAULT 0,
needs_help boolean NOT NULL DEFAULT false
);
CREATE INDEX idx_event_area_stats_event ON public.event_area_stats(event_id);
ALTER TABLE public.event_area_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_member_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_area_stats ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.event_area_stats FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.event_area_stats TO authenticated;
INSERT INTO public.event_area_stats (area_id, event_id, task_count, done_count, needs_help)
SELECT a.id, a.event_id,
(SELECT count(*)::int FROM public.event_tasks t
WHERE t.area_id = a.id AND t.parent_task_id IS NULL),
(SELECT count(*)::int FROM public.event_tasks t
WHERE t.area_id = a.id AND t.parent_task_id IS NULL AND t.status = 'erledigt'),
EXISTS (SELECT 1 FROM public.event_tasks t
WHERE t.area_id = a.id AND t.status <> 'erledigt' AND t.assignee_id IS NULL)
FROM public.event_areas a
ON CONFLICT (area_id) DO UPDATE
SET event_id = EXCLUDED.event_id, task_count = EXCLUDED.task_count,
done_count = EXCLUDED.done_count, needs_help = EXCLUDED.needs_help;
CREATE FUNCTION public.event_ist_bereichsleitung(p_event uuid, p_area uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
SELECT public.event_darf_sehen(p_event)
AND EXISTS (SELECT 1 FROM public.event_areas a
WHERE a.id = p_area AND a.event_id = p_event
AND (a.responsible_id = (SELECT auth.uid()) OR a.deputy_id = (SELECT auth.uid())));
$$;
CREATE FUNCTION public.event_darf_bereich_sehen(p_event uuid, p_area uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
SELECT public.event_darf_sehen(p_event) AND p_area IS NOT NULL AND (
public.event_ist_fuehrung()
OR public.event_darf_verwalten(p_event)
OR public.event_ist_bereichsleitung(p_event, p_area)
OR EXISTS (SELECT 1 FROM public.event_tasks t
WHERE t.event_id = p_event AND t.area_id = p_area
AND (t.assignee_id = (SELECT auth.uid())
OR EXISTS (SELECT 1 FROM public.event_task_helpers h
WHERE h.task_id = t.id AND h.user_id = (SELECT auth.uid()))))
OR EXISTS (SELECT 1 FROM public.event_area_members m
WHERE m.event_id = p_event AND m.area_id = p_area
AND m.user_id = (SELECT auth.uid()) AND m.status = 'bestaetigt')
);
$$;
CREATE FUNCTION public.event_darf_aufgabe_sehen(p_task uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
SELECT EXISTS (SELECT 1 FROM public.event_tasks t
WHERE t.id = p_task
AND public.event_darf_sehen(t.event_id)
AND (public.event_darf_bereich_sehen(t.event_id, t.area_id)
OR (t.area_id IS NULL
AND (public.event_ist_fuehrung() OR public.event_darf_verwalten(t.event_id)))));
$$;
CREATE FUNCTION public.event_bereich_vertraulich(p_area uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
SELECT COALESCE((SELECT a.confidential FROM public.event_areas a WHERE a.id = p_area), true);
$$;
CREATE FUNCTION public.event_bereich_uebersicht(p_event uuid)
RETURNS TABLE (
area_id uuid, area_name text, is_confidential boolean, on_posting boolean,
responsible_id uuid, deputy_id uuid,
task_count integer, done_count integer, needs_help boolean,
full_access boolean, can_edit boolean
)
LANGUAGE sql STABLE SET search_path TO '' AS $$
SELECT a.id, a.name, a.confidential, a.show_on_posting, a.responsible_id, a.deputy_id,
CASE WHEN public.event_darf_bereich_sehen(p_event, a.id) OR NOT a.confidential
THEN COALESCE(s.task_count, 0) END,
CASE WHEN public.event_darf_bereich_sehen(p_event, a.id) OR NOT a.confidential
THEN COALESCE(s.done_count, 0) END,
CASE WHEN public.event_darf_bereich_sehen(p_event, a.id) OR NOT a.confidential
THEN COALESCE(s.needs_help, false) END,
public.event_darf_bereich_sehen(p_event, a.id),
public.event_darf_bereich(p_event, a.id)
FROM public.event_areas a
LEFT JOIN public.event_area_stats s ON s.area_id = a.id
WHERE a.event_id = p_event AND public.event_darf_sehen(p_event)
ORDER BY a.sort_order, a.name;
$$;
CREATE FUNCTION public.event_fortschritt(p_event uuid)
RETURNS TABLE (task_count integer, done_count integer)
LANGUAGE sql STABLE SET search_path TO '' AS $$
SELECT COALESCE(sum(u.task_count), 0)::int, COALESCE(sum(u.done_count), 0)::int
FROM public.event_bereich_uebersicht(p_event) u;
$$;
CREATE FUNCTION public.event_pfad_task_id(p_name text) RETURNS uuid
LANGUAGE sql IMMUTABLE SET search_path TO '' AS $$
SELECT CASE WHEN split_part(p_name, '/', 2) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
THEN split_part(p_name, '/', 2)::uuid END;
$$;
REVOKE ALL ON FUNCTION
public.event_ist_bereichsleitung(uuid, uuid), public.event_darf_bereich_sehen(uuid, uuid),
public.event_darf_aufgabe_sehen(uuid), public.event_bereich_vertraulich(uuid),
public.event_bereich_uebersicht(uuid), public.event_fortschritt(uuid),
public.event_pfad_task_id(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
public.event_ist_bereichsleitung(uuid, uuid), public.event_darf_bereich_sehen(uuid, uuid),
public.event_darf_aufgabe_sehen(uuid), public.event_bereich_vertraulich(uuid),
public.event_bereich_uebersicht(uuid), public.event_fortschritt(uuid),
public.event_pfad_task_id(text) TO authenticated;
CREATE OR REPLACE FUNCTION public.event_darf_bereich(p_event uuid, p_area uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
SELECT public.event_modul_sichtbar() AND public.event_offen(p_event)
AND (public.event_darf_verwalten(p_event)
OR public.event_ist_bereichsleitung(p_event, p_area));
$$;
CREATE OR REPLACE FUNCTION public.event_task_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
IF current_setting('app.event_cleanup', true) = '1' THEN RETURN NEW; END IF;
IF NEW.area_id IS NULL AND OLD.area_id IS NOT NULL
AND NOT EXISTS (SELECT 1 FROM public.event_areas a WHERE a.id = OLD.area_id) THEN
RETURN NEW;
END IF;
IF NEW.area_id IS DISTINCT FROM OLD.area_id
AND NOT public.event_darf_bereich(OLD.event_id, NEW.area_id) THEN
RAISE EXCEPTION 'Keine Berechtigung im Zielbereich';
END IF;
IF public.event_darf_bereich(OLD.event_id, OLD.area_id) THEN RETURN NEW; END IF;
IF NEW.area_id IS DISTINCT FROM OLD.area_id
OR NEW.parent_task_id IS DISTINCT FROM OLD.parent_task_id
OR NEW.assignee_id IS DISTINCT FROM OLD.assignee_id THEN
RAISE EXCEPTION 'Zuweisung und Bereich nicht aenderbar';
END IF;
RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION public.event_need_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
IF current_setting('app.event_cleanup', true) = '1' THEN RETURN NEW; END IF;
IF NEW.area_id IS NULL AND OLD.area_id IS NOT NULL
AND NOT EXISTS (SELECT 1 FROM public.event_areas a WHERE a.id = OLD.area_id) THEN
RETURN NEW;
END IF;
IF NEW.area_id IS DISTINCT FROM OLD.area_id
AND NOT public.event_darf_bereich(OLD.event_id, NEW.area_id) THEN
RAISE EXCEPTION 'Keine Berechtigung im Zielbereich';
END IF;
IF public.event_darf_bereich(OLD.event_id, OLD.area_id) THEN RETURN NEW; END IF;
IF (to_jsonb(NEW) - 'status' - 'notes' - 'updated_at')
IS DISTINCT FROM (to_jsonb(OLD) - 'status' - 'notes' - 'updated_at') THEN
RAISE EXCEPTION 'Als Besorger nur Status und Bemerkung aenderbar';
END IF;
RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION public.event_auto_members() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE v_event uuid; v_ids uuid[] := ARRAY[]::uuid[];
BEGIN
IF TG_TABLE_NAME = 'events' THEN
v_event := NEW.id;
ELSE
v_event := NEW.event_id;
END IF;
IF TG_OP = 'INSERT' THEN
v_ids := ARRAY[NEW.responsible_id, NEW.deputy_id];
ELSE
IF NEW.responsible_id IS DISTINCT FROM OLD.responsible_id THEN
v_ids := array_append(v_ids, NEW.responsible_id);
END IF;
IF NEW.deputy_id IS DISTINCT FROM OLD.deputy_id THEN
v_ids := array_append(v_ids, NEW.deputy_id);
END IF;
END IF;
IF COALESCE(array_length(v_ids, 1), 0) = 0 THEN RETURN NULL; END IF;
INSERT INTO public.event_members (event_id, user_id, status, invited_by, decided_by, decided_at)
SELECT DISTINCT v_event, x, 'freigegeben', (SELECT auth.uid()), (SELECT auth.uid()), now()
FROM unnest(v_ids) AS x WHERE x IS NOT NULL
ON CONFLICT (event_id, user_id) DO UPDATE
SET status = 'freigegeben', decided_by = EXCLUDED.decided_by, decided_at = now()
WHERE event_members.status <> 'freigegeben';
RETURN NULL;
END;
$$;
CREATE OR REPLACE FUNCTION public.event_log() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE
v_actor uuid := (SELECT auth.uid());
r jsonb; o jsonb := '{}'::jsonb;
v_event uuid; v_as text; v_action text; v_area uuid; v_area_name text;
BEGIN
IF TG_OP = 'DELETE' THEN r := to_jsonb(OLD); ELSE r := to_jsonb(NEW); END IF;
IF TG_OP = 'UPDATE' THEN o := to_jsonb(OLD); END IF;
IF TG_TABLE_NAME = 'events' THEN v_event := (r->>'id')::uuid;
ELSE v_event := (r->>'event_id')::uuid; END IF;
SELECT CASE WHEN e.deputy_id = v_actor THEN 'vertreter'
WHEN e.responsible_id = v_actor THEN 'verantwortlicher'
WHEN public.event_ist_admin_oder_kdt() THEN 'admin_kommandant'
ELSE 'beteiligter' END
INTO v_as FROM public.events e WHERE e.id = v_event;
IF NOT FOUND THEN RETURN NULL; END IF;
IF TG_TABLE_NAME = 'event_areas' THEN
v_area_name := r->>'name';
v_area := CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE (r->>'id')::uuid END;
ELSIF TG_TABLE_NAME = 'event_tasks' THEN
v_area := (r->>'area_id')::uuid;
ELSIF TG_TABLE_NAME = 'event_task_helpers' THEN
SELECT t.area_id INTO v_area FROM public.event_tasks t WHERE t.id = (r->>'task_id')::uuid;
ELSIF TG_TABLE_NAME = 'event_need_items' THEN
v_area := (r->>'area_id')::uuid;
ELSIF TG_TABLE_NAME = 'event_photos' THEN
SELECT t.area_id INTO v_area FROM public.event_tasks t WHERE t.id = (r->>'task_id')::uuid;
END IF;
IF v_area IS NOT NULL AND v_area_name IS NULL THEN
SELECT a.name INTO v_area_name FROM public.event_areas a WHERE a.id = v_area;
END IF;
IF TG_OP = 'DELETE' THEN v_action := 'geloescht';
ELSIF TG_OP = 'INSERT' THEN
v_action := CASE WHEN TG_TABLE_NAME = 'event_members' THEN r->>'status'
WHEN TG_TABLE_NAME = 'event_photos' THEN 'hochgeladen'
ELSE 'angelegt' END;
ELSIF TG_TABLE_NAME = 'events' AND r->>'status' IS DISTINCT FROM o->>'status' THEN
v_action := CASE WHEN r->>'status' = 'abgeschlossen' THEN 'abgeschlossen' ELSE 'wiedereroeffnet' END;
ELSIF r->>'responsible_id' IS DISTINCT FROM o->>'responsible_id'
OR r->>'deputy_id' IS DISTINCT FROM o->>'deputy_id' THEN v_action := 'verantwortung_geaendert';
ELSIF r->>'assignee_id' IS DISTINCT FROM o->>'assignee_id'
OR r->>'buyer_id' IS DISTINCT FROM o->>'buyer_id' THEN v_action := 'zugewiesen';
ELSIF r->>'status' IS DISTINCT FROM o->>'status' THEN
v_action := CASE WHEN TG_TABLE_NAME = 'event_members' THEN r->>'status' ELSE 'status_geaendert' END;
ELSIF r->>'area_id' IS DISTINCT FROM o->>'area_id'
OR r->>'parent_task_id' IS DISTINCT FROM o->>'parent_task_id' THEN v_action := 'verschoben';
ELSIF v_as = 'vertreter' AND (r - 'updated_at') IS DISTINCT FROM (o - 'updated_at') THEN
v_action := 'geaendert';
ELSE RETURN NULL;
END IF;
INSERT INTO public.event_activity_log
(event_id, area_id, area_name, actor_id, acting_as, action, entity_type, entity_id, details)
VALUES (v_event, v_area, v_area_name, v_actor, v_as, v_action, TG_TABLE_NAME, (r->>'id')::uuid,
jsonb_strip_nulls(jsonb_build_object(
'bezeichnung', COALESCE(r->>'title', r->>'what', r->>'name'),
'status', r->>'status',
'person', COALESCE(r->>'assignee_id', r->>'buyer_id', r->>'user_id', r->>'responsible_id'))));
RETURN NULL;
END;
$$;
CREATE FUNCTION public.event_area_member_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
IF NEW.event_id IS DISTINCT FROM OLD.event_id
OR NEW.area_id IS DISTINCT FROM OLD.area_id
OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
RAISE EXCEPTION 'Bereich und Person nicht aenderbar';
END IF;
IF NEW.status IS DISTINCT FROM OLD.status THEN
NEW.decided_by := (SELECT auth.uid());
NEW.decided_at := now();
END IF;
RETURN NEW;
END;
$$;
CREATE FUNCTION public.event_area_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE v_alt_deputy uuid;
BEGIN
IF current_setting('app.event_cleanup', true) = '1' THEN RETURN NEW; END IF;
IF TG_OP = 'INSERT' THEN v_alt_deputy := NULL; ELSE v_alt_deputy := OLD.deputy_id; END IF;
IF NOT public.event_darf_verwalten(NEW.event_id) THEN
IF TG_OP = 'INSERT' THEN
IF NEW.responsible_id IS NOT NULL OR NEW.confidential OR NOT NEW.show_on_posting THEN
RAISE EXCEPTION 'Nur Verantwortlicher, Vertreter, Admin oder Kommandant';
END IF;
ELSE
IF NEW.responsible_id IS DISTINCT FROM OLD.responsible_id
OR NEW.confidential IS DISTINCT FROM OLD.confidential
OR NEW.show_on_posting IS DISTINCT FROM OLD.show_on_posting THEN
RAISE EXCEPTION 'Nur Verantwortlicher, Vertreter, Admin oder Kommandant';
END IF;
END IF;
IF NEW.deputy_id IS DISTINCT FROM v_alt_deputy AND NEW.deputy_id IS NOT NULL
AND NOT public.event_ist_freigegeben(NEW.event_id, NEW.deputy_id) THEN
RAISE EXCEPTION 'Stellvertretung muss freigegeben sein';
END IF;
END IF;
RETURN NEW;
END;
$$;
CREATE FUNCTION public.event_member_contact_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
IF TG_OP = 'INSERT' THEN
IF NEW.consent_at IS NOT NULL THEN NEW.consent_at := now(); END IF;
RETURN NEW;
END IF;
IF NEW.event_id IS DISTINCT FROM OLD.event_id
OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
RAISE EXCEPTION 'Veranstaltung und Person nicht aenderbar';
END IF;
IF NEW.consent_at IS NOT NULL AND OLD.consent_at IS NULL THEN
NEW.consent_at := now();
ELSIF NEW.consent_at IS NOT NULL THEN
NEW.consent_at := OLD.consent_at;
END IF;
RETURN NEW;
END;
$$;
CREATE FUNCTION public.event_member_cleanup() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE v_event uuid; v_user uuid;
BEGIN
IF TG_OP = 'DELETE' THEN
v_event := OLD.event_id; v_user := OLD.user_id;
ELSIF NEW.status = 'abgelehnt' AND OLD.status <> 'abgelehnt' THEN
v_event := NEW.event_id; v_user := NEW.user_id;
ELSE
RETURN NULL;
END IF;
PERFORM set_config('app.event_cleanup', '1', true);
BEGIN
DELETE FROM public.event_member_contacts c
WHERE c.event_id = v_event AND c.user_id = v_user;
DELETE FROM public.event_area_members m
WHERE m.event_id = v_event AND m.user_id = v_user;
UPDATE public.event_areas a SET deputy_id = NULL
WHERE a.event_id = v_event AND a.deputy_id = v_user;
UPDATE public.event_areas a SET responsible_id = NULL
WHERE a.event_id = v_event AND a.responsible_id = v_user;
DELETE FROM public.event_task_helpers h
USING public.event_tasks t
WHERE h.task_id = t.id AND h.event_id = v_event AND h.user_id = v_user
AND t.status <> 'erledigt';
UPDATE public.event_tasks t
SET assignee_id = NULL, status = 'offen', completed_at = NULL, completed_by = NULL
WHERE t.event_id = v_event AND t.assignee_id = v_user AND t.status <> 'erledigt';
UPDATE public.event_need_items i
SET buyer_id = NULL
WHERE i.event_id = v_event AND i.buyer_id = v_user
AND i.status <> 'zurueckgegeben';
PERFORM set_config('app.event_cleanup', '', true);
EXCEPTION WHEN OTHERS THEN
PERFORM set_config('app.event_cleanup', '', true);
RAISE;
END;
RETURN NULL;
END;
$$;
CREATE FUNCTION public.event_member_delete_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
IF TG_OP = 'UPDATE' AND NEW.status <> 'abgelehnt' THEN RETURN NEW; END IF;
IF EXISTS (SELECT 1 FROM public.events e
WHERE e.id = OLD.event_id
AND (e.responsible_id = OLD.user_id OR e.deputy_id = OLD.user_id)) THEN
RAISE EXCEPTION 'Verantwortlicher und Vertreter koennen nicht entfernt werden';
END IF;
IF TG_OP = 'UPDATE' THEN RETURN NEW; END IF;
RETURN OLD;
END;
$$;
CREATE FUNCTION public.event_area_stats_sync() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE v_areas uuid[] := ARRAY[]::uuid[];
BEGIN
IF TG_TABLE_NAME = 'event_areas' THEN
INSERT INTO public.event_area_stats (area_id, event_id, task_count, done_count, needs_help)
VALUES (NEW.id, NEW.event_id, 0, 0, false)
ON CONFLICT (area_id) DO NOTHING;
RETURN NULL;
END IF;
IF TG_OP IN ('UPDATE','DELETE') AND OLD.area_id IS NOT NULL THEN
v_areas := array_append(v_areas, OLD.area_id);
END IF;
IF TG_OP IN ('INSERT','UPDATE') AND NEW.area_id IS NOT NULL THEN
v_areas := array_append(v_areas, NEW.area_id);
END IF;
IF COALESCE(array_length(v_areas, 1), 0) = 0 THEN RETURN NULL; END IF;
INSERT INTO public.event_area_stats (area_id, event_id, task_count, done_count, needs_help)
SELECT a.id, a.event_id,
(SELECT count(*)::int FROM public.event_tasks t
WHERE t.area_id = a.id AND t.parent_task_id IS NULL),
(SELECT count(*)::int FROM public.event_tasks t
WHERE t.area_id = a.id AND t.parent_task_id IS NULL AND t.status = 'erledigt'),
EXISTS (SELECT 1 FROM public.event_tasks t
WHERE t.area_id = a.id AND t.status <> 'erledigt' AND t.assignee_id IS NULL)
FROM public.event_areas a
WHERE a.id = ANY (v_areas)
ON CONFLICT (area_id) DO UPDATE
SET event_id = EXCLUDED.event_id, task_count = EXCLUDED.task_count,
done_count = EXCLUDED.done_count, needs_help = EXCLUDED.needs_help;
RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION
public.event_area_member_guard(), public.event_area_guard(),
public.event_member_contact_guard(), public.event_member_cleanup(),
public.event_member_delete_guard(), public.event_area_stats_sync()
FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_event_auto_members_area ON public.event_areas;
CREATE TRIGGER trg_event_auto_members_area
AFTER INSERT OR UPDATE OF responsible_id, deputy_id ON public.event_areas
FOR EACH ROW EXECUTE FUNCTION public.event_auto_members();
CREATE TRIGGER trg_event_area_guard BEFORE INSERT OR UPDATE ON public.event_areas
FOR EACH ROW EXECUTE FUNCTION public.event_area_guard();
CREATE TRIGGER trg_event_area_member_guard BEFORE UPDATE ON public.event_area_members
FOR EACH ROW EXECUTE FUNCTION public.event_area_member_guard();
CREATE TRIGGER trg_event_member_contact_guard BEFORE INSERT OR UPDATE ON public.event_member_contacts
FOR EACH ROW EXECUTE FUNCTION public.event_member_contact_guard();
CREATE TRIGGER trg_event_member_delete_guard
BEFORE DELETE OR UPDATE OF status ON public.event_members
FOR EACH ROW EXECUTE FUNCTION public.event_member_delete_guard();
CREATE TRIGGER trg_event_member_cleanup_del
AFTER DELETE ON public.event_members
FOR EACH ROW EXECUTE FUNCTION public.event_member_cleanup();
CREATE TRIGGER trg_event_member_cleanup_upd
AFTER UPDATE OF status ON public.event_members
FOR EACH ROW EXECUTE FUNCTION public.event_member_cleanup();
CREATE TRIGGER trg_event_member_contacts_updated_at BEFORE UPDATE ON public.event_member_contacts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_event_area_stats_tasks
AFTER INSERT OR UPDATE OR DELETE ON public.event_tasks
FOR EACH ROW EXECUTE FUNCTION public.event_area_stats_sync();
CREATE TRIGGER trg_event_area_stats_areas
AFTER INSERT ON public.event_areas
FOR EACH ROW EXECUTE FUNCTION public.event_area_stats_sync();
DROP POLICY IF EXISTS event_tasks_select ON public.event_tasks;
CREATE POLICY event_tasks_select ON public.event_tasks
FOR SELECT TO authenticated USING (
public.event_darf_sehen(event_id)
AND (public.event_darf_bereich_sehen(event_id, area_id)
OR (area_id IS NULL
AND (public.event_ist_fuehrung() OR public.event_darf_verwalten(event_id)))));
DROP POLICY IF EXISTS event_task_helpers_select ON public.event_task_helpers;
CREATE POLICY event_task_helpers_select ON public.event_task_helpers
FOR SELECT TO authenticated USING (
public.event_darf_sehen(event_id)
AND public.event_darf_aufgabe_sehen(task_id));
DROP POLICY IF EXISTS event_photos_select ON public.event_photos;
CREATE POLICY event_photos_select ON public.event_photos
FOR SELECT TO authenticated USING (
public.event_darf_sehen(event_id)
AND (public.event_darf_aufgabe_sehen(task_id)
OR (task_id IS NULL
AND (public.event_ist_fuehrung() OR public.event_darf_verwalten(event_id)))));
DROP POLICY IF EXISTS event_photos_insert ON public.event_photos;
CREATE POLICY event_photos_insert ON public.event_photos FOR INSERT TO authenticated WITH CHECK (
public.event_modul_sichtbar() AND public.event_offen(event_id)
AND uploaded_by = (SELECT auth.uid())
AND task_id IS NOT NULL
AND public.event_darf_aufgabe_sehen(task_id));
DROP POLICY IF EXISTS event_photos_delete ON public.event_photos;
CREATE POLICY event_photos_delete ON public.event_photos FOR DELETE TO authenticated USING (
public.event_modul_sichtbar() AND public.event_offen(event_id)
AND public.event_darf_aufgabe_sehen(task_id)
AND (uploaded_by = (SELECT auth.uid()) OR public.event_darf_verwalten(event_id)));
DROP POLICY IF EXISTS event_activity_log_select ON public.event_activity_log;
CREATE POLICY event_activity_log_select ON public.event_activity_log
FOR SELECT TO authenticated USING (
public.event_darf_sehen(event_id)
AND (public.event_darf_bereich_sehen(event_id, area_id)
OR (area_id IS NULL
AND (public.event_ist_fuehrung() OR public.event_darf_verwalten(event_id)))));
DROP POLICY IF EXISTS event_areas_update ON public.event_areas;
CREATE POLICY event_areas_update ON public.event_areas FOR UPDATE TO authenticated
USING (public.event_darf_bearbeiten(event_id)
OR (public.event_offen(event_id) AND public.event_ist_bereichsleitung(event_id, id)))
WITH CHECK (public.event_darf_bearbeiten(event_id)
OR (public.event_offen(event_id) AND public.event_ist_bereichsleitung(event_id, id)));
CREATE POLICY event_area_members_select ON public.event_area_members
FOR SELECT TO authenticated USING (
user_id = (SELECT auth.uid())
OR public.event_darf_bereich_sehen(event_id, area_id));
CREATE POLICY event_area_members_insert ON public.event_area_members
FOR INSERT TO authenticated WITH CHECK (
public.event_modul_sichtbar() AND public.event_offen(event_id)
AND user_id = (SELECT auth.uid())
AND status = 'angefragt'
AND public.event_ist_freigegeben(event_id, (SELECT auth.uid()))
AND EXISTS (SELECT 1 FROM public.event_areas a
WHERE a.id = event_area_members.area_id
AND a.event_id = event_area_members.event_id
AND NOT a.confidential));
CREATE POLICY event_area_members_update ON public.event_area_members
FOR UPDATE TO authenticated
USING (public.event_offen(event_id)
AND (public.event_ist_bereichsleitung(event_id, area_id)
OR public.event_darf_verwalten(event_id) OR public.event_ist_admin_oder_kdt()))
WITH CHECK (public.event_offen(event_id)
AND status IN ('bestaetigt','abgelehnt')
AND (public.event_ist_bereichsleitung(event_id, area_id)
OR public.event_darf_verwalten(event_id) OR public.event_ist_admin_oder_kdt()));
CREATE POLICY event_area_members_delete ON public.event_area_members
FOR DELETE TO authenticated USING (
public.event_offen(event_id)
AND (user_id = (SELECT auth.uid())
OR public.event_ist_bereichsleitung(event_id, area_id)
OR public.event_darf_verwalten(event_id) OR public.event_ist_admin_oder_kdt()));
CREATE POLICY event_area_stats_select ON public.event_area_stats
FOR SELECT TO authenticated USING (
public.event_darf_sehen(event_id)
AND (NOT public.event_bereich_vertraulich(area_id)
OR public.event_darf_bereich_sehen(event_id, area_id)));
CREATE POLICY event_member_contacts_select ON public.event_member_contacts
FOR SELECT TO authenticated USING (
user_id = (SELECT auth.uid())
OR (consent_at IS NOT NULL AND public.event_darf_sehen(event_id)
AND (public.event_ist_fuehrung() OR public.event_darf_verwalten(event_id)
OR EXISTS (SELECT 1 FROM public.event_areas a
WHERE a.event_id = event_member_contacts.event_id
AND (a.responsible_id = (SELECT auth.uid()) OR a.deputy_id = (SELECT auth.uid()))))));
CREATE POLICY event_member_contacts_insert ON public.event_member_contacts
FOR INSERT TO authenticated WITH CHECK (
user_id = (SELECT auth.uid())
AND public.event_offen(event_id) AND public.event_darf_sehen(event_id));
CREATE POLICY event_member_contacts_update ON public.event_member_contacts
FOR UPDATE TO authenticated
USING (user_id = (SELECT auth.uid()) AND public.event_offen(event_id))
WITH CHECK (user_id = (SELECT auth.uid()) AND public.event_offen(event_id));
CREATE POLICY event_member_contacts_delete ON public.event_member_contacts
FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS event_photos_read ON storage.objects;
CREATE POLICY event_photos_read ON storage.objects FOR SELECT TO authenticated USING (
bucket_id = 'event-photos' AND public.event_pfad_id(name) IS NOT NULL
AND public.event_darf_sehen(public.event_pfad_id(name))
AND (public.event_darf_aufgabe_sehen(public.event_pfad_task_id(name))
OR (public.event_pfad_task_id(name) IS NULL
AND (public.event_ist_fuehrung() OR public.event_darf_verwalten(public.event_pfad_id(name))))));
DROP POLICY IF EXISTS event_photos_upload ON storage.objects;
CREATE POLICY event_photos_upload ON storage.objects FOR INSERT TO authenticated WITH CHECK (
bucket_id = 'event-photos' AND public.event_modul_sichtbar()
AND public.event_offen(public.event_pfad_id(name))
AND public.event_darf_aufgabe_sehen(public.event_pfad_task_id(name)));
DROP POLICY IF EXISTS event_photos_remove ON storage.objects;
CREATE POLICY event_photos_remove ON storage.objects FOR DELETE TO authenticated USING (
bucket_id = 'event-photos' AND public.event_modul_sichtbar()
AND public.event_offen(public.event_pfad_id(name))
AND public.event_darf_aufgabe_sehen(public.event_pfad_task_id(name))
AND (owner_id::text = (SELECT auth.uid())::text
OR public.event_darf_verwalten(public.event_pfad_id(name))));
UPDATE public.event_module_settings SET module_visible = true;
INSERT INTO auth.users (id, email, aud, role) VALUES
('00000000-0000-4000-8000-000000000001', 'admin@test.local', 'authenticated', 'authenticated'),
('00000000-0000-4000-8000-000000000002', 'kdt@test.local', 'authenticated', 'authenticated'),
('00000000-0000-4000-8000-000000000003', 'kassier@test.local', 'authenticated', 'authenticated'),
('00000000-0000-4000-8000-000000000004', 'verant@test.local', 'authenticated', 'authenticated'),
('00000000-0000-4000-8000-000000000005', 'vertreter@test.local', 'authenticated', 'authenticated'),
('00000000-0000-4000-8000-000000000006', 'bla@test.local', 'authenticated', 'authenticated'),
('00000000-0000-4000-8000-000000000007', 'stva@test.local', 'authenticated', 'authenticated'),
('00000000-0000-4000-8000-000000000008', 'mitglieda@test.local', 'authenticated', 'authenticated'),
('00000000-0000-4000-8000-000000000009', 'helfera@test.local', 'authenticated', 'authenticated'),
('00000000-0000-4000-8000-000000000010', 'fremd@test.local', 'authenticated', 'authenticated'),
('00000000-0000-4000-8000-000000000011', 'blb@test.local', 'authenticated', 'authenticated'),
('00000000-0000-4000-8000-000000000012', 'fremd2@test.local', 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.profiles (id, email, full_name, role, functions, is_active) VALUES
('00000000-0000-4000-8000-000000000001', 'admin@test.local', 'Admin Test', 'admin', '{}', true),
('00000000-0000-4000-8000-000000000002', 'kdt@test.local', 'Kommandant Test', 'kommandant', '{}', true),
('00000000-0000-4000-8000-000000000003', 'kassier@test.local', 'Kassier Test', 'mitglied', '{kassier}', true),
('00000000-0000-4000-8000-000000000004', 'verant@test.local', 'Verantwortlich Test', 'mitglied', '{}', true),
('00000000-0000-4000-8000-000000000005', 'vertreter@test.local', 'Vertreter Test', 'mitglied', '{}', true),
('00000000-0000-4000-8000-000000000006', 'bla@test.local', 'Leitung A Test', 'mitglied', '{}', true),
('00000000-0000-4000-8000-000000000007', 'stva@test.local', 'Stv A Test', 'mitglied', '{}', true),
('00000000-0000-4000-8000-000000000008', 'mitglieda@test.local', 'Mitglied A Test', 'mitglied', '{}', true),
('00000000-0000-4000-8000-000000000009', 'helfera@test.local', 'Helfer A Test', 'mitglied', '{}', true),
('00000000-0000-4000-8000-000000000010', 'fremd@test.local', 'Fremd Test', 'mitglied', '{}', true),
('00000000-0000-4000-8000-000000000011', 'blb@test.local', 'Leitung B Test', 'mitglied', '{}', true),
('00000000-0000-4000-8000-000000000012', 'fremd2@test.local', 'Fremd Zwei Test', 'mitglied', '{}', true)
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role, functions = EXCLUDED.functions, is_active = true;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
INSERT INTO public.events (id, name, starts_at, location, responsible_id, deputy_id, created_by)
VALUES ('10000000-0000-4000-8000-000000000001', 'Probelauf', now() + interval '30 days', 'Testort',
'00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005',
'00000000-0000-4000-8000-000000000004')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.event_areas (id, event_id, name, responsible_id, deputy_id, confidential, sort_order)
VALUES
('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Bereich A',
'00000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000007', false, 1),
('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Bereich B',
'00000000-0000-4000-8000-000000000011', NULL, true, 2)
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.event_tasks (id, event_id, area_id, title, assignee_id, created_by) VALUES
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000001', 'Aufgabe A1', '00000000-0000-4000-8000-000000000008',
'00000000-0000-4000-8000-000000000004'),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000001', 'Aufgabe A2 ohne Person', NULL,
'00000000-0000-4000-8000-000000000004'),
('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000002', 'Aufgabe B1 geheim', NULL,
'00000000-0000-4000-8000-000000000004'),
('30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000001', 'Unteraufgabe A1a', NULL,
'00000000-0000-4000-8000-000000000004')
ON CONFLICT (id) DO NOTHING;
UPDATE public.event_tasks SET parent_task_id = '30000000-0000-4000-8000-000000000001'
WHERE id = '30000000-0000-4000-8000-000000000004';
INSERT INTO public.event_task_helpers (event_id, task_id, user_id, created_by)
VALUES ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001',
'00000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000004')
ON CONFLICT (task_id, user_id) DO NOTHING;
INSERT INTO public.event_members (event_id, user_id, status, invited_by, decided_by, decided_at) VALUES
('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000008', 'freigegeben',
'00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004', now()),
('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000009', 'freigegeben',
'00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004', now()),
('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000010', 'freigegeben',
'00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004', now()),
('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000012', 'freigegeben',
'00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004', now())
ON CONFLICT (event_id, user_id) DO NOTHING;
INSERT INTO public.event_need_items (id, event_id, area_id, what, created_by)
VALUES ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000001', 'Bedarfsartikel Test', '00000000-0000-4000-8000-000000000004')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.event_photos (id, event_id, task_id, storage_path, uploaded_by)
VALUES ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
'30000000-0000-4000-8000-000000000001',
'10000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-000000000001/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp',
'00000000-0000-4000-8000-000000000004')
ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.objects (id, bucket_id, name, owner, owner_id, metadata, created_at, updated_at, last_accessed_at)
VALUES (gen_random_uuid(), 'event-photos',
'10000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-000000000001/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp',
'00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004',
'{}'::jsonb, now(), now(), now());
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 4 THEN
RAISE EXCEPTION 'FEHLER 1a: Admin muss alle 4 Aufgaben sehen';
END IF;
IF (SELECT count(*) FROM public.event_activity_log WHERE event_id = '10000000-0000-4000-8000-000000000001') < 1 THEN
RAISE EXCEPTION 'FEHLER 1b: Admin muss Verlauf sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 4 THEN
RAISE EXCEPTION 'FEHLER 1c: Kassier (Fuehrung) muss alle 4 Aufgaben sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 4 THEN
RAISE EXCEPTION 'FEHLER 1d: Verantwortlicher muss alle 4 Aufgaben sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 4 THEN
RAISE EXCEPTION 'FEHLER 1e: Vertreter muss alle 4 Aufgaben sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 3 THEN
RAISE EXCEPTION 'FEHLER 2a: Bereichsleitung A muss 3 Aufgaben in A sehen';
END IF;
IF EXISTS (SELECT 1 FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000003') THEN
RAISE EXCEPTION 'FEHLER 2b: Bereichsleitung A darf Aufgabe B1 nicht sehen';
END IF;
IF (SELECT count(*) FROM public.event_photos WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 1 THEN
RAISE EXCEPTION 'FEHLER 2c: Bereichsleitung A muss Foto in A sehen';
END IF;
IF (SELECT count(*) FROM storage.objects WHERE bucket_id = 'event-photos') <> 1 THEN
RAISE EXCEPTION 'FEHLER 2d: Bereichsleitung A muss Foto-Datei in A sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 3 THEN
RAISE EXCEPTION 'FEHLER 2e: Stellvertretung A muss gleiche Rechte wie Bereichsleitung A haben';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 3 THEN
RAISE EXCEPTION 'FEHLER 3a: Mitglied A muss 3 Aufgaben in A sehen';
END IF;
IF EXISTS (SELECT 1 FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000003') THEN
RAISE EXCEPTION 'FEHLER 3b: Mitglied A darf Aufgabe B1 nicht sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 3 THEN
RAISE EXCEPTION 'FEHLER 3c: Helfer A muss 3 Aufgaben in A sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 0 THEN
RAISE EXCEPTION 'FEHLER 4a: Fremder darf keine Aufgaben sehen';
END IF;
IF (SELECT count(*) FROM public.event_photos WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 0 THEN
RAISE EXCEPTION 'FEHLER 4b: Fremder darf keine Fotos sehen';
END IF;
IF (SELECT count(*) FROM storage.objects WHERE bucket_id = 'event-photos') <> 0 THEN
RAISE EXCEPTION 'FEHLER 4c: Fremder darf keine Foto-Dateien sehen';
END IF;
IF (SELECT count(*) FROM public.event_activity_log WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 0 THEN
RAISE EXCEPTION 'FEHLER 4d: Fremder darf keine Verlaufseintraege sehen';
END IF;
IF (SELECT task_count FROM public.event_bereich_uebersicht('10000000-0000-4000-8000-000000000001')
WHERE area_id = '20000000-0000-4000-8000-000000000001') <> 2 THEN
RAISE EXCEPTION 'FEHLER 4e: Uebersicht muss Anzahl Aufgaben fuer Bereich A liefern';
END IF;
IF (SELECT needs_help FROM public.event_bereich_uebersicht('10000000-0000-4000-8000-000000000001')
WHERE area_id = '20000000-0000-4000-8000-000000000001') IS NOT TRUE THEN
RAISE EXCEPTION 'FEHLER 4f: Uebersicht muss Hilfe gesucht fuer Bereich A melden';
END IF;
IF (SELECT task_count FROM public.event_bereich_uebersicht('10000000-0000-4000-8000-000000000001')
WHERE area_id = '20000000-0000-4000-8000-000000000002') IS NOT NULL THEN
RAISE EXCEPTION 'FEHLER 4g: Vertraulicher Bereich darf keine Zahlen zeigen';
END IF;
IF (SELECT needs_help FROM public.event_bereich_uebersicht('10000000-0000-4000-8000-000000000001')
WHERE area_id = '20000000-0000-4000-8000-000000000002') IS NOT NULL THEN
RAISE EXCEPTION 'FEHLER 4h: Vertraulicher Bereich darf kein Hilfe gesucht zeigen';
END IF;
IF (SELECT responsible_id FROM public.event_bereich_uebersicht('10000000-0000-4000-8000-000000000001')
WHERE area_id = '20000000-0000-4000-8000-000000000002') IS NULL THEN
RAISE EXCEPTION 'FEHLER 4i: Bereichsleitung des vertraulichen Bereichs muss sichtbar sein';
END IF;
IF (SELECT count(*) FROM public.event_need_items WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 1 THEN
RAISE EXCEPTION 'FEHLER 4j: Bedarfsliste muss fuer alle Beteiligten sichtbar bleiben';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_id uuid;
BEGIN
INSERT INTO public.event_tasks (event_id, area_id, title, created_by)
VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
'Neue Aufgabe mit RETURNING', '00000000-0000-4000-8000-000000000006')
RETURNING id INTO v_id;
IF v_id IS NULL THEN
RAISE EXCEPTION 'FEHLER 5a: INSERT ... RETURNING muss als Mitglied die neue Aufgabe zurueckgeben';
END IF;
DELETE FROM public.event_tasks WHERE id = v_id;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_id uuid;
BEGIN
INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
'00000000-0000-4000-8000-000000000010', 'angefragt')
RETURNING id INTO v_id;
IF v_id IS NULL THEN
RAISE EXCEPTION 'FEHLER 5b: INSERT ... RETURNING muss die eigene Anfrage zurueckgeben';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
BEGIN
INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002',
'00000000-0000-4000-8000-000000000010', 'angefragt');
RAISE EXCEPTION 'FEHLER 6a: Anfrage fuer vertraulichen Bereich muss abgelehnt werden';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END;
BEGIN
INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
'00000000-0000-4000-8000-000000000008', 'angefragt');
RAISE EXCEPTION 'FEHLER 6b: Anfrage fuer andere Person muss abgelehnt werden';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END;
IF (SELECT count(*) FROM public.event_area_members) <> 1 THEN
RAISE EXCEPTION 'FEHLER 6c: Fremder darf nur die eigene Anfrage sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000012","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_area_members) <> 0 THEN
RAISE EXCEPTION 'FEHLER 6d: Beteiligter ohne Bereichsbezug darf fremde Anfragen nicht sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_area_members SET status = 'bestaetigt'
WHERE area_id = '20000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000010';
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_area_members) <> 1 THEN
RAISE EXCEPTION 'FEHLER 6e: Bereichsleitung A muss die Anfrage in A sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 3 THEN
RAISE EXCEPTION 'FEHLER 6f: Bestaetigtes Bereichsmitglied muss Aufgaben in A sehen';
END IF;
END $$;
DELETE FROM public.event_area_members
WHERE area_id = '20000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000010';
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 0 THEN
RAISE EXCEPTION 'FEHLER 6g: Nach Rueckzug darf keine Aufgabe mehr sichtbar sein';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_member_contacts (event_id, user_id, phone, consent_at)
VALUES ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000008', '+43 000 000000', NULL);
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_member_contacts) <> 1 THEN
RAISE EXCEPTION 'FEHLER 7a: Eigener Kontakt muss sichtbar sein';
END IF;
BEGIN
UPDATE public.event_member_contacts SET user_id = '00000000-0000-4000-8000-000000000009';
RAISE EXCEPTION 'FEHLER 7b: Person des Kontakts darf nicht aenderbar sein';
EXCEPTION WHEN raise_exception THEN
IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
END;
BEGIN
UPDATE public.event_member_contacts SET event_id = '10000000-0000-4000-8000-000000000099';
RAISE EXCEPTION 'FEHLER 7c: Veranstaltung des Kontakts darf nicht aenderbar sein';
EXCEPTION WHEN raise_exception THEN
IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
END;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_member_contacts) <> 0 THEN
RAISE EXCEPTION 'FEHLER 7d: Ohne Zustimmung darf Bereichsleitung keinen Kontakt sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_member_contacts SET consent_at = '2000-01-01 00:00:00+00';
DO $$ BEGIN
IF (SELECT consent_at FROM public.event_member_contacts) < now() - interval '1 minute' THEN
RAISE EXCEPTION 'FEHLER 7e: Zustimmungszeitpunkt muss der Server setzen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_member_contacts) <> 1 THEN
RAISE EXCEPTION 'FEHLER 7f: Mit Zustimmung muss Bereichsleitung den Kontakt sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_member_contacts) <> 0 THEN
RAISE EXCEPTION 'FEHLER 7g: Fremder darf keinen Kontakt sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_activity_log
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND area_id = '20000000-0000-4000-8000-000000000001') < 1 THEN
RAISE EXCEPTION 'FEHLER 8a: Bereichsleitung A muss Verlauf ihres Bereichs sehen';
END IF;
IF EXISTS (SELECT 1 FROM public.event_activity_log
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND area_id = '20000000-0000-4000-8000-000000000002') THEN
RAISE EXCEPTION 'FEHLER 8b: Bereichsleitung A darf Verlauf von B nicht sehen';
END IF;
IF EXISTS (SELECT 1 FROM public.event_activity_log
WHERE event_id = '10000000-0000-4000-8000-000000000001' AND area_id IS NULL) THEN
RAISE EXCEPTION 'FEHLER 8c: Eintraege ohne Bereich nur fuer Fuehrung/Verantwortlicher/Vertreter';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT task_count FROM public.event_fortschritt('10000000-0000-4000-8000-000000000001')) <> 2 THEN
RAISE EXCEPTION 'FEHLER 9a: Fortschritt fuer Mitglied darf nur nicht vertrauliche Bereiche zaehlen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT task_count FROM public.event_fortschritt('10000000-0000-4000-8000-000000000001')) <> 3 THEN
RAISE EXCEPTION 'FEHLER 9b: Verantwortlicher muss alle Bereiche im Fortschritt sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
BEGIN
INSERT INTO public.event_photos (event_id, task_id, storage_path, uploaded_by)
VALUES ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001',
'10000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-000000000001/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.webp',
'00000000-0000-4000-8000-000000000010');
RAISE EXCEPTION 'FEHLER 10a: Fremder darf kein Foto zu fremder Aufgabe anlegen';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_photos (event_id, task_id, storage_path, uploaded_by)
VALUES ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001',
'10000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-000000000001/cccccccc-cccc-4ccc-8ccc-cccccccccccc.webp',
'00000000-0000-4000-8000-000000000006');
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_photos WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 2 THEN
RAISE EXCEPTION 'FEHLER 10b: Bereichsleitung A muss Foto zu Aufgabe in A anlegen koennen';
END IF;
IF NOT EXISTS (SELECT 1 FROM pg_policies
WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'event_photos_upload'
AND with_check LIKE '%event_darf_aufgabe_sehen%') THEN
RAISE EXCEPTION 'FEHLER 10c: Upload-Regel muss die sichtbare Aufgabe pruefen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
BEGIN
UPDATE public.event_areas SET confidential = true
WHERE id = '20000000-0000-4000-8000-000000000001';
RAISE EXCEPTION 'FEHLER 11a: Bereichsleitung darf Vertraulichkeit nicht aendern';
EXCEPTION WHEN raise_exception THEN
IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
END;
BEGIN
UPDATE public.event_areas SET responsible_id = '00000000-0000-4000-8000-000000000008'
WHERE id = '20000000-0000-4000-8000-000000000001';
RAISE EXCEPTION 'FEHLER 11b: Bereichsleitung darf Verantwortung nicht aendern';
EXCEPTION WHEN raise_exception THEN
IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
END;
BEGIN
UPDATE public.event_areas SET show_on_posting = false
WHERE id = '20000000-0000-4000-8000-000000000001';
RAISE EXCEPTION 'FEHLER 11c: Bereichsleitung darf Aushang nicht aendern';
EXCEPTION WHEN raise_exception THEN
IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
END;
BEGIN
UPDATE public.event_areas SET deputy_id = '00000000-0000-4000-8000-000000000003'
WHERE id = '20000000-0000-4000-8000-000000000001';
RAISE EXCEPTION 'FEHLER 11d: Nicht freigegebene Person darf nicht Stellvertretung werden';
EXCEPTION WHEN raise_exception THEN
IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
END;
UPDATE public.event_areas SET deputy_id = '00000000-0000-4000-8000-000000000008'
WHERE id = '20000000-0000-4000-8000-000000000001';
IF (SELECT deputy_id FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000001')
IS DISTINCT FROM '00000000-0000-4000-8000-000000000008' THEN
RAISE EXCEPTION 'FEHLER 11e: Freigegebene Person muss als Stellvertretung eintragbar sein';
END IF;
UPDATE public.event_areas SET deputy_id = '00000000-0000-4000-8000-000000000007'
WHERE id = '20000000-0000-4000-8000-000000000001';
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
BEGIN
UPDATE public.event_tasks SET area_id = '20000000-0000-4000-8000-000000000002'
WHERE id = '30000000-0000-4000-8000-000000000001';
RAISE EXCEPTION 'FEHLER 12a: Bereichsleitung A darf nicht in Bereich B verschieben';
EXCEPTION WHEN insufficient_privilege OR raise_exception THEN
IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
END;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_tasks SET area_id = '20000000-0000-4000-8000-000000000002'
WHERE id = '30000000-0000-4000-8000-000000000001';
DO $$ BEGIN
IF (SELECT area_id FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000004')
IS DISTINCT FROM '20000000-0000-4000-8000-000000000002' THEN
RAISE EXCEPTION 'FEHLER 12b: Unteraufgabe muss mitwandern';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF NOT EXISTS (SELECT 1 FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000001') THEN
RAISE EXCEPTION 'FEHLER 12c: Helfer der verschobenen Aufgabe muss sie weiter sehen (er ist ihr zugeordnet)';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF EXISTS (SELECT 1 FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000001') THEN
RAISE EXCEPTION 'FEHLER 12d: Stellvertretung A darf die nach B verschobene Aufgabe nicht mehr sehen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT public.event_abschliessen('10000000-0000-4000-8000-000000000001');
UPDATE public.event_tasks SET title = 'verboten'
WHERE id = '30000000-0000-4000-8000-000000000002';
DO $$ BEGIN
IF EXISTS (SELECT 1 FROM public.event_tasks WHERE title = 'verboten') THEN
RAISE EXCEPTION 'FEHLER 13a: Nach Abschluss darf nichts aenderbar sein';
END IF;
IF public.event_darf_bereich('10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000001') THEN
RAISE EXCEPTION 'FEHLER 13b: Nach Abschluss keine Bearbeitungsrechte';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
BEGIN
INSERT INTO public.event_member_contacts (event_id, user_id, phone)
VALUES ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000008', '+43 111');
RAISE EXCEPTION 'FEHLER 13c: Nach Abschluss darf kein Kontakt eingetragen werden';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END;
UPDATE public.event_member_contacts SET phone = '+43 222';
IF EXISTS (SELECT 1 FROM public.event_member_contacts WHERE phone = '+43 222') THEN
RAISE EXCEPTION 'FEHLER 13d: Nach Abschluss darf kein Kontakt geaendert werden';
END IF;
DELETE FROM public.event_member_contacts;
IF (SELECT count(*) FROM public.event_member_contacts) <> 0 THEN
RAISE EXCEPTION 'FEHLER 13e: Eigene Telefonnummer muss auch nach Abschluss loeschbar sein';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT public.event_wiedereroeffnen('10000000-0000-4000-8000-000000000001');
SELECT public.event_abschliessen('10000000-0000-4000-8000-000000000001');
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT public.event_wiedereroeffnen('10000000-0000-4000-8000-000000000001');
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
'00000000-0000-4000-8000-000000000010', 'angefragt');
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT public.event_abschliessen('10000000-0000-4000-8000-000000000001');
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_area_members;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_area_members) <> 1 THEN
RAISE EXCEPTION 'FEHLER 13f: Nach Abschluss darf die Anfrage nicht geloescht werden';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT public.event_wiedereroeffnen('10000000-0000-4000-8000-000000000001');
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_areas SET deputy_id = '00000000-0000-4000-8000-000000000008'
WHERE id = '20000000-0000-4000-8000-000000000001';
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
'00000000-0000-4000-8000-000000000008', 'angefragt');
INSERT INTO public.event_member_contacts (event_id, user_id, phone, consent_at)
VALUES ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000008', '+43 333', now());
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_members
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000008';
DO $$ BEGIN
IF EXISTS (SELECT 1 FROM public.event_member_contacts
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000008') THEN
RAISE EXCEPTION 'FEHLER 14a: Kontakt muss beim Entfernen geloescht werden';
END IF;
IF EXISTS (SELECT 1 FROM public.event_area_members
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000008') THEN
RAISE EXCEPTION 'FEHLER 14b: Bereichsmitgliedschaft muss beim Entfernen geloescht werden';
END IF;
IF (SELECT deputy_id FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000001') IS NOT NULL THEN
RAISE EXCEPTION 'FEHLER 14c: Stellvertretung muss beim Entfernen geleert werden';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 0 THEN
RAISE EXCEPTION 'FEHLER 14d: Entfernte Person darf keine Aufgaben mehr sehen';
END IF;
IF public.event_darf_bereich('10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000001') THEN
RAISE EXCEPTION 'FEHLER 14e: Entfernte Person darf keine Schreibrechte mehr haben';
END IF;
IF public.event_ist_bereichsleitung('10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000001') THEN
RAISE EXCEPTION 'FEHLER 14f: Entfernte Person darf nicht mehr Bereichsleitung sein';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000001';
DO $$ BEGIN
IF (SELECT count(*) FROM public.event_tasks
WHERE event_id = '10000000-0000-4000-8000-000000000001' AND area_id IS NULL) <> 1 THEN
RAISE EXCEPTION 'FEHLER 15a: Aufgaben muessen nach Bereichsloeschung erhalten bleiben';
END IF;
IF NOT EXISTS (SELECT 1 FROM public.event_activity_log
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND area_id IS NULL AND area_name = 'Bereich A') THEN
RAISE EXCEPTION 'FEHLER 15b: Bereichsname muss im Verlauf erhalten bleiben';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF EXISTS (SELECT 1 FROM public.event_activity_log
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND area_id IS NULL AND area_name = 'Bereich A') THEN
RAISE EXCEPTION 'FEHLER 15c: Verlauf eines geloeschten Bereichs nur fuer Fuehrung/Verantwortlicher/Vertreter';
END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
IF EXISTS (SELECT 1 FROM public.event_activity_log
WHERE details::text LIKE '%+43 000 000000%' OR details::text LIKE '%+43 333%') THEN
RAISE EXCEPTION 'FEHLER 16: Telefonnummer darf nicht im Verlauf stehen';
END IF;
END $$;
DO $$ BEGIN
IF EXISTS (SELECT 1 FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'event_areas'
AND column_name IN ('notes','description','comment','text')) THEN
RAISE EXCEPTION 'FEHLER 17: event_areas hat ein Inhaltsfeld, das die SELECT-Regel verraten wuerde';
END IF;
END $$;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_areas SET responsible_id = '00000000-0000-4000-8000-000000000012'
WHERE id = '20000000-0000-4000-8000-000000000002';
RESET ROLE;
ALTER TABLE public.event_members DISABLE TRIGGER trg_event_member_cleanup_del;
ALTER TABLE public.event_members DISABLE TRIGGER trg_event_member_cleanup_upd;
ALTER TABLE public.event_members DISABLE TRIGGER trg_event_member_delete_guard;
DELETE FROM public.event_members
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000012';
ALTER TABLE public.event_members ENABLE TRIGGER trg_event_member_cleanup_del;
ALTER TABLE public.event_members ENABLE TRIGGER trg_event_member_cleanup_upd;
ALTER TABLE public.event_members ENABLE TRIGGER trg_event_member_delete_guard;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_areas SET deputy_id = '00000000-0000-4000-8000-000000000003'
WHERE id = '20000000-0000-4000-8000-000000000002';
DO $$ BEGIN
IF EXISTS (SELECT 1 FROM public.event_members
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000012') THEN
RAISE EXCEPTION 'FEHLER 18a: Aenderung der Stellvertretung darf entfernte Bereichsverantwortung nicht wieder freigeben';
END IF;
IF NOT EXISTS (SELECT 1 FROM public.event_members
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000003' AND status = 'freigegeben') THEN
RAISE EXCEPTION 'FEHLER 18b: neu eingetragene Stellvertretung muss freigegeben werden';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.events SET responsible_id = '00000000-0000-4000-8000-000000000012'
WHERE id = '10000000-0000-4000-8000-000000000001';
RESET ROLE;
ALTER TABLE public.event_members DISABLE TRIGGER trg_event_member_cleanup_del;
ALTER TABLE public.event_members DISABLE TRIGGER trg_event_member_cleanup_upd;
ALTER TABLE public.event_members DISABLE TRIGGER trg_event_member_delete_guard;
DELETE FROM public.event_members
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000012';
ALTER TABLE public.event_members ENABLE TRIGGER trg_event_member_cleanup_del;
ALTER TABLE public.event_members ENABLE TRIGGER trg_event_member_cleanup_upd;
ALTER TABLE public.event_members ENABLE TRIGGER trg_event_member_delete_guard;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.events SET deputy_id = '00000000-0000-4000-8000-000000000002'
WHERE id = '10000000-0000-4000-8000-000000000001';
DO $$ BEGIN
IF EXISTS (SELECT 1 FROM public.event_members
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000012') THEN
RAISE EXCEPTION 'FEHLER 18c: Aenderung der Stellvertretung darf entfernte Veranstaltungsverantwortung nicht wieder freigeben';
END IF;
IF NOT EXISTS (SELECT 1 FROM public.event_members
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000002' AND status = 'freigegeben') THEN
RAISE EXCEPTION 'FEHLER 18d: neu eingetragene Stellvertretung muss freigegeben werden';
END IF;
END $$;
UPDATE public.events SET responsible_id = '00000000-0000-4000-8000-000000000004',
deputy_id = '00000000-0000-4000-8000-000000000005'
WHERE id = '10000000-0000-4000-8000-000000000001';
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_areas (id, event_id, name, responsible_id, deputy_id, confidential, sort_order)
VALUES ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Bereich C',
'00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000010', false, 3);
INSERT INTO public.event_tasks (id, event_id, area_id, title, assignee_id, status, created_by) VALUES
('30000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000003', 'C1 offen', '00000000-0000-4000-8000-000000000010', 'uebernommen',
'00000000-0000-4000-8000-000000000004'),
('30000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000003', 'C2 erledigt', '00000000-0000-4000-8000-000000000010', 'erledigt',
'00000000-0000-4000-8000-000000000004'),
('30000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000003', 'C3 Helfer offen', NULL, 'offen',
'00000000-0000-4000-8000-000000000004'),
('30000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000003', 'C4 Helfer erledigt', NULL, 'erledigt',
'00000000-0000-4000-8000-000000000004');
INSERT INTO public.event_task_helpers (event_id, task_id, user_id, created_by) VALUES
('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000013',
'00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000004'),
('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000014',
'00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000004');
INSERT INTO public.event_need_items (id, event_id, area_id, what, buyer_id, created_by)
VALUES ('50000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000003', 'Bedarf C', '00000000-0000-4000-8000-000000000010',
'00000000-0000-4000-8000-000000000004');
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003',
'00000000-0000-4000-8000-000000000010', 'angefragt');
INSERT INTO public.event_member_contacts (event_id, user_id, phone, consent_at)
VALUES ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000010', '+43 444', now());
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_members
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000010';
DO $$ BEGIN
IF (SELECT responsible_id FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000003') IS NOT NULL
OR (SELECT deputy_id FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000003') IS NOT NULL THEN
RAISE EXCEPTION 'FEHLER 19a: Bereichsverantwortung und Stellvertretung muessen geleert werden';
END IF;
IF (SELECT assignee_id FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000011') IS NOT NULL
OR (SELECT status FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000011') <> 'offen' THEN
RAISE EXCEPTION 'FEHLER 19b: nicht erledigte Aufgabe muss ohne Person und offen sein';
END IF;
IF (SELECT assignee_id FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000012')
IS DISTINCT FROM '00000000-0000-4000-8000-000000000010'
OR (SELECT status FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000012') <> 'erledigt' THEN
RAISE EXCEPTION 'FEHLER 19c: erledigte Aufgabe muss die Person behalten';
END IF;
IF EXISTS (SELECT 1 FROM public.event_task_helpers WHERE task_id = '30000000-0000-4000-8000-000000000013') THEN
RAISE EXCEPTION 'FEHLER 19d: Helfereintrag bei nicht erledigter Aufgabe muss geloescht werden';
END IF;
IF NOT EXISTS (SELECT 1 FROM public.event_task_helpers WHERE task_id = '30000000-0000-4000-8000-000000000014') THEN
RAISE EXCEPTION 'FEHLER 19e: Helfereintrag bei erledigter Aufgabe muss bleiben';
END IF;
IF (SELECT buyer_id FROM public.event_need_items WHERE id = '50000000-0000-4000-8000-000000000011') IS NOT NULL THEN
RAISE EXCEPTION 'FEHLER 19f: offener Bedarfseintrag muss ohne Besorger sein';
END IF;
IF EXISTS (SELECT 1 FROM public.event_member_contacts WHERE user_id = '00000000-0000-4000-8000-000000000010')
OR EXISTS (SELECT 1 FROM public.event_area_members WHERE user_id = '00000000-0000-4000-8000-000000000010') THEN
RAISE EXCEPTION 'FEHLER 19g: Kontakt und Bereichsmitgliedschaft muessen geloescht werden';
END IF;
END $$;
INSERT INTO public.event_tasks (id, event_id, area_id, title, assignee_id, status, created_by)
VALUES ('30000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000003', 'C5 Ablehnung', '00000000-0000-4000-8000-000000000009', 'offen',
'00000000-0000-4000-8000-000000000004');
UPDATE public.event_members SET status = 'abgelehnt'
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000009';
DO $$ BEGIN
IF (SELECT assignee_id FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000015') IS NOT NULL
OR (SELECT status FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000015') <> 'offen' THEN
RAISE EXCEPTION 'FEHLER 19h: Ablehnen muss die Aufgabe freigeben';
END IF;
END $$;
DO $$ BEGIN
BEGIN
DELETE FROM public.event_members
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000004';
RAISE EXCEPTION 'FEHLER 19i: Verantwortlicher darf nicht entfernbar sein';
EXCEPTION WHEN raise_exception THEN
IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
END;
BEGIN
UPDATE public.event_members SET status = 'abgelehnt'
WHERE event_id = '10000000-0000-4000-8000-000000000001'
AND user_id = '00000000-0000-4000-8000-000000000005';
RAISE EXCEPTION 'FEHLER 19j: Vertreter darf nicht abgelehnt werden';
EXCEPTION WHEN raise_exception THEN
IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
END;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_areas (id, event_id, name, confidential, sort_order) VALUES
('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'Bereich D', false, 4),
('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', 'Bereich E', true, 5);
INSERT INTO public.event_tasks (id, event_id, area_id, title, created_by) VALUES
('30000000-0000-4000-8000-000000000021', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000004', 'D1', '00000000-0000-4000-8000-000000000004'),
('30000000-0000-4000-8000-000000000022', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000005', 'E1', '00000000-0000-4000-8000-000000000004');
RESET ROLE;
CREATE FUNCTION pg_temp.stats_ok(p_msg text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_bad int;
BEGIN
SELECT count(*) INTO v_bad
FROM public.event_areas a
LEFT JOIN public.event_area_stats s ON s.area_id = a.id
WHERE s.area_id IS NULL
OR s.task_count <> (SELECT count(*) FROM public.event_tasks t
WHERE t.area_id = a.id AND t.parent_task_id IS NULL)
OR s.done_count <> (SELECT count(*) FROM public.event_tasks t
WHERE t.area_id = a.id AND t.parent_task_id IS NULL AND t.status = 'erledigt')
OR s.needs_help <> EXISTS (SELECT 1 FROM public.event_tasks t
WHERE t.area_id = a.id AND t.status <> 'erledigt' AND t.assignee_id IS NULL);
IF v_bad > 0 THEN
RAISE EXCEPTION '%: Statistik weicht bei % Bereichen von der direkten Zaehlung ab', p_msg, v_bad;
END IF;
END $$;
SELECT pg_temp.stats_ok('FEHLER 20a: nach dem Anlegen');
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
IF EXISTS (SELECT 1 FROM public.event_area_stats
WHERE area_id = '20000000-0000-4000-8000-000000000005') THEN
RAISE EXCEPTION 'FEHLER 20b: Mitglied ohne Zugriff darf die Zahlen eines vertraulichen Bereichs nicht lesen';
END IF;
IF NOT EXISTS (SELECT 1 FROM public.event_area_stats
WHERE area_id = '20000000-0000-4000-8000-000000000004') THEN
RAISE EXCEPTION 'FEHLER 20c: Mitglied muss die Zahlen eines nicht vertraulichen Bereichs sehen';
END IF;
BEGIN
INSERT INTO public.event_area_stats (area_id, event_id, task_count, done_count, needs_help)
VALUES ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 99, 99, true);
RAISE EXCEPTION 'FEHLER 20d: Mitglied darf event_area_stats nicht schreiben';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END;
BEGIN
UPDATE public.event_area_stats SET task_count = 99
WHERE area_id = '20000000-0000-4000-8000-000000000004';
RAISE EXCEPTION 'FEHLER 20e: Mitglied darf event_area_stats nicht aendern';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END;
IF (SELECT task_count FROM public.event_area_stats
WHERE area_id = '20000000-0000-4000-8000-000000000004') <> 1 THEN
RAISE EXCEPTION 'FEHLER 20e: Mitglied darf event_area_stats nicht aendern';
END IF;
BEGIN
DELETE FROM public.event_area_stats
WHERE area_id = '20000000-0000-4000-8000-000000000004';
RAISE EXCEPTION 'FEHLER 20f: Mitglied darf event_area_stats nicht loeschen';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END;
IF NOT EXISTS (SELECT 1 FROM public.event_area_stats
WHERE area_id = '20000000-0000-4000-8000-000000000004') THEN
RAISE EXCEPTION 'FEHLER 20f: Mitglied darf event_area_stats nicht loeschen';
END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_tasks SET status = 'erledigt'
WHERE id = '30000000-0000-4000-8000-000000000021';
RESET ROLE;
SELECT pg_temp.stats_ok('FEHLER 20g: nach dem Erledigen');
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_tasks (id, event_id, area_id, parent_task_id, title, created_by)
VALUES ('30000000-0000-4000-8000-000000000023', '10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000021', 'D1a',
'00000000-0000-4000-8000-000000000004');
UPDATE public.event_tasks SET area_id = '20000000-0000-4000-8000-000000000005'
WHERE id = '30000000-0000-4000-8000-000000000021';
RESET ROLE;
SELECT pg_temp.stats_ok('FEHLER 20h: nach dem Verschieben mit Unteraufgabe');
DO $$ BEGIN
IF (SELECT task_count FROM public.event_area_stats
WHERE area_id = '20000000-0000-4000-8000-000000000004') <> 0
OR (SELECT task_count FROM public.event_area_stats
WHERE area_id = '20000000-0000-4000-8000-000000000005') <> 2 THEN
RAISE EXCEPTION 'FEHLER 20i: Zahlen nach dem Verschieben falsch (D=0, E=2 erwartet)';
END IF;
END $$;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000021';
RESET ROLE;
SELECT pg_temp.stats_ok('FEHLER 20j: nach dem Loeschen einer Aufgabe');
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000005';
RESET ROLE;
SELECT pg_temp.stats_ok('FEHLER 20k: nach dem Loeschen eines Bereichs');
DO $$ BEGIN
IF EXISTS (SELECT 1 FROM public.event_area_stats
WHERE area_id = '20000000-0000-4000-8000-000000000005') THEN
RAISE EXCEPTION 'FEHLER 20l: Statistikzeile eines geloeschten Bereichs muss verschwinden';
END IF;
END $$;
ROLLBACK;
