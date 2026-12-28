import { supabase } from '@/integrations/supabase/client';

/** Präfix für Dateien im geschützten Speicher (Unterschrift, Stempel). */
export const PRIVATE_ASSET_PREFIX = 'kommando-assets:';
const BUCKET = 'kommando-assets';

const cache = new Map<string, { url: string; expires: number }>();

export function toPrivateAssetValue(path: string): string {
  return `${PRIVATE_ASSET_PREFIX}${path}`;
}

/** Wandelt einen gespeicherten Wert in eine anzeigbare URL um (geschützte Dateien → zeitlich begrenzter Link). */
export async function resolveAssetUrl(value: string | null | undefined): Promise<string> {
  if (!value) return '';
  if (!value.startsWith(PRIVATE_ASSET_PREFIX)) return value;
  const path = value.slice(PRIVATE_ASSET_PREFIX.length);
  const cached = cache.get(path);
  if (cached && cached.expires > Date.now()) return cached.url;
  if (!supabase) return '';
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 12);
  if (error || !data?.signedUrl) return '';
  cache.set(path, { url: data.signedUrl, expires: Date.now() + 1000 * 60 * 60 * 11 });
  return data.signedUrl;
}
