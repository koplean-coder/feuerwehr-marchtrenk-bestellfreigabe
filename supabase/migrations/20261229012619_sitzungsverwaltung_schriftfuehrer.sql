CREATE OR REPLACE FUNCTION public.can_manage_meetings()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
    AND (
      p.role IN ('admin', 'kommandant')
      OR COALESCE(p.functions, ARRAY[]::text[]) && ARRAY['kdt_stellvertreter', 'kommandant_stv', 'kommandant_stellvertreter', 'schriftfuehrer', 'schriftfuehrer_stv']::text[]
    )
  );
$$;
GRANT EXECUTE ON FUNCTION public.can_manage_meetings() TO authenticated;