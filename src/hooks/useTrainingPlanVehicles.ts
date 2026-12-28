import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface PlanVehicleRow {
  id: string;
  name: string;
  builtin_key: string | null;
  image_url: string | null;
  sort_order: number;
  active: boolean;
}

const BUCKET = 'training-plan-vehicles';

/** Fahrzeugbilder für den Übungsplan (Pflege: Admin / Kdt / Kdt-Stv) */
export function useTrainingPlanVehicles() {
  const [vehicles, setVehicles] = useState<PlanVehicleRow[]>([]);
  const [maxImagesPerMonth, setMaxImagesState] = useState(1);
  const [randomImages, setRandomState] = useState(false);
  const [noDuplicates, setNoDuplicatesState] = useState(true);
  const [showQr, setShowQrState] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [v, s] = await Promise.all([
      supabase.from('training_plan_vehicles').select('*').order('sort_order').order('name'),
      supabase.from('training_plan_display_settings').select('*').eq('id', 1).maybeSingle(),
    ]);
    if (v.error) setError(v.error.message);
    setVehicles((v.data as PlanVehicleRow[]) || []);
    if (s.data) {
      const row = s.data as { max_vehicle_images_per_month: number; random_vehicle_images: boolean; no_duplicate_vehicle_per_page: boolean; show_qr_codes?: boolean };
      setMaxImagesState(row.max_vehicle_images_per_month);
      setRandomState(row.random_vehicle_images);
      setNoDuplicatesState(row.no_duplicate_vehicle_per_page);
      setShowQrState(row.show_qr_codes !== false);
    }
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

  const addVehicle = (name: string) => {
    if (!supabase) return Promise.resolve(false);
    const sort_order = vehicles.reduce((m, v) => Math.max(m, v.sort_order), 0) + 10;
    return run(supabase.from('training_plan_vehicles').insert({ name: name.trim(), sort_order }));
  };

  const updateVehicle = (id: string, patch: Partial<Pick<PlanVehicleRow, 'name' | 'active' | 'image_url' | 'sort_order'>>) => {
    if (!supabase) return Promise.resolve(false);
    return run(supabase.from('training_plan_vehicles').update(patch).eq('id', id));
  };

  const deleteVehicle = (id: string) => {
    if (!supabase) return Promise.resolve(false);
    return run(supabase.from('training_plan_vehicles').delete().eq('id', id));
  };

  const moveVehicle = async (id: string, dir: -1 | 1) => {
    const idx = vehicles.findIndex((v) => v.id === id);
    const other = vehicles[idx + dir];
    if (idx < 0 || !other || !supabase) return;
    const a = vehicles[idx];
    await supabase.from('training_plan_vehicles').update({ sort_order: other.sort_order }).eq('id', a.id);
    await supabase.from('training_plan_vehicles').update({ sort_order: a.sort_order }).eq('id', other.id);
    await load();
  };

  const uploadImage = async (id: string, file: File): Promise<boolean> => {
    if (!supabase) return false;
    const ext = (file.name.split('.').pop() || 'png').toLowerCase();
    const path = `${id}/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: true, contentType: file.type });
    if (upErr) {
      setError(upErr.message);
      return false;
    }
    const url = supabase.storage.from(BUCKET).getPublicUrl(path).data?.publicUrl || '';
    return updateVehicle(id, { image_url: url });
  };

  const setMaxImagesPerMonth = (n: number) => {
    if (!supabase) return Promise.resolve(false);
    setMaxImagesState(n);
    return run(supabase.from('training_plan_display_settings').update({ max_vehicle_images_per_month: n }).eq('id', 1));
  };

  const setRandomImages = (v: boolean) => {
    if (!supabase) return Promise.resolve(false);
    setRandomState(v);
    return run(supabase.from('training_plan_display_settings').update({ random_vehicle_images: v }).eq('id', 1));
  };

  const setNoDuplicates = (v: boolean) => {
    if (!supabase) return Promise.resolve(false);
    setNoDuplicatesState(v);
    return run(supabase.from('training_plan_display_settings').update({ no_duplicate_vehicle_per_page: v }).eq('id', 1));
  };

  const setShowQr = (v: boolean) => {
    if (!supabase) return Promise.resolve(false);
    setShowQrState(v);
    return run(supabase.from('training_plan_display_settings').update({ show_qr_codes: v }).eq('id', 1));
  };

  return { vehicles, maxImagesPerMonth, randomImages, noDuplicates, showQr, loading, error, addVehicle, updateVehicle, deleteVehicle, moveVehicle, uploadImage, setMaxImagesPerMonth, setRandomImages, setNoDuplicates, setShowQr };
}
