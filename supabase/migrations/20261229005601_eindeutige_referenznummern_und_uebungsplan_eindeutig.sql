-- Eindeutige, race-sichere Referenznummern (unabhängig von RLS-Sichtbarkeit)
CREATE SEQUENCE IF NOT EXISTS public.event_participations_ref_seq START WITH 10;
CREATE SEQUENCE IF NOT EXISTS public.payment_orders_ref_seq START WITH 644;
GRANT USAGE, SELECT ON SEQUENCE public.event_participations_ref_seq TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.payment_orders_ref_seq TO authenticated;

CREATE OR REPLACE FUNCTION public.set_event_participation_reference()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.reference_number := 'TV-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.event_participations_ref_seq')::text, 3, '0');
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_set_event_participation_reference ON public.event_participations;
CREATE TRIGGER trg_set_event_participation_reference
  BEFORE INSERT ON public.event_participations
  FOR EACH ROW EXECUTE FUNCTION public.set_event_participation_reference();

CREATE OR REPLACE FUNCTION public.set_payment_order_reference()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.reference_number := 'AZ-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.payment_orders_ref_seq')::text, 3, '0');
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_set_payment_order_reference ON public.payment_orders;
CREATE TRIGGER trg_set_payment_order_reference
  BEFORE INSERT ON public.payment_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_payment_order_reference();

-- Ein Übungsplan pro Jahr + Quartal (keine Duplikate)
CREATE UNIQUE INDEX IF NOT EXISTS training_plans_year_period_unique ON public.training_plans(year, period);