-- 1) Neue Felder Veranstaltungsteilnahme
ALTER TABLE public.event_participations
  ADD COLUMN IF NOT EXISTS cost_mode text DEFAULT 'total',
  ADD COLUMN IF NOT EXISTS verpflegung_requested boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS verpflegung_category text,
  ADD COLUMN IF NOT EXISTS verpflegung_days integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS verpflegung_amount numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS verpflegung_status text DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS verpflegung_approved_by uuid,
  ADD COLUMN IF NOT EXISTS verpflegung_approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS verpflegung_rejection_reason text,
  ADD COLUMN IF NOT EXISTS verpflegung_payment_order_id uuid;

-- 2) Kennzeichnung Verpflegungs-Auszahlung
ALTER TABLE public.payment_orders
  ADD COLUMN IF NOT EXISTS is_verpflegung boolean NOT NULL DEFAULT false;

-- 3) Eindeutigkeit: eine aktive Auszahlung pro Teilnahme (Verpflegung zählt separat)
DROP INDEX IF EXISTS public.payment_orders_one_active_per_participation;
CREATE UNIQUE INDEX payment_orders_one_active_per_participation
  ON public.payment_orders (linked_event_participation_id)
  WHERE linked_event_participation_id IS NOT NULL AND status <> 'rejected' AND is_verpflegung = false;

-- 4) Standard-Sätze Verpflegungsgeld (in Einstellungen änderbar)
INSERT INTO public.settings (key, value) VALUES ('verpflegung_rates', '[
  {"id":"bewerb_aktive","label":"Bewerbe der Aktiven","rate":50,"unit":"tag","note":"Bewerbsbekleidung"},
  {"id":"ausbildung_6h","label":"Ausbildung ab 6 Stunden","rate":30,"unit":"tag","note":"wenn keine Verpflegung dabei ist"},
  {"id":"ausbildung_4h","label":"Ausbildung, Arbeiten, Einsatz ab 4 Stunden","rate":15,"unit":"tag","note":"von der Leitung vor Ort angeordnet (KDT, KDT-Stv., ZKDT, nach RS GRKDT)"},
  {"id":"bereitschaft","label":"Angeordnete Bereitschaft","rate":15,"unit":"dienst","note":"nur eingeteilte Mannschaft (Besatzung und Zentrale)"},
  {"id":"jugend","label":"Jugend: Bewerb, Lager, Ausflug","rate":20,"unit":"tag","note":"gilt auch für Betreuer"},
  {"id":"sport","label":"Sportveranstaltung","rate":30,"unit":"tag","note":"FF-Sportbekleidung"},
  {"id":"repraesentation","label":"Repräsentation, z. B. Festakt","rate":30,"unit":"tag","note":"Ausgehuniform oder Dienstblau, wenn vom KDT genehmigt (und keine Verpflegung dabei ist)"},
  {"id":"messe","label":"Messe oder Fachbesuch","rate":50,"unit":"tag","note":"vorher namentlich genehmigt, höchstens 2 Mal und 150 Euro im Jahr"}
]'::text) ON CONFLICT (key) DO NOTHING;

-- 5) Genehmiger dürfen den Verpflegungs-Entwurf für den Einreicher anlegen
DROP POLICY IF EXISTS "payment_orders_insert_verpflegung_draft" ON public.payment_orders;
CREATE POLICY "payment_orders_insert_verpflegung_draft" ON public.payment_orders FOR INSERT TO authenticated
WITH CHECK (
  status = 'draft'
  AND is_verpflegung = true
  AND public.ist_antrag_genehmiger()
  AND EXISTS (
    SELECT 1 FROM public.event_participations ep
    WHERE ep.id = payment_orders.linked_event_participation_id
      AND ep.created_by = payment_orders.created_by
      AND ep.verpflegung_status = 'approved'
  )
);
