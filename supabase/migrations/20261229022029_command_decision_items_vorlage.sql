-- Kommandoabstimmung/Umlaufbeschluss: Beschlussvorlage je Punkt (Formel + "Beschluss nötig" vs. nur Antwort)
ALTER TABLE public.command_decision_items
  ADD COLUMN IF NOT EXISTS requires_decision boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS vorlage_formel text;