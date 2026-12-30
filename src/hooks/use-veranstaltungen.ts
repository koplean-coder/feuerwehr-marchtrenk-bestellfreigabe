import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSimulation } from '@/contexts/SimulationContext';
import { baueRechte, type ProfileLite, type Rechte } from '@/components/veranstaltungen/utils';

export interface VeranstaltungenRechte {
  loading: boolean;
  rechte: Rechte;
  profiles: ProfileLite[];
  profileName: (id: string | null | undefined) => string;
  reload: () => void;
}

/**
 * Lädt Modul-Einstellung, Anlege-Freischaltungen und Profile und bildet daraus
 * dieselben Rechte wie die event_-Funktionen der Datenbank.
 * Schlägt das Laden der Einstellung fehl, bleibt das Modul verborgen.
 */
export function useVeranstaltungenRechte(): VeranstaltungenRechte {
  const { profile } = useAuth();
  const { effectiveProfile, effectiveUserId } = useSimulation();
  const [modulSichtbar, setModulSichtbar] = useState(false);
  const [grants, setGrants] = useState<string[]>([]);
  const [profiles, setProfiles] = useState<ProfileLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!supabase) { setLoading(false); return; }
      try {
        const { data, error } = await supabase
          .from('event_module_settings').select('module_visible').maybeSingle();
        if (error) throw error;
        const [g, p] = await Promise.all([
          supabase.from('event_creator_grants').select('user_id'),
          supabase.from('profiles').select('id, full_name, role, functions, is_active').order('full_name'),
        ]);
        if (!alive) return;
        setModulSichtbar(!!data?.module_visible);
        setGrants(((g.data ?? []) as { user_id: string }[]).map((x) => x.user_id));
        setProfiles((p.data ?? []) as ProfileLite[]);
      } catch {
        if (alive) setModulSichtbar(false);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [tick]);

  const eff = effectiveProfile ?? profile;
  const userId = effectiveUserId ?? profile?.id ?? null;
  const role = String(eff?.role ?? '');
  const functions = useMemo(() => (eff?.functions ?? []) as string[], [eff]);

  const rechte = useMemo(
    () => baueRechte({ userId, role, functions, modulSichtbar, grants }),
    [userId, role, functions, modulSichtbar, grants],
  );

  const profileName = useCallback(
    (id: string | null | undefined) => {
      if (!id) return '';
      const p = profiles.find((x) => x.id === id);
      return p?.full_name || 'Unbekannte Person';
    },
    [profiles],
  );

  return { loading, rechte, profiles, profileName, reload };
}

/**
 * Nur die Sichtbarkeit des Moduls (für Menü und Aufgaben-Abschnitt).
 * Schlägt das Laden der Einstellung fehl, bleibt das Modul verborgen.
 */
export function useVeranstaltungenSichtbar(): boolean {
  const { profile } = useAuth();
  const { effectiveProfile } = useSimulation();
  const [sichtbar, setSichtbar] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!supabase) return;
      try {
        const { data, error } = await supabase
          .from('event_module_settings').select('module_visible').maybeSingle();
        if (error) throw error;
        if (alive) setSichtbar(!!data?.module_visible);
      } catch {
        if (alive) setSichtbar(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const isAdmin = (effectiveProfile ?? profile)?.role === 'admin';
  return sichtbar || isAdmin;
}
