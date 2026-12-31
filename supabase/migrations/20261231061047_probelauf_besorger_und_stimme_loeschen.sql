BEGIN;

-- ================= REGEL 1: Besorge ich (event_need_items) =================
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

-- ================= REGEL 2: eigene Stimme nur bei offener Abstimmung loeschen =================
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

-- ================= TESTDATEN (nur in dieser Transaktion) =================
SELECT set_config('request.jwt.claims', '{"sub":"3bdb4d20-7630-4bc3-b546-364254a4809c","role":"authenticated"}', true);

INSERT INTO public.events (id, name, starts_at, location, responsible_id, status, created_by) VALUES
 ('e1000000-0000-4000-8000-000000000001','Probelauf','2027-01-02 10:00+01','Testort','3bdb4d20-7630-4bc3-b546-364254a4809c','planung','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('e1000000-0000-4000-8000-000000000002','Probelauf zu','2027-01-02 10:00+01','Testort','3bdb4d20-7630-4bc3-b546-364254a4809c','abgeschlossen','3bdb4d20-7630-4bc3-b546-364254a4809c');

INSERT INTO public.event_areas (id, event_id, name, responsible_id, deputy_id, confidential, created_by) VALUES
 ('a1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000001','A1',NULL,NULL,false,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('a1000000-0000-4000-8000-000000000002','e1000000-0000-4000-8000-000000000001','A2','08920d11-ff4d-4ec5-8708-1e2064c55da4','0ca8e432-e5b3-444b-ade8-5907b0b69fb7',false,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('a1000000-0000-4000-8000-000000000003','e1000000-0000-4000-8000-000000000001','A3',NULL,NULL,true,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('a1000000-0000-4000-8000-000000000004','e1000000-0000-4000-8000-000000000001','A4',NULL,NULL,false,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('a1000000-0000-4000-8000-000000000005','e1000000-0000-4000-8000-000000000002','A5',NULL,NULL,false,'3bdb4d20-7630-4bc3-b546-364254a4809c');

INSERT INTO public.event_members (event_id, user_id, status, invited_by) VALUES
 ('e1000000-0000-4000-8000-000000000001','d5dde550-9992-4a38-882e-8b9cc061e61e','freigegeben','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('e1000000-0000-4000-8000-000000000001','60aedcf6-fa7e-4fca-9828-0092a69d5e77','freigegeben','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('e1000000-0000-4000-8000-000000000001','cc7ce6a5-641d-4c37-9c9d-caa8524c47c4','eingeladen','3bdb4d20-7630-4bc3-b546-364254a4809c');

INSERT INTO public.event_need_items (id, event_id, area_id, what, quantity, status, buyer_id, created_by) VALUES
 ('b1000000-0000-4000-8000-000000000001','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N1 frei',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000002','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N2 frei',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000003','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N3 vergeben',1,'offen','60aedcf6-fa7e-4fca-9828-0092a69d5e77','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000004','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N4 frei',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000005','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N5 vergeben',1,'offen','60aedcf6-fa7e-4fca-9828-0092a69d5e77','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000006','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000002','N6 A2 frei',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000007','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N7 A1 vergeben',1,'offen','60aedcf6-fa7e-4fca-9828-0092a69d5e77','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000008','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000002','N8 A2 frei',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000009','e1000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000005','N9 zu',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000010','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N10 frei',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000011','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','N11 mein',1,'offen','d5dde550-9992-4a38-882e-8b9cc061e61e','3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000012','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000003','N12 vertraulich',1,'offen',NULL,'3bdb4d20-7630-4bc3-b546-364254a4809c'),
 ('b1000000-0000-4000-8000-000000000013','e1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000004','N13 Loeschbereich',1,'offen','60aedcf6-fa7e-4fca-9828-0092a69d5e77','3bdb4d20-7630-4bc3-b546-364254a4809c');

INSERT INTO public.command_decisions (id, reference_number, title, created_by, status, voting_status) VALUES
 ('d1000000-0000-4000-8000-000000000001','PR-1','Offen','3d4444c0-5ee8-4248-858a-5f92cb1d7809','submitted','open'),
 ('d1000000-0000-4000-8000-000000000002','PR-2','Zu','3d4444c0-5ee8-4248-858a-5f92cb1d7809','approved','closed');
INSERT INTO public.command_decision_items (id, decision_id, description, status, voting_status) VALUES
 ('c1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001','Punkt offen','voting','open'),
 ('c1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000002','Punkt zu','approved','closed');
INSERT INTO public.command_decision_votes (decision_id, user_id, vote) VALUES
 ('d1000000-0000-4000-8000-000000000001','86126ff4-36c5-45ac-80e9-d45c2061e226','approve'),
 ('d1000000-0000-4000-8000-000000000001','8faf4f5b-51f6-4293-9840-f6d3668f7ffd','reject'),
 ('d1000000-0000-4000-8000-000000000002','86126ff4-36c5-45ac-80e9-d45c2061e226','approve'),
 ('d1000000-0000-4000-8000-000000000002','8faf4f5b-51f6-4293-9840-f6d3668f7ffd','reject');
INSERT INTO public.command_decision_item_votes (item_id, user_id, vote) VALUES
 ('c1000000-0000-4000-8000-000000000001','86126ff4-36c5-45ac-80e9-d45c2061e226','approve'),
 ('c1000000-0000-4000-8000-000000000001','8faf4f5b-51f6-4293-9840-f6d3668f7ffd','reject'),
 ('c1000000-0000-4000-8000-000000000002','86126ff4-36c5-45ac-80e9-d45c2061e226','approve'),
 ('c1000000-0000-4000-8000-000000000002','8faf4f5b-51f6-4293-9840-f6d3668f7ffd','reject');

-- ================= PRUEFGERUEST (wird mit ROLLBACK entfernt) =================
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

SET LOCAL ROLE authenticated;

SELECT public.probelauf_erwarte('1','Mitglied uebernimmt freien Eintrag','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET buyer_id='d5dde550-9992-4a38-882e-8b9cc061e61e' WHERE id='b1000000-0000-4000-8000-000000000001'$t$, true);
SELECT public.probelauf_erwarte('2','Mitglied gibt eigenen Eintrag frei','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET buyer_id=NULL WHERE id='b1000000-0000-4000-8000-000000000011'$t$, true);
SELECT public.probelauf_erwarte('3','Mitglied weist freien Eintrag anderer Person zu','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET buyer_id='60aedcf6-fa7e-4fca-9828-0092a69d5e77' WHERE id='b1000000-0000-4000-8000-000000000002'$t$, false);
SELECT public.probelauf_erwarte('4','Mitglied uebernimmt fremden vergebenen Eintrag','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET buyer_id='d5dde550-9992-4a38-882e-8b9cc061e61e' WHERE id='b1000000-0000-4000-8000-000000000003'$t$, false);
SELECT public.probelauf_erwarte('5a','Uebernahme + Menge geaendert','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET buyer_id='d5dde550-9992-4a38-882e-8b9cc061e61e', quantity=5 WHERE id='b1000000-0000-4000-8000-000000000004'$t$, false);
SELECT public.probelauf_erwarte('5b','Uebernahme + Name geaendert','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET buyer_id='d5dde550-9992-4a38-882e-8b9cc061e61e', what='Geaendert' WHERE id='b1000000-0000-4000-8000-000000000004'$t$, false);
SELECT public.probelauf_erwarte('5c','Uebernahme + Bereich geaendert','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET buyer_id='d5dde550-9992-4a38-882e-8b9cc061e61e', area_id='a1000000-0000-4000-8000-000000000002' WHERE id='b1000000-0000-4000-8000-000000000004'$t$, false);
SELECT public.probelauf_erwarte('5d','Uebernahme + Status geaendert','d5dde550-9992-4a38-882e-8b9cc061e61e',$t$UPDATE public.event_need_items SET buyer_id='d5dde550-9992-4a38-882e-8b9cc061e61e', status='organisiert' WHERE id='b1000000-0000-4000-8000-000000000004'$t$, false);
SELECT public.probelauf_erwarte('6','Besorger setzt eigenen Eintrag auf organisiert','60aedcf6-fa7e-4fca-9828-0092a69d5e77',$t$UPDATE public.event_need_items SET status='organisiert' WHERE id='b1000000-0000-4000-8000-000000000005'$t$, true);
SELECT public.probelauf_erwarte('7a','Besorger aendert Menge (wie heute)','60aedcf6-fa7e-4fca-9828-0092a69d5e77',$t$UPDATE public.event_need_items SET quantity=7 WHERE id='b1000000-0000-4000-8000-000000000005'$t$, false);
SELECT public.probelauf_erwarte('7b','Besorger aendert Bemerkung (wie heute)','60aedcf6-fa7e-4fca-9828-0092a69d5e77',$t$UPDATE public.event_need_items SET notes='Notiz' WHERE id='b1000000-0000-4000-8000-000000000005'$t$, true);
SELECT public.probelauf_erwarte('8a','Bereichsleitung verschiebt fremden Eintrag in eigenen Bereich','08920d11-ff4d-4ec5-8708-1e2064c55da4',$t$UPDATE public.event_need_items SET area_id='a1000000-0000-4000-8000-000000000002' WHERE id='b1000000-0000-4000-8000-000000000007'$t$, false);
SELECT public.probelauf_erwarte('8b','Bereichsleitung bearbeitet Eintrag im eigenen Bereich','08920d11-ff4d-4ec5-8708-1e2064c55da4',$t$UPDATE public.event_need_items SET what='N6 neu' WHERE id='b1000000-0000-4000-8000-000000000006'$t$, true);
SELECT public.probelauf_erwarte('8c','Bereichsleitung weist Eintrag im eigenen Bereich zu','08920d11-ff4d-4ec5-8708-1e2064c55da4',$t$UPDATE public.event_need_items SET buyer_id='60aedcf6-fa7e-4fca-9828-0092a69d5e77' WHERE id='b1000000-0000-4000-8000-000000000006'$t$, true);
SELECT public.probelauf_erwarte('8d','Stellvertretung der Bereichsleitung weist zu','0ca8e432-e5b3-444b-ade8-5907b0b69fb7',$t$UPDATE public.event_need_items SET buyer_id='d5dde550-9992-4a38-882e-8b9cc061e61e' WHERE id='b1000000-0000-4000-8000-000000000006'$t$, true);
SELECT public.probelauf_erwarte('9a','Verantwortlicher aendert alles','3bdb4d20-7630-4bc3-b546-364254a4809c',$t$UPDATE public.event_need_items SET what='N8 neu', buyer_id='60aedcf6-fa7e-4fca-9828-0092a69d5e77' WHERE id='b1000000-0000-4000-8000-000000000008'$t$, true);
SELECT public.probelauf_erwarte('9b','Admin aendert alles','75081bee-5d2a-4bed-8d47-23857859f223',$t$UPDATE public.event_need_items SET quantity=9 WHERE id='b1000000-0000-4000-8000-000000000008'$t$, true);
SELECT public.probelauf_erwarte('9c','Kommandant aendert alles','3d4444c0-5ee8-4248-858a-5f92cb1d7809',$t$UPDATE public.event_need_items SET supplier='X' WHERE id='b1000000-0000-4000-8000-000000000008'$t$, true);
SELECT public.probelauf_erwarte('10a','Nur eingeladene Person uebernimmt','cc7ce6a5-641d-4c37-9c9d-caa8524c47c4',$t$UPDATE public.event_need_items SET buyer_id='cc7ce6a5-641d-4c37-9c9d-caa8524c47c4' WHERE id='b1000000-0000-4000-8000-000000000010'$t$, false);
SELECT public.probelauf_erwarte('10b','Nicht eingeladene Person uebernimmt','89377f89-ed4f-4753-9087-b75830aeeb7a',$t$UPDATE public.event_need_items SET buyer_id='89377f89-ed4f-4753-9087-b75830aeeb7a' WHERE id='b1000000-0000-4000-8000-000000000010'$t$, false);
SELECT public.probelauf_erwarte('10c','Nicht eingeladene Person, vertraulicher Bereich','89377f89-ed4f-4753-9087-b75830aeeb7a',$t$UPDATE public.event_need_items SET buyer_id='89377f89-ed4f-4753-9087-b75830aeeb7a' WHERE id='b1000000-0000-4000-8000-000000000012'$t$, false);
SELECT public.probelauf_erwarte('10d','Nur eingeladene Person gibt fremden Eintrag frei','cc7ce6a5-641d-4c37-9c9d-caa8524c47c4',$t$UPDATE public.event_need_items SET buyer_id=NULL WHERE id='b1000000-0000-4000-8000-000000000001'$t$, false);
SELECT public.probelauf_erwarte('11a','Abgeschlossene Veranstaltung: Verantwortlicher','3bdb4d20-7630-4bc3-b546-364254a4809c',$t$UPDATE public.event_need_items SET buyer_id='3bdb4d20-7630-4bc3-b546-364254a4809c' WHERE id='b1000000-0000-4000-8000-000000000009'$t$, false);
SELECT public.probelauf_erwarte('11b','Abgeschlossene Veranstaltung: Admin','75081bee-5d2a-4bed-8d47-23857859f223',$t$UPDATE public.event_need_items SET what='X' WHERE id='b1000000-0000-4000-8000-000000000009'$t$, false);
SELECT public.probelauf_erwarte('12a','Bereich loeschen (mit Bedarf)','3bdb4d20-7630-4bc3-b546-364254a4809c',$t$DELETE FROM public.event_areas WHERE id='a1000000-0000-4000-8000-000000000004'$t$, true);
SELECT public.probelauf_erwarte('12b','Veranstaltung verschieben','3bdb4d20-7630-4bc3-b546-364254a4809c',$t$UPDATE public.events SET starts_at = starts_at + interval '1 day' WHERE id='e1000000-0000-4000-8000-000000000001'$t$, true);
SELECT public.probelauf_erwarte('12c','Person entfernen','3bdb4d20-7630-4bc3-b546-364254a4809c',$t$DELETE FROM public.event_members WHERE event_id='e1000000-0000-4000-8000-000000000001' AND user_id='60aedcf6-fa7e-4fca-9828-0092a69d5e77'$t$, true);
SELECT public.probelauf_erwarte('13a','Eigene Stimme loeschen, Abstimmung offen','86126ff4-36c5-45ac-80e9-d45c2061e226',$t$DELETE FROM public.command_decision_votes WHERE decision_id='d1000000-0000-4000-8000-000000000001' AND user_id='86126ff4-36c5-45ac-80e9-d45c2061e226'$t$, true);
SELECT public.probelauf_erwarte('13b','Eigene Stimme loeschen, Abstimmung abgeschlossen','86126ff4-36c5-45ac-80e9-d45c2061e226',$t$DELETE FROM public.command_decision_votes WHERE decision_id='d1000000-0000-4000-8000-000000000002' AND user_id='86126ff4-36c5-45ac-80e9-d45c2061e226'$t$, false);
SELECT public.probelauf_erwarte('13c','Eigene Punkt-Stimme loeschen, offen','86126ff4-36c5-45ac-80e9-d45c2061e226',$t$DELETE FROM public.command_decision_item_votes WHERE item_id='c1000000-0000-4000-8000-000000000001' AND user_id='86126ff4-36c5-45ac-80e9-d45c2061e226'$t$, true);
SELECT public.probelauf_erwarte('13d','Eigene Punkt-Stimme loeschen, abgeschlossen','86126ff4-36c5-45ac-80e9-d45c2061e226',$t$DELETE FROM public.command_decision_item_votes WHERE item_id='c1000000-0000-4000-8000-000000000002' AND user_id='86126ff4-36c5-45ac-80e9-d45c2061e226'$t$, false);
SELECT public.probelauf_erwarte('14a','Fremde Stimme loeschen als Mitglied','86126ff4-36c5-45ac-80e9-d45c2061e226',$t$DELETE FROM public.command_decision_votes WHERE decision_id='d1000000-0000-4000-8000-000000000001' AND user_id='8faf4f5b-51f6-4293-9840-f6d3668f7ffd'$t$, false);
SELECT public.probelauf_erwarte('14b','Fremde Stimme loeschen als Admin (abgeschlossen)','75081bee-5d2a-4bed-8d47-23857859f223',$t$DELETE FROM public.command_decision_votes WHERE decision_id='d1000000-0000-4000-8000-000000000002' AND user_id='8faf4f5b-51f6-4293-9840-f6d3668f7ffd'$t$, true);
SELECT public.probelauf_erwarte('14c','Fremde Punkt-Stimme loeschen als Mitglied','86126ff4-36c5-45ac-80e9-d45c2061e226',$t$DELETE FROM public.command_decision_item_votes WHERE item_id='c1000000-0000-4000-8000-000000000001' AND user_id='8faf4f5b-51f6-4293-9840-f6d3668f7ffd'$t$, false);
SELECT public.probelauf_erwarte('14d','Fremde Punkt-Stimme loeschen als Admin (abgeschlossen)','75081bee-5d2a-4bed-8d47-23857859f223',$t$DELETE FROM public.command_decision_item_votes WHERE item_id='c1000000-0000-4000-8000-000000000002' AND user_id='8faf4f5b-51f6-4293-9840-f6d3668f7ffd'$t$, true);

RESET ROLE;
SELECT nr, pruefung, erwartet, ergebnis FROM public.probelauf_bericht ORDER BY nr;
ROLLBACK;
