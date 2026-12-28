CREATE OR REPLACE FUNCTION public.ist_antrag_genehmiger()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role::text IN ('admin','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
        WHERE lower(f) IN ('kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter'))));
$$;
GRANT EXECUTE ON FUNCTION public.ist_antrag_genehmiger() TO authenticated;

CREATE OR REPLACE FUNCTION public.pruefe_teilnahme_genehmigung()
RETURNS trigger LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF NEW.status IN ('approved','rejected') AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT public.ist_antrag_genehmiger() THEN
      RAISE EXCEPTION 'Keine Berechtigung zum Genehmigen dieser Teilnahme';
    END IF;
    IF OLD.created_by = (SELECT auth.uid()) THEN
      RAISE EXCEPTION 'Eigene Anträge können nicht selbst genehmigt werden';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_pruefe_teilnahme_genehmigung ON public.event_participations;
CREATE TRIGGER trg_pruefe_teilnahme_genehmigung
  BEFORE UPDATE OF status ON public.event_participations
  FOR EACH ROW EXECUTE FUNCTION public.pruefe_teilnahme_genehmigung();

DROP POLICY IF EXISTS "event_participations_update" ON public.event_participations;
CREATE POLICY "event_participations_update" ON public.event_participations
  FOR UPDATE TO authenticated
  USING (created_by = (SELECT auth.uid()) OR public.ist_antrag_genehmiger())
  WITH CHECK (created_by = (SELECT auth.uid()) OR public.ist_antrag_genehmiger());