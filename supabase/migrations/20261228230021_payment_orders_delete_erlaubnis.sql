-- Ersteller dürfen eigene Auszahlungsanweisungen bis zur Auszahlung löschen;
-- Genehmiger und Freigaben-Berechtigte dürfen ebenfalls löschen.
DROP POLICY IF EXISTS "payment_orders_delete" ON public.payment_orders;
CREATE POLICY "payment_orders_delete" ON public.payment_orders FOR DELETE TO authenticated
USING (
  (created_by = (SELECT auth.uid()) AND status IN ('draft','submitted','rejected'))
  OR public.ist_antrag_genehmiger()
  OR public.ist_freigaben_viewer()
);
