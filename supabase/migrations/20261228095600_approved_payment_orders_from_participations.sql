-- Eine Teilnahme kann nur genau eine aktive (nicht abgelehnte) Auszahlungsanweisung haben -> Schutz vor Doppelauszahlung
CREATE UNIQUE INDEX IF NOT EXISTS payment_orders_one_active_per_participation
  ON public.payment_orders (linked_event_participation_id)
  WHERE linked_event_participation_id IS NOT NULL AND status <> 'rejected';

-- Auszahlung darf direkt als 'genehmigt' angelegt werden, wenn sie mit einer genehmigten Teilnahme
-- verknüpft ist und den genehmigten Betrag nicht überschreitet (Genehmigung ist bereits erfolgt).
-- Anlegen dürfen: der Genehmiger der Teilnahme, Admin, Kommandant, Kdt-Stv., Kassier, Kassier-Stv.
DROP POLICY IF EXISTS payment_orders_insert_approved_from_participation ON public.payment_orders;
CREATE POLICY payment_orders_insert_approved_from_participation ON public.payment_orders
FOR INSERT TO authenticated
WITH CHECK (
  (SELECT auth.uid()) = created_by
  AND status = 'approved'
  AND linked_event_participation_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.event_participations ep
    WHERE ep.id = linked_event_participation_id
      AND ep.status = 'approved'
      AND amount <= COALESCE(ep.confirmed_amount, ep.estimated_costs)
      AND (
        ep.approved_by = (SELECT auth.uid())
        OR ep.reapproved_by = (SELECT auth.uid())
        OR EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = (SELECT auth.uid())
            AND (p.role IN ('admin'::user_role, 'kommandant'::user_role)
              OR p.functions && ARRAY['kassier','kassier_stv','kdt_stellvertreter']::text[])
        )
      )
  )
);

CREATE INDEX IF NOT EXISTS payment_orders_linked_participation_idx ON public.payment_orders (linked_event_participation_id);