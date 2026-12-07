-- Neue Funktion: Schriftführer-Stellvertreter (gleiche Rechte wie Schriftführer)
INSERT INTO public.functions (name, label)
VALUES ('schriftfuehrer_stv', 'Schriftführer-Stellvertreter')
ON CONFLICT (name) DO UPDATE SET label = EXCLUDED.label;

-- Emil Velagic: Schriftführer -> Schriftführer-Stellvertreter
UPDATE public.profiles
SET functions = array_append(array_remove(functions, 'schriftfuehrer'), 'schriftfuehrer_stv')
WHERE id = '52185175-4064-4c6b-b001-02347708eba8'
  AND NOT ('schriftfuehrer_stv' = ANY(COALESCE(functions, ARRAY[]::text[])));

-- Beschluss-Register: Stellvertreter wie Schriftführer berechtigen
ALTER POLICY "Berechtigte können Beschlüsse erstellen" ON public.beschluss_register
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles
    WHERE profiles.id = (SELECT auth.uid())
      AND (profiles.role = ANY (ARRAY['admin'::user_role, 'kommandant'::user_role])
        OR profiles.functions && ARRAY['schriftfuehrer', 'schriftfuehrer_stv', 'kommandomitglied']::text[])));

ALTER POLICY "Berechtigte können Beschlüsse aktualisieren" ON public.beschluss_register
  USING (EXISTS (SELECT 1 FROM public.profiles
    WHERE profiles.id = (SELECT auth.uid())
      AND (profiles.role = ANY (ARRAY['admin'::user_role, 'kommandant'::user_role])
        OR profiles.functions && ARRAY['schriftfuehrer', 'schriftfuehrer_stv']::text[])))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles
    WHERE profiles.id = (SELECT auth.uid())
      AND (profiles.role = ANY (ARRAY['admin'::user_role, 'kommandant'::user_role])
        OR profiles.functions && ARRAY['schriftfuehrer', 'schriftfuehrer_stv']::text[])));

ALTER POLICY "Berechtigte können Historie erstellen" ON public.beschluss_historie
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles
    WHERE profiles.id = (SELECT auth.uid())
      AND (profiles.role = ANY (ARRAY['admin'::user_role, 'kommandant'::user_role])
        OR profiles.functions && ARRAY['schriftfuehrer', 'schriftfuehrer_stv', 'kommandomitglied']::text[])));
