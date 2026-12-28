import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface TrainingPlanTag {
  id: string;
  label: string;
  color: string;
  text_color: string;
  sort_order: number;
}

/** Gruppen-Tags für den Übungsplan (Pflege: Admin / Kdt / Kdt-Stv) */
export function useTrainingPlanTags() {
  const [tags, setTags] = useState<TrainingPlanTag[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error: e } = await supabase.from('training_plan_tags').select('*').order('sort_order').order('label');
    if (e) setError(e.message);
    setTags((data as TrainingPlanTag[]) || []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => {
    const { error: e } = await p;
    if (e) {
      setError(e.message.includes('duplicate') ? 'Diesen Tag gibt es bereits.' : e.message);
      return false;
    }
    setError(null);
    await load();
    return true;
  };

  const addTag = (label: string, color: string, text_color: string) => {
    if (!supabase) return Promise.resolve(false);
    const sort_order = tags.reduce((m, t) => Math.max(m, t.sort_order), 0) + 10;
    return run(supabase.from('training_plan_tags').insert({ label: label.trim().toLocaleUpperCase('de-AT'), color, text_color, sort_order }));
  };

  const updateTag = (id: string, patch: Partial<Pick<TrainingPlanTag, 'label' | 'color' | 'text_color'>>) => {
    if (!supabase) return Promise.resolve(false);
    const p = patch.label !== undefined ? { ...patch, label: patch.label.trim().toLocaleUpperCase('de-AT') } : patch;
    return run(supabase.from('training_plan_tags').update(p).eq('id', id));
  };

  const deleteTag = (id: string) => {
    if (!supabase) return Promise.resolve(false);
    return run(supabase.from('training_plan_tags').delete().eq('id', id));
  };

  return { tags, error, addTag, updateTag, deleteTag };
}
