import type { Database } from '@/integrations/supabase/types';

export type EventRow = Database['public']['Tables']['events']['Row'];
export type EventInsert = Database['public']['Tables']['events']['Insert'];
export type MemberRow = Database['public']['Tables']['event_members']['Row'];
export type AreaRow = Database['public']['Tables']['event_areas']['Row'];
export type TaskRow = Database['public']['Tables']['event_tasks']['Row'];
export type HelperRow = Database['public']['Tables']['event_task_helpers']['Row'];
export type NeedRow = Database['public']['Tables']['event_need_items']['Row'];
export type PhotoRow = Database['public']['Tables']['event_photos']['Row'];
export type LogRow = Database['public']['Tables']['event_activity_log']['Row'];
export type TemplateRow = Database['public']['Tables']['event_templates']['Row'];
export type TemplateAreaRow = Database['public']['Tables']['event_template_areas']['Row'];
export type TemplateTaskRow = Database['public']['Tables']['event_template_tasks']['Row'];
export type TemplateNeedRow = Database['public']['Tables']['event_template_need_items']['Row'];
export type GrantRow = Database['public']['Tables']['event_creator_grants']['Row'];

export interface ProfileLite {
  id: string;
  full_name: string;
  role: string;
  functions: string[] | null;
  is_active: boolean;
}

/* ---------- Datum & Zeit (lokale Kalendertage Europe/Vienna) ---------- */

const TZ = 'Europe/Vienna';

function tzParts(d: Date): Record<string, string> {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const out: Record<string, string> = {};
  for (const p of fmt.formatToParts(d)) out[p.type] = p.value;
  return out;
}

export function viennaDateStr(d: Date): string {
  const p = tzParts(d);
  return `${p.year}-${p.month}-${p.day}`;
}

export function todayVienna(): string {
  return viennaDateStr(new Date());
}

export function isoToViennaDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return viennaDateStr(d);
}

function tzOffsetMinutes(d: Date): number {
  const p = tzParts(d);
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((asUtc - d.getTime()) / 60000);
}

/** Wandelt einen lokalen Kalendertag (+ Uhrzeit) in einen ISO-Zeitpunkt um. */
export function viennaToIso(dateStr: string, timeStr = '00:00'): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const off = tzOffsetMinutes(new Date(guess));
  return new Date(guess - off * 60000).toISOString();
}

export function addDaysStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d) + days * 86400000);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

export function diffDaysStr(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(ay, am - 1, ad) - Date.UTC(by, bm - 1, bd)) / 86400000);
}

export function formatDatum(iso: string | null | undefined): string {
  const s = isoToViennaDate(iso);
  if (!s) return '';
  const [y, m, d] = s.split('-');
  return `${d}.${m}.${y}`;
}

export function formatDatumKurz(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-');
  return `${d}.${m}.`;
}

export function formatUhrzeit(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = tzParts(d);
  return `${p.hour}:${p.minute}`;
}

export function formatZahl(n: number): string {
  return new Intl.NumberFormat('de-AT').format(n);
}

export function formatEuro(n: number): string {
  return new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' }).format(n);
}

/* ---------- Bezeichnungen ---------- */

export type EventStatus = 'geplant' | 'laeuft' | 'abgeschlossen';

export const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  geplant: 'Planung', laeuft: 'Läuft', abgeschlossen: 'Abgeschlossen',
};

export function eventStatus(ev: EventRow): EventStatus {
  if (ev.status === 'abgeschlossen') return 'abgeschlossen';
  const now = Date.now();
  const start = new Date(ev.starts_at).getTime();
  const end = ev.ends_at
    ? new Date(ev.ends_at).getTime()
    : new Date(viennaToIso(viennaDateStr(new Date(ev.starts_at)), '23:59')).getTime();
  if (now < start) return 'geplant';
  if (now <= end) return 'laeuft';
  return 'geplant';
}

export const TASK_STATUS_LABEL: Record<string, string> = {
  offen: 'Offen', uebernommen: 'Übernommen', abgelehnt: 'Kann nicht', erledigt: 'Erledigt',
};

export const HERKUNFT_LABEL: Record<string, string> = {
  kaufen: 'Kaufen', auf_lager: 'Auf Lager', spende: 'Spende', kommission: 'Kommission', leihe: 'Leihe',
};

export const BEDARF_STATUS_LABEL: Record<string, string> = {
  offen: 'Offen', organisiert: 'Organisiert', vor_ort: 'Vor Ort', zurueckgegeben: 'Zurückgegeben',
};

export const MEMBER_STATUS_LABEL: Record<string, string> = {
  eingeladen: 'Wartet auf Freigabe', freigegeben: 'Freigegeben', abgelehnt: 'Abgelehnt',
};

export const AKTION_LABEL: Record<string, string> = {
  angelegt: 'angelegt', geloescht: 'gelöscht', geaendert: 'geändert', abgeschlossen: 'abgeschlossen',
  wiedereroeffnet: 'wieder geöffnet', verantwortung_geaendert: 'Verantwortung geändert',
  zugewiesen: 'zugewiesen', status_geaendert: 'Status geändert', verschoben: 'verschoben',
  hochgeladen: 'Foto hochgeladen', eingeladen: 'eingeladen', freigegeben: 'freigegeben',
  abgelehnt: 'abgelehnt',
};

export const ENTITY_LABEL: Record<string, string> = {
  events: 'Veranstaltung', event_members: 'Person', event_areas: 'Bereich', event_tasks: 'Aufgabe',
  event_need_items: 'Bedarf', event_photos: 'Foto',
};

/* ---------- Rechte (spiegelt die event_-Funktionen der Datenbank) ---------- */

export const FUEHRUNG_FUNCTIONS = [
  'kassier', 'kassier_stv', 'kdt_stellvertreter', 'kommandant_stv',
  'kommandant_stellvertreter', 'kommandant_od_kommandant_stv',
];
const ANLEGER_FUNCTIONS = [
  'kommandomitglied', 'kdt_stellvertreter', 'kommandant_stv',
  'kommandant_stellvertreter', 'kommandant_od_kommandant_stv',
];

export interface Rechte {
  userId: string | null;
  isAdmin: boolean;
  isAdminOderKdt: boolean;
  istFuehrung: boolean;
  istAnleger: boolean;
  modulSichtbar: boolean;
  darfVerwalten: (ev: Pick<EventRow, 'responsible_id' | 'deputy_id'>) => boolean;
  darfSehen: (ev: Pick<EventRow, 'id' | 'responsible_id' | 'deputy_id'>, members: MemberRow[]) => boolean;
  darfBearbeiten: (ev: Pick<EventRow, 'id' | 'responsible_id' | 'deputy_id' | 'status'>) => boolean;
  darfBereich: (ev: Pick<EventRow, 'id' | 'responsible_id' | 'deputy_id' | 'status'>, areaId: string | null, areas: AreaRow[]) => boolean;
  darfAufgabe: (
    ev: Pick<EventRow, 'id' | 'responsible_id' | 'deputy_id' | 'status'>,
    task: Pick<TaskRow, 'id' | 'area_id' | 'assignee_id'>,
    areas: AreaRow[],
    helpers: HelperRow[],
  ) => boolean;
}

export function baueRechte(opts: {
  userId: string | null;
  role: string;
  functions: string[];
  modulSichtbar: boolean;
  grants: string[];
}): Rechte {
  const fns = (opts.functions ?? []).map((f) => String(f).toLowerCase());
  const isAdmin = opts.role === 'admin';
  const isAdminOderKdt = isAdmin || opts.role === 'kommandant';
  const istFuehrung = isAdminOderKdt || opts.role === 'kassier' || fns.some((f) => FUEHRUNG_FUNCTIONS.includes(f));
  const istAnleger = isAdminOderKdt || fns.some((f) => ANLEGER_FUNCTIONS.includes(f))
    || (!!opts.userId && opts.grants.includes(opts.userId));
  const modulSichtbar = opts.modulSichtbar || isAdmin;

  const darfVerwalten = (ev: Pick<EventRow, 'responsible_id' | 'deputy_id'>) =>
    isAdminOderKdt || (!!opts.userId && (ev.responsible_id === opts.userId || ev.deputy_id === opts.userId));

  const darfSehen = (ev: Pick<EventRow, 'id' | 'responsible_id' | 'deputy_id'>, members: MemberRow[]) =>
    modulSichtbar && (istFuehrung || darfVerwalten(ev)
      || members.some((m) => m.event_id === ev.id && m.user_id === opts.userId && m.status === 'freigegeben'));

  const darfBearbeiten = (ev: Pick<EventRow, 'id' | 'responsible_id' | 'deputy_id' | 'status'>) =>
    modulSichtbar && ev.status === 'planung' && darfVerwalten(ev);

  const darfBereich = (
    ev: Pick<EventRow, 'id' | 'responsible_id' | 'deputy_id' | 'status'>,
    areaId: string | null,
    areas: AreaRow[],
  ) => {
    if (!modulSichtbar || ev.status !== 'planung') return false;
    if (darfVerwalten(ev)) return true;
    if (!areaId) return false;
    const a = areas.find((x) => x.id === areaId);
    return !!a && a.event_id === ev.id && (a.responsible_id === opts.userId || a.deputy_id === opts.userId);
  };

  const darfAufgabe = (
    ev: Pick<EventRow, 'id' | 'responsible_id' | 'deputy_id' | 'status'>,
    task: Pick<TaskRow, 'id' | 'area_id' | 'assignee_id'>,
    areas: AreaRow[],
    helpers: HelperRow[],
  ) => {
    if (darfBereich(ev, task.area_id, areas)) return true;
    if (!modulSichtbar || ev.status !== 'planung') return false;
    return task.assignee_id === opts.userId
      || helpers.some((h) => h.task_id === task.id && h.user_id === opts.userId);
  };

  return {
    userId: opts.userId, isAdmin, isAdminOderKdt, istFuehrung, istAnleger, modulSichtbar,
    darfVerwalten, darfSehen, darfBearbeiten, darfBereich, darfAufgabe,
  };
}

/* ---------- Fortschritt ---------- */

export function fortschritt(tasks: TaskRow[]): { erledigt: number; gesamt: number; prozent: number } {
  const haupt = tasks.filter((t) => !t.parent_task_id);
  const gesamt = haupt.length;
  const erledigt = haupt.filter((t) => t.status === 'erledigt').length;
  return { erledigt, gesamt, prozent: gesamt === 0 ? 0 : Math.round((erledigt / gesamt) * 100) };
}

export function istUeberfaellig(t: TaskRow, heute: string): boolean {
  return !!t.due_date && t.status !== 'erledigt' && t.due_date < heute;
}

/* ---------- Uhrzeit & Termin-Anzeige ---------- */

/** 00:00 (ohne Uhrzeit) und 23:59 (Standard-Ende) gelten als „keine Uhrzeit“. */
export function hatUhrzeit(iso: string | null | undefined): boolean {
  const t = formatUhrzeit(iso);
  return !!t && t !== '00:00' && t !== '23:59';
}

export function formatTermin(iso: string | null | undefined): string {
  const d = formatDatum(iso);
  if (!d) return '';
  return hatUhrzeit(iso) ? `${d}, ${formatUhrzeit(iso)}` : d;
}

export function formatTerminKurz(iso: string | null | undefined): string {
  const d = isoToViennaDate(iso);
  if (!d) return '';
  const kurz = formatDatumKurz(d);
  return hatUhrzeit(iso) ? `${kurz} ${formatUhrzeit(iso)}` : kurz;
}

export function needStatusKeys(source: string | null | undefined): string[] {
  return source === 'leihe' || source === 'kommission'
    ? ['offen', 'organisiert', 'vor_ort', 'zurueckgegeben']
    : ['offen', 'organisiert', 'vor_ort'];
}

export function naechsterBedarfStatus(source: string | null | undefined, aktuell: string): string {
  const keys = needStatusKeys(source);
  const i = keys.indexOf(aktuell);
  return keys[(i + 1) % keys.length];
}

export function istBeendet(ev: EventRow): boolean {
  const end = ev.ends_at ? new Date(ev.ends_at).getTime()
    : new Date(viennaToIso(viennaDateStr(new Date(ev.starts_at)), '23:59')).getTime();
  return Date.now() > end;
}

/* ---------- Darstellung: Symbole, Gruppen, Kürzel ---------- */

export const MONATSNAMEN = [
  'Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
];

export function monatLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${MONATSNAMEN[m - 1]} ${y}`;
}

export interface AufgGruppe {
  key: string;
  label: string;
  tone: 'danger' | 'warn' | 'neutral';
  tasks: TaskRow[];
}

export function gruppiereAufgaben(tasks: TaskRow[], heute: string): AufgGruppe[] {
  const offen = tasks.filter((t) => t.status !== 'erledigt');
  const ueber: TaskRow[] = [];
  const heut: TaskRow[] = [];
  const ohne: TaskRow[] = [];
  const monate = new Map<string, TaskRow[]>();
  for (const t of offen) {
    if (!t.due_date) { ohne.push(t); continue; }
    if (t.due_date < heute) { ueber.push(t); continue; }
    if (t.due_date === heute) { heut.push(t); continue; }
    const ym = t.due_date.slice(0, 7);
    const arr = monate.get(ym) ?? [];
    arr.push(t);
    monate.set(ym, arr);
  }
  const nachTermin = (a: TaskRow, b: TaskRow) =>
    (a.due_date ?? '').localeCompare(b.due_date ?? '') || a.sort_order - b.sort_order;
  const out: AufgGruppe[] = [];
  if (ueber.length) out.push({ key: 'ueberfaellig', label: 'Überfällig', tone: 'danger', tasks: ueber.sort(nachTermin) });
  if (heut.length) out.push({ key: 'heute', label: 'Heute', tone: 'warn', tasks: heut.sort(nachTermin) });
  for (const ym of Array.from(monate.keys()).sort()) {
    out.push({ key: ym, label: monatLabel(ym), tone: 'neutral', tasks: (monate.get(ym) ?? []).sort(nachTermin) });
  }
  if (ohne.length) {
    out.push({ key: 'ohne', label: 'Ohne Termin', tone: 'neutral', tasks: ohne.sort((a, b) => a.sort_order - b.sort_order) });
  }
  return out;
}

export function initialen(name: string): string {
  const clean = name.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const parts = clean.split(' ').filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export type BereichSymbolKey =
  | 'organisation' | 'werbung' | 'sponsoring' | 'getraenke' | 'speisen'
  | 'aufbau' | 'kassa' | 'nachbereitung' | 'neutral';

export function bereichSymbol(name: string): BereichSymbolKey {
  const n = name.toLowerCase();
  if (n.includes('organis')) return 'organisation';
  if (n.includes('werb')) return 'werbung';
  if (n.includes('sponsor')) return 'sponsoring';
  if (n.includes('getränk') || n.includes('getraenk') || n.includes('bar')) return 'getraenke';
  if (n.includes('speis') || n.includes('küche') || n.includes('kueche') || n.includes('essen')) return 'speisen';
  if (n.includes('aufbau') || n.includes('aufräum') || n.includes('aufraeum')) return 'aufbau';
  if (n.includes('kassa') || n.includes('kasse')) return 'kassa';
  if (n.includes('nachber')) return 'nachbereitung';
  return 'neutral';
}

export function tageBis(iso: string): number {
  return diffDaysStr(isoToViennaDate(iso), todayVienna());
}

/* ---------- Teil B: Bereiche, Kontakte, Personenauswahl ---------- */

export type AreaMemberRow = Database['public']['Tables']['event_area_members']['Row'];
export type ContactRow = Database['public']['Tables']['event_member_contacts']['Row'];

export interface BereichUebersicht {
  area_id: string;
  area_name: string;
  is_confidential: boolean;
  on_posting: boolean;
  responsible_id: string | null;
  deputy_id: string | null;
  task_count: number | null;
  done_count: number | null;
  needs_help: boolean | null;
  full_access: boolean;
  can_edit: boolean;
}

/** Kleinschreibung, Umlaute und Akzente entfernt – für die Personensuche. */
export function normalisiere(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
}

const FUNKTION_LABEL: Record<string, string> = {
  kommandomitglied: 'Kommandomitglied',
  erweitertes_kommando: 'Erweitertes Kommando',
  kassier: 'Kassier',
  kassier_stv: 'Kassier-Stv.',
  kdt_stellvertreter: 'Kdt-Stv.',
  kommandant_stv: 'Kdt-Stv.',
  kommandant_stellvertreter: 'Kdt-Stv.',
  kommandant_od_kommandant_stv: 'Kdt/Kdt-Stv.',
  schriftfuehrer: 'Schriftführer',
  schriftfuehrer_stv: 'Schriftführer-Stv.',
  bereichsleiter: 'Bereichsleiter',
  gruppenkommandant: 'Gruppenkommandant',
  zugskommandant: 'Zugskommandant',
};

export function funktionText(p: ProfileLite, portalLabels?: Record<string, string>): string {
  const fns = (p.functions ?? []).map((f) => {
    const k = String(f).toLowerCase();
    return portalLabels?.[k] ?? FUNKTION_LABEL[k] ?? k.replace(/_/g, ' ');
  });
  const teile: string[] = [];
  if (p.role === 'admin') teile.push('Admin');
  else if (p.role === 'kommandant') teile.push('Kommandant');
  teile.push(...fns);
  return Array.from(new Set(teile)).join(', ');
}

/** Zusätze wie „(ADMIN)“ werden nicht gedruckt. */
export function druckName(name: string): string {
  return name.replace(/\s*\((?:ADMIN|ADMINISTRATOR|KDT|KOMMANDANT|TEST|TESTKONTO)\)\s*$/i, '').trim();
}

export function teamText(n: number): string {
  if (n <= 0) return '–';
  return `${n} ${n === 1 ? 'Person' : 'Personen'}`;
}

const KOMMANDO_FNS = [
  'kommandomitglied', 'kdt_stellvertreter', 'kommandant_stv',
  'kommandant_stellvertreter', 'kommandant_od_kommandant_stv',
];

export function istKommandoPerson(p: ProfileLite): boolean {
  const fns = (p.functions ?? []).map((f) => String(f).toLowerCase());
  return p.role === 'kommandant' || p.role === 'admin' || fns.some((f) => KOMMANDO_FNS.includes(f));
}

export function istErweitertesKommando(p: ProfileLite): boolean {
  return (p.functions ?? []).some((f) => String(f).toLowerCase() === 'erweitertes_kommando');
}
