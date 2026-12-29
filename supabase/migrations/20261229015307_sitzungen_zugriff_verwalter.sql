-- Schriftführer und Kdt-Stv verwalten Sitzungen (can_manage_meetings),
-- konnten sie aber ohne Einladung nicht sehen (can_access_meeting).
-- Zugriff für alle Sitzungsverwalter ergänzen.
CREATE OR REPLACE FUNCTION public.can_access_meeting(p_meeting_id UUID)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.meetings m
    JOIN public.profiles p ON p.id = (SELECT auth.uid())
    WHERE m.id = p_meeting_id
    AND (
      p.role IN ('admin', 'kommandant')
      OR public.can_manage_meetings()
      OR EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) AS f WHERE LOWER(f) = 'kommandomitglied')
      OR (m.meeting_type = 'erweitertes_kommando' AND
          EXISTS (SELECT 1 FROM unnest(COALESCE(p.functions, ARRAY[]::text[])) AS f WHERE LOWER(f) = 'erweitertes_kommando'))
      OR EXISTS (
        SELECT 1 FROM public.meeting_attendance ma
        WHERE ma.meeting_id = p_meeting_id
        AND ma.profile_id = (SELECT auth.uid())
      )
    )
  );
$$;
GRANT EXECUTE ON FUNCTION public.can_access_meeting(UUID) TO authenticated;