-- Nur Kommandant, Kommandant-Stv. und Admin dürfen Teilnahmen genehmigen/ablehnen
CREATE OR REPLACE FUNCTION public.can_decide_participations(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = _user_id
      AND (
        p.role::text IN ('admin', 'kommandant')
        OR 'kommandant_stellvertreter' = ANY (SELECT lower(f) FROM unnest(coalesce(p.functions, '{}'::text[])) AS f)
      )
  );
$$;

GRANT EXECUTE ON FUNCTION public.can_decide_participations(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.prevent_self_approval_event_participation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('approved', 'rejected') AND OLD.status IS DISTINCT FROM NEW.status
     AND auth.uid() IS NOT NULL THEN
    IF NOT public.can_decide_participations(auth.uid()) THEN
      RAISE EXCEPTION 'Nur Kommandant, Kommandant-Stv. oder Admin dürfen Teilnahmen genehmigen oder ablehnen.';
    END IF;
    IF NEW.status = 'approved' AND (NEW.created_by = auth.uid() OR NEW.approved_by = NEW.created_by) THEN
      RAISE EXCEPTION 'Eigene Anträge können nicht selbst genehmigt werden (Vier-Augen-Prinzip).';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;