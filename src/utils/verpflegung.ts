export interface VerpflegungRate {
  id: string;
  label: string;
  rate: number;
  unit: 'tag' | 'dienst';
  note: string;
}

export const DEFAULT_VERPFLEGUNG_RATES: VerpflegungRate[] = [
  { id: 'bewerb_aktive', label: 'Bewerbe der Aktiven', rate: 50, unit: 'tag', note: 'Bewerbsbekleidung' },
  { id: 'ausbildung_6h', label: 'Ausbildung ab 6 Stunden', rate: 30, unit: 'tag', note: 'wenn keine Verpflegung dabei ist' },
  { id: 'ausbildung_4h', label: 'Ausbildung, Arbeiten, Einsatz ab 4 Stunden', rate: 15, unit: 'tag', note: 'von der Leitung vor Ort angeordnet (KDT, KDT-Stv., ZKDT, nach RS GRKDT)' },
  { id: 'bereitschaft', label: 'Angeordnete Bereitschaft', rate: 15, unit: 'dienst', note: 'nur eingeteilte Mannschaft (Besatzung und Zentrale)' },
  { id: 'jugend', label: 'Jugend: Bewerb, Lager, Ausflug', rate: 20, unit: 'tag', note: 'gilt auch für Betreuer' },
  { id: 'sport', label: 'Sportveranstaltung', rate: 30, unit: 'tag', note: 'FF-Sportbekleidung' },
  { id: 'repraesentation', label: 'Repräsentation, z. B. Festakt', rate: 30, unit: 'tag', note: 'Ausgehuniform oder Dienstblau, wenn vom KDT genehmigt (und keine Verpflegung dabei ist)' },
  { id: 'messe', label: 'Messe oder Fachbesuch', rate: 50, unit: 'tag', note: 'vorher namentlich genehmigt, höchstens 2 Mal und 150 Euro im Jahr' },
];

export function parseVerpflegungRates(value: string | null | undefined): VerpflegungRate[] {
  if (!value) return DEFAULT_VERPFLEGUNG_RATES;
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_VERPFLEGUNG_RATES;
    return parsed.map((r, i) => ({
      id: String(r?.id ?? `rate_${i}`),
      label: String(r?.label ?? ''),
      rate: Number(r?.rate) || 0,
      unit: r?.unit === 'dienst' ? 'dienst' : 'tag',
      note: String(r?.note ?? ''),
    }));
  } catch {
    return DEFAULT_VERPFLEGUNG_RATES;
  }
}

/** Vorschlag: Satz × Teilnehmer × Tage (auf Cent gerundet). */
export function calcVerpflegung(rate: number, participants: number, days: number): number {
  const total = (Number(rate) || 0) * (Number(participants) || 0) * (Number(days) || 0);
  return Math.round(total * 100) / 100;
}

export function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}
