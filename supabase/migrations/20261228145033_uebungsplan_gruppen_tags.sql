CREATE TABLE public.training_plan_tags (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  label TEXT NOT NULL UNIQUE CHECK (char_length(label) BETWEEN 1 AND 40),
  color TEXT NOT NULL DEFAULT '#a72920' CHECK (color ~ '^#[0-9a-fA-F]{6}$'),
  text_color TEXT NOT NULL DEFAULT '#ffffff' CHECK (text_color ~ '^#[0-9a-fA-F]{6}$'),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.training_plan_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "training_plan_tags lesen" ON public.training_plan_tags FOR SELECT TO authenticated USING (true);
CREATE POLICY "training_plan_tags anlegen" ON public.training_plan_tags FOR INSERT TO authenticated WITH CHECK (public.ist_kommandant_oder_admin());
CREATE POLICY "training_plan_tags aendern" ON public.training_plan_tags FOR UPDATE TO authenticated USING (public.ist_kommandant_oder_admin()) WITH CHECK (public.ist_kommandant_oder_admin());
CREATE POLICY "training_plan_tags loeschen" ON public.training_plan_tags FOR DELETE TO authenticated USING (public.ist_kommandant_oder_admin());

CREATE TRIGGER training_plan_tags_updated BEFORE UPDATE ON public.training_plan_tags FOR EACH ROW EXECUTE FUNCTION public.crew_set_updated_at();

INSERT INTO public.training_plan_tags (label, color, sort_order) VALUES
  ('RESTLICHE MANNSCHAFT', '#a72920', 10),
  ('MANNSCHAFT', '#a72920', 20),
  ('FKG UND CO.', '#2e2e32', 30);