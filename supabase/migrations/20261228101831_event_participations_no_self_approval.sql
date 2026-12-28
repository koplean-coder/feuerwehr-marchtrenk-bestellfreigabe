CREATE OR REPLACE FUNCTION public.prevent_self_approval_event_participation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status IS DISTINCT FROM 'approved'
     AND (NEW.created_by = auth.uid() OR NEW.approved_by = NEW.created_by) THEN
    RAISE EXCEPTION 'Eigene Anträge können nicht selbst genehmigt werden (Vier-Augen-Prinzip).';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_self_approval_event_participation ON public.event_participations;
CREATE TRIGGER trg_prevent_self_approval_event_participation
  BEFORE UPDATE ON public.event_participations
  FOR EACH ROW EXECUTE FUNCTION public.prevent_self_approval_event_participation();