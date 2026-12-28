-- Verwalter: Admin, Kommandant, Kdt-Stellvertreter, Schriftführer (+Stv)
CREATE OR REPLACE FUNCTION public.ist_beschluss_verwalter()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role::text IN ('admin','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
        WHERE lower(f) IN ('schriftfuehrer','schriftfuehrer_stv','kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter','kommandant_od_kommandant_stv'))));
$$;
GRANT EXECUTE ON FUNCTION public.ist_beschluss_verwalter() TO authenticated;

-- Bearbeiten im Register: einheitlich über den Verwalter-Helfer (inkl. Kdt-Stv)
DROP POLICY IF EXISTS "Berechtigte können Beschlüsse aktualisieren" ON public.beschluss_register;
CREATE POLICY "Berechtigte können Beschlüsse aktualisieren" ON public.beschluss_register
  FOR UPDATE TO authenticated
  USING (public.ist_beschluss_verwalter())
  WITH CHECK (public.ist_beschluss_verwalter());

-- Verlauf nur lesbar, wenn auch der Beschluss selbst lesbar ist
DROP POLICY IF EXISTS "Authentifizierte können Historie lesen" ON public.beschluss_historie;
CREATE POLICY "Historie lesen" ON public.beschluss_historie
  FOR SELECT TO authenticated
  USING (
    public.ist_beschluss_kommando()
    OR EXISTS (SELECT 1 FROM public.beschluss_register b
      WHERE b.id = beschluss_historie.beschluss_id
        AND b.nur_kommando = false AND b.pruef_status = 'freigegeben' AND b.status <> 'storniert')
  );
CREATE INDEX IF NOT EXISTS idx_beschluss_historie_beschluss ON public.beschluss_historie(beschluss_id);

-- Register für Mitglieder freischalten
UPDATE public.settings
  SET value = (SELECT to_jsonb(array_agg(DISTINCT r))::text FROM (
    SELECT jsonb_array_elements_text(value::jsonb) r UNION SELECT 'mitglied') x)
  WHERE key = 'beschluss_register_view_roles';

UPDATE public.settings
  SET value = (value::jsonb || jsonb_build_object('mitglied', jsonb_build_array('gesamt','gueltig','aufgehoben','abgelaufen')))::text
  WHERE key = 'beschluss_register_cards_by_role' AND NOT (value::jsonb ? 'mitglied');