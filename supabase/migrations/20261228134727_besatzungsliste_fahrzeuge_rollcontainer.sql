-- Fahrzeuge und Rollcontainer für die Besatzungsliste (verwaltbar durch Admin / Kdt / Kdt-Stv)
CREATE TABLE public.crew_vehicles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL CHECK (name = upper(name) AND length(trim(name)) > 0),
  positions TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
  roco_slots INTEGER NOT NULL DEFAULT 0 CHECK (roco_slots BETWEEN 0 AND 10),
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.crew_rollcontainer (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (name = upper(name) AND length(trim(name)) > 0),
  beschreibung TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.crew_vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crew_rollcontainer ENABLE ROW LEVEL SECURITY;

CREATE POLICY "crew_vehicles lesen" ON public.crew_vehicles FOR SELECT TO authenticated USING (true);
CREATE POLICY "crew_vehicles anlegen" ON public.crew_vehicles FOR INSERT TO authenticated WITH CHECK (public.ist_kommandant_oder_admin());
CREATE POLICY "crew_vehicles aendern" ON public.crew_vehicles FOR UPDATE TO authenticated USING (public.ist_kommandant_oder_admin()) WITH CHECK (public.ist_kommandant_oder_admin());
CREATE POLICY "crew_vehicles loeschen" ON public.crew_vehicles FOR DELETE TO authenticated USING (public.ist_kommandant_oder_admin());

CREATE POLICY "crew_rollcontainer lesen" ON public.crew_rollcontainer FOR SELECT TO authenticated USING (true);
CREATE POLICY "crew_rollcontainer anlegen" ON public.crew_rollcontainer FOR INSERT TO authenticated WITH CHECK (public.ist_kommandant_oder_admin());
CREATE POLICY "crew_rollcontainer aendern" ON public.crew_rollcontainer FOR UPDATE TO authenticated USING (public.ist_kommandant_oder_admin()) WITH CHECK (public.ist_kommandant_oder_admin());
CREATE POLICY "crew_rollcontainer loeschen" ON public.crew_rollcontainer FOR DELETE TO authenticated USING (public.ist_kommandant_oder_admin());

CREATE OR REPLACE FUNCTION public.crew_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER crew_vehicles_updated BEFORE UPDATE ON public.crew_vehicles FOR EACH ROW EXECUTE FUNCTION public.crew_set_updated_at();
CREATE TRIGGER crew_rollcontainer_updated BEFORE UPDATE ON public.crew_rollcontainer FOR EACH ROW EXECUTE FUNCTION public.crew_set_updated_at();

INSERT INTO public.crew_vehicles (name, positions, roco_slots, sort_order) VALUES
 ('KDOF 1', ARRAY['Maschinist (MA)','Einsatzleiter (EL)','Mann'], 0, 10),
 ('TANK 1', ARRAY['Maschinist (MA)','Fahrzeugkommandant (FK)','AS-Träger 1'], 0, 20),
 ('TANK 2', ARRAY['Maschinist (MA)','Fahrzeugkommandant (FK)','AS-Träger 1','AS-Träger 2','AS-Träger 3','Mann 1','Mann 2'], 0, 30),
 ('TANK 3', ARRAY['Maschinist (MA)','Fahrzeugkommandant (FK)','AS-Träger 1','AS-Träger 2','AS-Träger 3','Mann 1','Mann 2'], 0, 40),
 ('DLK 1', ARRAY['Maschinist (MA)','Korb (MA/AS-Träger)','Fahrzeugkommandant (FK)'], 0, 50),
 ('RÜST 1', ARRAY['Maschinist (MA)','Fahrzeugkommandant (FK)','Mann 1'], 0, 60),
 ('RÜST 2', ARRAY['Maschinist (MA)','Fahrzeugkommandant (FK)','Mann 1','Mann 2','Mann 3'], 2, 70),
 ('LAST 1', ARRAY['Maschinist (MA)','Fahrzeugkommandant (FK)','Mann 1'], 2, 80);

INSERT INTO public.crew_rollcontainer (name, sort_order) VALUES
 ('ROCO 1', 10), ('ROCO 2', 20), ('ROCO 3', 30), ('ROCO 4', 40), ('ROCO 5', 50), ('ROCO 6', 60);