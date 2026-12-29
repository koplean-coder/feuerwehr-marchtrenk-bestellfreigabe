-- Rollen-Testkonten für die Rollen-Testmatrix einrichten
UPDATE public.profiles SET role = 'nutzer', functions = ARRAY[]::text[], is_active = true, access_level = 'full' WHERE id = 'b5e23463-6edf-4ddb-8c08-e822f8e49169';
UPDATE public.profiles SET role = 'mitglied', functions = ARRAY[]::text[], is_active = true, access_level = 'full' WHERE id = '2f9d5c0a-9d0e-49a5-a363-d198b9f6f09c';
UPDATE public.profiles SET role = 'mitglied', functions = ARRAY['kdt_stellvertreter']::text[], is_active = true, access_level = 'full' WHERE id = '68978d64-b41e-4fde-b5bd-33b8f0a3d00d';
UPDATE public.profiles SET role = 'mitglied', functions = ARRAY['schriftfuehrer']::text[], is_active = true, access_level = 'full' WHERE id = '028db44f-6721-42da-a0f2-2cc6be8eeb10';
UPDATE public.profiles SET role = 'mitglied', functions = ARRAY['kassier']::text[], is_active = true, access_level = 'full' WHERE id = '3e74b6aa-0fe6-472f-8b6d-2fe5905e2059';
UPDATE public.profiles SET role = 'admin', functions = ARRAY[]::text[], is_active = true, access_level = 'full' WHERE id = '25367b61-a009-4612-83ac-9d9f62e9fc2b';