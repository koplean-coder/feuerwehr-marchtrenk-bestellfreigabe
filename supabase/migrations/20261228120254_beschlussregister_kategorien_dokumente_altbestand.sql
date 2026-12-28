-- Hilfsfunktionen (nur true/false)
CREATE OR REPLACE FUNCTION public.ist_beschluss_verwalter()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role::text IN ('admin','kommandant') OR COALESCE(p.functions, ARRAY[]::text[]) && ARRAY['schriftfuehrer','schriftfuehrer_stv']::text[]));
$$;
GRANT EXECUTE ON FUNCTION public.ist_beschluss_verwalter() TO authenticated;

CREATE OR REPLACE FUNCTION public.ist_beschluss_kommando()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role::text IN ('admin','kommandant','kassier','bereichsleiter','schriftfuehrer')
      OR COALESCE(p.functions, ARRAY[]::text[]) && ARRAY['schriftfuehrer','schriftfuehrer_stv','kommandomitglied','erweitertes_kommando','kommandant_stv','kommandant_stellvertreter']::text[]));
$$;
GRANT EXECUTE ON FUNCTION public.ist_beschluss_kommando() TO authenticated;

CREATE OR REPLACE FUNCTION public.ist_kommandant_oder_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role::text IN ('admin','kommandant') OR COALESCE(p.functions, ARRAY[]::text[]) && ARRAY['kommandant_stv','kommandant_stellvertreter']::text[]));
$$;
GRANT EXECUTE ON FUNCTION public.ist_kommandant_oder_admin() TO authenticated;

-- Kategorien
CREATE TABLE public.beschluss_kategorien (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  farbe TEXT NOT NULL DEFAULT '#6b7280',
  schlagwoerter TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
  standard_ausgeblendet BOOLEAN NOT NULL DEFAULT false,
  sortierung INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.beschluss_kategorien ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Kategorien lesen" ON public.beschluss_kategorien FOR SELECT TO authenticated USING (true);
CREATE POLICY "Kategorien anlegen" ON public.beschluss_kategorien FOR INSERT TO authenticated WITH CHECK (public.ist_beschluss_verwalter());
CREATE POLICY "Kategorien ändern" ON public.beschluss_kategorien FOR UPDATE TO authenticated USING (public.ist_beschluss_verwalter()) WITH CHECK (public.ist_beschluss_verwalter());
CREATE POLICY "Kategorien löschen" ON public.beschluss_kategorien FOR DELETE TO authenticated USING (public.ist_beschluss_verwalter());

INSERT INTO public.beschluss_kategorien (name, farbe, schlagwoerter, standard_ausgeblendet, sortierung) VALUES
  ('Regelung', '#2563eb', ARRAY['regelung','richtlinie','ordnung','vorgabe','dienstanweisung','festgelegt'], false, 1),
  ('Personal / Aufnahmen', '#9333ea', ARRAY['aufnahme','aufgenommen','überstellung','austritt','beförderung','ernennung','probezeit','mitglied'], true, 2),
  ('Beschaffung', '#ea580c', ARRAY['ankauf','beschaffung','anschaffung','kauf','bestellung','banf','angebot'], false, 3),
  ('Finanzen', '#059669', ARRAY['budget','kosten','zahlung','kassa','förderung','spende','euro'], false, 4),
  ('Veranstaltung', '#db2777', ARRAY['fest','veranstaltung','ausflug','feier','ball','event'], false, 5),
  ('Organisation', '#475569', ARRAY['organisation','zuständigkeit','funktion','termin','sitzung'], false, 6);

-- Register erweitern
ALTER TABLE public.beschluss_register
  ADD COLUMN kategorie_ids UUID[] NOT NULL DEFAULT ARRAY[]::uuid[],
  ADD COLUMN beziehung_typ TEXT CHECK (beziehung_typ IN ('ersetzt','aendert')),
  ADD COLUMN original_nummer TEXT,
  ADD COLUMN pruef_status TEXT NOT NULL DEFAULT 'freigegeben' CHECK (pruef_status IN ('zu_pruefen','freigegeben')),
  ADD COLUMN unterzeichner_name TEXT,
  ADD COLUMN unterzeichner_funktion TEXT,
  ADD COLUMN unterschrift_url TEXT,
  ADD COLUMN stempel_url TEXT;
CREATE INDEX IF NOT EXISTS idx_beschluss_register_pruef ON public.beschluss_register(pruef_status);

-- Lesen: interne und ungeprüfte Beschlüsse nur fürs Kommando
DROP POLICY "Authentifizierte können Beschlüsse lesen" ON public.beschluss_register;
CREATE POLICY "Beschlüsse lesen" ON public.beschluss_register FOR SELECT TO authenticated
  USING ((nur_kommando = false AND pruef_status = 'freigegeben') OR public.ist_beschluss_kommando());

-- Unterzeichner beim Genehmigen festhalten
CREATE OR REPLACE FUNCTION public.beschluss_unterzeichner_setzen()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'genehmigt' AND NEW.unterzeichner_name IS NULL AND COALESCE(NEW.ist_historisch, false) = false THEN
    SELECT full_name INTO NEW.unterzeichner_name FROM public.profiles WHERE role::text = 'kommandant' ORDER BY created_at LIMIT 1;
    NEW.unterzeichner_funktion := 'Kommandant';
    SELECT value INTO NEW.unterschrift_url FROM public.settings WHERE key = 'commander_signature_url';
    SELECT value INTO NEW.stempel_url FROM public.settings WHERE key = 'commander_stamp_url';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_beschluss_unterzeichner BEFORE INSERT OR UPDATE OF status ON public.beschluss_register
  FOR EACH ROW EXECUTE FUNCTION public.beschluss_unterzeichner_setzen();

UPDATE public.beschluss_register b SET
  unterzeichner_name = (SELECT full_name FROM public.profiles WHERE role::text = 'kommandant' ORDER BY created_at LIMIT 1),
  unterzeichner_funktion = 'Kommandant',
  unterschrift_url = (SELECT value FROM public.settings WHERE key = 'commander_signature_url'),
  stempel_url = (SELECT value FROM public.settings WHERE key = 'commander_stamp_url')
WHERE b.status IN ('genehmigt','aufgehoben','abgelaufen') AND COALESCE(b.ist_historisch, false) = false AND b.unterzeichner_name IS NULL;

-- Dokumente zum Beschluss
CREATE TABLE public.beschluss_dokumente (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  beschluss_id UUID NOT NULL REFERENCES public.beschluss_register(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  pfad TEXT NOT NULL UNIQUE,
  im_register_sichtbar BOOLEAN NOT NULL DEFAULT false,
  hochgeladen_von UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_beschluss_dokumente_beschluss ON public.beschluss_dokumente(beschluss_id);
CREATE INDEX idx_beschluss_dokumente_von ON public.beschluss_dokumente(hochgeladen_von);
ALTER TABLE public.beschluss_dokumente ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dokumente lesen" ON public.beschluss_dokumente FOR SELECT TO authenticated
  USING (public.ist_beschluss_kommando() OR (im_register_sichtbar = true AND EXISTS (
    SELECT 1 FROM public.beschluss_register b WHERE b.id = beschluss_id AND b.nur_kommando = false AND b.pruef_status = 'freigegeben')));
CREATE POLICY "Dokumente anlegen" ON public.beschluss_dokumente FOR INSERT TO authenticated WITH CHECK (public.ist_beschluss_verwalter());
CREATE POLICY "Dokumente ändern" ON public.beschluss_dokumente FOR UPDATE TO authenticated USING (public.ist_beschluss_verwalter()) WITH CHECK (public.ist_beschluss_verwalter());
CREATE POLICY "Dokumente löschen" ON public.beschluss_dokumente FOR DELETE TO authenticated USING (public.ist_beschluss_verwalter());

-- Speicher: Beschluss-Dokumente (privat)
INSERT INTO storage.buckets (id, name, public) VALUES ('beschluss-dokumente', 'beschluss-dokumente', false) ON CONFLICT (id) DO NOTHING;
CREATE POLICY "beschluss_dok_lesen" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'beschluss-dokumente' AND EXISTS (SELECT 1 FROM public.beschluss_dokumente d WHERE d.pfad = name));
CREATE POLICY "beschluss_dok_hochladen" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'beschluss-dokumente' AND public.ist_beschluss_verwalter());
CREATE POLICY "beschluss_dok_loeschen" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'beschluss-dokumente' AND public.ist_beschluss_verwalter());

-- Speicher: Unterschrift & Stempel Kommandant (privat)
INSERT INTO storage.buckets (id, name, public) VALUES ('kommando-assets', 'kommando-assets', false) ON CONFLICT (id) DO NOTHING;
CREATE POLICY "kommando_assets_lesen" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'kommando-assets');
CREATE POLICY "kommando_assets_hochladen" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'kommando-assets' AND public.ist_kommandant_oder_admin());
CREATE POLICY "kommando_assets_aendern" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'kommando-assets' AND public.ist_kommandant_oder_admin())
  WITH CHECK (bucket_id = 'kommando-assets' AND public.ist_kommandant_oder_admin());
CREATE POLICY "kommando_assets_loeschen" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'kommando-assets' AND public.ist_kommandant_oder_admin());