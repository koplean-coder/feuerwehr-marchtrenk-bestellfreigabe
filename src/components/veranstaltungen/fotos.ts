import { supabase } from '@/integrations/supabase/client';

/** Verkleinert ein Bild auf höchstens 1600 px und liefert webp (Fallback jpeg). */
export async function verkleinereBild(file: File, maxKante = 1600): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const faktor = Math.min(1, maxKante / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * faktor));
  const h = Math.max(1, Math.round(bitmap.height * faktor));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Bild konnte nicht verarbeitet werden.');
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const webp = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/webp', 0.82));
  if (webp) return webp;
  const jpeg = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.82));
  if (!jpeg) throw new Error('Bild konnte nicht verarbeitet werden.');
  return jpeg;
}

export function neuerFotoPfad(eventId: string, taskId: string, blob: Blob): string {
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const uuid = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  return `${eventId}/${taskId}/${uuid}.${ext}`;
}

export async function ladeFotoHoch(eventId: string, taskId: string, file: File): Promise<string> {
  if (!supabase) throw new Error('Keine Verbindung zur Datenbank.');
  const blob = await verkleinereBild(file);
  const pfad = neuerFotoPfad(eventId, taskId, blob);
  const { error } = await supabase.storage.from('event-photos').upload(pfad, blob, {
    contentType: blob.type, upsert: false,
  });
  if (error) throw new Error(error.message);
  return pfad;
}

export async function loescheFotoDatei(pfad: string): Promise<void> {
  if (!supabase) return;
  await supabase.storage.from('event-photos').remove([pfad]);
}

export async function signierteLinks(pfade: string[]): Promise<Record<string, string>> {
  if (!supabase || pfade.length === 0) return {};
  const { data, error } = await supabase.storage.from('event-photos').createSignedUrls(pfade, 3600);
  if (error || !data) return {};
  const out: Record<string, string> = {};
  for (const d of data) {
    if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  }
  return out;
}
