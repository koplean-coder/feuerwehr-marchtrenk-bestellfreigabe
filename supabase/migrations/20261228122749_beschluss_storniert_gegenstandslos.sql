-- Neue Abschluss-Status ohne Beschlussfassung
ALTER TABLE public.beschluss_register DROP CONSTRAINT IF EXISTS beschluss_register_status_check;
ALTER TABLE public.beschluss_register ADD CONSTRAINT beschluss_register_status_check
  CHECK (status IN ('offen','in_abstimmung','genehmigt','abgelehnt','ausstehend','aufgehoben','abgelaufen','storniert','gegenstandslos'));

-- Stornierte Einträge (Doppelerfassungen) nur für das Kommando sichtbar
DROP POLICY IF EXISTS "Beschlüsse lesen" ON public.beschluss_register;
CREATE POLICY "Beschlüsse lesen" ON public.beschluss_register FOR SELECT TO authenticated
  USING ((nur_kommando = false AND pruef_status = 'freigegeben' AND status <> 'storniert') OR public.ist_beschluss_kommando());

-- Bereinigung Terrasse: 0009 = Doppelerfassung, 0010 = gegenstandslos (ersetzt durch 0011)
UPDATE public.beschluss_register SET status = 'storniert', aufgehoben_am = now(),
  aufhebung_notiz = 'Doppelerfassung von KB-2026-0010'
WHERE beschluss_nummer = 'KB-2026-0009' AND status IN ('offen','in_abstimmung','ausstehend');

UPDATE public.beschluss_register SET status = 'gegenstandslos', aufgehoben_am = now(),
  aufgehoben_durch_id = (SELECT id FROM public.beschluss_register WHERE beschluss_nummer = 'KB-2026-0011'),
  aufhebung_notiz = 'Nicht weiterverfolgt – Angebot Fa. Natursteine wurde angenommen'
WHERE beschluss_nummer = 'KB-2026-0010' AND status IN ('offen','in_abstimmung','ausstehend');

INSERT INTO public.beschluss_historie (beschluss_id, aktion, von_status, nach_status, notizen)
SELECT id, status, 'offen', status, aufhebung_notiz FROM public.beschluss_register
WHERE beschluss_nummer IN ('KB-2026-0009','KB-2026-0010') AND status IN ('storniert','gegenstandslos');