-- Regel 1: „Besorge ich“ (event_need_items)
CREATE OR REPLACE FUNCTION public.event_need_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_alt jsonb := to_jsonb(OLD);
  v_neu jsonb := to_jsonb(NEW);
BEGIN
  IF v_uid IS NULL OR current_setting('app.event_cleanup', true) = '1' THEN
    RETURN NEW;
  END IF;
  IF NEW.event_id IS DISTINCT FROM OLD.event_id THEN
    RAISE EXCEPTION 'Veranstaltung nicht aenderbar';
  END IF;
  -- Sonderfall: Bereich wurde geloescht (nur area_id wird NULL, alter Bereich existiert nicht mehr)
  IF NEW.area_id IS NULL AND OLD.area_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.event_areas a WHERE a.id = OLD.area_id) THEN
    IF (v_neu - 'area_id' - 'updated_at') IS DISTINCT FROM (v_alt - 'area_id' - 'updated_at') THEN
      RAISE EXCEPTION 'Nur der geloeschte Bereich darf entfallen';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.area_id IS DISTINCT FROM OLD.area_id
     AND NOT (public.event_darf_bereich(OLD.event_id, NEW.area_id)
              AND public.event_darf_bereich(NEW.event_id, NEW.area_id)) THEN
    RAISE EXCEPTION 'Keine Berechtigung im Zielbereich';
  END IF;
  IF public.event_darf_bereich(OLD.event_id, OLD.area_id)
     AND public.event_darf_bereich(NEW.event_id, NEW.area_id) THEN
    RETURN NEW;
  END IF;
  IF (v_neu - 'buyer_id' - 'status' - 'notes' - 'updated_at')
     IS DISTINCT FROM (v_alt - 'buyer_id' - 'status' - 'notes' - 'updated_at') THEN
    RAISE EXCEPTION 'Nur Status, Bemerkung und Besorger aenderbar';
  END IF;
  IF OLD.buyer_id IS NULL THEN
    IF NEW.buyer_id IS DISTINCT FROM v_uid
       OR (v_neu - 'buyer_id' - 'updated_at') IS DISTINCT FROM (v_alt - 'buyer_id' - 'updated_at') THEN
      RAISE EXCEPTION 'Beim Uebernehmen darf nur der Besorger gesetzt werden';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.buyer_id = v_uid THEN
    IF NEW.buyer_id IS NOT NULL AND NEW.buyer_id <> v_uid THEN
      RAISE EXCEPTION 'Eintrag nur an sich selbst oder freigeben';
    END IF;
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Nur der Besorger oder die Bereichsleitung darf aendern';
END;
$$;

CREATE POLICY event_need_items_update_uebernehmen ON public.event_need_items
  FOR UPDATE TO authenticated
  USING (public.event_modul_sichtbar() AND public.event_offen(event_id) AND buyer_id IS NULL
         AND public.event_ist_teilnehmer(event_id, (SELECT auth.uid())))
  WITH CHECK (public.event_modul_sichtbar() AND public.event_offen(event_id)
         AND buyer_id = (SELECT auth.uid())
         AND public.event_ist_teilnehmer(event_id, (SELECT auth.uid())));

CREATE POLICY event_need_items_update_freigeben ON public.event_need_items
  FOR UPDATE TO authenticated
  USING (public.event_modul_sichtbar() AND public.event_offen(event_id)
         AND buyer_id = (SELECT auth.uid())
         AND public.event_ist_teilnehmer(event_id, (SELECT auth.uid())))
  WITH CHECK (public.event_modul_sichtbar() AND public.event_offen(event_id)
         AND (buyer_id IS NULL OR buyer_id = (SELECT auth.uid()))
         AND public.event_ist_teilnehmer(event_id, (SELECT auth.uid())));

-- Regel 2: eigene Stimme nur bei offener Abstimmung loeschen
DROP POLICY command_decision_votes_delete ON public.command_decision_votes;
CREATE POLICY command_decision_votes_delete ON public.command_decision_votes
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.command_decisions d
                WHERE d.id = command_decision_votes.decision_id AND d.voting_status = 'open'));

DROP POLICY command_decision_item_votes_delete ON public.command_decision_item_votes;
CREATE POLICY command_decision_item_votes_delete ON public.command_decision_item_votes
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.command_decision_items i
                JOIN public.command_decisions d ON d.id = i.decision_id
                WHERE i.id = command_decision_item_votes.item_id AND d.voting_status = 'open'));
