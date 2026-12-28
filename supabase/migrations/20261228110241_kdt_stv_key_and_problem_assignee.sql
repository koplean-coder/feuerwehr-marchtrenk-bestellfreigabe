-- Kdt-Stellvertreter hat in der DB den Schlüssel 'kdt_stellvertreter'
CREATE OR REPLACE FUNCTION public.can_decide_participations(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = _user_id
      AND (
        p.role::text IN ('admin', 'kommandant')
        OR EXISTS (
          SELECT 1 FROM unnest(coalesce(p.functions, '{}'::text[])) AS f
          WHERE lower(f) IN ('kdt_stellvertreter', 'kommandant_stellvertreter')
        )
      )
  );
$$;

-- Zuständige Person für Problemberichte
ALTER TABLE public.problem_reports ADD COLUMN IF NOT EXISTS assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_problem_reports_assigned_to ON public.problem_reports(assigned_to);