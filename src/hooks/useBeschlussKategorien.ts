import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface BeschlussKategorie {
  id: string;
  name: string;
  farbe: string;
  schlagwoerter: string[];
  standard_ausgeblendet: boolean;
  sortierung: number;
}

export function useBeschlussKategorien() {
  const [kategorien, setKategorien] = useState<BeschlussKategorie[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchKategorien = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from('beschluss_kategorien')
      .select('id, name, farbe, schlagwoerter, standard_ausgeblendet, sortierung')
      .order('sortierung')
      .order('name');
    setKategorien((data as BeschlussKategorie[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchKategorien();
  }, [fetchKategorien]);

  const createKategorie = useCallback(async (name: string) => {
    if (!supabase) return { error: new Error('Keine Verbindung') };
    const sortierung = kategorien.reduce((m, k) => Math.max(m, k.sortierung), 0) + 1;
    const { error } = await supabase.from('beschluss_kategorien').insert({ name: name.trim(), sortierung });
    if (!error) await fetchKategorien();
    return { error };
  }, [kategorien, fetchKategorien]);

  const updateKategorie = useCallback(async (id: string, updates: Partial<Omit<BeschlussKategorie, 'id'>>) => {
    if (!supabase) return { error: new Error('Keine Verbindung') };
    setKategorien((prev) => prev.map((k) => (k.id === id ? { ...k, ...updates } : k)));
    const { error } = await supabase.from('beschluss_kategorien').update(updates).eq('id', id);
    if (error) await fetchKategorien();
    return { error };
  }, [fetchKategorien]);

  const deleteKategorie = useCallback(async (id: string) => {
    if (!supabase) return { error: new Error('Keine Verbindung') };
    const { error } = await supabase.from('beschluss_kategorien').delete().eq('id', id);
    if (!error) await fetchKategorien();
    return { error };
  }, [fetchKategorien]);

  return { kategorien, loading, fetchKategorien, createKategorie, updateKategorie, deleteKategorie };
}
