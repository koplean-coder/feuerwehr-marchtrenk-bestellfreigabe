UPDATE public.event_participations ep
SET payment_settled_externally = true,
    payment_settled_note = COALESCE(ep.payment_settled_note, 'Bereits außerhalb des Portals erledigt'),
    payment_settled_at = COALESCE(ep.payment_settled_at, now())
WHERE ep.status = 'approved'
  AND ep.payment_settled_externally = false
  AND COALESCE(ep.confirmed_amount, ep.estimated_costs, 0) > 0
  AND NOT EXISTS (SELECT 1 FROM public.payment_orders po WHERE po.linked_event_participation_id = ep.id AND po.status <> 'rejected');