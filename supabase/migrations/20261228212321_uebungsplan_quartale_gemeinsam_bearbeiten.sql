CREATE OR REPLACE FUNCTION public.has_training_plan_edit(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = _user_id AND role = 'admin'
  ) OR EXISTS (
    SELECT 1 FROM public.training_plan_user_permissions
    WHERE user_id = _user_id AND permission_level IN ('edit', 'admin')
  ) OR EXISTS (
    SELECT 1
    FROM public.profiles p
    CROSS JOIN LATERAL unnest(COALESCE(p.functions, ARRAY[]::text[])) AS fn
    JOIN public.training_plan_role_permissions r ON lower(r.role_name) = lower(fn)
    WHERE p.id = _user_id AND r.permission_level IN ('edit', 'admin')
  );
$$;

GRANT EXECUTE ON FUNCTION public.has_training_plan_edit(uuid) TO authenticated;

DROP POLICY IF EXISTS "Authenticated users can insert own plans" ON public.training_plans;
DROP POLICY IF EXISTS "Creator can update own plans" ON public.training_plans;
DROP POLICY IF EXISTS "Creator can delete own plans" ON public.training_plans;

CREATE POLICY "training_plans anlegen" ON public.training_plans FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = created_by AND public.has_training_plan_edit((SELECT auth.uid())));

CREATE POLICY "training_plans aendern" ON public.training_plans FOR UPDATE TO authenticated
  USING (public.has_training_plan_edit((SELECT auth.uid())))
  WITH CHECK (public.has_training_plan_edit((SELECT auth.uid())));

CREATE POLICY "training_plans loeschen" ON public.training_plans FOR DELETE TO authenticated
  USING (public.has_training_plan_edit((SELECT auth.uid())));

CREATE INDEX IF NOT EXISTS idx_training_plans_year_period ON public.training_plans(year, period);