-- Versehentlich abgeschlossene Doppel-Sitzung EK-2027-03 entfernen (keine Beschlüsse, keine Anwesenheit,
-- einziger Punkt 'Alarmplan neu' ist in EK-2027-04 vorhanden). Tagesordnungspunkte werden per CASCADE entfernt.
DELETE FROM public.meetings
WHERE id = 'c57b7be9-2b21-4b0f-8964-c093e87ef3c3'
  AND meeting_number = 'EK-2027-03'
  AND status = 'abgeschlossen'
  AND NOT EXISTS (SELECT 1 FROM public.meeting_decisions d WHERE d.meeting_id = 'c57b7be9-2b21-4b0f-8964-c093e87ef3c3');

-- Nummerierung lückenlos halten: EK-2027-04 -> EK-2027-03
UPDATE public.meetings
SET meeting_number = 'EK-2027-03'
WHERE meeting_number = 'EK-2027-04'
  AND meeting_type = 'erweitertes_kommando'
  AND NOT EXISTS (SELECT 1 FROM public.meetings WHERE id = 'c57b7be9-2b21-4b0f-8964-c093e87ef3c3');