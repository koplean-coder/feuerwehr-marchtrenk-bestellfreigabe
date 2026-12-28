INSERT INTO public.function_module_permissions (function_name, module_key)
SELECT f, k FROM unnest(ARRAY['bekleidung','lieferanten_erfassen','erweitertes_kommando','schriftfuehrer_stv','gruppenkommandant','jugendwartstv','drohnenverantwortlicher']) AS f
CROSS JOIN unnest(ARRAY['teilnahme_veranstaltung','formulargenerator','leihvertraege','ausgabenabrechnung']) AS k
ON CONFLICT DO NOTHING;