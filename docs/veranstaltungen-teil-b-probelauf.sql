-- =====================================================================
-- Veranstaltungen – TEIL B: PROBELAUF (NICHT AUSFÜHREN)
-- Läuft als eine Transaktion und endet mit ROLLBACK.
-- Setzt voraus, dass docs/veranstaltungen-teil-b.sql angewendet wurde.
-- =====================================================================
BEGIN;

-- Modul fuer den Probelauf sichtbar schalten (wird mit ROLLBACK zurueckgenommen)
UPDATE public.event_module_settings SET module_visible = true;


-- ---------------------------------------------------------------------
-- 0) Testpersonen und Testdaten (als Datenbankeigentümer)
-- ---------------------------------------------------------------------
INSERT INTO auth.users (id, email, aud, role) VALUES
  ('00000000-0000-4000-8000-000000000001', 'admin@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-000000000002', 'kdt@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-000000000003', 'kassier@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-000000000004', 'verant@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-000000000005', 'vertreter@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-000000000006', 'bla@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-000000000007', 'stva@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-000000000008', 'mitglieda@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-000000000009', 'helfera@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-000000000010', 'fremd@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-000000000011', 'blb@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-000000000012', 'fremd2@test.local', 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, role, functions, is_active) VALUES
  ('00000000-0000-4000-8000-000000000001', 'admin@test.local', 'Admin Test', 'admin', '{}', true),
  ('00000000-0000-4000-8000-000000000002', 'kdt@test.local', 'Kommandant Test', 'kommandant', '{}', true),
  ('00000000-0000-4000-8000-000000000003', 'kassier@test.local', 'Kassier Test', 'mitglied', '{kassier}', true),
  ('00000000-0000-4000-8000-000000000004', 'verant@test.local', 'Verantwortlich Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000005', 'vertreter@test.local', 'Vertreter Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000006', 'bla@test.local', 'Leitung A Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000007', 'stva@test.local', 'Stv A Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000008', 'mitglieda@test.local', 'Mitglied A Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000009', 'helfera@test.local', 'Helfer A Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000010', 'fremd@test.local', 'Fremd Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000011', 'blb@test.local', 'Leitung B Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000012', 'fremd2@test.local', 'Fremd Zwei Test', 'mitglied', '{}', true)
ON CONFLICT (id) DO UPDATE
  SET role = EXCLUDED.role, functions = EXCLUDED.functions, is_active = true;

-- Ab hier gilt der Admin als handelnde Person (die Trigger pruefen sie).
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

INSERT INTO public.events (id, name, starts_at, location, responsible_id, deputy_id, created_by)
VALUES ('10000000-0000-4000-8000-000000000001', 'Probelauf', now() + interval '30 days', 'Testort',
  '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005',
  '00000000-0000-4000-8000-000000000004')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.event_areas (id, event_id, name, responsible_id, deputy_id, confidential, sort_order)
VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Bereich A',
    '00000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000007', false, 1),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Bereich B',
    '00000000-0000-4000-8000-000000000011', NULL, true, 2)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.event_tasks (id, event_id, area_id, title, assignee_id, created_by) VALUES
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001', 'Aufgabe A1', '00000000-0000-4000-8000-000000000008',
    '00000000-0000-4000-8000-000000000004'),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001', 'Aufgabe A2 ohne Person', NULL,
    '00000000-0000-4000-8000-000000000004'),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002', 'Aufgabe B1 geheim', NULL,
    '00000000-0000-4000-8000-000000000004'),
  ('30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001', 'Unteraufgabe A1a', NULL,
    '00000000-0000-4000-8000-000000000004')
ON CONFLICT (id) DO NOTHING;
UPDATE public.event_tasks SET parent_task_id = '30000000-0000-4000-8000-000000000001'
  WHERE id = '30000000-0000-4000-8000-000000000004';

INSERT INTO public.event_task_helpers (event_id, task_id, user_id, created_by)
VALUES ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000004')
ON CONFLICT (task_id, user_id) DO NOTHING;

INSERT INTO public.event_members (event_id, user_id, status, invited_by, decided_by, decided_at) VALUES
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000008', 'freigegeben',
    '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004', now()),
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000009', 'freigegeben',
    '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004', now()),
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000010', 'freigegeben',
    '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004', now()),
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000012', 'freigegeben',
    '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004', now())
ON CONFLICT (event_id, user_id) DO NOTHING;

INSERT INTO public.event_need_items (id, event_id, area_id, what, created_by)
VALUES ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000001', 'Bedarfsartikel Test', '00000000-0000-4000-8000-000000000004')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.event_photos (id, event_id, task_id, storage_path, uploaded_by)
VALUES ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-000000000001/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp',
  '00000000-0000-4000-8000-000000000004')
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.objects (id, bucket_id, name, owner, owner_id, metadata, created_at, updated_at, last_accessed_at)
VALUES (gen_random_uuid(), 'event-photos',
  '10000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-000000000001/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp',
  '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004',
  '{}'::jsonb, now(), now(), now());

-- ---------------------------------------------------------------------
-- 1) FÜHRUNG / VERANTWORTLICHER / VERTRETER sehen alles
-- ---------------------------------------------------------------------
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 4 THEN
    RAISE EXCEPTION 'FEHLER 1a: Admin muss alle 4 Aufgaben sehen';
  END IF;
  IF (SELECT count(*) FROM public.event_activity_log WHERE event_id = '10000000-0000-4000-8000-000000000001') < 1 THEN
    RAISE EXCEPTION 'FEHLER 1b: Admin muss Verlauf sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 4 THEN
    RAISE EXCEPTION 'FEHLER 1c: Kassier (Fuehrung) muss alle 4 Aufgaben sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 4 THEN
    RAISE EXCEPTION 'FEHLER 1d: Verantwortlicher muss alle 4 Aufgaben sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 4 THEN
    RAISE EXCEPTION 'FEHLER 1e: Vertreter muss alle 4 Aufgaben sehen';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 2) Bereichsleitung A und Stellvertretung A sehen nur Bereich A
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 3 THEN
    RAISE EXCEPTION 'FEHLER 2a: Bereichsleitung A muss 3 Aufgaben in A sehen';
  END IF;
  IF EXISTS (SELECT 1 FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000003') THEN
    RAISE EXCEPTION 'FEHLER 2b: Bereichsleitung A darf Aufgabe B1 nicht sehen';
  END IF;
  IF (SELECT count(*) FROM public.event_photos WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 1 THEN
    RAISE EXCEPTION 'FEHLER 2c: Bereichsleitung A muss Foto in A sehen';
  END IF;
  IF (SELECT count(*) FROM storage.objects WHERE bucket_id = 'event-photos') <> 1 THEN
    RAISE EXCEPTION 'FEHLER 2d: Bereichsleitung A muss Foto-Datei in A sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 3 THEN
    RAISE EXCEPTION 'FEHLER 2e: Stellvertretung A muss gleiche Rechte wie Bereichsleitung A haben';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 3) Bereichsmitglied (Aufgabe) und Helfer sehen nur Bereich A
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 3 THEN
    RAISE EXCEPTION 'FEHLER 3a: Mitglied A muss 3 Aufgaben in A sehen';
  END IF;
  IF EXISTS (SELECT 1 FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000003') THEN
    RAISE EXCEPTION 'FEHLER 3b: Mitglied A darf Aufgabe B1 nicht sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 3 THEN
    RAISE EXCEPTION 'FEHLER 3c: Helfer A muss 3 Aufgaben in A sehen';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 4) Fremder freigegebener Beteiligter: keine Titel, nur Eckdaten
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 0 THEN
    RAISE EXCEPTION 'FEHLER 4a: Fremder darf keine Aufgaben sehen';
  END IF;
  IF (SELECT count(*) FROM public.event_photos WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 0 THEN
    RAISE EXCEPTION 'FEHLER 4b: Fremder darf keine Fotos sehen';
  END IF;
  IF (SELECT count(*) FROM storage.objects WHERE bucket_id = 'event-photos') <> 0 THEN
    RAISE EXCEPTION 'FEHLER 4c: Fremder darf keine Foto-Dateien sehen';
  END IF;
  IF (SELECT count(*) FROM public.event_activity_log WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 0 THEN
    RAISE EXCEPTION 'FEHLER 4d: Fremder darf keine Verlaufseintraege sehen';
  END IF;
  IF (SELECT task_count FROM public.event_bereich_uebersicht('10000000-0000-4000-8000-000000000001')
      WHERE area_id = '20000000-0000-4000-8000-000000000001') <> 2 THEN
    RAISE EXCEPTION 'FEHLER 4e: Uebersicht muss Anzahl Aufgaben fuer Bereich A liefern';
  END IF;
  IF (SELECT needs_help FROM public.event_bereich_uebersicht('10000000-0000-4000-8000-000000000001')
      WHERE area_id = '20000000-0000-4000-8000-000000000001') IS NOT TRUE THEN
    RAISE EXCEPTION 'FEHLER 4f: Uebersicht muss Hilfe gesucht fuer Bereich A melden';
  END IF;
  IF (SELECT task_count FROM public.event_bereich_uebersicht('10000000-0000-4000-8000-000000000001')
      WHERE area_id = '20000000-0000-4000-8000-000000000002') IS NOT NULL THEN
    RAISE EXCEPTION 'FEHLER 4g: Vertraulicher Bereich darf keine Zahlen zeigen';
  END IF;
  IF (SELECT needs_help FROM public.event_bereich_uebersicht('10000000-0000-4000-8000-000000000001')
      WHERE area_id = '20000000-0000-4000-8000-000000000002') IS NOT NULL THEN
    RAISE EXCEPTION 'FEHLER 4h: Vertraulicher Bereich darf kein Hilfe gesucht zeigen';
  END IF;
  IF (SELECT responsible_id FROM public.event_bereich_uebersicht('10000000-0000-4000-8000-000000000001')
      WHERE area_id = '20000000-0000-4000-8000-000000000002') IS NULL THEN
    RAISE EXCEPTION 'FEHLER 4i: Bereichsleitung des vertraulichen Bereichs muss sichtbar sein';
  END IF;
  IF (SELECT count(*) FROM public.event_need_items WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 1 THEN
    RAISE EXCEPTION 'FEHLER 4j: Bedarfsliste muss fuer alle Beteiligten sichtbar bleiben';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 5) INSERT ... RETURNING als Mitglied (Punkt 1)
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_id uuid;
BEGIN
  INSERT INTO public.event_tasks (event_id, area_id, title, created_by)
  VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
    'Neue Aufgabe mit RETURNING', '00000000-0000-4000-8000-000000000006')
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'FEHLER 5a: INSERT ... RETURNING muss als Mitglied die neue Aufgabe zurueckgeben';
  END IF;
  DELETE FROM public.event_tasks WHERE id = v_id;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_id uuid;
BEGIN
  INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
  VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000010', 'angefragt')
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'FEHLER 5b: INSERT ... RETURNING muss die eigene Anfrage zurueckgeben';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 6) Bereichsmitglied: anfragen, bestätigen, zurückziehen, Liste (Punkt 5)
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  BEGIN
    INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
    VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002',
      '00000000-0000-4000-8000-000000000010', 'angefragt');
    RAISE EXCEPTION 'FEHLER 6a: Anfrage fuer vertraulichen Bereich muss abgelehnt werden';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
    VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
      '00000000-0000-4000-8000-000000000008', 'angefragt');
    RAISE EXCEPTION 'FEHLER 6b: Anfrage fuer andere Person muss abgelehnt werden';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  IF (SELECT count(*) FROM public.event_area_members) <> 1 THEN
    RAISE EXCEPTION 'FEHLER 6c: Fremder darf nur die eigene Anfrage sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000012","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_area_members) <> 0 THEN
    RAISE EXCEPTION 'FEHLER 6d: Beteiligter ohne Bereichsbezug darf fremde Anfragen nicht sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_area_members SET status = 'bestaetigt'
  WHERE area_id = '20000000-0000-4000-8000-000000000001'
    AND user_id = '00000000-0000-4000-8000-000000000010';
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_area_members) <> 1 THEN
    RAISE EXCEPTION 'FEHLER 6e: Bereichsleitung A muss die Anfrage in A sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 3 THEN
    RAISE EXCEPTION 'FEHLER 6f: Bestaetigtes Bereichsmitglied muss Aufgaben in A sehen';
  END IF;
END $$;
DELETE FROM public.event_area_members
  WHERE area_id = '20000000-0000-4000-8000-000000000001'
    AND user_id = '00000000-0000-4000-8000-000000000010';
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 0 THEN
    RAISE EXCEPTION 'FEHLER 6g: Nach Rueckzug darf keine Aufgabe mehr sichtbar sein';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 7) Telefonkontakte: Zustimmung, Serverzeitpunkt, Unveränderlichkeit (Punkt 7)
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_member_contacts (event_id, user_id, phone, consent_at)
VALUES ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000008', '+43 000 000000', NULL);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_member_contacts) <> 1 THEN
    RAISE EXCEPTION 'FEHLER 7a: Eigener Kontakt muss sichtbar sein';
  END IF;
  BEGIN
    UPDATE public.event_member_contacts SET user_id = '00000000-0000-4000-8000-000000000009';
    RAISE EXCEPTION 'FEHLER 7b: Person des Kontakts darf nicht aenderbar sein';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.event_member_contacts SET event_id = '10000000-0000-4000-8000-000000000099';
    RAISE EXCEPTION 'FEHLER 7c: Veranstaltung des Kontakts darf nicht aenderbar sein';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
  END;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_member_contacts) <> 0 THEN
    RAISE EXCEPTION 'FEHLER 7d: Ohne Zustimmung darf Bereichsleitung keinen Kontakt sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_member_contacts SET consent_at = '2000-01-01 00:00:00+00';
DO $$ BEGIN
  IF (SELECT consent_at FROM public.event_member_contacts) < now() - interval '1 minute' THEN
    RAISE EXCEPTION 'FEHLER 7e: Zustimmungszeitpunkt muss der Server setzen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_member_contacts) <> 1 THEN
    RAISE EXCEPTION 'FEHLER 7f: Mit Zustimmung muss Bereichsleitung den Kontakt sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_member_contacts) <> 0 THEN
    RAISE EXCEPTION 'FEHLER 7g: Fremder darf keinen Kontakt sehen';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 8) Verlauf mit Bereichsbezug
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_activity_log
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND area_id = '20000000-0000-4000-8000-000000000001') < 1 THEN
    RAISE EXCEPTION 'FEHLER 8a: Bereichsleitung A muss Verlauf ihres Bereichs sehen';
  END IF;
  IF EXISTS (SELECT 1 FROM public.event_activity_log
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND area_id = '20000000-0000-4000-8000-000000000002') THEN
    RAISE EXCEPTION 'FEHLER 8b: Bereichsleitung A darf Verlauf von B nicht sehen';
  END IF;
  IF EXISTS (SELECT 1 FROM public.event_activity_log
      WHERE event_id = '10000000-0000-4000-8000-000000000001' AND area_id IS NULL) THEN
    RAISE EXCEPTION 'FEHLER 8c: Eintraege ohne Bereich nur fuer Fuehrung/Verantwortlicher/Vertreter';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 9) Fortschritt aus der Übersichtsfunktion (Punkt 9)
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT task_count FROM public.event_fortschritt('10000000-0000-4000-8000-000000000001')) <> 2 THEN
    RAISE EXCEPTION 'FEHLER 9a: Fortschritt fuer Mitglied darf nur nicht vertrauliche Bereiche zaehlen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT task_count FROM public.event_fortschritt('10000000-0000-4000-8000-000000000001')) <> 3 THEN
    RAISE EXCEPTION 'FEHLER 9b: Verantwortlicher muss alle Bereiche im Fortschritt sehen';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 10) Fotos: hochladen nur zu sichtbaren Aufgaben (Punkt 10)
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  BEGIN
    INSERT INTO public.event_photos (event_id, task_id, storage_path, uploaded_by)
    VALUES ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-000000000001/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.webp',
      '00000000-0000-4000-8000-000000000010');
    RAISE EXCEPTION 'FEHLER 10a: Fremder darf kein Foto zu fremder Aufgabe anlegen';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_photos (event_id, task_id, storage_path, uploaded_by)
VALUES ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-000000000001/cccccccc-cccc-4ccc-8ccc-cccccccccccc.webp',
  '00000000-0000-4000-8000-000000000006');
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_photos WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 2 THEN
    RAISE EXCEPTION 'FEHLER 10b: Bereichsleitung A muss Foto zu Aufgabe in A anlegen koennen';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies
      WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'event_photos_upload'
        AND with_check LIKE '%event_darf_aufgabe_sehen%') THEN
    RAISE EXCEPTION 'FEHLER 10c: Upload-Regel muss die sichtbare Aufgabe pruefen';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 11) Bereichsleitung darf Felder nicht ändern (Punkt 4)
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  BEGIN
    UPDATE public.event_areas SET confidential = true
      WHERE id = '20000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'FEHLER 11a: Bereichsleitung darf Vertraulichkeit nicht aendern';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.event_areas SET responsible_id = '00000000-0000-4000-8000-000000000008'
      WHERE id = '20000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'FEHLER 11b: Bereichsleitung darf Verantwortung nicht aendern';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.event_areas SET show_on_posting = false
      WHERE id = '20000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'FEHLER 11c: Bereichsleitung darf Aushang nicht aendern';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.event_areas SET deputy_id = '00000000-0000-4000-8000-000000000003'
      WHERE id = '20000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'FEHLER 11d: Nicht freigegebene Person darf nicht Stellvertretung werden';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
  END;
  UPDATE public.event_areas SET deputy_id = '00000000-0000-4000-8000-000000000008'
    WHERE id = '20000000-0000-4000-8000-000000000001';
  IF (SELECT deputy_id FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000001')
     IS DISTINCT FROM '00000000-0000-4000-8000-000000000008' THEN
    RAISE EXCEPTION 'FEHLER 11e: Freigegebene Person muss als Stellvertretung eintragbar sein';
  END IF;
  UPDATE public.event_areas SET deputy_id = '00000000-0000-4000-8000-000000000007'
    WHERE id = '20000000-0000-4000-8000-000000000001';
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 12) Verschieben zwischen Bereichen
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  BEGIN
    UPDATE public.event_tasks SET area_id = '20000000-0000-4000-8000-000000000002'
      WHERE id = '30000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'FEHLER 12a: Bereichsleitung A darf nicht in Bereich B verschieben';
  EXCEPTION WHEN insufficient_privilege OR raise_exception THEN
    IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
  END;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_tasks SET area_id = '20000000-0000-4000-8000-000000000002'
  WHERE id = '30000000-0000-4000-8000-000000000001';
DO $$ BEGIN
  IF (SELECT area_id FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000004')
     IS DISTINCT FROM '20000000-0000-4000-8000-000000000002' THEN
    RAISE EXCEPTION 'FEHLER 12b: Unteraufgabe muss mitwandern';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'FEHLER 12c: Helfer der verschobenen Aufgabe muss sie weiter sehen (er ist ihr zugeordnet)';
  END IF;
END $$;
RESET ROLE;

-- Stellvertretung A hat keinen Aufgabenbezug und darf die nach B verschobene Aufgabe nicht mehr sehen
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'FEHLER 12d: Stellvertretung A darf die nach B verschobene Aufgabe nicht mehr sehen';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 13) Abschluss: alles nur lesbar (Punkt 6)
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT public.event_abschliessen('10000000-0000-4000-8000-000000000001');
UPDATE public.event_tasks SET title = 'verboten'
  WHERE id = '30000000-0000-4000-8000-000000000002';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_tasks WHERE title = 'verboten') THEN
    RAISE EXCEPTION 'FEHLER 13a: Nach Abschluss darf nichts aenderbar sein';
  END IF;
  IF public.event_darf_bereich('10000000-0000-4000-8000-000000000001',
      '20000000-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'FEHLER 13b: Nach Abschluss keine Bearbeitungsrechte';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  BEGIN
    INSERT INTO public.event_member_contacts (event_id, user_id, phone)
    VALUES ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000008', '+43 111');
    RAISE EXCEPTION 'FEHLER 13c: Nach Abschluss darf kein Kontakt eingetragen werden';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  UPDATE public.event_member_contacts SET phone = '+43 222';
  IF EXISTS (SELECT 1 FROM public.event_member_contacts WHERE phone = '+43 222') THEN
    RAISE EXCEPTION 'FEHLER 13d: Nach Abschluss darf kein Kontakt geaendert werden';
  END IF;
  DELETE FROM public.event_member_contacts;
  IF (SELECT count(*) FROM public.event_member_contacts) <> 0 THEN
    RAISE EXCEPTION 'FEHLER 13e: Eigene Telefonnummer muss auch nach Abschluss loeschbar sein';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT public.event_wiedereroeffnen('10000000-0000-4000-8000-000000000001');
SELECT public.event_abschliessen('10000000-0000-4000-8000-000000000001');
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT public.event_wiedereroeffnen('10000000-0000-4000-8000-000000000001');
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000010', 'angefragt');
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT public.event_abschliessen('10000000-0000-4000-8000-000000000001');
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_area_members;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_area_members) <> 1 THEN
    RAISE EXCEPTION 'FEHLER 13f: Nach Abschluss darf die Anfrage nicht geloescht werden';
  END IF;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT public.event_wiedereroeffnen('10000000-0000-4000-8000-000000000001');
RESET ROLE;

-- ---------------------------------------------------------------------
-- 14) Person entfernen: Kontakt, Bereichsmitglied, Stellvertretung (Punkt 2, 3)
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_areas SET deputy_id = '00000000-0000-4000-8000-000000000008'
  WHERE id = '20000000-0000-4000-8000-000000000001';
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000008', 'angefragt');
INSERT INTO public.event_member_contacts (event_id, user_id, phone, consent_at)
VALUES ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000008', '+43 333', now());
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_members
  WHERE event_id = '10000000-0000-4000-8000-000000000001'
    AND user_id = '00000000-0000-4000-8000-000000000008';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_member_contacts
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND user_id = '00000000-0000-4000-8000-000000000008') THEN
    RAISE EXCEPTION 'FEHLER 14a: Kontakt muss beim Entfernen geloescht werden';
  END IF;
  IF EXISTS (SELECT 1 FROM public.event_area_members
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND user_id = '00000000-0000-4000-8000-000000000008') THEN
    RAISE EXCEPTION 'FEHLER 14b: Bereichsmitgliedschaft muss beim Entfernen geloescht werden';
  END IF;
  IF (SELECT deputy_id FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000001') IS NOT NULL THEN
    RAISE EXCEPTION 'FEHLER 14c: Stellvertretung muss beim Entfernen geleert werden';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 0 THEN
    RAISE EXCEPTION 'FEHLER 14d: Entfernte Person darf keine Aufgaben mehr sehen';
  END IF;
  IF public.event_darf_bereich('10000000-0000-4000-8000-000000000001',
      '20000000-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'FEHLER 14e: Entfernte Person darf keine Schreibrechte mehr haben';
  END IF;
  IF public.event_ist_bereichsleitung('10000000-0000-4000-8000-000000000001',
      '20000000-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'FEHLER 14f: Entfernte Person darf nicht mehr Bereichsleitung sein';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 15) Bereich löschen: Aufgaben bleiben, Verlauf behält den Namen
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000001';
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks
      WHERE event_id = '10000000-0000-4000-8000-000000000001' AND area_id IS NULL) <> 1 THEN
    RAISE EXCEPTION 'FEHLER 15a: Aufgaben muessen nach Bereichsloeschung erhalten bleiben';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.event_activity_log
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND area_id IS NULL AND area_name = 'Bereich A') THEN
    RAISE EXCEPTION 'FEHLER 15b: Bereichsname muss im Verlauf erhalten bleiben';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_activity_log
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND area_id IS NULL AND area_name = 'Bereich A') THEN
    RAISE EXCEPTION 'FEHLER 15c: Verlauf eines geloeschten Bereichs nur fuer Fuehrung/Verantwortlicher/Vertreter';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 16) Telefonnummern stehen nie im Verlauf
-- ---------------------------------------------------------------------
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_activity_log
      WHERE details::text LIKE '%+43 000 000000%' OR details::text LIKE '%+43 333%') THEN
    RAISE EXCEPTION 'FEHLER 16: Telefonnummer darf nicht im Verlauf stehen';
  END IF;
END $$;

-- ---------------------------------------------------------------------
-- 17) event_areas enthält keine Inhalte, die fremde Bereiche verraten (Punkt 8)
-- ---------------------------------------------------------------------
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'event_areas'
        AND column_name IN ('notes','description','comment','text')) THEN
    RAISE EXCEPTION 'FEHLER 17: event_areas hat ein Inhaltsfeld, das die SELECT-Regel verraten wuerde';
  END IF;
END $$;

-- ---------------------------------------------------------------------
-- 18) event_auto_members gibt bei UPDATE nur die geänderte Person frei (a)
-- ---------------------------------------------------------------------
-- Altbestand simulieren: Person 12 ist responsible_id von Bereich B,
-- aber kein Mitglied mehr.
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_areas SET responsible_id = '00000000-0000-4000-8000-000000000012'
  WHERE id = '20000000-0000-4000-8000-000000000002';
RESET ROLE;
ALTER TABLE public.event_members DISABLE TRIGGER trg_event_member_cleanup_del;
ALTER TABLE public.event_members DISABLE TRIGGER trg_event_member_cleanup_upd;
ALTER TABLE public.event_members DISABLE TRIGGER trg_event_member_delete_guard;
DELETE FROM public.event_members
  WHERE event_id = '10000000-0000-4000-8000-000000000001'
    AND user_id = '00000000-0000-4000-8000-000000000012';
ALTER TABLE public.event_members ENABLE TRIGGER trg_event_member_cleanup_del;
ALTER TABLE public.event_members ENABLE TRIGGER trg_event_member_cleanup_upd;
ALTER TABLE public.event_members ENABLE TRIGGER trg_event_member_delete_guard;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_areas SET deputy_id = '00000000-0000-4000-8000-000000000003'
  WHERE id = '20000000-0000-4000-8000-000000000002';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_members
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND user_id = '00000000-0000-4000-8000-000000000012') THEN
    RAISE EXCEPTION 'FEHLER 18a: Aenderung der Stellvertretung darf entfernte Bereichsverantwortung nicht wieder freigeben';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.event_members
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND user_id = '00000000-0000-4000-8000-000000000003' AND status = 'freigegeben') THEN
    RAISE EXCEPTION 'FEHLER 18b: neu eingetragene Stellvertretung muss freigegeben werden';
  END IF;
END $$;
RESET ROLE;

-- dasselbe fuer events: responsible_id bleibt unveraendert, deputy_id aendert sich
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.events SET responsible_id = '00000000-0000-4000-8000-000000000012'
  WHERE id = '10000000-0000-4000-8000-000000000001';
RESET ROLE;
ALTER TABLE public.event_members DISABLE TRIGGER trg_event_member_cleanup_del;
ALTER TABLE public.event_members DISABLE TRIGGER trg_event_member_cleanup_upd;
ALTER TABLE public.event_members DISABLE TRIGGER trg_event_member_delete_guard;
DELETE FROM public.event_members
  WHERE event_id = '10000000-0000-4000-8000-000000000001'
    AND user_id = '00000000-0000-4000-8000-000000000012';
ALTER TABLE public.event_members ENABLE TRIGGER trg_event_member_cleanup_del;
ALTER TABLE public.event_members ENABLE TRIGGER trg_event_member_cleanup_upd;
ALTER TABLE public.event_members ENABLE TRIGGER trg_event_member_delete_guard;

-- Nach dem Wechsel der Veranstaltungsverantwortung darf der Admin weiter aendern
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.events SET deputy_id = '00000000-0000-4000-8000-000000000002'
  WHERE id = '10000000-0000-4000-8000-000000000001';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_members
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND user_id = '00000000-0000-4000-8000-000000000012') THEN
    RAISE EXCEPTION 'FEHLER 18c: Aenderung der Stellvertretung darf entfernte Veranstaltungsverantwortung nicht wieder freigeben';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.event_members
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND user_id = '00000000-0000-4000-8000-000000000002' AND status = 'freigegeben') THEN
    RAISE EXCEPTION 'FEHLER 18d: neu eingetragene Stellvertretung muss freigegeben werden';
  END IF;
END $$;
UPDATE public.events SET responsible_id = '00000000-0000-4000-8000-000000000004',
  deputy_id = '00000000-0000-4000-8000-000000000005'
  WHERE id = '10000000-0000-4000-8000-000000000001';
RESET ROLE;

-- ---------------------------------------------------------------------
-- 19) Aufraeumen beim Entfernen und Ablehnen (b)
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_areas (id, event_id, name, responsible_id, deputy_id, confidential, sort_order)
VALUES ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Bereich C',
  '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000010', false, 3);
INSERT INTO public.event_tasks (id, event_id, area_id, title, assignee_id, status, created_by) VALUES
  ('30000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000003', 'C1 offen', '00000000-0000-4000-8000-000000000010', 'uebernommen',
    '00000000-0000-4000-8000-000000000004'),
  ('30000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000003', 'C2 erledigt', '00000000-0000-4000-8000-000000000010', 'erledigt',
    '00000000-0000-4000-8000-000000000004'),
  ('30000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000003', 'C3 Helfer offen', NULL, 'offen',
    '00000000-0000-4000-8000-000000000004'),
  ('30000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000003', 'C4 Helfer erledigt', NULL, 'erledigt',
    '00000000-0000-4000-8000-000000000004');
INSERT INTO public.event_task_helpers (event_id, task_id, user_id, created_by) VALUES
  ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000013',
    '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000004'),
  ('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000014',
    '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000004');
INSERT INTO public.event_need_items (id, event_id, area_id, what, buyer_id, created_by)
VALUES ('50000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000003', 'Bedarf C', '00000000-0000-4000-8000-000000000010',
  '00000000-0000-4000-8000-000000000004');
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000010', 'angefragt');
INSERT INTO public.event_member_contacts (event_id, user_id, phone, consent_at)
VALUES ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000010', '+43 444', now());
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_members
  WHERE event_id = '10000000-0000-4000-8000-000000000001'
    AND user_id = '00000000-0000-4000-8000-000000000010';
DO $$ BEGIN
  IF (SELECT responsible_id FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000003') IS NOT NULL
     OR (SELECT deputy_id FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000003') IS NOT NULL THEN
    RAISE EXCEPTION 'FEHLER 19a: Bereichsverantwortung und Stellvertretung muessen geleert werden';
  END IF;
  IF (SELECT assignee_id FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000011') IS NOT NULL
     OR (SELECT status FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000011') <> 'offen' THEN
    RAISE EXCEPTION 'FEHLER 19b: nicht erledigte Aufgabe muss ohne Person und offen sein';
  END IF;
  IF (SELECT assignee_id FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000012')
     IS DISTINCT FROM '00000000-0000-4000-8000-000000000010'
     OR (SELECT status FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000012') <> 'erledigt' THEN
    RAISE EXCEPTION 'FEHLER 19c: erledigte Aufgabe muss die Person behalten';
  END IF;
  IF EXISTS (SELECT 1 FROM public.event_task_helpers WHERE task_id = '30000000-0000-4000-8000-000000000013') THEN
    RAISE EXCEPTION 'FEHLER 19d: Helfereintrag bei nicht erledigter Aufgabe muss geloescht werden';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.event_task_helpers WHERE task_id = '30000000-0000-4000-8000-000000000014') THEN
    RAISE EXCEPTION 'FEHLER 19e: Helfereintrag bei erledigter Aufgabe muss bleiben';
  END IF;
  IF (SELECT buyer_id FROM public.event_need_items WHERE id = '50000000-0000-4000-8000-000000000011') IS NOT NULL THEN
    RAISE EXCEPTION 'FEHLER 19f: offener Bedarfseintrag muss ohne Besorger sein';
  END IF;
  IF EXISTS (SELECT 1 FROM public.event_member_contacts WHERE user_id = '00000000-0000-4000-8000-000000000010')
     OR EXISTS (SELECT 1 FROM public.event_area_members WHERE user_id = '00000000-0000-4000-8000-000000000010') THEN
    RAISE EXCEPTION 'FEHLER 19g: Kontakt und Bereichsmitgliedschaft muessen geloescht werden';
  END IF;
END $$;

-- Ablehnen raeumt ebenfalls auf
INSERT INTO public.event_tasks (id, event_id, area_id, title, assignee_id, status, created_by)
VALUES ('30000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000003', 'C5 Ablehnung', '00000000-0000-4000-8000-000000000009', 'offen',
  '00000000-0000-4000-8000-000000000004');
UPDATE public.event_members SET status = 'abgelehnt'
  WHERE event_id = '10000000-0000-4000-8000-000000000001'
    AND user_id = '00000000-0000-4000-8000-000000000009';
DO $$ BEGIN
  IF (SELECT assignee_id FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000015') IS NOT NULL
     OR (SELECT status FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000015') <> 'offen' THEN
    RAISE EXCEPTION 'FEHLER 19h: Ablehnen muss die Aufgabe freigeben';
  END IF;
END $$;

-- Verantwortlicher und Vertreter duerfen nicht entfernt werden
DO $$ BEGIN
  BEGIN
    DELETE FROM public.event_members
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND user_id = '00000000-0000-4000-8000-000000000004';
    RAISE EXCEPTION 'FEHLER 19i: Verantwortlicher darf nicht entfernbar sein';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.event_members SET status = 'abgelehnt'
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND user_id = '00000000-0000-4000-8000-000000000005';
    RAISE EXCEPTION 'FEHLER 19j: Vertreter darf nicht abgelehnt werden';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'FEHLER%' THEN RAISE; END IF;
  END;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 20) Statistik-Tabelle event_area_stats (Punkt 3)
-- ---------------------------------------------------------------------
-- 20.1 Zwei frische Bereiche: D (nicht vertraulich) und E (vertraulich)
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_areas (id, event_id, name, confidential, sort_order) VALUES
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'Bereich D', false, 4),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', 'Bereich E', true, 5);
INSERT INTO public.event_tasks (id, event_id, area_id, title, created_by) VALUES
  ('30000000-0000-4000-8000-000000000021', '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000004', 'D1', '00000000-0000-4000-8000-000000000004'),
  ('30000000-0000-4000-8000-000000000022', '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000005', 'E1', '00000000-0000-4000-8000-000000000004');
RESET ROLE;

-- Vergleichsfunktion: Statistik gegen direkte Zaehlung
CREATE FUNCTION pg_temp.stats_ok(p_msg text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_bad int;
BEGIN
  SELECT count(*) INTO v_bad
  FROM public.event_areas a
  LEFT JOIN public.event_area_stats s ON s.area_id = a.id
  WHERE s.area_id IS NULL
     OR s.task_count <> (SELECT count(*) FROM public.event_tasks t
           WHERE t.area_id = a.id AND t.parent_task_id IS NULL)
     OR s.done_count <> (SELECT count(*) FROM public.event_tasks t
           WHERE t.area_id = a.id AND t.parent_task_id IS NULL AND t.status = 'erledigt')
     OR s.needs_help <> EXISTS (SELECT 1 FROM public.event_tasks t
           WHERE t.area_id = a.id AND t.status <> 'erledigt' AND t.assignee_id IS NULL);
  IF v_bad > 0 THEN
    RAISE EXCEPTION '%: Statistik weicht bei % Bereichen von der direkten Zaehlung ab', p_msg, v_bad;
  END IF;
END $$;
SELECT pg_temp.stats_ok('FEHLER 20a: nach dem Anlegen');

-- 20.2 Mitglied ohne Zugriff auf den vertraulichen Bereich E
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_area_stats
      WHERE area_id = '20000000-0000-4000-8000-000000000005') THEN
    RAISE EXCEPTION 'FEHLER 20b: Mitglied ohne Zugriff darf die Zahlen eines vertraulichen Bereichs nicht lesen';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.event_area_stats
      WHERE area_id = '20000000-0000-4000-8000-000000000004') THEN
    RAISE EXCEPTION 'FEHLER 20c: Mitglied muss die Zahlen eines nicht vertraulichen Bereichs sehen';
  END IF;
  BEGIN
    INSERT INTO public.event_area_stats (area_id, event_id, task_count, done_count, needs_help)
    VALUES ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 99, 99, true);
    RAISE EXCEPTION 'FEHLER 20d: Mitglied darf event_area_stats nicht schreiben';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    UPDATE public.event_area_stats SET task_count = 99
      WHERE area_id = '20000000-0000-4000-8000-000000000004';
    RAISE EXCEPTION 'FEHLER 20e: Mitglied darf event_area_stats nicht aendern';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  IF (SELECT task_count FROM public.event_area_stats
      WHERE area_id = '20000000-0000-4000-8000-000000000004') <> 1 THEN
    RAISE EXCEPTION 'FEHLER 20e: Mitglied darf event_area_stats nicht aendern';
  END IF;
  BEGIN
    DELETE FROM public.event_area_stats
      WHERE area_id = '20000000-0000-4000-8000-000000000004';
    RAISE EXCEPTION 'FEHLER 20f: Mitglied darf event_area_stats nicht loeschen';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  IF NOT EXISTS (SELECT 1 FROM public.event_area_stats
      WHERE area_id = '20000000-0000-4000-8000-000000000004') THEN
    RAISE EXCEPTION 'FEHLER 20f: Mitglied darf event_area_stats nicht loeschen';
  END IF;
END $$;
RESET ROLE;

-- 20.3 Erledigen
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_tasks SET status = 'erledigt'
  WHERE id = '30000000-0000-4000-8000-000000000021';
RESET ROLE;
SELECT pg_temp.stats_ok('FEHLER 20g: nach dem Erledigen');

-- 20.4 Verschieben mit Unteraufgabe
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_tasks (id, event_id, area_id, parent_task_id, title, created_by)
VALUES ('30000000-0000-4000-8000-000000000023', '10000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000021', 'D1a',
  '00000000-0000-4000-8000-000000000004');
UPDATE public.event_tasks SET area_id = '20000000-0000-4000-8000-000000000005'
  WHERE id = '30000000-0000-4000-8000-000000000021';
RESET ROLE;
SELECT pg_temp.stats_ok('FEHLER 20h: nach dem Verschieben mit Unteraufgabe');
DO $$ BEGIN
  IF (SELECT task_count FROM public.event_area_stats
      WHERE area_id = '20000000-0000-4000-8000-000000000004') <> 0
     OR (SELECT task_count FROM public.event_area_stats
      WHERE area_id = '20000000-0000-4000-8000-000000000005') <> 2 THEN
    RAISE EXCEPTION 'FEHLER 20i: Zahlen nach dem Verschieben falsch (D=0, E=2 erwartet)';
  END IF;
END $$;

-- 20.5 Aufgabe loeschen
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000021';
RESET ROLE;
SELECT pg_temp.stats_ok('FEHLER 20j: nach dem Loeschen einer Aufgabe');

-- 20.6 Bereich E loeschen
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000005';
RESET ROLE;
SELECT pg_temp.stats_ok('FEHLER 20k: nach dem Loeschen eines Bereichs');
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_area_stats
      WHERE area_id = '20000000-0000-4000-8000-000000000005') THEN
    RAISE EXCEPTION 'FEHLER 20l: Statistikzeile eines geloeschten Bereichs muss verschwinden';
  END IF;
END $$;

-- Alles zurücknehmen
ROLLBACK;
