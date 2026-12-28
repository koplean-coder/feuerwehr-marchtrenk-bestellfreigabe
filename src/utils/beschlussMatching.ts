/** Ähnlichkeitsprüfung und Vorschläge für Beschlüsse (ersetzt/ändert, Kategorien). */

const STOPWORDS = new Set([
  'der', 'die', 'das', 'und', 'oder', 'für', 'fuer', 'mit', 'von', 'vom', 'zum', 'zur', 'ein', 'eine', 'einen', 'einem', 'einer',
  'des', 'dem', 'den', 'auf', 'aus', 'bei', 'nach', 'über', 'ueber', 'unter', 'wird', 'werden', 'wurde', 'ist', 'sind', 'als',
  'auch', 'nicht', 'sich', 'dass', 'diese', 'dieser', 'dieses', 'kommando', 'beschließt', 'beschliesst', 'beschluss', 'zuzustimmen',
  'zustimmung', 'feuerwehr', 'marchtrenk', 'wie', 'bis', 'ab', 'am', 'im', 'in', 'an', 'zu', 'es', 'er', 'sie', 'wir', 'jeweils',
]);

export function normalizeText(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stem(word: string): string {
  return word.replace(/(ungen|ung|en|er|es|e|n|s)$/, '');
}

export function tokenize(text: string): Set<string> {
  const out = new Set<string>();
  for (const w of normalizeText(text).split(' ')) {
    if (w.length < 4 || STOPWORDS.has(w)) continue;
    out.add(stem(w));
  }
  return out;
}

export function similarity(a: string, b: string): number {
  const A = tokenize(a);
  const B = tokenize(b);
  if (A.size === 0 || B.size === 0) return 0;
  let inter = 0;
  A.forEach((t) => { if (B.has(t)) inter++; });
  return inter / Math.sqrt(A.size * B.size);
}

export interface MatchCandidate {
  id: string;
  beschluss_nummer: string;
  titel: string;
  beschreibung: string | null;
  original_nummer?: string | null;
}

export function findAehnlicheBeschluesse<T extends MatchCandidate>(
  text: string,
  kandidaten: T[],
  options: { excludeId?: string; limit?: number; min?: number } = {},
): Array<{ beschluss: T; score: number }> {
  const { excludeId, limit = 5, min = 0.3 } = options;
  if (!text || text.trim().length < 6) return [];
  return kandidaten
    .filter((k) => k.id !== excludeId)
    .map((k) => ({ beschluss: k, score: similarity(text, `${k.titel} ${k.beschreibung || ''}`) }))
    .filter((r) => r.score >= min)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Erkennt aus dem Text, ob ein Beschluss einen anderen ersetzt oder ändert. */
export function detectBeziehung(text: string): 'ersetzt' | 'aendert' | null {
  const t = (text || '').toLowerCase();
  if (/(ersetzt|aufgehoben|hebt .{0,40}auf|außer kraft|ausser kraft|anstelle|an stelle|tritt .{0,30}an die stelle)/.test(t)) return 'ersetzt';
  if (/(ändert|abgeändert|geändert|ergänzt|änderung|erweitert)/.test(t)) return 'aendert';
  return null;
}

export interface KategorieLike {
  id: string;
  schlagwoerter: string[];
}

export function suggestKategorien(text: string, kategorien: KategorieLike[]): string[] {
  const norm = ` ${normalizeText(text)} `;
  return kategorien
    .filter((k) => k.schlagwoerter.some((s) => {
      const n = normalizeText(s);
      return n.length > 2 && norm.includes(n);
    }))
    .map((k) => k.id);
}
