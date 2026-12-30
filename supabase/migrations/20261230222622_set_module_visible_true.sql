-- Einmalige, freigegebene Datenänderung: Modul für Eingeladene öffnen.
-- notifications_enabled bleibt unverändert (false).
UPDATE public.event_module_settings
SET module_visible = true, updated_at = now()
WHERE id = true AND notifications_enabled = false;
