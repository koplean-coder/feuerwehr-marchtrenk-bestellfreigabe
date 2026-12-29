-- Kdt-Stv standardmäßig bei Sitzungen sichtbar (Menü + Sitzungen)
UPDATE public.settings
SET value = (
  SELECT to_jsonb(array_agg(DISTINCT r))::text FROM (
    SELECT jsonb_array_elements_text(value::jsonb) AS r
    UNION SELECT 'kdt_stellvertreter'
    UNION SELECT 'kommandant_stv'
    UNION SELECT 'kommandant_stellvertreter'
  ) x
)
WHERE key = 'sitzungen_view_roles';