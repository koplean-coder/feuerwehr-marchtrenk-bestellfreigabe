import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import type {
  AreaRow, EventRow, HelperRow, LogRow, MemberRow, NeedRow, PhotoRow, TaskRow,
} from '@/components/veranstaltungen/utils';

type TaskUpdate = Database['public']['Tables']['event_tasks']['Update'];
type TaskInsert = Database['public']['Tables']['event_tasks']['Insert'];
type NeedUpdate = Database['public']['Tables']['event_need_items']['Update'];
type NeedInsert = Database['public']['Tables']['event_need_items']['Insert'];
type AreaUpdate = Database['public']['Tables']['event_areas']['Update'];
type AreaInsert = Database['public']['Tables']['event_areas']['Insert'];
type EventUpdate = Database['public']['Tables']['events']['Update'];
type MemberInsert = Database['public']['Tables']['event_members']['Insert'];
type MemberUpdate = Database['public']['Tables']['event_members']['Update'];

function sb() {
  if (!supabase) throw new Error('Keine Verbindung zur Datenbank.');
  return supabase;
}

/** Führt eine Abfrage aus und liefert alle Zeilen (blättert, statt stillschweigend zu begrenzen). */
export async function fetchAllRows<T>(
  make: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const page = 1000;
  const out: T[] = [];
  for (let from = 0; ; from += page) {
    const { data, error } = await make(from, from + page - 1);
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    out.push(...rows);
    if (rows.length < page) break;
  }
  return out;
}

/** UPDATE/INSERT mit Rückgabe: 0 Zeilen bedeutet „nicht gespeichert“ (fehlende Berechtigung). */
async function checkRows<T>(
  p: PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error('Nicht gespeichert – keine Berechtigung.');
  return data;
}

export interface VeranstaltungDaten {
  event: EventRow;
  members: MemberRow[];
  areas: AreaRow[];
  tasks: TaskRow[];
  helpers: HelperRow[];
  needs: NeedRow[];
  photos: PhotoRow[];
  log: LogRow[];
}

export function useVeranstaltung(id: string | undefined) {
  const [daten, setDaten] = useState<VeranstaltungDaten | null>(null);
  const [loading, setLoading] = useState(true);
  const [fehler, setFehler] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!supabase || !id) { setLoading(false); return; }
    try {
      const { data: ev, error } = await supabase.from('events').select('*').eq('id', id).maybeSingle();
      if (error) throw new Error(error.message);
      if (!ev) { setDaten(null); setFehler('Veranstaltung nicht gefunden oder nicht sichtbar.'); setLoading(false); return; }
      const [members, areas, tasks, helpers, needs, photos, log] = await Promise.all([
        fetchAllRows<MemberRow>((f, t) => supabase!.from('event_members').select('*').eq('event_id', id).range(f, t)),
        fetchAllRows<AreaRow>((f, t) => supabase!.from('event_areas').select('*').eq('event_id', id).order('sort_order').range(f, t)),
        fetchAllRows<TaskRow>((f, t) => supabase!.from('event_tasks').select('*').eq('event_id', id).order('sort_order').range(f, t)),
        fetchAllRows<HelperRow>((f, t) => supabase!.from('event_task_helpers').select('*').eq('event_id', id).range(f, t)),
        fetchAllRows<NeedRow>((f, t) => supabase!.from('event_need_items').select('*').eq('event_id', id).order('sort_order').range(f, t)),
        fetchAllRows<PhotoRow>((f, t) => supabase!.from('event_photos').select('*').eq('event_id', id).order('created_at').range(f, t)),
        fetchAllRows<LogRow>((f, t) => supabase!.from('event_activity_log').select('*').eq('event_id', id).order('created_at', { ascending: false }).range(f, t)),
      ]);
      setDaten({ event: ev, members, areas, tasks, helpers, needs, photos, log });
      setFehler(null);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Daten konnten nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { reload(); }, [reload]);

  return { daten, loading, fehler, reload };
}

/* ---------- Schreibende Zugriffe ---------- */

export const updateEvent = (id: string, patch: EventUpdate) =>
  checkRows(sb().from('events').update(patch).eq('id', id).select('id'));

export const updateTask = (id: string, patch: TaskUpdate) =>
  checkRows(sb().from('event_tasks').update(patch).eq('id', id).select('id'));

export const insertTask = (row: TaskInsert) =>
  checkRows(sb().from('event_tasks').insert(row).select('id'));

export const deleteTask = (id: string) =>
  checkRows(sb().from('event_tasks').delete().eq('id', id).select('id'));

export const updateNeed = (id: string, patch: NeedUpdate) =>
  checkRows(sb().from('event_need_items').update(patch).eq('id', id).select('id'));

export const insertNeed = (row: NeedInsert) =>
  checkRows(sb().from('event_need_items').insert(row).select('id'));

export const deleteNeed = (id: string) =>
  checkRows(sb().from('event_need_items').delete().eq('id', id).select('id'));

export const updateArea = (id: string, patch: AreaUpdate) =>
  checkRows(sb().from('event_areas').update(patch).eq('id', id).select('id'));

export const insertArea = (row: AreaInsert) =>
  checkRows(sb().from('event_areas').insert(row).select('id'));

export const deleteArea = (id: string) =>
  checkRows(sb().from('event_areas').delete().eq('id', id).select('id'));

export const insertMember = (row: MemberInsert) =>
  checkRows(sb().from('event_members').insert(row).select('id'));

export const updateMember = (id: string, patch: MemberUpdate) =>
  checkRows(sb().from('event_members').update(patch).eq('id', id).select('id'));

export const deleteMember = (id: string) =>
  checkRows(sb().from('event_members').delete().eq('id', id).select('id'));

export const insertHelper = (row: Database['public']['Tables']['event_task_helpers']['Insert']) =>
  checkRows(sb().from('event_task_helpers').insert(row).select('id'));

export const deleteHelper = (id: string) =>
  checkRows(sb().from('event_task_helpers').delete().eq('id', id).select('id'));

export const insertPhoto = (row: Database['public']['Tables']['event_photos']['Insert']) =>
  checkRows(sb().from('event_photos').insert(row).select('id'));

export const deletePhotoRow = (id: string) =>
  checkRows(sb().from('event_photos').delete().eq('id', id).select('id'));

export const abschliessen = async (eventId: string) => {
  const { error } = await sb().rpc('event_abschliessen', { p_event: eventId });
  if (error) throw new Error(error.message);
};

export const wiedereroeffnen = async (eventId: string) => {
  const { error } = await sb().rpc('event_wiedereroeffnen', { p_event: eventId });
  if (error) throw new Error(error.message);
};
