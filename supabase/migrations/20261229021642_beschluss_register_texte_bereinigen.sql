-- Beschluss-Register: Titel und Beschlusstexte der Altbestand-Einträge verständlich umschreiben (Stil wie die Vorlagen der nächsten Sitzung)
UPDATE public.beschluss_register SET
  titel = 'Aufnahme von Hr. Maximilian Buschek in die FF Marchtrenk',
  beschreibung = 'KA-2026-0001 Pkt. 2: Das Kommando möge dem Antrag zustimmen, Hr. Maximilian Buschek in die FF Marchtrenk aufzunehmen.'
WHERE beschluss_nummer = 'KB-2026-0002';

UPDATE public.beschluss_register SET
  titel = 'Aufnahme von Fr. Aylina Kansczyk in die FF Marchtrenk',
  beschreibung = 'KA-2026-0001 Pkt. 1: Das Kommando möge dem Antrag zustimmen, Fr. Aylina Kansczyk in die FF Marchtrenk aufzunehmen.'
WHERE beschluss_nummer = 'KB-2026-0003';

UPDATE public.beschluss_register SET
  titel = 'Terrasse – 2. Angebot der Fa. K u. K',
  beschreibung = 'Das Kommando möge dem Antrag zustimmen, das 2. Angebot der Fa. K u. K für die Terrasse anzunehmen (preislich höher).'
WHERE beschluss_nummer IN ('KB-2026-0004', 'KB-2026-0009', 'KB-2026-0010');

UPDATE public.beschluss_register SET
  titel = 'Terrasse – Angebot der Fa. Natursteine',
  beschreibung = 'Das Kommando möge dem Antrag zustimmen, das Angebot der Fa. Natursteine für die Terrasse anzunehmen.'
WHERE beschluss_nummer IN ('KB-2026-0005', 'KB-2026-0011');

UPDATE public.beschluss_register SET
  titel = 'Warema Kassettenmarkise Type 580 – Beschattung der Terrasse',
  beschreibung = 'Das Kommando möge beschließen, die Warema Kassettenmarkise Type 580 zur Beschattung der Terrasse anzuschaffen. Das Fundament wird bauseits erstellt.'
WHERE beschluss_nummer IN ('KB-2026-0006', 'KB-2026-0012');

UPDATE public.beschluss_register SET
  titel = 'Asphaltierung der Terrasse – Bereich Haupteingang (Fahrradstellplätze)',
  beschreibung = 'Das Kommando möge beschließen, die Asphaltierungsarbeiten für die Terrasse im Bereich Haupteingang für Stellplätze für Fahrräder durchzuführen.'
WHERE beschluss_nummer = 'KB-2026-0007';

UPDATE public.beschluss_register SET
  titel = 'Kommunikationsseminar – Seminartag (€ 480 netto / € 576 brutto)',
  beschreibung = 'Das Kommando möge beschließen, das Kommunikationsseminar (Seminartag zu € 480 netto / € 576 brutto) zu beauftragen.'
WHERE beschluss_nummer = 'KB-2026-0008';

UPDATE public.beschluss_register SET
  titel = 'Aufnahme von Hr. Fabian Puntigam in die FF Marchtrenk',
  beschreibung = 'KA-2026-0002 Pkt. 1: Das Kommando möge dem Antrag zustimmen, Hr. Fabian Puntigam in die FF Marchtrenk aufzunehmen. In Anwendung der Dienstgradregelung erhält er den Dienstgrad „Probefeuerwehrmann“.'
WHERE beschluss_nummer = 'KB-2026-0013';