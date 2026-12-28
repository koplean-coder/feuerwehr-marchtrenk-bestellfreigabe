CREATE TABLE IF NOT EXISTS public.function_module_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  function_name text NOT NULL,
  module_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (function_name, module_key)
);
ALTER TABLE public.function_module_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view function_module_permissions" ON public.function_module_permissions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin and Kommandant can insert function_module_permissions" ON public.function_module_permissions
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin', 'kommandant')));

CREATE POLICY "Admin and Kommandant can delete function_module_permissions" ON public.function_module_permissions
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role IN ('admin', 'kommandant')));

CREATE INDEX IF NOT EXISTS idx_fmp_function ON public.function_module_permissions(function_name);

-- Fehlende Standard-Zeilen (Rolle nutzer) ergänzen, damit alle Module einstellbar sind
INSERT INTO public.module_permissions (role, module_key, module_label, has_access)
SELECT 'nutzer', k, l, false FROM (VALUES ('uebungsplan', 'Übungsplan')) AS v(k, l)
WHERE NOT EXISTS (SELECT 1 FROM public.module_permissions m WHERE m.role = 'nutzer' AND m.module_key = v.k);

-- Bestehende Mitglieder behalten ihren bisherigen Zugriff über ihre Funktionen
INSERT INTO public.function_module_permissions (function_name, module_key)
SELECT f, k FROM unnest(ARRAY['bekleidung','lieferanten_erfassen','erweitertes_kommando','schriftfuehrer_stv','gruppenkommandant','jugendwartstv','drohnenverantwortlicher']) AS f
CROSS JOIN unnest(ARRAY['bestellungen','lieferanten','freigaben','formulare']) AS k
ON CONFLICT DO NOTHING;