ALTER TABLE public.event_participations
  ADD COLUMN IF NOT EXISTS payment_settled_externally boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS payment_settled_note text,
  ADD COLUMN IF NOT EXISTS payment_settled_by uuid REFERENCES public.profiles(id),
  ADD COLUMN IF NOT EXISTS payment_settled_at timestamptz;

-- Bereits außerhalb des Portals erledigte Teilnahmen (laut Kassier/Admin, 28.12.2026)
UPDATE public.event_participations ep
SET payment_settled_externally = true,
    payment_settled_note = 'Bereits erledigt (vor Einführung der automatischen Auszahlung)',
    payment_settled_at = now()
WHERE ep.reference_number IN ('TV-2026-001','TV-2026-003','TV-2026-004','TV-2026-007')
  AND ep.status = 'approved'
  AND NOT EXISTS (SELECT 1 FROM public.payment_orders po WHERE po.linked_event_participation_id = ep.id AND po.status <> 'rejected');