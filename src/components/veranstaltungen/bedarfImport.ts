import { supabase } from '@/integrations/supabase/client';
import type { NeedRow } from '@/components/veranstaltungen/utils';

/* ---------- Mengen & Einheiten erkennen ---------- */

const EINHEITEN = new Set([
  'kg', 'g', 'dag', 'mg', 'l', 'ml', 'cl', 'dl', 'm', 'cm', 'mm', 'm2', 'm²', 'm3', 'm³',
  'stk', 'stück', 'stueck', 'st', 'stk.', 'pkg', 'pkg.', 'packung', 'packungen', 'pkg', 'päckchen',
  'fl', 'flasche', 'flaschen', 'dose', 'dosen', 'kiste', 'kisten', 'karton', 'kartons', 'sack', 'säcke',
  'palette', 'paletten', 'pal', 'bund', 'bunde', 'paar', 'rolle', 'rollen', 'kanister', 'eimer',
  'becher', 'glas', 'gläser', 'beutel', 'tüte', 'tüten', 'set', 'sets', 'stange', 'stangen',
  'scheibe', 'scheiben', 'stunde', 'stunden', 'h', 'person', 'personen', 'p', 'x', 'blatt', 'blätter',
]);

const ZAHL = String.raw`\d+(?:[.,]\d+)?`;

function zahl(s: string): number | null {
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function alsEinheit(tok: string | undefined): string | null {
  if (!tok) return null;
  const t = tok.toLowerCase().replace(/[.,;:]+$/, '');
  if (!t || /\d/.test(t)) return null;
  if (EINHEITEN.has(t)) return tok.replace(/[.,;:]+$/, '');
  // kurze Wörter wie "Kisten", "Becher" gelten nur, wenn sie in der Liste stehen
  return null;
}

/** Erkennt Menge und Einheit aus einem Text; nicht Erkanntes bleibt vollständig im Namen. */
export function parseMengeEinheit(text: string): { what: string; quantity: number | null; unit: string | null } {
  const roh = text.trim().replace(/\s+/g, ' ');
  if (!roh) return { what: '', quantity: null, unit: null };

  // 1) "4x Heizstrahler" / "4 x Heizstrahler"
  let m = roh.match(new RegExp(`^(${ZAHL})\\s*[x×]\\s*(.+)$`, 'i'));
  if (m) {
    const q = zahl(m[1]);
    const rest = m[2].trim();
    if (q != null && rest) {
      const teile = rest.split(' ');
      const u = alsEinheit(teile[0]);
      if (u && teile.length > 1) return { what: teile.slice(1).join(' '), quantity: q, unit: u };
      return { what: rest, quantity: q, unit: null };
    }
  }

  // 2) "60 kg Bratwürstel" / "2,5 l Rum" / "12 Bier"
  m = roh.match(new RegExp(`^(${ZAHL})\\s+(.+)$`));
  if (m) {
    const q = zahl(m[1]);
    const teile = m[2].trim().split(' ');
    const u = alsEinheit(teile[0]);
    if (q != null) {
      if (u && teile.length > 1) return { what: teile.slice(1).join(' '), quantity: q, unit: u };
      if (teile.length >= 1) return { what: teile.join(' '), quantity: q, unit: null };
    }
  }

  // 3) "Bratwürstel 60 kg" / "Bratwürstel 60"
  m = roh.match(new RegExp(`^(.+?)\\s+(${ZAHL})(?:\\s*([A-Za-zÄÖÜäöüß²³.]+))?$`));
  if (m) {
    const name = m[1].trim();
    const q = zahl(m[2]);
    const u = alsEinheit(m[3]);
    if (q != null && name && !new RegExp(`^${ZAHL}$`).test(name)) {
      return { what: name, quantity: q, unit: u };
    }
  }

  return { what: roh, quantity: null, unit: null };
}

/** Vergleichsform für Namen: Groß-/Kleinschreibung und Leerzeichen egal. */
export function normName(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Entfernt Aufzählungszeichen und Nummerierungen am Zeilenanfang. */
function zeileBereinigen(line: string): string {
  return line
    .replace(/^[\s\u00a0]+/, '')
    .replace(/^([-–—•*·▪◦●○►▶✓✔]|\d{1,3}[.)]|[a-zA-Z][.)])\s+/, '')
    .trim();
}

/** Text (Excel mit Tabulatoren, Word, WhatsApp, E-Mail) in Einträge zerlegen. */
export function parseText(text: string): { what: string; quantity: number | null; unit: string | null }[] {
  const out: { what: string; quantity: number | null; unit: string | null }[] = [];
  for (const rohLine of text.split(/\r?\n/)) {
    const line = zeileBereinigen(rohLine);
    if (!line) continue;
    // Excel-Zeile mit Tabulatoren: erste sinnvolle Spalte als Name, weitere als Menge/Einheit
    if (line.includes('\t')) {
      const spalten = line.split('\t').map((s) => s.trim()).filter(Boolean);
      if (spalten.length === 0) continue;
      const name = spalten[0];
      const q = spalten[1] != null ? zahl(spalten[1]) : null;
      const u = spalten[2] ? spalten[2] : null;
      if (q != null) { out.push({ what: name, quantity: q, unit: u }); continue; }
      const p = parseMengeEinheit(name);
      if (p.what) out.push(p);
      continue;
    }
    const p = parseMengeEinheit(line);
    if (p.what) out.push(p);
  }
  return out;
}

/* ---------- CSV & Excel ---------- */

export function decodeText(buf: ArrayBuffer): { text: string; encoding: string } {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(buf);
    return { text: text.replace(/^\uFEFF/, ''), encoding: 'UTF-8' };
  } catch {
    const text = new TextDecoder('windows-1252').decode(buf);
    return { text, encoding: 'Windows-1252' };
  }
}

export function csvTrenner(text: string): string {
  const probe = text.split(/\r?\n/).slice(0, 10).join('\n');
  const z = (ch: string) => probe.split(ch).length - 1;
  const kandidaten: [string, number][] = [[';', z(';')], [',', z(',')], ['\t', z('\t')]];
  kandidaten.sort((a, b) => b[1] - a[1]);
  return kandidaten[0][1] > 0 ? kandidaten[0][0] : ';';
}

export function parseCsv(text: string, trenner: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let feld = '';
  let inQuote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuote) {
      if (c === '"') {
        if (text[i + 1] === '"') { feld += '"'; i++; } else inQuote = false;
      } else feld += c;
    } else if (c === '"') {
      inQuote = true;
    } else if (c === trenner) {
      row.push(feld); feld = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(feld); feld = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else feld += c;
  }
  row.push(feld);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}

export interface SpaltenZuordnung { name: number; menge: number | null; einheit: number | null }

export function erkenneZuordnung(rows: string[][]): { kopf: boolean; zuordnung: SpaltenZuordnung } {
  const erste = (rows[0] ?? []).map((s) => s.trim().toLowerCase());
  const finde = (re: RegExp) => erste.findIndex((h) => re.test(h));
  const name = finde(/was|name|artikel|bezeichnung|gegenstand|beschreibung|item|produkt/);
  const menge = finde(/menge|anzahl|qty|quantity|stückzahl|stueckzahl/);
  const einheit = finde(/einheit|unit|maß|mass/);
  if (name >= 0 || menge >= 0 || einheit >= 0) {
    return { kopf: true, zuordnung: { name: name >= 0 ? name : 0, menge: menge >= 0 ? menge : null, einheit: einheit >= 0 ? einheit : null } };
  }
  const spalten = Math.max(...rows.slice(0, 5).map((r) => r.length), 1);
  return { kopf: false, zuordnung: { name: 0, menge: spalten > 1 ? 1 : null, einheit: spalten > 2 ? 2 : null } };
}

export function zeilenAusTabelle(rows: string[][], kopf: boolean, z: SpaltenZuordnung) {
  const daten = kopf ? rows.slice(1) : rows;
  const out: { what: string; quantity: number | null; unit: string | null }[] = [];
  for (const r of daten) {
    const name = (r[z.name] ?? '').trim();
    if (!name) continue;
    const qRoh = z.menge != null ? (r[z.menge] ?? '').trim() : '';
    const q = qRoh ? zahl(qRoh.replace(/\s/g, '')) : null;
    const u = z.einheit != null ? (r[z.einheit] ?? '').trim() || null : null;
    if (q != null) { out.push({ what: name, quantity: q, unit: u }); continue; }
    const p = parseMengeEinheit(name);
    if (p.what) out.push({ what: p.what, quantity: p.quantity, unit: p.unit ?? u });
  }
  return out;
}

/* ---------- Vorschau-Zeilen & Duplikate ---------- */

export type DuplikatArt = 'neu' | 'vorhanden' | 'intern';
export type DuplikatAktion = 'ueberspringen' | 'ersetzen' | 'addieren';

export interface ImportZeile {
  key: string;
  what: string;
  quantity: number | null;
  unit: string | null;
  source: string | null;
  area_id: string | null;
  hinweis: string;
  duplikat: DuplikatArt;
  duplikatName: string;
  aktion: DuplikatAktion;
  skip: boolean;
}

export function baueVorschauZeilen(
  roh: { what: string; quantity: number | null; unit: string | null }[],
  vorhanden: NeedRow[],
  bereichId: string | null,
  herkunft: string | null,
): ImportZeile[] {
  const bestand = new Map<string, NeedRow>();
  for (const n of vorhanden) bestand.set(normName(n.what), n);
  const intern = new Map<string, ImportZeile>();
  return roh.map((r, i) => {
    const key = `z${i}`;
    const nn = normName(r.what);
    const zeile: ImportZeile = {
      key, what: r.what, quantity: r.quantity, unit: r.unit, source: herkunft, area_id: bereichId,
      hinweis: '', duplikat: 'neu', duplikatName: '', aktion: 'ueberspringen', skip: false,
    };
    const ex = bestand.get(nn);
    const vor = intern.get(nn);
    if (ex) {
      zeile.duplikat = 'vorhanden';
      zeile.duplikatName = ex.what;
      zeile.hinweis = `Bereits in der Liste${ex.quantity != null ? ` (${ex.quantity}${ex.unit ? ` ${ex.unit}` : ''})` : ''}`;
      zeile.skip = true;
    } else if (vor) {
      zeile.duplikat = 'intern';
      zeile.duplikatName = vor.what;
      zeile.hinweis = 'Doppelt im Import';
      zeile.skip = true;
    } else {
      intern.set(nn, zeile);
    }
    return zeile;
  });
}

export function gleicheEinheit(a: string | null, b: string | null): boolean {
  return (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();
}

/* ---------- Speichern & Rückgängig ---------- */

export interface RueckgaengigInfo {
  insertedIds: string[];
  updates: { id: string; what: string; oldQty: number | null; oldUnit: string | null; newQty: number | null; newUnit: string | null }[];
}

function sb() {
  if (!supabase) throw new Error('Keine Verbindung zur Datenbank.');
  return supabase;
}

export async function insertNeedsBulk(rows: {
  event_id: string; what: string; quantity: number | null; unit: string | null;
  source: string | null; area_id: string | null; created_by: string | null;
}[]): Promise<string[]> {
  if (rows.length === 0) return [];
  const { data, error } = await sb().from('event_need_items').insert(rows).select('id');
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => r.id as string);
}

export async function rueckgaengigMachen(info: RueckgaengigInfo): Promise<{ entfernt: number; zurueckgesetzt: number; uebersprungen: string[] }> {
  let entfernt = 0;
  let zurueckgesetzt = 0;
  const uebersprungen: string[] = [];
  if (info.insertedIds.length > 0) {
    const { data, error } = await sb().from('event_need_items').delete().in('id', info.insertedIds).select('id');
    if (error) throw new Error(error.message);
    entfernt = (data ?? []).length;
  }
  for (const u of info.updates) {
    const { data, error } = await sb().from('event_need_items').select('quantity, unit').eq('id', u.id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) { uebersprungen.push(u.what); continue; }
    const unveraendert = data.quantity === u.newQty && (data.unit ?? null) === (u.newUnit ?? null);
    if (!unveraendert) { uebersprungen.push(u.what); continue; }
    const { error: e2 } = await sb().from('event_need_items').update({ quantity: u.oldQty, unit: u.oldUnit }).eq('id', u.id);
    if (e2) throw new Error(e2.message);
    zurueckgesetzt++;
  }
  return { entfernt, zurueckgesetzt, uebersprungen };
}

/* ---------- Export ---------- */

export const EXPORT_SPALTEN = ['Was', 'Menge', 'Einheit', 'Herkunft', 'Von wem', 'Lagerort', 'Besorger', 'Status', 'Bereich'] as const;

/** Texte, die mit = + - @ beginnen, werden als reiner Text geschrieben (kein Formel-Auslösen). */
export function sichererText(s: string | null | undefined): string {
  const t = (s ?? '').trim();
  if (!t) return '';
  return /^[=+\-@\t\r]/.test(t) ? `'${t}` : t;
}

export function exportZeilen(
  needs: NeedRow[],
  bereichName: (id: string | null) => string,
  personName: (id: string | null) => string,
  herkunftLabel: (s: string | null) => string,
  statusLabel: (s: string) => string,
): (string | number)[][] {
  return needs.map((n) => [
    sichererText(n.what),
    n.quantity != null ? `${(n.notes ?? '').toLowerCase().includes('richtwert') ? 'ca. ' : ''}${n.quantity}` : '',
    sichererText(n.unit),
    sichererText(herkunftLabel(n.source)),
    sichererText(n.supplier),
    sichererText(n.storage_location),
    sichererText(n.buyer_id ? personName(n.buyer_id) : ''),
    sichererText(statusLabel(n.status)),
    sichererText(bereichName(n.area_id)),
  ]);
}
