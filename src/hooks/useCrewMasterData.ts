import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface CrewVehicleRow {
  id: string;
  name: string;
  positions: string[];
  roco_slots: number;
  roco_max: number;
  sort_order: number;
  active: boolean;
}

export interface CrewRocoRow {
  id: string;
  name: string;
  beschreibung: string | null;
  sort_order: number;
  active: boolean;
}

export const toBlock = (v: string) => v.toLocaleUpperCase('de-AT');

/** Stammdaten der Besatzungsliste: Fahrzeuge und Rollcontainer (Pflege: Admin / Kdt / Kdt-Stv) */
export function useCrewMasterData() {
  const [vehicles, setVehicles] = useState<CrewVehicleRow[]>([]);
  const [rocos, setRocos] = useState<CrewRocoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const [v, r] = await Promise.all([
      supabase.from('crew_vehicles').select('*').order('sort_order').order('name'),
      supabase.from('crew_rollcontainer').select('*').order('sort_order').order('name'),
    ]);
    if (v.error || r.error) setError((v.error || r.error)!.message);
    setVehicles((v.data as CrewVehicleRow[]) || []);
    setRocos((r.data as CrewRocoRow[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => {
    const { error: e } = await p;
    if (e) {
      setError(e.message);
      return false;
    }
    setError(null);
    await load();
    return true;
  };

  const nextOrder = (rows: { sort_order: number }[]) => (rows.reduce((m, r) => Math.max(m, r.sort_order), 0) || 0) + 10;

  return {
    vehicles,
    rocos,
    loading,
    error,
    reload: load,
    saveVehicle: (v: Partial<CrewVehicleRow> & { name: string }) =>
      v.id
        ? run(supabase!.from('crew_vehicles').update({ name: toBlock(v.name.trim()), positions: v.positions, roco_slots: v.roco_slots, roco_max: v.roco_max, active: v.active }).eq('id', v.id))
        : run(supabase!.from('crew_vehicles').insert({ name: toBlock(v.name.trim()), positions: v.positions ?? ['Maschinist (MA)', 'Fahrzeugkommandant (FK)'], roco_slots: v.roco_slots ?? 0, roco_max: v.roco_max ?? v.roco_slots ?? 0, sort_order: nextOrder(vehicles) })),
    deleteVehicle: (id: string) => run(supabase!.from('crew_vehicles').delete().eq('id', id)),
    moveVehicle: async (id: string, dir: -1 | 1) => {
      const i = vehicles.findIndex((x) => x.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= vehicles.length) return false;
      const a = vehicles[i], b = vehicles[j];
      await supabase!.from('crew_vehicles').update({ sort_order: b.sort_order }).eq('id', a.id);
      return run(supabase!.from('crew_vehicles').update({ sort_order: a.sort_order === b.sort_order ? a.sort_order + dir : a.sort_order }).eq('id', b.id));
    },
    saveRoco: (r: Partial<CrewRocoRow> & { name: string }) =>
      r.id
        ? run(supabase!.from('crew_rollcontainer').update({ name: toBlock(r.name.trim()), beschreibung: r.beschreibung ?? null, active: r.active }).eq('id', r.id))
        : run(supabase!.from('crew_rollcontainer').insert({ name: toBlock(r.name.trim()), beschreibung: r.beschreibung ?? null, sort_order: nextOrder(rocos) })),
    deleteRoco: (id: string) => run(supabase!.from('crew_rollcontainer').delete().eq('id', id)),
  };
}
