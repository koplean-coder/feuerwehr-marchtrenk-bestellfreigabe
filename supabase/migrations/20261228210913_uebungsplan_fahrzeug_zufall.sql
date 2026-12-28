ALTER TABLE public.training_plan_display_settings
  ADD COLUMN random_vehicle_images BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN no_duplicate_vehicle_per_page BOOLEAN NOT NULL DEFAULT true;