import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface BeschlussDokumentDatei {
  id: string;
  beschluss_id: string;
  name: string;
  pfad: string;
  im_register_sichtbar: boolean;
  created_at: string;
}

const BUCKET = 'beschluss-dokumente';

export async function getDokumentUrl(pfad: string): Promise<string> {
  if (!supabase) return '';
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(pfad, 60 * 30);
  return data?.signedUrl || '';
}

export function useBeschlussDokumente(beschlussId: string | null | undefined) {
  const { user } = useAuth();
  const [dokumente, setDokumente] = useState<BeschlussDokumentDatei[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchDokumente = useCallback(async () => {
    if (!supabase || !beschlussId) {
      setDokumente([]);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('beschluss_dokumente')
      .select('id, beschluss_id, name, pfad, im_register_sichtbar, created_at')
      .eq('beschluss_id', beschlussId)
      .order('created_at');
    setDokumente((data as BeschlussDokumentDatei[]) || []);
    setLoading(false);
  }, [beschlussId]);

  useEffect(() => {
    fetchDokumente();
  }, [fetchDokumente]);

  const uploadDokument = useCallback(async (file: File, imRegisterSichtbar: boolean) => {
    if (!supabase || !beschlussId || !user) return { error: new Error('Keine Verbindung') };
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '_');
    const pfad = `${beschlussId}/${Date.now()}_${safeName}`;
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(pfad, file);
    if (upErr) return { error: upErr };
    const { error } = await supabase.from('beschluss_dokumente').insert({
      beschluss_id: beschlussId,
      name: file.name,
      pfad,
      im_register_sichtbar: imRegisterSichtbar,
      hochgeladen_von: user.id,
    });
    if (error) {
      await supabase.storage.from(BUCKET).remove([pfad]);
      return { error };
    }
    await fetchDokumente();
    return { error: null };
  }, [beschlussId, user, fetchDokumente]);

  const setSichtbar = useCallback(async (id: string, sichtbar: boolean) => {
    if (!supabase) return;
    setDokumente((prev) => prev.map((d) => (d.id === id ? { ...d, im_register_sichtbar: sichtbar } : d)));
    const { error } = await supabase.from('beschluss_dokumente').update({ im_register_sichtbar: sichtbar }).eq('id', id);
    if (error) await fetchDokumente();
  }, [fetchDokumente]);

  const removeDokument = useCallback(async (doc: BeschlussDokumentDatei) => {
    if (!supabase) return;
    await supabase.storage.from(BUCKET).remove([doc.pfad]);
    await supabase.from('beschluss_dokumente').delete().eq('id', doc.id);
    await fetchDokumente();
  }, [fetchDokumente]);

  const openDokument = useCallback(async (doc: BeschlussDokumentDatei) => {
    const url = await getDokumentUrl(doc.pfad);
    if (url) window.open(url, '_blank', 'noopener');
  }, []);

  return { dokumente, loading, fetchDokumente, uploadDokument, setSichtbar, removeDokument, openDokument };
}
