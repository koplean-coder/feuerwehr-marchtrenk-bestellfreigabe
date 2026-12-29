-- Klärung ausständig: Notizen zu offenen Bestellungen, sichtbar nur für Kommandant, Kdt-Stv und Admin
CREATE OR REPLACE FUNCTION public.ist_kdt_stv_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role::text IN ('admin','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
        WHERE lower(f) IN ('kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter','kommandant_od_kommandant_stv'))));
$$;
REVOKE ALL ON FUNCTION public.ist_kdt_stv_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ist_kdt_stv_admin() TO authenticated;

CREATE TABLE IF NOT EXISTS public.order_clarifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  author_name TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_order_clarifications_order ON public.order_clarifications(order_id);
ALTER TABLE public.order_clarifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Klärung lesen" ON public.order_clarifications;
CREATE POLICY "Klärung lesen" ON public.order_clarifications FOR SELECT TO authenticated USING (public.ist_kdt_stv_admin());
DROP POLICY IF EXISTS "Klärung anlegen" ON public.order_clarifications;
CREATE POLICY "Klärung anlegen" ON public.order_clarifications FOR INSERT TO authenticated WITH CHECK (public.ist_kdt_stv_admin() AND created_by = (SELECT auth.uid()));