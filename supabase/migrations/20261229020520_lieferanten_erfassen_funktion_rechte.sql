-- Funktion 'lieferanten_erfassen' darf Lieferanten verwalten (wie UI canManageSuppliers),
-- Datenbank-Policies haben bisher nur Rollen geprüft.
DROP POLICY IF EXISTS "Lieferanten erstellbar für alle authentifizierten Benutzer" ON public.suppliers;
CREATE POLICY "Lieferanten erstellbar für alle authentifizierten Benutzer" ON public.suppliers FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND (p.role IN ('admin','bereichsleiter','kommandant') OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f WHERE lower(f) = 'lieferanten_erfassen'))));

DROP POLICY IF EXISTS "Lieferanten änderbar für Admin, Bereichsleiter, Kommandant" ON public.suppliers;
CREATE POLICY "Lieferanten änderbar für Admin, Bereichsleiter, Kommandant" ON public.suppliers FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND (p.role IN ('admin','bereichsleiter','kommandant') OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f WHERE lower(f) = 'lieferanten_erfassen'))))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND (p.role IN ('admin','bereichsleiter','kommandant') OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f WHERE lower(f) = 'lieferanten_erfassen'))));

DROP POLICY IF EXISTS "Lieferanten löschbar für Admin, Bereichsleiter, Kommandant" ON public.suppliers;
CREATE POLICY "Lieferanten löschbar für Admin, Bereichsleiter, Kommandant" ON public.suppliers FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND (p.role IN ('admin','bereichsleiter','kommandant') OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f WHERE lower(f) = 'lieferanten_erfassen'))));

DROP POLICY IF EXISTS "Authenticated users can insert supplier contacts" ON public.supplier_contacts;
CREATE POLICY "Authenticated users can insert supplier contacts" ON public.supplier_contacts FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND (p.role IN ('admin','bereichsleiter','kommandant') OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f WHERE lower(f) = 'lieferanten_erfassen'))));

DROP POLICY IF EXISTS "Authenticated users can update supplier contacts" ON public.supplier_contacts;
CREATE POLICY "Authenticated users can update supplier contacts" ON public.supplier_contacts FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND (p.role IN ('admin','bereichsleiter','kommandant') OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f WHERE lower(f) = 'lieferanten_erfassen'))))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND (p.role IN ('admin','bereichsleiter','kommandant') OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f WHERE lower(f) = 'lieferanten_erfassen'))));

DROP POLICY IF EXISTS "Authenticated users can delete supplier contacts" ON public.supplier_contacts;
CREATE POLICY "Authenticated users can delete supplier contacts" ON public.supplier_contacts FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND (p.role IN ('admin','bereichsleiter','kommandant') OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f WHERE lower(f) = 'lieferanten_erfassen'))));

DROP POLICY IF EXISTS "Managers can create supplier documents" ON public.supplier_documents;
CREATE POLICY "Managers can create supplier documents" ON public.supplier_documents FOR INSERT TO authenticated
WITH CHECK (uploaded_by = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND (p.role IN ('admin','bereichsleiter','kommandant') OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f WHERE lower(f) = 'lieferanten_erfassen'))));