CREATE OR REPLACE FUNCTION public.ist_beschluss_kommando()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role::text IN ('admin','kommandant','kassier','bereichsleiter','schriftfuehrer')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f WHERE lower(f) IN ('schriftfuehrer','schriftfuehrer_stv','kommandomitglied','erweitertes_kommando','kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter'))));
$$;

CREATE OR REPLACE FUNCTION public.ist_kommandant_oder_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role::text IN ('admin','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f WHERE lower(f) IN ('kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter'))));
$$;