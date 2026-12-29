-- Kdt-Stv erhält dieselben Verwaltungsrechte wie der Kommandant in den ausgewählten Bereichen:
-- Bestellungen (sehen + genehmigen), Problemberichte, Mindestbestellwert-Anträge.
-- Leihverträge und Beschluss-Register sind über ist_kommandant_oder_admin()/ist_beschluss_kommando() bereits abgedeckt.

-- 1) Bestellungen: UPDATE (Genehmigung/Ablehnung/Zurücksetzen) auch für Kdt-Stv
DROP POLICY IF EXISTS "Bestellungen änderbar für berechtigte Benutzer" ON public.orders;
CREATE POLICY "Bestellungen änderbar für berechtigte Benutzer" ON public.orders FOR UPDATE TO authenticated
USING (
  (SELECT auth.uid()) = created_by
  OR EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
    AND (p.role IN ('admin','bereichsleiter','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
                 WHERE lower(f) IN ('kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter')))
  )
)
WITH CHECK (
  (SELECT auth.uid()) = created_by
  OR EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
    AND (p.role IN ('admin','bereichsleiter','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
                 WHERE lower(f) IN ('kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter')))
  )
);

-- 2) Problemberichte: alle sehen und bearbeiten auch für Kdt-Stv
DROP POLICY IF EXISTS "Admins can view all problem reports" ON public.problem_reports;
CREATE POLICY "Admins can view all problem reports" ON public.problem_reports FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
    AND (p.role IN ('admin','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
                 WHERE lower(f) IN ('kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter')))
  )
);

DROP POLICY IF EXISTS "Admins can update problem reports" ON public.problem_reports;
CREATE POLICY "Admins can update problem reports" ON public.problem_reports FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
    AND (p.role IN ('admin','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
                 WHERE lower(f) IN ('kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter')))
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
    AND (p.role IN ('admin','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
                 WHERE lower(f) IN ('kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter')))
  )
);

-- 3) Mindestbestellwert-Anträge: UPDATE auch für Kdt-Stv
DROP POLICY IF EXISTS "min_order_value_requests_update" ON public.min_order_value_requests;
CREATE POLICY "min_order_value_requests_update" ON public.min_order_value_requests FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
    AND (p.role IN ('admin','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
                 WHERE lower(f) IN ('kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter')))
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
    AND (p.role IN ('admin','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
                 WHERE lower(f) IN ('kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter')))
  )
);
