ALTER TABLE public.training_plan_display_settings
  ADD COLUMN IF NOT EXISTS show_qr_codes boolean NOT NULL DEFAULT true;

UPDATE public.training_plan_display_settings SET show_qr_codes = true WHERE id = 1;