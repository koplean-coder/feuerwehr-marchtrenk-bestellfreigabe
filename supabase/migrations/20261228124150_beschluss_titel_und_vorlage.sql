-- Eigener Titel für Kommandobeschlüsse (getrennt vom Beschlusstext)
ALTER TABLE public.meeting_decisions ADD COLUMN IF NOT EXISTS titel TEXT;
ALTER TABLE public.command_decision_items ADD COLUMN IF NOT EXISTS titel TEXT;

-- Beschlussvorlage direkt am Sitzungseintrag (vorbereitet durch Einreicher)
ALTER TABLE public.meeting_agenda_items ADD COLUMN IF NOT EXISTS vorlage_titel TEXT;
ALTER TABLE public.meeting_agenda_items ADD COLUMN IF NOT EXISTS vorlage_formel TEXT;
ALTER TABLE public.meeting_agenda_items ADD COLUMN IF NOT EXISTS vorlage_text TEXT;