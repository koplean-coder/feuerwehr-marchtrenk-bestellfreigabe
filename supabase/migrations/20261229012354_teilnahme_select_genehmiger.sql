DROP POLICY IF EXISTS "event_participations_select" ON public.event_participations;
CREATE POLICY "event_participations_select" ON public.event_participations
  FOR SELECT TO authenticated
  USING (
    created_by = (SELECT auth.uid())
    OR public.ist_antrag_genehmiger()
    OR public.ist_freigaben_viewer()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role IN ('kommandant', 'admin', 'bereichsleiter')
    )
  );