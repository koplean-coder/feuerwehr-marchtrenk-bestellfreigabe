-- Abstimmungsregeln Kommandoabstimmungen (freigegeben, geprüft im Probelauf)
DO $guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.command_decisions WHERE voting_status = 'open') THEN
    RAISE EXCEPTION 'Abbruch: es gibt eine Abstimmung mit voting_status = open.';
  END IF;
END $guard$;

CREATE OR REPLACE FUNCTION public.ist_kommando_stimmberechtigt()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    AND (p.role::text IN ('admin','kommandant')
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
        WHERE lower(f) IN ('kommandomitglied','kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter','kommandant_od_kommandant_stv'))));
$$;

CREATE OR REPLACE FUNCTION public.ist_erweitertes_kommando()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.ist_kommando_stimmberechtigt()
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
        WHERE lower(f) = 'erweitertes_kommando'));
$$;

REVOKE EXECUTE ON FUNCTION public.ist_kommando_stimmberechtigt() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.ist_erweitertes_kommando() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ist_kommando_stimmberechtigt() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ist_erweitertes_kommando() TO authenticated;

DROP POLICY IF EXISTS command_decision_votes_insert ON public.command_decision_votes;
CREATE POLICY command_decision_votes_insert ON public.command_decision_votes FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()) AND public.ist_kommando_stimmberechtigt()
  AND EXISTS (SELECT 1 FROM public.command_decisions d WHERE d.id = decision_id AND d.voting_status = 'open'));

DROP POLICY IF EXISTS command_decision_votes_update ON public.command_decision_votes;
CREATE POLICY command_decision_votes_update ON public.command_decision_votes FOR UPDATE TO authenticated
USING (user_id = (SELECT auth.uid()) AND public.ist_kommando_stimmberechtigt()
  AND EXISTS (SELECT 1 FROM public.command_decisions d WHERE d.id = decision_id AND d.voting_status = 'open'))
WITH CHECK (user_id = (SELECT auth.uid()) AND public.ist_kommando_stimmberechtigt()
  AND EXISTS (SELECT 1 FROM public.command_decisions d WHERE d.id = decision_id AND d.voting_status = 'open'));

DROP POLICY IF EXISTS command_decision_item_votes_insert ON public.command_decision_item_votes;
CREATE POLICY command_decision_item_votes_insert ON public.command_decision_item_votes FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()) AND public.ist_kommando_stimmberechtigt()
  AND EXISTS (SELECT 1 FROM public.command_decision_items i JOIN public.command_decisions d ON d.id = i.decision_id
              WHERE i.id = item_id AND d.voting_status = 'open'));

DROP POLICY IF EXISTS command_decision_item_votes_update ON public.command_decision_item_votes;
CREATE POLICY command_decision_item_votes_update ON public.command_decision_item_votes FOR UPDATE TO authenticated
USING (user_id = (SELECT auth.uid()) AND public.ist_kommando_stimmberechtigt()
  AND EXISTS (SELECT 1 FROM public.command_decision_items i JOIN public.command_decisions d ON d.id = i.decision_id
              WHERE i.id = item_id AND d.voting_status = 'open'))
WITH CHECK (user_id = (SELECT auth.uid()) AND public.ist_kommando_stimmberechtigt()
  AND EXISTS (SELECT 1 FROM public.command_decision_items i JOIN public.command_decisions d ON d.id = i.decision_id
              WHERE i.id = item_id AND d.voting_status = 'open'));

DROP POLICY IF EXISTS command_decisions_insert ON public.command_decisions;
CREATE POLICY command_decisions_insert ON public.command_decisions FOR INSERT TO authenticated
WITH CHECK (created_by = (SELECT auth.uid()) AND public.ist_erweitertes_kommando());

DROP POLICY IF EXISTS command_decisions_update ON public.command_decisions;
CREATE POLICY command_decisions_update ON public.command_decisions FOR UPDATE TO authenticated
USING (created_by = (SELECT auth.uid()) OR public.ist_kommando_stimmberechtigt())
WITH CHECK (created_by = (SELECT auth.uid()) OR public.ist_kommando_stimmberechtigt());

DROP POLICY IF EXISTS "Berechtigte können Beschlüsse erstellen" ON public.beschluss_register;
CREATE POLICY "Berechtigte können Beschlüsse erstellen" ON public.beschluss_register FOR INSERT TO authenticated
WITH CHECK (erstellt_von = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
  AND (p.role::text IN ('admin','kommandant')
    OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) f
      WHERE lower(f) IN ('schriftfuehrer','schriftfuehrer_stv','kommandomitglied','kdt_stellvertreter','kommandant_stv','kommandant_stellvertreter')))));