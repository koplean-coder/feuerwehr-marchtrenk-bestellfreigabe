-- Admin darf auch eigene Anträge genehmigen/ablehnen (Vier-Augen-Prinzip bleibt für Kommandant/Kdt-Stv.)
CREATE OR REPLACE FUNCTION public.prevent_self_approval_event_participation()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE v_is_admin boolean;
BEGIN
  IF NEW.status IN ('approved', 'rejected') AND OLD.status IS DISTINCT FROM NEW.status
     AND auth.uid() IS NOT NULL THEN
    IF NOT public.can_decide_participations(auth.uid()) THEN
      RAISE EXCEPTION 'Nur Kommandant, Kommandant-Stv. oder Admin dürfen Teilnahmen genehmigen oder ablehnen.';
    END IF;
    SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin') INTO v_is_admin;
    IF NOT v_is_admin AND NEW.status = 'approved' AND (NEW.created_by = auth.uid() OR NEW.approved_by = NEW.created_by) THEN
      RAISE EXCEPTION 'Eigene Anträge können nicht selbst genehmigt werden (Vier-Augen-Prinzip).';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.pruefe_teilnahme_genehmigung()
RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $$
DECLARE v_is_admin boolean;
BEGIN
  IF NEW.status IN ('approved','rejected') AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT public.ist_antrag_genehmiger() THEN
      RAISE EXCEPTION 'Keine Berechtigung zum Genehmigen dieser Teilnahme';
    END IF;
    SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin') INTO v_is_admin;
    IF NOT v_is_admin AND OLD.created_by = (SELECT auth.uid()) THEN
      RAISE EXCEPTION 'Eigene Anträge können nicht selbst genehmigt werden';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
