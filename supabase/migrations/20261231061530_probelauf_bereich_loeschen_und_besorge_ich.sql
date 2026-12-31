BEGIN;

-- ===== REGELN (Probelauf) =====
CREATE OR REPLACE FUNCTION public.event_need_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_alt jsonb := to_jsonb(OLD);
  v_neu jsonb := to_jsonb(NEW);
BEGIN
  IF v_uid IS NULL OR current_setting('app.event_cleanup', true) = '1' THEN
    RETURN NEW;
  END IF;
  IF NEW.event_id IS DISTINCT FROM OLD.event_id THEN
    RAISE EXCEPTION 'Veranstaltung nicht aenderbar';
  END IF;
  IF NEW.area_id IS NULL AND OLD.area_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.event_areas a WHERE a.id = OLD.area_id) THEN
    IF (v_neu - 'area_id' - 'updated_at') IS DISTINCT FROM (v_alt - 'area_id' - 'updated_at') THEN
      RAISE EXCEPTION 'Nur der geloeschte Bereich darf entfallen';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.area_id IS DISTINCT FROM OLD.area_id
     AND NOT (public.event_darf_bereich(OLD.event_id, NEW.area_id)
              AND public.event_darf_bereich(NEW.event_id, NEW.area_id)) THEN
    RAISE EXCEPTION 'Keine Berechtigung im Zielbereich';
  END IF;
  IF public.event_darf_bereich(OLD.event_id, OLD.area_id)
     AND public.event_darf_bereich(NEW.event_id, NEW.area_id) THEN
    RETURN NEW;
  END IF;
  IF (v_neu - 'buyer_id' - 'status' - 'notes' - 'updated_at')
     IS DISTINCT FROM (v_alt - 'buyer_id' - 'status' - 'notes' - 'updated_at') THEN
    RAISE EXCEPTION 'Nur Status, Bemerkung und Besorger aenderbar';
  END IF;
  IF OLD.buyer_id IS NULL THEN
    IF NEW.buyer_id IS DISTINCT FROM v_uid
       OR (v_neu - 'buyer_id' - 'updated_at') IS DISTINCT FROM (v_alt - 'buyer_id' - 'updated_at') THEN
      RAISE EXCEPTION 'Beim Uebernehmen darf nur der Besorger gesetzt werden';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.buyer_id = v_uid THEN
    IF NEW.buyer_id IS NOT NULL AND NEW.buyer_id <> v_uid THEN
      RAISE EXCEPTION 'Eintrag nur an sich selbst oder freigeben';
    END IF;
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Nur der Besorger oder die Bereichsleitung darf aendern';
END;
$$;

CREATE POLICY event_need_items_update_uebernehmen ON public.event_need_items
  FOR UPDATE TO authenticated
  USING (public.event_modul_sichtbar() AND public.event_offen(event_id) AND buyer_id IS NULL
         AND public.event_ist_teilnehmer(event_id, (SELECT auth.uid())))
  WITH CHECK (public.event_modul_sichtbar() AND public.event_offen(event_id)
         AND buyer_id = (SELECT auth.uid())
         AND public.event_ist_teilnehmer(event_id, (SELECT auth.uid())));

CREATE POLICY event_need_items_update_freigeben ON public.event_need_items
  FOR UPDATE TO authenticated
  USING (public.event_modul_sichtbar() AND public.event_offen(event_id)
         AND buyer_id = (SELECT auth.uid())
         AND public.event_ist_teilnehmer(event_id, (SELECT auth.uid())))
  WITH CHECK (public.event_modul_sichtbar() AND public.event_offen(event_id)
         AND (buyer_id IS NULL OR buyer_id = (SELECT auth.uid()))
         AND public.event_ist_teilnehmer(event_id, (SELECT auth.uid())));

DROP POLICY command_decision_votes_delete ON public.command_decision_votes;
CREATE POLICY command_decision_votes_delete ON public.command_decision_votes
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.command_decisions d
                WHERE d.id = command_decision_votes.decision_id AND d.voting_status = 'open'));

DROP POLICY command_decision_item_votes_delete ON public.command_decision_item_votes;
CREATE POLICY command_decision_item_votes_delete ON public.command_decision_item_votes
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.command_decision_items i
                JOIN public.command_decisions d ON d.id = i.decision_id
                WHERE i.id = command_decision_item_votes.item_id AND d.voting_status = 'open'));

-- ===== TESTDATEN =====
SELECT set_config('request.jwt.claims', '{"sub":"3bdb4d20-7630-4bc3-b546-364254a4809c","role":"authenticated"}', true);
INSERT INTO public.events (id, name, starts_at, location, responsible_id, status, created_by) VALUES
 ('e1000000-0000-4000-8000-000000000001','Probelauf','2027-01-02 10:00+01','Testort','3bdb4d20-7630-4bc3-b546-364254a4809c','planung','3bdb4d20-7630-4bc3-b546-364254a4809c');
INSERT INTO public.event_areas (id, event_id, name, responsible_id, deputy_id, confidential, created_by) VALUES
 ('a1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000001','A1',NULL,NULL,false,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('a1000000-0000-4000-8000-000000000002','e1000000-0000-4000-8000-000000000001','A2','08920d11-ff4d-4ec5-8708-1e2064c55da4','0ca8e432-e5b3-444b-ade8-5907b0b69fb7',false,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('a1000000-0000-4000-8000-000000000006','e1000000-0000-4000-8000-000000000001','A6','08920d11-ff4d-4ec5-8708-1e2064c55da4',NULL,false,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('a1000000-0000-4000-8000-000000000007','e1000000-0000-4000-8000-000000000001','A7','08920d11-ff4d-4ec5-8708-1e2064c55da4',NULL,false,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('a1000000-0000-4000-8000-000000000008','e1000000-0000-4000-8000-000000000001','A8',NULL,NULL,false,'3bdb4d20-7630-4bc3-b546-364254a4809c');
INSERT INTO public.event_members (event_id, user_id, status, invited_by) VALUES
 ('e1000000-0000-4000-8000-000000000001','d5dde550-9992-4a38-882e-8b9cc061e61e','freigegeben','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('e1000000-0000-4000-8000-000000000001','60aedcf6-fa7e-4fca-9828-0092a69d5e77','freigegeben','3bdb4d20-7630-4bc3-b546-364254a4809c');
INSERT INTO public.event_need_items (id, event_id, area_id, what, quantity, status, buyer_id, created_by) VALUES
 ('b1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N1 frei',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000002','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N2 frei',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000003','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N3 mein',1,'offen','d5dde550-9992-4a38-882e-8b9cc061e61e','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000004','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N4 vergeben',1,'offen','60aedcf6-fa7e-4fca-9828-0092a69d5e77','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000005','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N5 frei',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000006','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N6 mein',1,'offen','d5dde550-9992-4a38-882e-8b9cc061e61e','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000007','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N7 BL eigen',1,'offen','08920d11-ff4d-4ec5-8708-1e2064c55da4','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000008','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000006','N8 A6 frei',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000009','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000006','N9 A6 BL',1,'offen','08920d11-ff4d-4ec5-8708-1e2064c55da4','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000010','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000006','N10 A6 fremd',1,'offen','60aedcf6-fa7e-4fca-9828-0092a69d5e77','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000011','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000007','N11 A7 frei',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000012','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000007','N12 A7 BL',1,'offen','08920d11-ff4d-4ec5-8708-1e2064c55da4','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000013','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000007','N13 A7 fremd',1,'offen','60aedcf6-fa7e-4fca-9828-0092a69d5e77','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000014','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000008','N14 A8 frei',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000015','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000008','N15 A8 eigen',1,'offen','3bdb4d20-7630-4bc3-b546-364254a4809c','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000016','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000008','N16 A8 fremd',1,'offen','60aedcf6-fa7e-4fca-9828-0092a69d5e77','3bdb4d20-7630-4bc3-b546-364254a4809c');

-- ===== PRUEFGERUEST =====
CREATE TABLE public.probelauf_bericht (nr text, pruefung text, erwartet text, ergebnis text);
CREATE POLICY probelauf_bericht_ins ON public.probelauf_bericht FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY probelauf_bericht_sel ON public.probelauf_bericht FOR SELECT TO authenticated USING (true);

CREATE FUNCTION public.probelauf_als(p_uid uuid, p_sql text) RETURNS int LANGUAGE plpgsql AS $$
DECLARE n int;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  BEGIN
    EXECUTE p_sql;
    GET DIAGNOSTICS n = ROW_COUNT;
  EXCEPTION WHEN others THEN
    n := -1;
  END;
  RETURN n;
END $$;

CREATE FUNCTION public.probelauf_erwarte(p_nr text, p_pruefung text, p_uid uuid, p_sql text, p_erlaubt boolean) RETURNS void LANGUAGE plpgsql AS $$
DECLARE n int;
BEGIN
  n := public.probelauf_als(p_uid, p_sql);
  IF p_erlaubt AND n <> 1 THEN RAISE EXCEPTION 'FEHLER %: erlaubt erwartet, Ergebnis %', p_nr, n; END IF;
  IF NOT p_erlaubt AND n NOT IN (0, -1) THEN RAISE EXCEPTION 'FEHLER %: abgelehnt erwartet, Ergebnis %', p_nr, n; END IF;
  INSERT INTO public.probelauf_bericht VALUES (p_nr, p_pruefung, CASE WHEN p_erlaubt THEN 'erlaubt' ELSE 'abgelehnt' END,
    CASE WHEN n = 1 THEN 'erlaubt (1 Zeile)' WHEN n = 0 THEN 'abgelehnt (0 Zeilen)' ELSE 'abgelehnt (Fehler)' END);
END $$;

GRANT EXECUTE ON FUNCTION public.probelauf_als(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.probelauf_erwarte(text, text, uuid, text, boolean) TO authenticated;
GRANT INSERT ON public.probelauf_bericht TO authenticated;

-- P9: Sonderfall Bereich geloescht, Ausloeser = Bereichsleitung (ohne RLS, nur Triggerpruefung)
DO $$
DECLARE n int;
BEGIN
  PERFORM set_config('request.jwt.claims', '{"sub":"08920d11-ff4d-4ec5-8708-1e2064c55da4","role":"authenticated"}', true);
  DELETE FROM public.event_areas WHERE id = 'a1000000-0000-4000-8000-000000000006';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'FEHLER P9: Bereichsloesung mit Bereichsleitung als Ausloeser, Ergebnis %', n; END IF;
  IF (SELECT count(*) FROM public.event_need_items WHERE id IN ('b1000000-0000-4000-8000-000000000008','b1000000-0000-4000-8000-000000000009','b1000000-0000-4000-8000-000000000010') AND area_id IS NULL) <> 3 THEN
    RAISE EXCEPTION 'FEHLER P9: Bedarfe nach Bereichsloesung nicht ohne Bereich';
  END IF;
  INSERT INTO public.probelauf_bericht VALUES ('P9','Sonderfall Bereich geloescht (Bereichsleitung als Ausloeser, ohne RLS)','erlaubt','erlaubt (1 Zeile, 3 Bedarfe ohne Bereich)');
END $$;

SET LOCAL ROLE authenticated;

SELECT public.probelauf_erwarte('P1','Mitglied uebernimmt freien Eintrag','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET buyer_id='d5dde550-9992-4a38-882e-8b9cc061e61e' WHERE id='b1000000-0000-4000-8000-000000000001'$t$, true);
SELECT public.probelauf_erwarte('P2','Mitglied gibt eigenen Eintrag frei','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET buyer_id=NULL WHERE id='b1000000-0000-4000-8000-000000000003'$t$, true);
SELECT public.probelauf_erwarte('P5a','Mitglied uebernimmt + aendert Menge','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET buyer_id='d5dde550-9992-4a38-882e-8b9cc061e61e', quantity=5 WHERE id='b1000000-0000-4000-8000-000000000002'$t$, false);
SELECT public.probelauf_erwarte('P6','Besorger setzt eigenen Eintrag auf organisiert','60aedcf6-fa7e-4fca-9828-0092a69d5e77',$t$UPDATE public.event_need_items SET status='organisiert' WHERE id='b1000000-0000-4000-8000-000000000004'$t$, true);
SELECT public.probelauf_erwarte('P7','Bereichsleitung loescht eigenen Bereich (RLS heute)','08920d11-ff4d-4ec5-8708-1e2064c55da4',$t$DELETE FROM public.event_areas WHERE id='a1000000-0000-4000-8000-000000000007'$t$, false);
SELECT public.probelauf_erwarte('P8','Verantwortlicher loescht Bereich mit freiem, eigenem und fremdem Bedarf','3bdb4d20-7630-4bc3-b546-364254a4809c',$t$DELETE FROM public.event_areas WHERE id='a1000000-0000-4000-8000-000000000008'$t$, true);
SELECT public.probelauf_erwarte('P10','Mitglied setzt area_id eines freien Eintrags auf NULL','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET area_id=NULL WHERE id='b1000000-0000-4000-8000-000000000005'$t$, false);
SELECT public.probelauf_erwarte('P11','Mitglied setzt area_id eines selbst uebernommenen Eintrags auf NULL','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET area_id=NULL WHERE id='b1000000-0000-4000-8000-000000000006'$t$, false);
SELECT public.probelauf_erwarte('P12','Bereichsleitung verschiebt selbst uebernommenen Eintrag aus fremdem Bereich in eigenen','08920d11-ff4d-4ec5-8708-1e2064c55da4',$t$UPDATE public.event_need_items SET area_id='a1000000-0000-4000-8000-000000000002' WHERE id='b1000000-0000-4000-8000-000000000007'$t$, false);

RESET ROLE;
DO $$
BEGIN
  IF (SELECT count(*) FROM public.event_need_items WHERE id IN ('b1000000-0000-4000-8000-000000000014','b1000000-0000-4000-8000-000000000015','b1000000-0000-4000-8000-000000000016') AND area_id IS NULL) <> 3 THEN
    RAISE EXCEPTION 'FEHLER P8: Bedarfe nach Bereichsloesung nicht ohne Bereich';
  END IF;
END $$;
SELECT nr, pruefung, erwartet, ergebnis FROM public.probelauf_bericht ORDER BY nr;
ROLLBACK;
