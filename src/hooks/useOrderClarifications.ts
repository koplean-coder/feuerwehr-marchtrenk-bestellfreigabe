import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface OrderClarification {
  id: string;
  order_id: string;
  created_by: string;
  author_name: string;
  note: string;
  created_at: string;
}

/** Klärungs-Notizen zu einer Bestellung (nur Kommandant, Kdt-Stv, Admin). */
export function useOrderClarifications(orderId: string | undefined) {
  const { user, profile } = useAuth();
  const [entries, setEntries] = useState<OrderClarification[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchEntries = useCallback(async () => {
    if (!supabase || !orderId) return;
    setLoading(true);
    const { data } = await supabase
      .from('order_clarifications')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: true });
    setEntries((data as OrderClarification[]) || []);
    setLoading(false);
  }, [orderId]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  const addEntry = useCallback(async (note: string) => {
    if (!supabase || !user || !orderId) return { error: new Error('Nicht möglich') };
    const { error } = await supabase.from('order_clarifications').insert({
      order_id: orderId,
      created_by: user.id,
      author_name: profile?.full_name || user.email || '',
      note: note.trim(),
    });
    if (error) return { error };
    await fetchEntries();
    return { error: null };
  }, [orderId, user, profile, fetchEntries]);

  return { entries, loading, addEntry, refresh: fetchEntries };
}
