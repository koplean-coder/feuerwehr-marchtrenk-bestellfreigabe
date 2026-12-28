ALTER TABLE public.event_participations
  ADD COLUMN IF NOT EXISTS min_participants integer DEFAULT 1;

COMMENT ON COLUMN public.event_participations.min_participants IS 'Mindestanzahl Teilnehmer (optional, Standard 1)';
