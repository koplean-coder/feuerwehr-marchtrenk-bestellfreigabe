-- Rücknahme der Abstimmungsregeln für Kommandoabstimmungen
-- (Migration 20261231050716_kommandoabstimmung_regeln.sql)
-- NICHT automatisch ausführen. Stellt den vorherigen Stand wieder her.
-- In einer Transaktion ausführen.

BEGIN;

-- Stimmen (Abstimmung gesamt)
DROP POLICY IF EXISTS command_decision_votes_insert ON public.command_decision_votes;
CREATE POLICY command_decision_votes_insert ON public.command_decision_votes
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS command_decision_votes_update ON public.command_decision_votes;
CREATE POLICY command_decision_votes_update ON public.command_decision_votes
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Stimmen zu Einzelpunkten
DROP POLICY IF EXISTS command_decision_item_votes_insert ON public.command_decision_item_votes;
CREATE POLICY command_decision_item_votes_insert ON public.command_decision_item_votes
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS command_decision_item_votes_update ON public.command_decision_item_votes;
CREATE POLICY command_decision_item_votes_update ON public.command_decision_item_votes
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Abstimmung anlegen
DROP POLICY IF EXISTS command_decisions_insert ON public.command_decisions;
CREATE POLICY command_decisions_insert ON public.command_decisions
  FOR INSERT TO authenticated
  WITH CHECK (created_by = (SELECT auth.uid()));

-- Abstimmung ändern / beenden
DROP POLICY IF EXISTS command_decisions_update ON public.command_decisions;
CREATE POLICY command_decisions_update ON public.command_decisions
  FOR UPDATE TO authenticated
  USING ((created_by = (SELECT auth.uid())) OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = (SELECT auth.uid())
      AND (profiles.role = ANY (ARRAY['kommandant'::user_role, 'admin'::user_role])
        OR profiles.functions @> ARRAY['kommandomitglied'::text])))
  WITH CHECK ((created_by = (SELECT auth.uid())) OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = (SELECT auth.uid())
      AND (profiles.role = ANY (ARRAY['kommandant'::user_role, 'admin'::user_role])
        OR profiles.functions @> ARRAY['kommandomitglied'::text])));

-- Beschlussregister anlegen
DROP POLICY IF EXISTS "Berechtigte können Beschlüsse erstellen" ON public.beschluss_register;
CREATE POLICY "Berechtigte können Beschlüsse erstellen" ON public.beschluss_register
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = (SELECT auth.uid())
      AND (profiles.role = ANY (ARRAY['admin'::user_role, 'kommandant'::user_role])
        OR profiles.functions && ARRAY['schriftfuehrer'::text, 'schriftfuehrer_stv'::text, 'kommandomitglied'::text])));

-- Hilfsfunktionen entfernen (entfernt auch die EXECUTE-Rechte)
DROP FUNCTION IF EXISTS public.ist_erweitertes_kommando();
DROP FUNCTION IF EXISTS public.ist_kommando_stimmberechtigt();

COMMIT;
