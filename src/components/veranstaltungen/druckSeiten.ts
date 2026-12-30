import type { AreaRow, TaskRow } from '@/components/veranstaltungen/utils';

export const KAPAZITAET_KOPF = 16;
export const KAPAZITAET_FOLGE = 24;

export interface BereichBlock { area: AreaRow; rows: TaskRow[]; fortsetzung: boolean }
export interface Seite { kopf: boolean; bereiche: BereichBlock[] }

/** Teilt die Abhakliste in A4-Seiten: Kopf nur am Anfang (oder je Bereich), Bereichstitel nie allein am Seitenende. */
export function baueAbhakSeiten(
  areas: AreaRow[], tasks: TaskRow[], areaIds: string[] | null, eigeneSeite: boolean,
): Seite[] {
  const gewaehlt = areas.filter((a) => !areaIds || areaIds.includes(a.id));
  const seiten: Seite[] = [];
  let cur: Seite = { kopf: true, bereiche: [] };
  let used = 0;
  const kap = (s: Seite) => (s.kopf ? KAPAZITAET_KOPF : KAPAZITAET_FOLGE);
  const neu = () => { seiten.push(cur); cur = { kopf: eigeneSeite, bereiche: [] }; used = 0; };

  for (const a of gewaehlt) {
    const rows = tasks.filter((t) => t.area_id === a.id)
      .sort((x, y) => (x.sort_order ?? 0) - (y.sort_order ?? 0));
    if (eigeneSeite && cur.bereiche.length > 0) neu();
    if (rows.length === 0) {
      if (kap(cur) - used < 1) neu();
      cur.bereiche.push({ area: a, rows: [], fortsetzung: false });
      used += 1;
      continue;
    }
    let idx = 0;
    let fortsetzung = false;
    while (idx < rows.length) {
      const rest = kap(cur) - used;
      if (rest < 2) { neu(); continue; }
      const take = Math.min(rows.length - idx, rest - 1);
      cur.bereiche.push({ area: a, rows: rows.slice(idx, idx + take), fortsetzung });
      used += take + 1;
      idx += take;
      fortsetzung = true;
      if (idx < rows.length) neu();
    }
  }
  seiten.push(cur);
  return seiten;
}
