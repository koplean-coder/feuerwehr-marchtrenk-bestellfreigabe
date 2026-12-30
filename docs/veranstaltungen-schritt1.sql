BEGIN;
-- 1) TABELLEN
CREATE TABLE public.event_module_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  module_visible boolean NOT NULL DEFAULT false,
  notifications_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.event_module_settings (id) VALUES (true);

CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  kind text,
  description text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  location text NOT NULL,
  expected_visitors integer,
  responsible_id uuid NOT NULL REFERENCES public.profiles(id),
  deputy_id uuid REFERENCES public.profiles(id),
  status text NOT NULL DEFAULT 'planung' CHECK (status IN ('planung','abgeschlossen')),
  closed_at timestamptz,
  closed_by uuid REFERENCES public.profiles(id),
  template_source_id uuid,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_events_starts_at ON public.events(starts_at);
CREATE INDEX idx_events_status ON public.events(status);

CREATE TABLE public.event_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  status text NOT NULL DEFAULT 'eingeladen' CHECK (status IN ('eingeladen','freigegeben','abgelehnt')),
  invited_by uuid REFERENCES public.profiles(id),
  invited_at timestamptz NOT NULL DEFAULT now(),
  decided_by uuid REFERENCES public.profiles(id),
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);
CREATE INDEX idx_event_members_user ON public.event_members(user_id);

CREATE TABLE public.event_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL,
  responsible_id uuid REFERENCES public.profiles(id),
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid DEFAULT auth.uid() REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_event_areas_event ON public.event_areas(event_id);

CREATE TABLE public.event_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  area_id uuid REFERENCES public.event_areas(id) ON DELETE SET NULL,
  parent_task_id uuid REFERENCES public.event_tasks(id) ON DELETE CASCADE,
  title text NOT NULL,
  notes text,
  assignee_id uuid REFERENCES public.profiles(id),
  due_date date,
  days_before integer,
  due_date_clamped boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'offen' CHECK (status IN ('offen','uebernommen','abgelehnt','erledigt')),
  completed_at timestamptz,
  completed_by uuid REFERENCES public.profiles(id),
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid DEFAULT auth.uid() REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_event_tasks_event ON public.event_tasks(event_id);
CREATE INDEX idx_event_tasks_area ON public.event_tasks(area_id);
CREATE INDEX idx_event_tasks_parent ON public.event_tasks(parent_task_id);
CREATE INDEX idx_event_tasks_assignee ON public.event_tasks(assignee_id);
CREATE INDEX idx_event_tasks_due ON public.event_tasks(due_date);

CREATE TABLE public.event_task_helpers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES public.event_tasks(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  created_by uuid DEFAULT auth.uid() REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (task_id, user_id)
);

CREATE TABLE public.event_need_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  area_id uuid REFERENCES public.event_areas(id) ON DELETE SET NULL,
  what text NOT NULL,
  quantity numeric,
  unit text,
  source text CHECK (source IN ('kaufen','auf_lager','spende','kommission','leihe')),
  supplier text,
  storage_location text,
  buyer_id uuid REFERENCES public.profiles(id),
  due_date date,
  days_before integer,
  due_date_clamped boolean NOT NULL DEFAULT false,
  notes text,
  status text NOT NULL DEFAULT 'offen' CHECK (status IN ('offen','organisiert','vor_ort','zurueckgegeben')),
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid DEFAULT auth.uid() REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_need_return_only_loan CHECK (
    status <> 'zurueckgegeben' OR COALESCE(source,'') IN ('leihe','kommission'))
);
CREATE INDEX idx_event_need_items_event ON public.event_need_items(event_id);

CREATE TABLE public.event_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.event_tasks(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  uploaded_by uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_event_photos_event ON public.event_photos(event_id);

CREATE TABLE public.event_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id),
  acting_as text,
  action text NOT NULL,
  entity_type text,
  entity_id uuid,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_event_activity_log_event ON public.event_activity_log(event_id, created_at DESC);

CREATE TABLE public.event_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  is_system boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.event_template_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.event_templates(id) ON DELETE CASCADE,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);
CREATE TABLE public.event_template_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.event_templates(id) ON DELETE CASCADE,
  area_id uuid REFERENCES public.event_template_areas(id) ON DELETE CASCADE,
  title text NOT NULL,
  days_before integer NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0
);
CREATE TABLE public.event_template_need_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.event_templates(id) ON DELETE CASCADE,
  what text NOT NULL,
  quantity numeric,
  unit text,
  source text CHECK (source IN ('kaufen','auf_lager','spende','kommission','leihe')),
  notes text,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE public.event_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.event_tasks(id) ON DELETE CASCADE,
  need_item_id uuid REFERENCES public.event_need_items(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id),
  kind text NOT NULL CHECK (kind IN ('7d','1d','due','overdue','overdue_responsible')),
  channel text NOT NULL DEFAULT 'email' CHECK (channel IN ('email','portal')),
  scheduled_for timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'test' CHECK (status IN ('test','queued','sent','skipped')),
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
CREATE UNIQUE INDEX event_reminders_unique ON public.event_reminders (
  event_id,
  COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid),
  COALESCE(need_item_id, '00000000-0000-0000-0000-000000000000'::uuid),
  recipient_id, kind, channel, scheduled_for);

CREATE TABLE public.event_creator_grants (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  granted_by uuid REFERENCES public.profiles(id),
  granted_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.event_module_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_task_helpers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_need_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_template_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_template_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_template_need_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_creator_grants ENABLE ROW LEVEL SECURITY;

-- 2) HILFSFUNKTIONEN
CREATE FUNCTION public.event_ist_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid()) AND p.role::text = 'admin');
$$;
CREATE FUNCTION public.event_ist_admin_oder_kdt() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid()) AND p.role::text IN ('admin','kommandant'));
$$;
CREATE FUNCTION public.event_ist_fuehrung() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND (p.role::text IN ('admin','kommandant','kassier')
        OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
          WHERE lower(f) IN ('kassier','kassier_stv','kdt_stellvertreter','kommandant_stv',
            'kommandant_stellvertreter','kommandant_od_kommandant_stv'))));
$$;
CREATE FUNCTION public.event_modul_sichtbar() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT COALESCE((SELECT s.module_visible FROM public.event_module_settings s LIMIT 1), false)
    OR public.event_ist_admin();
$$;
CREATE FUNCTION public.event_ist_anleger() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT public.event_ist_admin_oder_kdt()
    OR EXISTS (SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
          WHERE lower(f) IN ('kommandomitglied','kdt_stellvertreter','kommandant_stv',
            'kommandant_stellvertreter','kommandant_od_kommandant_stv')))
    OR EXISTS (SELECT 1 FROM public.event_creator_grants g WHERE g.user_id = (SELECT auth.uid()));
$$;
CREATE FUNCTION public.event_offen(p_event uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.events e WHERE e.id = p_event AND e.status = 'planung');
$$;
CREATE FUNCTION public.event_ist_freigegeben(p_event uuid, p_user uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.event_members m
    WHERE m.event_id = p_event AND m.user_id = p_user AND m.status = 'freigegeben');
$$;
CREATE FUNCTION public.event_ist_teilnehmer(p_event uuid, p_user uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT public.event_ist_freigegeben(p_event, p_user)
    OR EXISTS (SELECT 1 FROM public.events e
      WHERE e.id = p_event AND (e.responsible_id = p_user OR e.deputy_id = p_user));
$$;
CREATE FUNCTION public.event_darf_verwalten(p_event uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.events e
    WHERE e.id = p_event
      AND (e.responsible_id = (SELECT auth.uid()) OR e.deputy_id = (SELECT auth.uid())
        OR public.event_ist_admin_oder_kdt()));
$$;
CREATE FUNCTION public.event_darf_sehen(p_event uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT public.event_modul_sichtbar()
    AND (public.event_ist_fuehrung() OR public.event_darf_verwalten(p_event)
      OR public.event_ist_freigegeben(p_event, (SELECT auth.uid())));
$$;
CREATE FUNCTION public.event_darf_bearbeiten(p_event uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT public.event_modul_sichtbar() AND public.event_offen(p_event)
    AND public.event_darf_verwalten(p_event);
$$;
CREATE FUNCTION public.event_darf_bereich(p_event uuid, p_area uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT public.event_modul_sichtbar() AND public.event_offen(p_event)
    AND (public.event_darf_verwalten(p_event)
      OR EXISTS (SELECT 1 FROM public.event_areas a
        WHERE a.id = p_area AND a.event_id = p_event AND a.responsible_id = (SELECT auth.uid())));
$$;
CREATE FUNCTION public.event_darf_aufgabe(p_task uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.event_tasks t
    WHERE t.id = p_task
      AND (public.event_darf_bereich(t.event_id, t.area_id)
        OR (public.event_modul_sichtbar() AND public.event_offen(t.event_id)
          AND (t.assignee_id = (SELECT auth.uid())
            OR EXISTS (SELECT 1 FROM public.event_task_helpers h
              WHERE h.task_id = t.id AND h.user_id = (SELECT auth.uid()))))));
$$;
REVOKE ALL ON FUNCTION
  public.event_ist_admin(), public.event_ist_admin_oder_kdt(), public.event_ist_fuehrung(),
  public.event_modul_sichtbar(), public.event_ist_anleger(), public.event_offen(uuid),
  public.event_ist_freigegeben(uuid, uuid), public.event_ist_teilnehmer(uuid, uuid),
  public.event_darf_verwalten(uuid), public.event_darf_sehen(uuid),
  public.event_darf_bearbeiten(uuid), public.event_darf_bereich(uuid, uuid),
  public.event_darf_aufgabe(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
  public.event_ist_admin(), public.event_ist_admin_oder_kdt(), public.event_ist_fuehrung(),
  public.event_modul_sichtbar(), public.event_ist_anleger(), public.event_offen(uuid),
  public.event_ist_freigegeben(uuid, uuid), public.event_ist_teilnehmer(uuid, uuid),
  public.event_darf_verwalten(uuid), public.event_darf_sehen(uuid),
  public.event_darf_bearbeiten(uuid), public.event_darf_bereich(uuid, uuid),
  public.event_darf_aufgabe(uuid) TO authenticated;

-- 3) ABSCHLIESSEN / WIEDEREROEFFNEN
CREATE FUNCTION public.event_abschliessen(p_event uuid) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path TO '' AS $$
BEGIN
  IF NOT public.event_darf_verwalten(p_event) OR NOT public.event_modul_sichtbar() THEN
    RAISE EXCEPTION 'Keine Berechtigung';
  END IF;
  IF NOT public.event_offen(p_event) THEN
    RAISE EXCEPTION 'Veranstaltung ist bereits abgeschlossen';
  END IF;
  PERFORM set_config('app.event_action', 'close', true);
  UPDATE public.events SET status = 'abgeschlossen', closed_at = now(), closed_by = (SELECT auth.uid())
    WHERE id = p_event;
  PERFORM set_config('app.event_action', '', true);
END;
$$;
CREATE FUNCTION public.event_wiedereroeffnen(p_event uuid) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path TO '' AS $$
BEGIN
  IF NOT public.event_darf_verwalten(p_event) OR NOT public.event_modul_sichtbar() THEN
    RAISE EXCEPTION 'Keine Berechtigung';
  END IF;
  IF public.event_offen(p_event) THEN
    RAISE EXCEPTION 'Veranstaltung ist nicht abgeschlossen';
  END IF;
  PERFORM set_config('app.event_action', 'reopen', true);
  UPDATE public.events SET status = 'planung', closed_at = NULL, closed_by = NULL
    WHERE id = p_event;
  PERFORM set_config('app.event_action', '', true);
END;
$$;
REVOKE ALL ON FUNCTION public.event_abschliessen(uuid), public.event_wiedereroeffnen(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.event_abschliessen(uuid), public.event_wiedereroeffnen(uuid) TO authenticated;

-- 4) TRIGGER-FUNKTIONEN
CREATE FUNCTION public.event_status_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE v_flag text := COALESCE(current_setting('app.event_action', true), '');
BEGIN
  IF OLD.status = 'abgeschlossen' AND v_flag <> 'reopen' THEN
    RAISE EXCEPTION 'Veranstaltung ist abgeschlossen und nur lesbar';
  END IF;
  IF (NEW.status IS DISTINCT FROM OLD.status
      OR NEW.closed_at IS DISTINCT FROM OLD.closed_at
      OR NEW.closed_by IS DISTINCT FROM OLD.closed_by)
     AND v_flag NOT IN ('close','reopen') THEN
    RAISE EXCEPTION 'Abschluss nur ueber die Funktionen aenderbar';
  END IF;
  IF NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'Ersteller nicht aenderbar';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.event_auto_members() RETURNS trigger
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

CREATE FUNCTION public.event_ref_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE n jsonb := to_jsonb(NEW); v_event uuid := NEW.event_id;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF v_event IS DISTINCT FROM OLD.event_id
       OR n->>'created_by' IS DISTINCT FROM to_jsonb(OLD)->>'created_by' THEN
      RAISE EXCEPTION 'Veranstaltung und Ersteller nicht aenderbar';
    END IF;
  END IF;
  IF n->>'area_id' IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.event_areas a
      WHERE a.id = (n->>'area_id')::uuid AND a.event_id = v_event) THEN
    RAISE EXCEPTION 'Bereich gehoert nicht zur Veranstaltung';
  END IF;
  IF n->>'task_id' IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.event_tasks t
      WHERE t.id = (n->>'task_id')::uuid AND t.event_id = v_event) THEN
    RAISE EXCEPTION 'Aufgabe gehoert nicht zur Veranstaltung';
  END IF;
  IF n->>'need_item_id' IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.event_need_items i
      WHERE i.id = (n->>'need_item_id')::uuid AND i.event_id = v_event) THEN
    RAISE EXCEPTION 'Bedarf gehoert nicht zur Veranstaltung';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.event_task_hierarchy_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE p public.event_tasks%ROWTYPE;
BEGIN
  IF NEW.parent_task_id IS NULL THEN RETURN NEW; END IF;
  -- Bereich wurde geloescht (ON DELETE SET NULL): Unteraufgabe nicht zuruecksetzen
  IF TG_OP = 'UPDATE' THEN
    IF NEW.area_id IS NULL AND OLD.area_id IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.event_areas a WHERE a.id = OLD.area_id) THEN
      RETURN NEW;
    END IF;
  END IF;
  SELECT * INTO p FROM public.event_tasks WHERE id = NEW.parent_task_id;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Elternaufgabe nicht gefunden'; END IF;
  IF p.parent_task_id IS NOT NULL OR p.id = NEW.id THEN
    RAISE EXCEPTION 'Nur eine Ebene Unteraufgaben erlaubt';
  END IF;
  IF p.event_id <> NEW.event_id THEN
    RAISE EXCEPTION 'Elternaufgabe gehoert zu anderer Veranstaltung';
  END IF;
  IF EXISTS (SELECT 1 FROM public.event_tasks c WHERE c.parent_task_id = NEW.id) THEN
    RAISE EXCEPTION 'Aufgabe mit Unteraufgaben kann nicht Unteraufgabe werden';
  END IF;
  IF NEW.area_id IS NULL THEN NEW.area_id := p.area_id; END IF;
  IF NEW.area_id IS DISTINCT FROM p.area_id THEN
    RAISE EXCEPTION 'Bereich muss zur Elternaufgabe passen';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.event_task_guard() RETURNS trigger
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

CREATE FUNCTION public.event_task_area_cascade() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  IF NEW.area_id IS DISTINCT FROM OLD.area_id THEN
    UPDATE public.event_tasks SET area_id = NEW.area_id
      WHERE parent_task_id = NEW.id AND area_id IS DISTINCT FROM NEW.area_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE FUNCTION public.event_need_guard() RETURNS trigger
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

CREATE FUNCTION public.event_log() RETURNS trigger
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
REVOKE ALL ON FUNCTION public.event_status_guard(), public.event_auto_members(), public.event_ref_guard(),
  public.event_task_hierarchy_guard(), public.event_task_guard(), public.event_task_area_cascade(),
  public.event_need_guard(), public.event_log() FROM PUBLIC, anon, authenticated;

-- 5) TRIGGER
CREATE TRIGGER trg_event_status_guard BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.event_status_guard();
CREATE TRIGGER trg_event_auto_members AFTER INSERT OR UPDATE OF responsible_id, deputy_id ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.event_auto_members();
CREATE TRIGGER trg_event_auto_members_area AFTER INSERT OR UPDATE OF responsible_id ON public.event_areas
  FOR EACH ROW EXECUTE FUNCTION public.event_auto_members();
CREATE TRIGGER trg_event_ref_areas BEFORE INSERT OR UPDATE ON public.event_areas
  FOR EACH ROW EXECUTE FUNCTION public.event_ref_guard();
CREATE TRIGGER trg_event_ref_members BEFORE INSERT OR UPDATE ON public.event_members
  FOR EACH ROW EXECUTE FUNCTION public.event_ref_guard();
CREATE TRIGGER trg_event_ref_tasks BEFORE INSERT OR UPDATE ON public.event_tasks
  FOR EACH ROW EXECUTE FUNCTION public.event_ref_guard();
CREATE TRIGGER trg_event_ref_helpers BEFORE INSERT OR UPDATE ON public.event_task_helpers
  FOR EACH ROW EXECUTE FUNCTION public.event_ref_guard();
CREATE TRIGGER trg_event_ref_needs BEFORE INSERT OR UPDATE ON public.event_need_items
  FOR EACH ROW EXECUTE FUNCTION public.event_ref_guard();
CREATE TRIGGER trg_event_ref_photos BEFORE INSERT OR UPDATE ON public.event_photos
  FOR EACH ROW EXECUTE FUNCTION public.event_ref_guard();
CREATE TRIGGER trg_event_ref_reminders BEFORE INSERT OR UPDATE ON public.event_reminders
  FOR EACH ROW EXECUTE FUNCTION public.event_ref_guard();
CREATE TRIGGER trg_event_task_guard BEFORE UPDATE ON public.event_tasks
  FOR EACH ROW EXECUTE FUNCTION public.event_task_guard();
CREATE TRIGGER trg_event_task_hierarchy BEFORE INSERT OR UPDATE ON public.event_tasks
  FOR EACH ROW EXECUTE FUNCTION public.event_task_hierarchy_guard();
CREATE TRIGGER trg_event_task_area_cascade AFTER UPDATE OF area_id ON public.event_tasks
  FOR EACH ROW EXECUTE FUNCTION public.event_task_area_cascade();
CREATE TRIGGER trg_event_need_guard BEFORE UPDATE ON public.event_need_items
  FOR EACH ROW EXECUTE FUNCTION public.event_need_guard();
CREATE TRIGGER trg_event_log_events AFTER INSERT OR UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.event_log();
CREATE TRIGGER trg_event_log_members AFTER INSERT OR UPDATE OR DELETE ON public.event_members
  FOR EACH ROW EXECUTE FUNCTION public.event_log();
CREATE TRIGGER trg_event_log_areas AFTER INSERT OR UPDATE OR DELETE ON public.event_areas
  FOR EACH ROW EXECUTE FUNCTION public.event_log();
CREATE TRIGGER trg_event_log_tasks AFTER INSERT OR UPDATE OR DELETE ON public.event_tasks
  FOR EACH ROW EXECUTE FUNCTION public.event_log();
CREATE TRIGGER trg_event_log_needs AFTER INSERT OR UPDATE OR DELETE ON public.event_need_items
  FOR EACH ROW EXECUTE FUNCTION public.event_log();
CREATE TRIGGER trg_event_log_photos AFTER INSERT OR DELETE ON public.event_photos
  FOR EACH ROW EXECUTE FUNCTION public.event_log();
CREATE TRIGGER trg_events_updated_at BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_event_areas_updated_at BEFORE UPDATE ON public.event_areas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_event_tasks_updated_at BEFORE UPDATE ON public.event_tasks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_event_need_items_updated_at BEFORE UPDATE ON public.event_need_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_event_templates_updated_at BEFORE UPDATE ON public.event_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 6) REGELN
CREATE POLICY event_module_settings_select ON public.event_module_settings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY event_module_settings_update ON public.event_module_settings
  FOR UPDATE TO authenticated USING (public.event_ist_admin()) WITH CHECK (public.event_ist_admin());

CREATE POLICY events_select ON public.events FOR SELECT TO authenticated USING (
  public.event_modul_sichtbar() AND (public.event_ist_fuehrung()
    OR responsible_id = (SELECT auth.uid()) OR deputy_id = (SELECT auth.uid())
    OR public.event_ist_freigegeben(id, (SELECT auth.uid()))));
CREATE POLICY events_insert ON public.events FOR INSERT TO authenticated WITH CHECK (
  public.event_modul_sichtbar() AND public.event_ist_anleger()
  AND created_by = (SELECT auth.uid()) AND responsible_id = (SELECT auth.uid())
  AND status = 'planung' AND closed_at IS NULL AND closed_by IS NULL);
CREATE POLICY events_update ON public.events FOR UPDATE TO authenticated
  USING (public.event_modul_sichtbar() AND public.event_darf_verwalten(id))
  WITH CHECK (public.event_modul_sichtbar() AND public.event_darf_verwalten(id));

CREATE POLICY event_members_select ON public.event_members
  FOR SELECT TO authenticated USING (public.event_darf_sehen(event_id));
CREATE POLICY event_members_insert ON public.event_members FOR INSERT TO authenticated WITH CHECK (
  public.event_offen(event_id) AND invited_by = (SELECT auth.uid())
  AND public.event_modul_sichtbar()
  AND ((status = 'eingeladen' AND public.event_ist_teilnehmer(event_id, (SELECT auth.uid())))
    OR (status IN ('eingeladen','freigegeben') AND public.event_darf_verwalten(event_id))));
CREATE POLICY event_members_update ON public.event_members FOR UPDATE TO authenticated
  USING (public.event_darf_bearbeiten(event_id)) WITH CHECK (public.event_darf_bearbeiten(event_id));
CREATE POLICY event_members_delete ON public.event_members
  FOR DELETE TO authenticated USING (public.event_darf_bearbeiten(event_id));

CREATE POLICY event_areas_select ON public.event_areas
  FOR SELECT TO authenticated USING (public.event_darf_sehen(event_id));
CREATE POLICY event_areas_insert ON public.event_areas
  FOR INSERT TO authenticated WITH CHECK (public.event_darf_bearbeiten(event_id));
CREATE POLICY event_areas_update ON public.event_areas FOR UPDATE TO authenticated
  USING (public.event_darf_bearbeiten(event_id)) WITH CHECK (public.event_darf_bearbeiten(event_id));
CREATE POLICY event_areas_delete ON public.event_areas
  FOR DELETE TO authenticated USING (public.event_darf_bearbeiten(event_id));

CREATE POLICY event_tasks_select ON public.event_tasks
  FOR SELECT TO authenticated USING (public.event_darf_sehen(event_id));
CREATE POLICY event_tasks_insert ON public.event_tasks FOR INSERT TO authenticated WITH CHECK (
  (public.event_darf_bereich(event_id, area_id)
    OR (parent_task_id IS NOT NULL AND public.event_darf_aufgabe(parent_task_id)))
  AND (assignee_id IS NULL OR public.event_ist_teilnehmer(event_id, assignee_id)));
CREATE POLICY event_tasks_update ON public.event_tasks FOR UPDATE TO authenticated
  USING (public.event_darf_aufgabe(id))
  WITH CHECK (public.event_darf_aufgabe(id)
    AND (assignee_id IS NULL OR public.event_ist_teilnehmer(event_id, assignee_id)));
CREATE POLICY event_tasks_delete ON public.event_tasks
  FOR DELETE TO authenticated USING (public.event_darf_bereich(event_id, area_id));

CREATE POLICY event_task_helpers_select ON public.event_task_helpers
  FOR SELECT TO authenticated USING (public.event_darf_sehen(event_id));
CREATE POLICY event_task_helpers_insert ON public.event_task_helpers FOR INSERT TO authenticated
  WITH CHECK (public.event_darf_aufgabe(task_id) AND public.event_ist_teilnehmer(event_id, user_id));
CREATE POLICY event_task_helpers_delete ON public.event_task_helpers
  FOR DELETE TO authenticated USING (public.event_darf_aufgabe(task_id));

CREATE POLICY event_need_items_select ON public.event_need_items
  FOR SELECT TO authenticated USING (public.event_darf_sehen(event_id));
CREATE POLICY event_need_items_insert ON public.event_need_items FOR INSERT TO authenticated
  WITH CHECK (public.event_darf_bereich(event_id, area_id)
    AND (buyer_id IS NULL OR public.event_ist_teilnehmer(event_id, buyer_id)));
CREATE POLICY event_need_items_update ON public.event_need_items FOR UPDATE TO authenticated
  USING (public.event_modul_sichtbar() AND public.event_offen(event_id)
    AND (public.event_darf_bereich(event_id, area_id) OR buyer_id = (SELECT auth.uid())))
  WITH CHECK (public.event_modul_sichtbar() AND public.event_offen(event_id)
    AND (public.event_darf_bereich(event_id, area_id) OR buyer_id = (SELECT auth.uid()))
    AND (buyer_id IS NULL OR public.event_ist_teilnehmer(event_id, buyer_id)));
CREATE POLICY event_need_items_delete ON public.event_need_items
  FOR DELETE TO authenticated USING (public.event_darf_bereich(event_id, area_id));

CREATE POLICY event_photos_select ON public.event_photos
  FOR SELECT TO authenticated USING (public.event_darf_sehen(event_id));
CREATE POLICY event_photos_insert ON public.event_photos FOR INSERT TO authenticated WITH CHECK (
  public.event_modul_sichtbar() AND public.event_offen(event_id) AND uploaded_by = (SELECT auth.uid())
  AND (public.event_darf_verwalten(event_id)
    OR public.event_ist_teilnehmer(event_id, (SELECT auth.uid()))));
CREATE POLICY event_photos_delete ON public.event_photos FOR DELETE TO authenticated USING (
  public.event_modul_sichtbar() AND public.event_offen(event_id)
  AND (uploaded_by = (SELECT auth.uid()) OR public.event_darf_verwalten(event_id)));

CREATE POLICY event_activity_log_select ON public.event_activity_log
  FOR SELECT TO authenticated USING (public.event_darf_sehen(event_id));

DO $do$
DECLARE t text; w text := '(public.event_modul_sichtbar() AND public.event_ist_admin_oder_kdt())';
BEGIN
  FOREACH t IN ARRAY ARRAY['event_templates','event_template_areas','event_template_tasks','event_template_need_items'] LOOP
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.event_modul_sichtbar())', t || '_select', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK %s', t || '_insert', t, w);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING %s WITH CHECK %s', t || '_update', t, w, w);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING %s', t || '_delete', t, w);
  END LOOP;
END;
$do$;

CREATE POLICY event_reminders_admin_select ON public.event_reminders
  FOR SELECT TO authenticated USING (public.event_ist_admin());
CREATE POLICY event_reminders_admin_insert ON public.event_reminders
  FOR INSERT TO authenticated WITH CHECK (public.event_ist_admin());
CREATE POLICY event_reminders_admin_update ON public.event_reminders
  FOR UPDATE TO authenticated USING (public.event_ist_admin()) WITH CHECK (public.event_ist_admin());
CREATE POLICY event_reminders_admin_delete ON public.event_reminders
  FOR DELETE TO authenticated USING (public.event_ist_admin());
CREATE POLICY event_creator_grants_select ON public.event_creator_grants
  FOR SELECT TO authenticated USING (public.event_ist_admin_oder_kdt());
CREATE POLICY event_creator_grants_insert ON public.event_creator_grants
  FOR INSERT TO authenticated WITH CHECK (public.event_modul_sichtbar() AND public.event_ist_admin_oder_kdt());
CREATE POLICY event_creator_grants_delete ON public.event_creator_grants
  FOR DELETE TO authenticated USING (public.event_modul_sichtbar() AND public.event_ist_admin_oder_kdt());

-- 7) STORAGE (CASE erzwingt die Pruefung des Pfads vor der Umwandlung)
CREATE FUNCTION public.event_pfad_id(p_name text) RETURNS uuid
LANGUAGE sql IMMUTABLE SET search_path TO '' AS $$
  SELECT CASE WHEN split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN split_part(p_name, '/', 1)::uuid END;
$$;
REVOKE ALL ON FUNCTION public.event_pfad_id(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.event_pfad_id(text) TO authenticated;
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('event-photos', 'event-photos', false, 10485760, ARRAY['image/webp','image/jpeg','image/png']);
CREATE POLICY event_photos_upload ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'event-photos' AND public.event_modul_sichtbar()
  AND public.event_offen(public.event_pfad_id(name))
  AND (public.event_darf_verwalten(public.event_pfad_id(name))
    OR public.event_ist_teilnehmer(public.event_pfad_id(name), (SELECT auth.uid()))));
CREATE POLICY event_photos_read ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'event-photos' AND public.event_pfad_id(name) IS NOT NULL
  AND public.event_darf_sehen(public.event_pfad_id(name)));
CREATE POLICY event_photos_remove ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'event-photos' AND public.event_modul_sichtbar()
  AND public.event_offen(public.event_pfad_id(name))
  AND (owner_id::text = (SELECT auth.uid())::text OR public.event_darf_verwalten(public.event_pfad_id(name))));

-- 8) VORLAGEN
INSERT INTO public.event_templates (name, description, is_system) VALUES
  ('Neujahrspunsch', 'Vorlage Neujahrspunsch', true),
  ('Vollversammlung', 'Vorlage Vollversammlung', true);
INSERT INTO public.event_template_areas (template_id, name, sort_order)
SELECT t.id, a.name, a.ord FROM public.event_templates t
JOIN (VALUES
  ('Neujahrspunsch','Organisation',1),('Neujahrspunsch','Werbung',2),('Neujahrspunsch','Sponsoring',3),
  ('Neujahrspunsch','Getränke',4),('Neujahrspunsch','Speisen',5),('Neujahrspunsch','Aufbau & Sicherheit',6),
  ('Neujahrspunsch','Kassa',7),('Neujahrspunsch','Nachbereitung',8),
  ('Vollversammlung','Vorbereitung',1),('Vollversammlung','Letzter Monat',2),('Vollversammlung','Letzte Woche',3),
  ('Vollversammlung','Veranstaltungstag',4),('Vollversammlung','Nachbereitung',5)
) AS a(tpl, name, ord) ON a.tpl = t.name;
INSERT INTO public.event_template_tasks (template_id, area_id, title, days_before, sort_order)
SELECT t.id, ar.id, x.title, x.days, x.ord FROM public.event_templates t
JOIN (VALUES
  ('Neujahrspunsch','Organisation','Veranstaltung bei der Gemeinde melden',21,1),
  ('Neujahrspunsch','Organisation','Verantwortlichen für den Aufbau festlegen',42,2),
  ('Neujahrspunsch','Organisation','Perchtengruppe anfragen',60,3),
  ('Neujahrspunsch','Organisation','Raum zum Umziehen für die Perchten vorbereiten',1,4),
  ('Neujahrspunsch','Organisation','Helferliste aushängen',28,5),
  ('Neujahrspunsch','Organisation','Einheitliche Antwort zur Verwendung der Spenden festlegen',7,6),
  ('Neujahrspunsch','Werbung','Feuerwehren und Allgemeinheit einladen',28,1),
  ('Neujahrspunsch','Werbung','Newsletter der Gemeinde',28,2),
  ('Neujahrspunsch','Werbung','Plakate, Transparente und Schaukästen',21,3),
  ('Neujahrspunsch','Werbung','Homepage und soziale Medien',21,4),
  ('Neujahrspunsch','Sponsoring','Firmen um Spenden anfragen',42,1),
  ('Neujahrspunsch','Getränke','Getränke auf Kommission bestellen',21,1),
  ('Neujahrspunsch','Getränke','Zutaten für Punsch und Glühmost organisieren',14,2),
  ('Neujahrspunsch','Getränke','Behälter für den Tee reinigen',2,3),
  ('Neujahrspunsch','Getränke','Früchtetee bestellen und abholen',1,4),
  ('Neujahrspunsch','Getränke','Punsch und Glühmost ansetzen',1,5),
  ('Neujahrspunsch','Speisen','Bratwürstel, Brot und Sauerkraut bestellen',14,1),
  ('Neujahrspunsch','Speisen','Kuchenliste aushängen',21,2),
  ('Neujahrspunsch','Speisen','Pommes und Waffelteig vorbereiten',1,3),
  ('Neujahrspunsch','Speisen','Verpflegung für die Perchten organisieren',7,4),
  ('Neujahrspunsch','Speisen','Restlichen Einkauf erledigen',3,5),
  ('Neujahrspunsch','Speisen','Kuchen schneiden',0,6),
  ('Neujahrspunsch','Aufbau & Sicherheit','Hütten und Zelt anfragen',42,1),
  ('Neujahrspunsch','Aufbau & Sicherheit','WC-Container organisieren',42,2),
  ('Neujahrspunsch','Aufbau & Sicherheit','Elektro- und Absperrmaterial beim Bauhof anfragen',28,3),
  ('Neujahrspunsch','Aufbau & Sicherheit','Stromversorgung planen',14,4),
  ('Neujahrspunsch','Aufbau & Sicherheit','Lautsprecheranlage organisieren',14,5),
  ('Neujahrspunsch','Aufbau & Sicherheit','Kessel, Dreibein, Feuerfässer und Holz bereitstellen',2,6),
  ('Neujahrspunsch','Aufbau & Sicherheit','Laufplatz absperren und Absperrdienst einteilen',0,7),
  ('Neujahrspunsch','Aufbau & Sicherheit','Aufbau',0,8),
  ('Neujahrspunsch','Kassa','Kassa, Wechselgeld und Marken vorbereiten',2,1),
  ('Neujahrspunsch','Kassa','Preislisten und Veranstaltungsordnung aushängen',0,2),
  ('Neujahrspunsch','Nachbereitung','Abbau und Reinigung',-1,1),
  ('Neujahrspunsch','Nachbereitung','Leihmaterial und Kommissionsware zurückgeben',-3,2),
  ('Neujahrspunsch','Nachbereitung','Abrechnen und Spendern danken',-7,3),
  ('Vollversammlung','Vorbereitung','Termin und Veranstaltungsort fixieren und Termin erstellen',360,1),
  ('Vollversammlung','Vorbereitung','Termin im Bezirkskalender eintragen',360,2),
  ('Vollversammlung','Vorbereitung','Veranstaltungsort reservieren',150,3),
  ('Vollversammlung','Vorbereitung','Catering organisieren und buchen',60,4),
  ('Vollversammlung','Vorbereitung','Jahresbericht: Abgabe der Berichte',41,5),
  ('Vollversammlung','Letzter Monat','Einladungen an Ehrengäste senden',21,1),
  ('Vollversammlung','Letzter Monat','Einladungen an eigene Mitglieder senden, Jugend austeilen',15,2),
  ('Vollversammlung','Letzter Monat','Blumenschmuck bestellen',14,3),
  ('Vollversammlung','Letzter Monat','Getränke auf Kommission bestellen',14,4),
  ('Vollversammlung','Letzter Monat','Liste der anzugelobenden Jugendmitglieder erstellen',14,5),
  ('Vollversammlung','Letzter Monat','Liste der anzugelobenden aktiven Mitglieder erstellen',14,6),
  ('Vollversammlung','Letzter Monat','Liste der zu befördernden Mitglieder erstellen',14,7),
  ('Vollversammlung','Letzter Monat','Liste der zu ehrenden Mitglieder erstellen',14,8),
  ('Vollversammlung','Letzter Monat','Teilnehmerzahl an Catering bekanntgeben',10,9),
  ('Vollversammlung','Letzter Monat','Details am Veranstaltungsort abklären',10,10),
  ('Vollversammlung','Letzte Woche','Logos für Rednerpult und Foyer senden',7,1),
  ('Vollversammlung','Letzte Woche','Präsentation fertigstellen',7,2),
  ('Vollversammlung','Letzte Woche','Video fertigstellen',7,3),
  ('Vollversammlung','Letzte Woche','Jahresbericht zum Druck geben',7,4),
  ('Vollversammlung','Letzte Woche','Bereitschaft einteilen',3,5),
  ('Vollversammlung','Letzte Woche','Dienstgrade und Abzeichen vorbereiten',3,6),
  ('Vollversammlung','Letzte Woche','Urkunden drucken',3,7),
  ('Vollversammlung','Letzte Woche','Tischkarten erstellen',2,8),
  ('Vollversammlung','Letzte Woche','Präsentation 3-mal ausdrucken, einseitig, 6 Folien pro Seite',2,9),
  ('Vollversammlung','Veranstaltungstag','Teilnehmerliste vorbereiten',0,1),
  ('Vollversammlung','Veranstaltungstag','Fahnen vorbereiten',0,2),
  ('Vollversammlung','Veranstaltungstag','Reinigung organisieren',0,3),
  ('Vollversammlung','Veranstaltungstag','Abbau organisieren',0,4),
  ('Vollversammlung','Veranstaltungstag','Aufbau ab 16 Uhr',0,5),
  ('Vollversammlung','Nachbereitung','Änderungen im Sybos pflegen',-1,1)
) AS x(tpl, area, title, days, ord) ON x.tpl = t.name
JOIN public.event_template_areas ar ON ar.template_id = t.id AND ar.name = x.area;
INSERT INTO public.event_template_need_items (template_id, what, quantity, unit, source, notes, sort_order)
SELECT t.id, x.what, x.qty, x.unit, x.source, x.notes, x.ord FROM public.event_templates t
JOIN (VALUES
  ('Bier',110,'Liter','kommission','Richtwert',1),
  ('Weißer Spritzer',120,'Stück','kommission','Richtwert',2),
  ('Cola',6,'Kisten','kommission','Richtwert',3),
  ('Eistee',6,'Kisten','kommission','Richtwert',4),
  ('Almdudler',6,'Kisten','kommission','Richtwert',5),
  ('Mezzomix',6,'Kisten','kommission','Richtwert',6),
  ('Bratwürstel',60,'kg','kaufen','Richtwert',7),
  ('Thermobecher',1000,'Stück','kaufen','Richtwert',8),
  ('Servietten',1000,'Stück','kaufen','Richtwert',9),
  ('Pappteller',500,'Stück','kaufen','Richtwert',10),
  ('Öl zum Grillen',3,'Liter','kaufen','Richtwert',11),
  ('Brot, geschnitten',16,'kg','spende','Richtwert',12),
  ('Sauerkraut',30,'kg','spende','Richtwert',13),
  ('Gasflaschen',2,'Stück','spende','Richtwert',14),
  ('Holzgabeln',NULL,NULL,'auf_lager','Menge offen',15),
  ('Früchtetee',120,'Liter',NULL,'Richtwert, Herkunft offen',16),
  ('Biergläser 0,5 l',6,'Boxen','leihe','Richtwert',17),
  ('Biergläser 0,3 l',6,'Boxen','leihe','Richtwert',18),
  ('Schneegatter',12,'Stück','leihe','Richtwert',19),
  ('Alusteher mit Fußplatten',15,'Stück','leihe','Richtwert',20),
  ('Scherengitter mit Blinkleuchte und Fahrverbotstafel',5,'Stück','leihe','Richtwert',21),
  ('Müllständer',6,'Stück','leihe','Richtwert',22),
  ('Biertischgarnituren',10,'Stück','leihe','Richtwert',23),
  ('Kabel CEE 32A, 50 m',1,'Stück','leihe','Richtwert',24),
  ('Verteiler 32A auf 2x 16A',1,'Stück','leihe','Richtwert',25),
  ('Kabel CEE 16A, 10 m',2,'Stück','leihe','Richtwert',26),
  ('Schuko-Verlängerungen',5,'Stück','leihe','Richtwert',27),
  ('Verteiler CEE 16A auf 6x Schuko',2,'Stück','leihe','Richtwert',28)
) AS x(what, qty, unit, source, notes, ord) ON t.name = 'Neujahrspunsch';
COMMIT;
