-- =====================================================================
-- Veranstaltungen – TEIL B: RÜCKNAHME (ENTWURF, NICHT AUSGEFÜHRT)
-- Stellt den Stand nach Teil 1 wieder her.
-- =====================================================================
BEGIN;

-- 1) Trigger entfernen / alten Trigger wiederherstellen
DROP TRIGGER IF EXISTS trg_event_area_stats_tasks ON public.event_tasks;
DROP TRIGGER IF EXISTS trg_event_area_stats_areas ON public.event_areas;
DROP TRIGGER IF EXISTS trg_event_member_delete_guard ON public.event_members;
DROP TRIGGER IF EXISTS trg_event_member_cleanup_del ON public.event_members;
DROP TRIGGER IF EXISTS trg_event_member_cleanup_upd ON public.event_members;
DROP TRIGGER IF EXISTS trg_event_member_contact_guard ON public.event_member_contacts;
DROP TRIGGER IF EXISTS trg_event_area_member_guard ON public.event_area_members;
DROP TRIGGER IF EXISTS trg_event_area_guard ON public.event_areas;
DROP TRIGGER IF EXISTS trg_event_member_contacts_updated_at ON public.event_member_contacts;
DROP TRIGGER IF EXISTS trg_event_auto_members_area ON public.event_areas;
CREATE TRIGGER trg_event_auto_members_area
  AFTER INSERT OR UPDATE OF responsible_id ON public.event_areas
  FOR EACH ROW EXECUTE FUNCTION public.event_auto_members();

-- 2) Regeln auf den alten Stand
DROP POLICY IF EXISTS event_tasks_select ON public.event_tasks;
CREATE POLICY event_tasks_select ON public.event_tasks
  FOR SELECT TO authenticated USING (public.event_darf_sehen(event_id));

DROP POLICY IF EXISTS event_task_helpers_select ON public.event_task_helpers;
CREATE POLICY event_task_helpers_select ON public.event_task_helpers
  FOR SELECT TO authenticated USING (public.event_darf_sehen(event_id));

DROP POLICY IF EXISTS event_photos_select ON public.event_photos;
CREATE POLICY event_photos_select ON public.event_photos
  FOR SELECT TO authenticated USING (public.event_darf_sehen(event_id));

DROP POLICY IF EXISTS event_photos_insert ON public.event_photos;
CREATE POLICY event_photos_insert ON public.event_photos FOR INSERT TO authenticated WITH CHECK (
  public.event_modul_sichtbar() AND public.event_offen(event_id) AND uploaded_by = (SELECT auth.uid())
  AND (public.event_darf_verwalten(event_id)
    OR public.event_ist_teilnehmer(event_id, (SELECT auth.uid()))));

DROP POLICY IF EXISTS event_photos_delete ON public.event_photos;
CREATE POLICY event_photos_delete ON public.event_photos FOR DELETE TO authenticated USING (
  public.event_modul_sichtbar() AND public.event_offen(event_id)
  AND (uploaded_by = (SELECT auth.uid()) OR public.event_darf_verwalten(event_id)));

DROP POLICY IF EXISTS event_activity_log_select ON public.event_activity_log;
CREATE POLICY event_activity_log_select ON public.event_activity_log
  FOR SELECT TO authenticated USING (public.event_darf_sehen(event_id));

DROP POLICY IF EXISTS event_areas_update ON public.event_areas;
CREATE POLICY event_areas_update ON public.event_areas FOR UPDATE TO authenticated
  USING (public.event_darf_bearbeiten(event_id)) WITH CHECK (public.event_darf_bearbeiten(event_id));

DROP POLICY IF EXISTS event_photos_read ON storage.objects;
CREATE POLICY event_photos_read ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'event-photos' AND public.event_pfad_id(name) IS NOT NULL
  AND public.event_darf_sehen(public.event_pfad_id(name)));

DROP POLICY IF EXISTS event_photos_upload ON storage.objects;
CREATE POLICY event_photos_upload ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'event-photos' AND public.event_modul_sichtbar()
  AND public.event_offen(public.event_pfad_id(name))
  AND (public.event_darf_verwalten(public.event_pfad_id(name))
    OR public.event_ist_teilnehmer(public.event_pfad_id(name), (SELECT auth.uid()))));

DROP POLICY IF EXISTS event_photos_remove ON storage.objects;
CREATE POLICY event_photos_remove ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'event-photos' AND public.event_modul_sichtbar()
  AND public.event_offen(public.event_pfad_id(name))
  AND (owner_id::text = (SELECT auth.uid())::text OR public.event_darf_verwalten(public.event_pfad_id(name))));

-- 3) Alte Funktionen wiederherstellen
CREATE OR REPLACE FUNCTION public.event_darf_bereich(p_event uuid, p_area uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT public.event_modul_sichtbar() AND public.event_offen(p_event)
    AND (public.event_darf_verwalten(p_event)
      OR EXISTS (SELECT 1 FROM public.event_areas a
        WHERE a.id = p_area AND a.event_id = p_event AND a.responsible_id = (SELECT auth.uid())));
$$;

CREATE OR REPLACE FUNCTION public.event_auto_members() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE v_event uuid; v_ids uuid[];
BEGIN
  IF TG_TABLE_NAME = 'events' THEN
    v_event := NEW.id; v_ids := ARRAY[NEW.responsible_id, NEW.deputy_id];
  ELSE
    v_event := NEW.event_id; v_ids := ARRAY[NEW.responsible_id];
  END IF;
  INSERT INTO public.event_members (event_id, user_id, status, invited_by, decided_by, decided_at)
  SELECT DISTINCT v_event, x, 'freigegeben', (SELECT auth.uid()), (SELECT auth.uid()), now()
  FROM unnest(v_ids) AS x WHERE x IS NOT NULL
  ON CONFLICT (event_id, user_id) DO UPDATE
    SET status = 'freigegeben', decided_by = EXCLUDED.decided_by, decided_at = now()
    WHERE event_members.status <> 'freigegeben';
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.event_task_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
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

CREATE OR REPLACE FUNCTION public.event_log() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE
  v_actor uuid := (SELECT auth.uid());
  r jsonb; o jsonb := '{}'::jsonb;
  v_event uuid; v_as text; v_action text;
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
    (event_id, actor_id, acting_as, action, entity_type, entity_id, details)
  VALUES (v_event, v_actor, v_as, v_action, TG_TABLE_NAME, (r->>'id')::uuid,
    jsonb_strip_nulls(jsonb_build_object(
      'bezeichnung', COALESCE(r->>'title', r->>'what', r->>'name'),
      'status', r->>'status',
      'person', COALESCE(r->>'assignee_id', r->>'buyer_id', r->>'user_id', r->>'responsible_id'))));
  RETURN NULL;
END;
$$;

-- 4) Neue Funktionen entfernen
DROP FUNCTION IF EXISTS public.event_fortschritt(uuid);
DROP FUNCTION IF EXISTS public.event_bereich_uebersicht(uuid);
DROP FUNCTION IF EXISTS public.event_darf_aufgabe_sehen(uuid);
DROP FUNCTION IF EXISTS public.event_darf_bereich_sehen(uuid, uuid);
DROP FUNCTION IF EXISTS public.event_ist_bereichsleitung(uuid, uuid);
DROP FUNCTION IF EXISTS public.event_pfad_task_id(text);
DROP FUNCTION IF EXISTS public.event_area_member_guard();
DROP FUNCTION IF EXISTS public.event_area_guard();
DROP FUNCTION IF EXISTS public.event_member_contact_guard();
DROP FUNCTION IF EXISTS public.event_member_cleanup();
DROP FUNCTION IF EXISTS public.event_member_delete_guard();
DROP FUNCTION IF EXISTS public.event_area_stats_sync();
DROP FUNCTION IF EXISTS public.event_bereich_vertraulich(uuid);

-- 5) Neue Tabellen entfernen
DROP TABLE IF EXISTS public.event_area_stats;
DROP TABLE IF EXISTS public.event_area_members;
DROP TABLE IF EXISTS public.event_member_contacts;

-- 6) Neue Spalten entfernen
DROP INDEX IF EXISTS public.idx_event_activity_log_area;
ALTER TABLE public.event_activity_log DROP COLUMN IF EXISTS area_name;
ALTER TABLE public.event_activity_log DROP COLUMN IF EXISTS area_id;
ALTER TABLE public.event_template_areas DROP COLUMN IF EXISTS confidential;
ALTER TABLE public.event_areas
  DROP COLUMN IF EXISTS deputy_id,
  DROP COLUMN IF EXISTS confidential,
  DROP COLUMN IF EXISTS show_on_posting;

COMMIT;
