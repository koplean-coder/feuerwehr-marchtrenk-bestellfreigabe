INSERT INTO public.training_plans (name, year, period, sessions, created_by)
SELECT '2027_Q1', 2027, 'Q1',
'[
  {"id":"2027-01-13T18:20:00.000Z","date":"2027-01-13T18:20:00.000Z","time":"18:20","topic":"Sonderkraftfahrer + Drohnen-Ausbildung\n[RESTLICHE MANNSCHAFT] Inventarschulung RLF, TLF, KRF","categoryIds":[],"instructor":"","notes":"","isHoliday":false},
  {"id":"2027-01-20T18:20:00.000Z","date":"2027-01-20T18:20:00.000Z","time":"18:20","topic":"Maschinenunfälle – Stationsbetrieb im FWH","categoryIds":[],"instructor":"","notes":"","isHoliday":false},
  {"id":"2027-01-27T18:20:00.000Z","date":"2027-01-27T18:20:00.000Z","time":"18:20","topic":"[MANNSCHAFT] Standard-Einsatzformen\n[FKG UND CO.] Einsatztaktik-Planspiel","categoryIds":[],"instructor":"","notes":"","isHoliday":false},
  {"id":"2027-02-03T18:20:00.000Z","date":"2027-02-03T18:20:00.000Z","time":"18:20","topic":"Sonderkraftfahrer + Drohnen-Ausbildung\n[RESTLICHE MANNSCHAFT] Stationsbetrieb Pumpen und Trennschleifer etc. im FWH","categoryIds":[],"instructor":"","notes":"","isHoliday":false},
  {"id":"2027-02-10T18:20:00.000Z","date":"2027-02-10T18:20:00.000Z","time":"18:20","topic":"Dienstbesprechung","categoryIds":[],"instructor":"","notes":"","isHoliday":false},
  {"id":"2027-02-17T18:20:00.000Z","date":"2027-02-17T18:20:00.000Z","time":"18:20","topic":"Standard-Einsatzformen\n[FKG UND CO.] Einsatztaktik Brand","categoryIds":[],"instructor":"","notes":"","isHoliday":false},
  {"id":"2027-02-24T18:20:00.000Z","date":"2027-02-24T18:20:00.000Z","time":"18:20","topic":"Finnenfest\n[RESTLICHE MANNSCHAFT] Stationsbetrieb Maschinenunfälle\n[FKG UND CO.] Begehung TGW","categoryIds":[],"instructor":"","notes":"","isHoliday":false},
  {"id":"2027-03-03T18:20:00.000Z","date":"2027-03-03T18:20:00.000Z","time":"18:20","topic":"Sonderkraftfahrer + Drohnen-Ausbildung\n[RESTLICHE MANNSCHAFT] Finnenfest und Inventarschulung KDO1 + LAST mit Rocco Einsatzleitung","categoryIds":[],"instructor":"","notes":"","isHoliday":false},
  {"id":"2027-03-10T18:20:00.000Z","date":"2027-03-10T18:20:00.000Z","time":"18:20","topic":"Finnenfest\n[RESTLICHE MANNSCHAFT] Stationsbetrieb RLF, KRF, SRF","categoryIds":[],"instructor":"","notes":"","isHoliday":false},
  {"id":"2027-03-17T18:20:00.000Z","date":"2027-03-17T18:20:00.000Z","time":"18:20","topic":"Türöffnung gewaltsam und ohne Beschädigung im FWH\nFinnenfest","categoryIds":[],"instructor":"","notes":"","isHoliday":false},
  {"id":"2027-03-24T18:20:00.000Z","date":"2027-03-24T18:20:00.000Z","time":"18:20","topic":"Standard-Löschangriffe – RLF und TLF (optional mit DLK)\n[FKG UND CO.] Schulung BMA bzw. Brandschutzplan","categoryIds":[],"instructor":"","notes":"","isHoliday":false},
  {"id":"2027-03-31T18:20:00.000Z","date":"2027-03-31T18:20:00.000Z","time":"18:20","topic":"GSF-Stationsbetrieb: Aufbau der Geräte mit Pumpen etc.","categoryIds":[],"instructor":"","notes":"","isHoliday":false}
]'::jsonb,
'75081bee-5d2a-4bed-8d47-23857859f223'
WHERE NOT EXISTS (SELECT 1 FROM public.training_plans WHERE year = 2027 AND period = 'Q1');