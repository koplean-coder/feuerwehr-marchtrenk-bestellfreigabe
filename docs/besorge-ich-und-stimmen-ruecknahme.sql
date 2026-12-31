-- Ruecknahme zu supabase/migrations/20261231061721_besorge_ich_und_stimme_loeschen.sql
-- Stellt Triggerfunktion und Policies auf den Stand vor der Migration zurueck.

-- 1) Regel 1: alte Triggerfunktion event_need_guard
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

-- 2) Regel 1: neue Policies entfernen, alte UPDATE-Policy unveraendert lassen
DROP POLICY IF EXISTS event_need_items_update_uebernehmen ON public.event_need_items;
DROP POLICY IF EXISTS event_need_items_update_freigeben ON public.event_need_items;

-- 3) Regel 2: alte Loesch-Policies wiederherstellen
DROP POLICY IF EXISTS command_decision_votes_delete ON public.command_decision_votes;
CREATE POLICY command_decision_votes_delete ON public.command_decision_votes
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS command_decision_item_votes_delete ON public.command_decision_item_votes;
CREATE POLICY command_decision_item_votes_delete ON public.command_decision_item_votes
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));
