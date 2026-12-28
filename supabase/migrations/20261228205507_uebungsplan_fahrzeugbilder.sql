CREATE TABLE public.training_plan_vehicles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  builtin_key TEXT CHECK (builtin_key IN ('tlf', 'dlk', 'rlf', 'last')),
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.training_plan_vehicles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "training_plan_vehicles lesen" ON public.training_plan_vehicles FOR SELECT TO authenticated USING (true);
CREATE POLICY "training_plan_vehicles anlegen" ON public.training_plan_vehicles FOR INSERT TO authenticated WITH CHECK (public.ist_kommandant_oder_admin());
CREATE POLICY "training_plan_vehicles aendern" ON public.training_plan_vehicles FOR UPDATE TO authenticated USING (public.ist_kommandant_oder_admin()) WITH CHECK (public.ist_kommandant_oder_admin());
CREATE POLICY "training_plan_vehicles loeschen" ON public.training_plan_vehicles FOR DELETE TO authenticated USING (public.ist_kommandant_oder_admin());

CREATE TRIGGER training_plan_vehicles_updated BEFORE UPDATE ON public.training_plan_vehicles FOR EACH ROW EXECUTE FUNCTION public.crew_set_updated_at();

CREATE TABLE public.training_plan_display_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  max_vehicle_images_per_month INTEGER NOT NULL DEFAULT 1 CHECK (max_vehicle_images_per_month BETWEEN 0 AND 5),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.training_plan_display_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "training_plan_display_settings lesen" ON public.training_plan_display_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "training_plan_display_settings aendern" ON public.training_plan_display_settings FOR UPDATE TO authenticated USING (public.ist_kommandant_oder_admin()) WITH CHECK (public.ist_kommandant_oder_admin());

CREATE TRIGGER training_plan_display_settings_updated BEFORE UPDATE ON public.training_plan_display_settings FOR EACH ROW EXECUTE FUNCTION public.crew_set_updated_at();

INSERT INTO public.training_plan_display_settings (id, max_vehicle_images_per_month) VALUES (1, 1);

INSERT INTO public.training_plan_vehicles (name, builtin_key, sort_order, active) VALUES
  ('TLF', 'tlf', 10, true),
  ('DLK', 'dlk', 20, true),
  ('RLF', 'rlf', 30, true),
  ('LAST', 'last', 40, true);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('training-plan-vehicles', 'training-plan-vehicles', true, 5242880, ARRAY['image/png', 'image/webp', 'image/jpeg'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "training plan vehicles bilder lesen" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'training-plan-vehicles');
CREATE POLICY "training plan vehicles bilder hochladen" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'training-plan-vehicles' AND public.ist_kommandant_oder_admin());
CREATE POLICY "training plan vehicles bilder aendern" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'training-plan-vehicles' AND public.ist_kommandant_oder_admin()) WITH CHECK (bucket_id = 'training-plan-vehicles' AND public.ist_kommandant_oder_admin());
CREATE POLICY "training plan vehicles bilder loeschen" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'training-plan-vehicles' AND public.ist_kommandant_oder_admin());