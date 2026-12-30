-- =====================================================================
-- Veranstaltungen – TEIL B: PROBELAUF (NICHT AUSFÜHREN)
-- Läuft als eine Transaktion und endet mit ROLLBACK.
-- Setzt voraus, dass docs/veranstaltungen-teil-b.sql angewendet wurde.
-- =====================================================================
BEGIN;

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
  ('00000000-0000-4000-8000-000000000011', 'blb@test.local', 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, role, functions, is_active) VALUES
  ('00000000-0000-4000-8000-000000000001', 'admin@test.local', 'Admin Test', 'admin', '{}', true),
  ('00000000-0000-4000-8000-000000000002', 'kdt@test.local', 'Kommandant Test', 'kommandant', '{}', true),
  ('00000000-0000-4000-8000-000000000003', 'kassier@test.local', 'Kassier Test', 'kassier', '{}', true),
  ('00000000-0000-4000-8000-000000000004', 'verant@test.local', 'Verantwortlich Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000005', 'vertreter@test.local', 'Vertreter Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000006', 'bla@test.local', 'Leitung A Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000007', 'stva@test.local', 'Stv A Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000008', 'mitglieda@test.local', 'Mitglied A Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000009', 'helfera@test.local', 'Helfer A Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000010', 'fremd@test.local', 'Fremd Test', 'mitglied', '{}', true),
  ('00000000-0000-4000-8000-000000000011', 'blb@test.local', 'Leitung B Test', 'mitglied', '{}', true)
ON CONFLICT (id) DO UPDATE
  SET role = EXCLUDED.role, functions = EXCLUDED.functions, is_active = true;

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
-- 5) Bereichsmitglied anfragen / bestätigen / zurückziehen
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000010', 'angefragt');
DO $$ BEGIN
  BEGIN
    INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
    VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002',
      '00000000-0000-4000-8000-000000000010', 'angefragt');
    RAISE EXCEPTION 'FEHLER 5a: Anfrage fuer vertraulichen Bereich muss abgelehnt werden';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.event_area_members (event_id, area_id, user_id, status)
    VALUES ('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
      '00000000-0000-4000-8000-000000000008', 'angefragt');
    RAISE EXCEPTION 'FEHLER 5b: Anfrage fuer andere Person muss abgelehnt werden';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_area_members SET status = 'bestaetigt'
  WHERE area_id = '20000000-0000-4000-8000-000000000001'
    AND user_id = '00000000-0000-4000-8000-000000000010';
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 3 THEN
    RAISE EXCEPTION 'FEHLER 5c: Bestaetigtes Bereichsmitglied muss Aufgaben in A sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.event_area_members
  WHERE area_id = '20000000-0000-4000-8000-000000000001'
    AND user_id = '00000000-0000-4000-8000-000000000010';
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks WHERE event_id = '10000000-0000-4000-8000-000000000001') <> 0 THEN
    RAISE EXCEPTION 'FEHLER 5d: Nach Rueckzug darf keine Aufgabe mehr sichtbar sein';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 6) Telefonkontakte
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.event_member_contacts (event_id, user_id, phone, consent_at)
VALUES ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000008', '+43 000 000000', NULL);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_member_contacts) <> 1 THEN
    RAISE EXCEPTION 'FEHLER 6a: Eigener Kontakt muss sichtbar sein';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_member_contacts) <> 0 THEN
    RAISE EXCEPTION 'FEHLER 6b: Ohne Zustimmung darf Bereichsleitung keinen Kontakt sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
UPDATE public.event_member_contacts SET consent_at = now();
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_member_contacts) <> 1 THEN
    RAISE EXCEPTION 'FEHLER 6c: Mit Zustimmung muss Bereichsleitung den Kontakt sehen';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_member_contacts) <> 0 THEN
    RAISE EXCEPTION 'FEHLER 6d: Fremder darf keinen Kontakt sehen';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 7) Verlauf mit Bereichsbezug
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_activity_log
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND area_id = '20000000-0000-4000-8000-000000000001') < 1 THEN
    RAISE EXCEPTION 'FEHLER 7a: Bereichsleitung A muss Verlauf ihres Bereichs sehen';
  END IF;
  IF EXISTS (SELECT 1 FROM public.event_activity_log
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND area_id = '20000000-0000-4000-8000-000000000002') THEN
    RAISE EXCEPTION 'FEHLER 7b: Bereichsleitung A darf Verlauf von B nicht sehen';
  END IF;
  IF EXISTS (SELECT 1 FROM public.event_activity_log
      WHERE event_id = '10000000-0000-4000-8000-000000000001' AND area_id IS NULL) THEN
    RAISE EXCEPTION 'FEHLER 7c: Eintraege ohne Bereich nur fuer Fuehrung/Verantwortlicher/Vertreter';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 8) Verschieben zwischen Bereichen
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  BEGIN
    UPDATE public.event_tasks SET area_id = '20000000-0000-4000-8000-000000000002'
      WHERE id = '30000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'FEHLER 8a: Bereichsleitung A darf nicht in Bereich B verschieben';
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
    RAISE EXCEPTION 'FEHLER 8b: Unteraufgabe muss mitwandern';
  END IF;
END $$;
RESET ROLE;

-- Helfer verliert seinen einzigen Bezug
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000009","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_tasks WHERE id = '30000000-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'FEHLER 8c: Helfer darf verschobene Aufgabe nicht mehr sehen';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 9) Abschluss: alles nur lesbar
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT public.event_abschliessen('10000000-0000-4000-8000-000000000001');
UPDATE public.event_tasks SET title = 'verboten'
  WHERE id = '30000000-0000-4000-8000-000000000002';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_tasks WHERE title = 'verboten') THEN
    RAISE EXCEPTION 'FEHLER 9a: Nach Abschluss darf nichts aenderbar sein';
  END IF;
  IF public.event_darf_bereich('10000000-0000-4000-8000-000000000001',
      '20000000-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'FEHLER 9b: Nach Abschluss keine Bearbeitungsrechte';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 10) Bereich löschen: Aufgaben bleiben, werden bereichslos
-- ---------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT public.event_wiedereroeffnen('10000000-0000-4000-8000-000000000001');
DELETE FROM public.event_areas WHERE id = '20000000-0000-4000-8000-000000000001';
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks
      WHERE event_id = '10000000-0000-4000-8000-000000000001' AND area_id IS NULL) <> 2 THEN
    RAISE EXCEPTION 'FEHLER 10a: Aufgaben muessen nach Bereichsloeschung erhalten bleiben';
  END IF;
END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.event_tasks
      WHERE event_id = '10000000-0000-4000-8000-000000000001' AND area_id IS NULL) <> 0 THEN
    RAISE EXCEPTION 'FEHLER 10b: Bereichslose Aufgaben nur fuer Fuehrung/Verantwortlicher';
  END IF;
END $$;
RESET ROLE;

-- ---------------------------------------------------------------------
-- 11) Kontakt wird beim Entfernen der Person geloescht
-- ---------------------------------------------------------------------
DELETE FROM public.event_members
  WHERE event_id = '10000000-0000-4000-8000-000000000001'
    AND user_id = '00000000-0000-4000-8000-000000000008';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_member_contacts
      WHERE event_id = '10000000-0000-4000-8000-000000000001'
        AND user_id = '00000000-0000-4000-8000-000000000008') THEN
    RAISE EXCEPTION 'FEHLER 11: Kontakt muss beim Entfernen geloescht werden';
  END IF;
END $$;

-- ---------------------------------------------------------------------
-- 12) Telefonnummern stehen nie im Verlauf
-- ---------------------------------------------------------------------
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.event_activity_log
      WHERE details::text LIKE '%+43 000 000000%') THEN
    RAISE EXCEPTION 'FEHLER 12: Telefonnummer darf nicht im Verlauf stehen';
  END IF;
END $$;

-- Alles zurücknehmen
ROLLBACK;
