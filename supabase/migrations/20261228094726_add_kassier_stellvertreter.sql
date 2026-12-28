-- Neue Funktion: Kassier-Stellvertreter (gleiche Rechte wie Kassier)
INSERT INTO public.functions (name, label)
VALUES ('kassier_stv', 'Kassier-Stellvertreter')
ON CONFLICT (name) DO UPDATE SET label = EXCLUDED.label;

DROP POLICY IF EXISTS "Admin und Kassier können Bestellungen löschen" ON public.orders;
CREATE POLICY "Admin und Kassier können Bestellungen löschen" ON public.orders FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND (profiles.role = 'admin'::user_role OR profiles.functions && ARRAY['kassier','kassier_stv']::text[])));

DROP POLICY IF EXISTS "Admin und Kassier können Order-History löschen" ON public.order_history;
CREATE POLICY "Admin und Kassier können Order-History löschen" ON public.order_history FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND (profiles.role = 'admin'::user_role OR profiles.functions && ARRAY['kassier','kassier_stv']::text[])));

DROP POLICY IF EXISTS "Admin und Kassier können Order-Attachments löschen" ON public.order_attachments;
CREATE POLICY "Admin und Kassier können Order-Attachments löschen" ON public.order_attachments FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND (profiles.role = 'admin'::user_role OR profiles.functions && ARRAY['kassier','kassier_stv']::text[])));

DROP POLICY IF EXISTS "Admin und Kassier können Order-Votes löschen" ON public.order_votes;
CREATE POLICY "Admin und Kassier können Order-Votes löschen" ON public.order_votes FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND (profiles.role = 'admin'::user_role OR profiles.functions && ARRAY['kassier','kassier_stv']::text[])));

DROP POLICY IF EXISTS "Kassier and admin can insert amount history" ON public.event_participation_amount_history;
CREATE POLICY "Kassier and admin can insert amount history" ON public.event_participation_amount_history FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (SELECT auth.uid()) AND (profiles.role = 'admin'::user_role OR profiles.functions && ARRAY['kassier','kassier_stv']::text[])));
-- 'Kassier can confirm amounts' auf event_participations nutzt bereits LIKE '%kassier%' und deckt kassier_stv ab.