import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

let cache: Record<string, string> | null = null;
let laedt: Promise<Record<string, string>> | null = null;

function laden(): Promise<Record<string, string>> {
  if (cache) return Promise.resolve(cache);
  if (!supabase) return Promise.resolve({});
  if (!laedt) {
    laedt = Promise.resolve(supabase.from('functions').select('name, label'))
      .then(({ data, error }) => {
        const map: Record<string, string> = {};
        if (!error && data) {
          for (const f of data as { name: string; label: string }[]) {
            if (f.name && f.label) map[String(f.name).toLowerCase()] = f.label;
          }
        }
        cache = map;
        return map;
      })
      .catch(() => { cache = {}; return {}; });
  }
  return laedt;
}

/** Anzeigenamen der Portalfunktionen (Tabelle „functions“), Schlüssel kleingeschrieben. */
export function useFunktionLabels(): Record<string, string> {
  const [labels, setLabels] = useState<Record<string, string>>(cache ?? {});
  useEffect(() => {
    let alive = true;
    laden().then((m) => { if (alive) setLabels(m); }).catch(() => undefined);
    return () => { alive = false; };
  }, []);
  return labels;
}
