-- Stornieren eines Register-Eintrags nur für Kommandant, Kdt-Stellvertreter und Admin
CREATE OR REPLACE FUNCTION public.ist_beschluss_storno_berechtigt()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role::text IN ('admin','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
        WHERE lower(f) IN ('kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter','kommandant_od_kommandant_stv'))));
$$;
REVOKE ALL ON FUNCTION public.ist_beschluss_storno_berechtigt() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ist_beschluss_storno_berechtigt() TO authenticated;

CREATE OR REPLACE FUNCTION public.beschluss_storno_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'storniert' AND OLD.status IS DISTINCT FROM 'storniert'
     AND (SELECT auth.uid()) IS NOT NULL
     AND NOT public.ist_beschluss_storno_berechtigt() THEN
    RAISE EXCEPTION 'Stornieren ist nur für Kommandant, Kdt-Stellvertreter und Admin erlaubt.';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.beschluss_storno_guard() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_beschluss_storno_guard ON public.beschluss_register;
CREATE TRIGGER trg_beschluss_storno_guard
  BEFORE UPDATE ON public.beschluss_register
  FOR EACH ROW EXECUTE FUNCTION public.beschluss_storno_guard();
