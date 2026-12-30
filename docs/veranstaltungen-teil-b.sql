-- =====================================================================
-- Veranstaltungen – TEIL B (ENTWURF, NICHT AUSGEFÜHRT)
-- Sichtbarkeit nach Bereichen, Bereichs-Stellvertretung, vertrauliche
-- Bereiche, Bereichsmitglieder, Telefonkontakte, Verlauf mit Bereichsbezug.
-- Betrifft ausschließlich die event_-Tabellen, ihre Regeln/Funktionen und
-- die Regeln des Speichers event-photos.
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- 1) NEUE FELDER
-- ---------------------------------------------------------------------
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

-- ---------------------------------------------------------------------
-- 2) NEUE TABELLEN
-- ---------------------------------------------------------------------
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

-- Zahlen je Bereich (nur Zahlen, keine Inhalte). Wird ausschliesslich von
-- Triggern geschrieben; fuer clients nur lesbar.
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

-- Bestehende Bereiche einmalig befuellen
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

-- ---------------------------------------------------------------------
-- 3) PRÜF- UND HILFSFUNKTIONEN (SECURITY DEFINER, fester search_path)
-- ---------------------------------------------------------------------

-- Bereichsleitung = Verantwortlicher oder Stellvertretung des Bereichs.
-- Verlangt immer auch event_darf_sehen: entfernte Personen verlieren alles.
CREATE FUNCTION public.event_ist_bereichsleitung(p_event uuid, p_area uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT public.event_darf_sehen(p_event)
    AND EXISTS (SELECT 1 FROM public.event_areas a
      WHERE a.id = p_area AND a.event_id = p_event
        AND (a.responsible_id = (SELECT auth.uid()) OR a.deputy_id = (SELECT auth.uid())));
$$;

-- Darf ich den Bereich inhaltlich sehen (Aufgaben, Notizen, Fotos, Verlauf)?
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

-- Darf ich diese Aufgabe sehen (nur für Pfad-Prüfungen, nicht in SELECT-Regeln)
CREATE FUNCTION public.event_darf_aufgabe_sehen(p_task uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.event_tasks t
    WHERE t.id = p_task
      AND public.event_darf_sehen(t.event_id)
      AND (public.event_darf_bereich_sehen(t.event_id, t.area_id)
        OR (t.area_id IS NULL
          AND (public.event_ist_fuehrung() OR public.event_darf_verwalten(t.event_id)))));
$$;

-- Ist der Bereich vertraulich? (fehlender Bereich gilt als vertraulich)
CREATE FUNCTION public.event_bereich_vertraulich(p_area uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT COALESCE((SELECT a.confidential FROM public.event_areas a WHERE a.id = p_area), true);
$$;

-- Übersicht: genau die Eckdaten, die ein Beteiligter sehen darf.
-- Läuft als Aufrufer (SECURITY INVOKER): die Zahlen kommen aus
-- event_area_stats, das seine eigene Regel hat (vertrauliche Bereiche
-- liefern ohne Zugriff keine Zeile und damit NULL).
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

-- Fortschritt für die Übersichtsliste und den Ring: Summe über die
-- Bereiche, die ich sehen darf (vertrauliche zählen nicht mit)
CREATE FUNCTION public.event_fortschritt(p_event uuid)
RETURNS TABLE (task_count integer, done_count integer)
LANGUAGE sql STABLE SET search_path TO '' AS $$
  SELECT COALESCE(sum(u.task_count), 0)::int, COALESCE(sum(u.done_count), 0)::int
  FROM public.event_bereich_uebersicht(p_event) u;
$$;

-- Pfad-Helfer für Fotos: {event_id}/{task_id}/{uuid}.{ext}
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

-- ---------------------------------------------------------------------
-- 4) BESTEHENDE FUNKTIONEN ANPASSEN
-- ---------------------------------------------------------------------

-- Schreibrecht im Bereich: Verwaltung oder Bereichsleitung (nur bei offener
-- Veranstaltung und nur für Personen, die die Veranstaltung noch sehen)
CREATE OR REPLACE FUNCTION public.event_darf_bereich(p_event uuid, p_area uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT public.event_modul_sichtbar() AND public.event_offen(p_event)
    AND (public.event_darf_verwalten(p_event)
      OR public.event_ist_bereichsleitung(p_event, p_area));
$$;

-- Bereich geloescht (ON DELETE SET NULL): Aufgaben bleiben erhalten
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

-- Verantwortung und Stellvertretung werden automatisch freigegebenes Mitglied.
-- Bei UPDATE nur die Person, deren Feld sich in genau dieser Aenderung geaendert
-- hat (sonst wuerde eine frueher entfernte Person wieder freigegeben).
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

-- Verlauf: Bereichsbezug und Bereichsname mitführen
-- (Telefonnummern werden nie protokolliert)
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

  -- Bereichsbezug bestimmen
  IF TG_TABLE_NAME = 'event_areas' THEN
    v_area_name := r->>'name';
    -- beim Loeschen kein Bezug mehr (Fremdschluessel), Name bleibt als Text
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

-- Bereichsmitglied: Bezug und Person sind unveränderlich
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

-- Bereich: nur Verwaltung darf Verantwortung, Vertraulichkeit und Aushang
-- ändern; Bereichsleitung darf nur bereits freigegebene Personen als
-- Stellvertretung eintragen.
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

-- Kontakt: Veranstaltung und Person unveränderlich, Zustimmung setzt der Server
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

-- Person verlässt die Veranstaltung (entfernt oder abgelehnt):
-- Kontakt, Bereichsmitgliedschaften, Stellvertretung und Bereichsverantwortung
-- aufräumen; nicht erledigte Aufgaben ohne Person und offen stellen, deren
-- Helfereinträge löschen, offene Bedarfseinträge ohne Besorger stellen.
-- Erledigte Aufgaben behalten die Person als Namen.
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

  -- Der Schalter gilt nur innerhalb dieser Funktion (nicht ueber die API
  -- setzbar) und laesst die Schutz-Trigger das Aufraeumen durchlassen.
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

-- Verantwortlicher und Vertreter der Veranstaltung bleiben, solange sie
-- eingetragen sind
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

-- Zahlen je Bereich neu berechnen (nicht hoch- oder runterzaehlen).
-- Laeuft nur ueber Trigger, nie ueber die API.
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

-- ---------------------------------------------------------------------
-- 5) TRIGGER
-- ---------------------------------------------------------------------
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

-- ---------------------------------------------------------------------
-- 6) REGELN (RLS)
--    SELECT-Regeln prüfen nur Zeilenspalten, keine Funktion auf die
--    eigene Zeilen-ID (sonst scheitert INSERT ... RETURNING).
-- ---------------------------------------------------------------------

-- Aufgaben: nur Bereiche, die ich sehen darf
DROP POLICY IF EXISTS event_tasks_select ON public.event_tasks;
CREATE POLICY event_tasks_select ON public.event_tasks
  FOR SELECT TO authenticated USING (
    public.event_darf_sehen(event_id)
    AND (public.event_darf_bereich_sehen(event_id, area_id)
      OR (area_id IS NULL
        AND (public.event_ist_fuehrung() OR public.event_darf_verwalten(event_id)))));

-- Helfer: nur zu Aufgaben, die ich sehen darf
DROP POLICY IF EXISTS event_task_helpers_select ON public.event_task_helpers;
CREATE POLICY event_task_helpers_select ON public.event_task_helpers
  FOR SELECT TO authenticated USING (
    public.event_darf_sehen(event_id)
    AND public.event_darf_aufgabe_sehen(task_id));

-- Fotos: nur zu Aufgaben, die ich sehen darf
DROP POLICY IF EXISTS event_photos_select ON public.event_photos;
CREATE POLICY event_photos_select ON public.event_photos
  FOR SELECT TO authenticated USING (
    public.event_darf_sehen(event_id)
    AND (public.event_darf_aufgabe_sehen(task_id)
      OR (task_id IS NULL
        AND (public.event_ist_fuehrung() OR public.event_darf_verwalten(event_id)))));

-- Fotos hochladen: nur zu Aufgaben, die ich sehen darf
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

-- Verlauf: Bereichsbezug entscheidet; ohne Bezug (auch gelöschter Bereich)
-- nur Führung, Verantwortlicher und Vertreter
DROP POLICY IF EXISTS event_activity_log_select ON public.event_activity_log;
CREATE POLICY event_activity_log_select ON public.event_activity_log
  FOR SELECT TO authenticated USING (
    public.event_darf_sehen(event_id)
    AND (public.event_darf_bereich_sehen(event_id, area_id)
      OR (area_id IS NULL
        AND (public.event_ist_fuehrung() OR public.event_darf_verwalten(event_id)))));

-- Bereiche: Schreiben darf die Verwaltung, die Bereichsleitung nur die
-- Stellvertretung (siehe Trigger event_area_guard)
DROP POLICY IF EXISTS event_areas_update ON public.event_areas;
CREATE POLICY event_areas_update ON public.event_areas FOR UPDATE TO authenticated
  USING (public.event_darf_bearbeiten(event_id)
    OR (public.event_offen(event_id) AND public.event_ist_bereichsleitung(event_id, id)))
  WITH CHECK (public.event_darf_bearbeiten(event_id)
    OR (public.event_offen(event_id) AND public.event_ist_bereichsleitung(event_id, id)));

-- Bereichsmitglieder: eigene Zeile oder wer den Bereich sehen darf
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

-- Bereichszahlen: lesbar fuer Beteiligte, vertrauliche Bereiche nur mit
-- Zugriff auf den Bereich. Keine Schreibregel (schreibt nur der Trigger).
CREATE POLICY event_area_stats_select ON public.event_area_stats
  FOR SELECT TO authenticated USING (
    public.event_darf_sehen(event_id)
    AND (NOT public.event_bereich_vertraulich(area_id)
      OR public.event_darf_bereich_sehen(event_id, area_id)));

-- Telefonkontakte: nur die Person selbst schreibt (bei offener Veranstaltung);
-- lesen nur mit Zustimmung, ohne Zustimmung nur die Person selbst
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

-- Speicher: Fotos nur lesbar und hochladbar, wenn die Aufgabe sichtbar ist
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

COMMIT;
