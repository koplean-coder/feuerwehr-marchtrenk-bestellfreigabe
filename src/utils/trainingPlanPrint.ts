import ffmLogo from '@/assets/uploads/ffm-logo-header.png';
import vehicleTlf from '@/assets/uploads/vehicle-tlf.png';
import vehicleDlk from '@/assets/uploads/vehicle-dlk.png';
import vehicleRlf from '@/assets/uploads/vehicle-rlf.png';
import vehicleLast from '@/assets/uploads/vehicle-last.png';

/** A3 quer in CSS-Pixeln (96 dpi) – Druckseite des Übungsplans */
export const PLAN_PAGE_WIDTH = 1587;
export const PLAN_PAGE_HEIGHT = 1123;

export interface PrintSession {
  date: Date;
  topic: string;
  time?: string;
}

export interface PlanVehicle {
  name: string;
  builtin_key?: string | null;
  image_url?: string | null;
  active?: boolean;
}

export interface PlanPageOptions {
  subtitle: string;
  standDate?: Date;
  tags?: PlanTag[];
  vehicles?: PlanVehicle[];
  maxImagesPerMonth?: number;
  /** Zufällige Auswahl der Fahrzeugbilder (stabil je Zeitraum) */
  randomImages?: boolean;
  /** Kein Fahrzeug doppelt auf derselben Seite */
  noDuplicates?: boolean;
  /** QR-Codes je Monat (Schlüssel JJJJ-M, Data-URL) für die Kalender-Termine */
  qrByMonth?: Record<string, string> | null;
}

/** Deterministischer Zufallsgenerator (mulberry32) */
function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffle<T>(list: T[], seed: number): T[] {
  const rnd = seededRandom(seed);
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const BUILTIN_VEHICLES: Record<string, string> = {
  tlf: vehicleTlf,
  dlk: vehicleDlk,
  rlf: vehicleRlf,
  last: vehicleLast,
};

const DEFAULT_VEHICLES: PlanVehicle[] = [
  { name: 'TLF', builtin_key: 'tlf', active: true },
  { name: 'DLK', builtin_key: 'dlk', active: true },
  { name: 'RLF', builtin_key: 'rlf', active: true },
  { name: 'LAST', builtin_key: 'last', active: true },
];

/** Bildquelle eines Fahrzeugs: hochgeladenes Bild vor eingebautem Standardbild */
export function resolveVehicleImage(v: PlanVehicle): string | null {
  if (v.image_url) return v.image_url;
  if (v.builtin_key && BUILTIN_VEHICLES[v.builtin_key]) return BUILTIN_VEHICLES[v.builtin_key];
  return null;
}
const MONTHS_PER_PAGE = 3;
const MIN_SLOTS = 5;

export interface PlanTag {
  label: string;
  color: string;
  text_color: string;
}

/** Standard-Tags, falls (noch) keine Tags aus der Verwaltung geladen sind */
const DEFAULT_TAGS: PlanTag[] = [
  { label: 'RESTLICHE MANNSCHAFT', color: '#a72920', text_color: '#ffffff' },
  { label: 'MANNSCHAFT', color: '#a72920', text_color: '#ffffff' },
  { label: 'FKG UND CO.', color: '#2e2e32', text_color: '#ffffff' },
];

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const tagHtml = (label: string, bg: string, fg: string, size = 12) =>
  `<span style="display:inline-block;vertical-align:2px;margin-right:7px;padding:1px 7px;border-radius:4px;font-size:${size}px;font-weight:800;letter-spacing:0.6px;line-height:${(size * 1.32).toFixed(2)}px;text-transform:uppercase;color:${fg};background:${bg};">${esc(label)}</span>`;

const norm = (s: string) => s.trim().toLocaleUpperCase('de-AT');

/** Wandelt das Thema in Zeilen mit Gruppen-Tags um. Tags: „[Gruppe] Text“ oder Zeile beginnt mit Tag-Namen. */
export function renderTopicHtml(topic: string, tagSize = 12, tags: PlanTag[] = DEFAULT_TAGS): string {
  const list = (tags.length ? tags : DEFAULT_TAGS).slice().sort((a, b) => b.label.length - a.label.length);
  const lines = topic.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return '';
  return lines
    .map((line) => {
      const custom = line.match(/^\[([^\]]+)\]\s*(.*)$/);
      if (custom) {
        const t = list.find((x) => norm(x.label) === norm(custom[1]));
        return `<div>${tagHtml(norm(custom[1]), t?.color ?? '#a72920', t?.text_color ?? '#ffffff', tagSize)}${esc(custom[2])}</div>`;
      }
      const upper = norm(line);
      for (const t of list) {
        const l = norm(t.label);
        if (upper.startsWith(l) && (upper.length === l.length || /[\s:–-]/.test(upper[l.length]))) {
          const rest = line.slice(l.length).replace(/^[\s:–-]+/, '');
          return `<div>${tagHtml(l, t.color, t.text_color, tagSize)}${esc(rest)}</div>`;
        }
      }
      return `<div>${esc(line)}</div>`;
    })
    .join('');
}

const monthKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
const monthLong = (d: Date) => d.toLocaleDateString('de-AT', { month: 'long' }).toUpperCase();
const monthShort = (d: Date) => monthLong(d).slice(0, 3);
const weekdayShort = (d: Date) => d.toLocaleDateString('de-AT', { weekday: 'short' }).replace('.', '').toUpperCase();

export function groupSessionsByMonth(sessions: PrintSession[]) {
  const groups: { key: string; first: Date; sessions: PrintSession[] }[] = [];
  [...sessions]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .forEach((s) => {
      const key = monthKey(s.date);
      const g = groups.find((x) => x.key === key);
      if (g) g.sessions.push(s);
      else groups.push({ key, first: s.date, sessions: [s] });
    });
  return groups;
}

/**
 * Erzeugt die HTML-Seiten (je max. 3 Monate) im Plakat-Design „Übungsplan“.
 * Maße 1:1 aus der Vorlage (A3 quer, 1 pt = 1,333 px).
 */
export function buildTrainingPlanPages(sessions: PrintSession[], opts: PlanPageOptions): string[] {
  // Mittwoche ohne Thema werden nicht gedruckt
  const groups = groupSessionsByMonth(sessions.filter((x) => x.topic.trim().length > 0));
  const pages: string[] = [];
  const stand = (opts.standDate ?? new Date()).toLocaleDateString('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const FONT = "Inter,'Segoe UI',Arial,sans-serif";
  const DARK = '#2e2e32';
  const RED = '#a72920';
  const activeVehicles = (opts.vehicles ?? DEFAULT_VEHICLES)
    .filter((v) => v.active !== false)
    .map((v) => ({ ...v, src: resolveVehicleImage(v) }))
    .filter((v): v is PlanVehicle & { src: string } => !!v.src);
  const maxImagesPerMonth = Math.max(0, Math.min(5, opts.maxImagesPerMonth ?? 1));
  const noDuplicates = opts.noDuplicates ?? true;
  const seedBase = `${opts.subtitle}|${groups[0]?.first.getFullYear() ?? ''}`;

  for (let p = 0; p < groups.length; p += MONTHS_PER_PAGE) {
    const chunk = groups.slice(p, p + MONTHS_PER_PAGE);
    const slots = Math.max(MIN_SLOTS, ...chunk.map((g) => g.sessions.length));
    // Maße 1:1 aus der Vorlage: Kartenraster 825 px hoch, 12 px Abstand, 5 Zeilen à 155,4 px
    const gridHeight = 825;
    const gap = 12;
    const cardH = (gridHeight - gap * (slots - 1)) / slots;
    const k = Math.min(1, cardH / 155.4); // Verkleinerung nur bei mehr als 5 Terminen
    const s1 = Math.max(0.8, k);
    const wdSize = 13 * s1;
    const daySize = 38 * k;
    const monSize = 14 * s1;
    const textSize = 19 * Math.max(0.75, k);
    const tagSize = 12 * Math.max(0.8, k);
    // „Termine vormerken!“: immer zuerst in der linken Spalte, sonst in der nächsten Spalte mit freiem Platz
    const freePerCol = chunk.map((g) => slots - g.sessions.length);
    const reminderCol = freePerCol.findIndex((f) => f >= 1);
    let reminderPlaced = false;
    // QR-Codes: je Monat einer, immer ganz unten in der eigenen Monatsspalte;
    // ist die Spalte voll, rückt er in eine Spalte mit freiem Platz unten.
    const remaining = freePerCol.map((f, i) => f - (i === reminderCol ? 1 : 0));
    const qrForCol: ({ url: string; label: string } | null)[] = chunk.map(() => null);
    if (opts.qrByMonth) {
      chunk.forEach((g, colIdx) => {
        const url = opts.qrByMonth?.[monthKey(g.first)];
        if (!url) return;
        let target = -1;
        if (remaining[colIdx] >= 1 && qrForCol[colIdx] === null) target = colIdx;
        else {
          for (let step = 1; step < chunk.length; step++) {
            const j = (colIdx + step) % chunk.length;
            if (remaining[j] >= 1 && qrForCol[j] === null) { target = j; break; }
          }
        }
        if (target >= 0) {
          remaining[target] -= 1;
          qrForCol[target] = {
            url,
            label: `${g.first.toLocaleDateString('de-AT', { month: 'long' })} ${g.first.getFullYear()}`,
          };
        }
      });
    }
    // Bildquelle je Seite: zufällig (stabil je Zeitraum) oder feste Reihenfolge
    const pagePool = opts.randomImages ? shuffle(activeVehicles, hashString(`${seedBase}|${p}`)) : activeVehicles;
    const usedOnPage = new Set<string>();
    let pageIdx = 0;
    const nextVehicle = () => {
      if (pagePool.length === 0) return null;
      if (!noDuplicates) return pagePool[pageIdx++ % pagePool.length];
      let pick = pagePool.find((v) => !usedOnPage.has(v.src));
      if (!pick) {
        usedOnPage.clear();
        pick = pagePool[0];
      }
      usedOnPage.add(pick.src);
      return pick;
    };

    const columns = chunk
      .map((g, colIdx) => {
        const cells: string[] = g.sessions.map(
          (s) => `
          <div style="display:flex;box-sizing:border-box;height:${cardH}px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;overflow:hidden;">
            <div style="width:82px;flex-shrink:0;background:${DARK};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.15;">
              <div style="font-size:${wdSize}px;line-height:1.2;font-weight:600;letter-spacing:0.5px;">${weekdayShort(s.date)}</div>
              <div style="font-size:${daySize}px;line-height:1.05;font-weight:800;margin-top:${2 * k}px;">${String(s.date.getDate()).padStart(2, '0')}</div>
              <div style="font-size:${monSize}px;line-height:1.3;font-weight:700;letter-spacing:1px;padding-left:1px;margin-top:${8 * k}px;">${monthShort(s.date)}</div>
            </div>
            <div style="flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:3px;padding:4px 14px;font-size:${textSize}px;line-height:1.32;font-weight:400;color:${DARK};overflow:hidden;">
              ${renderTopicHtml(s.topic, tagSize, opts.tags)}
            </div>
          </div>`,
        );

        const free = slots - g.sessions.length;
        let imagePlaced = false;
        let imagesInColumn = 0;
        for (let i = 0; i < free; i++) {
          if (!reminderPlaced && colIdx === reminderCol) {
            reminderPlaced = true;
            cells.push(`
          <div style="box-sizing:border-box;height:${cardH}px;padding:8px;border:3px dashed ${RED};border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:${DARK};">
            <div style="font-size:26px;font-weight:800;color:${RED};">Termine vormerken!</div>
            <div style="font-size:17px;font-weight:400;">Schau gleich, an welchen Tagen du kannst.</div>
          </div>`);
          } else if (qrForCol[colIdx] && i === free - 1) {
            const qr = qrForCol[colIdx]!;
            cells.push(`
          <div style="box-sizing:border-box;height:${cardH}px;padding:4px 6px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;">
            <img src="${qr.url}" alt="QR-Code Kalender" style="display:block;height:${Math.max(56, cardH - 40)}px;width:${Math.max(56, cardH - 40)}px;object-fit:contain;" />
            <div style="font-size:${Math.max(9, 11 * s1)}px;line-height:1.15;font-weight:800;letter-spacing:0.5px;color:${DARK};text-transform:uppercase;text-align:center;">Termine scannen</div>
            <div style="font-size:${Math.max(8, 10 * s1)}px;line-height:1.1;font-weight:600;color:${DARK};text-align:center;">${esc(qr.label)}</div>
          </div>`);
          } else if (!imagePlaced && k >= 1 && imagesInColumn < maxImagesPerMonth && activeVehicles.length > 0) {
            // Fahrzeugbild nur in einer wirklich freien Zeile in voller Kartengröße
            imagePlaced = true;
            imagesInColumn += 1;
            const img = nextVehicle()?.src ?? '';
            cells.push(`
          <div style="height:${cardH}px;display:flex;align-items:center;justify-content:center;">
            <img src="${img}" alt="" style="display:inline-block;height:${cardH}px;max-width:62%;object-fit:contain;" />
          </div>`);
          } else {
            cells.push(`<div style="height:${cardH}px;"></div>`);
          }
        }

        return `
        <section style="min-width:0;display:flex;flex-direction:column;gap:12px;">
          <div style="display:block;height:45px;box-sizing:border-box;background:${RED};color:#fff;border-radius:8px;padding:0 12px 0 16px;text-align:center;white-space:nowrap;font-size:24px;line-height:45px;font-weight:700;letter-spacing:4px;">${monthLong(g.first)}</div>
          <div style="display:grid;grid-template-rows:repeat(${slots}, ${cardH}px);gap:${gap}px;">${cells.join('')}</div>
        </section>`;
      })
      .join('');

    const emptyCols = Array.from({ length: MONTHS_PER_PAGE - chunk.length })
      .map(() => '<section style="min-width:0;"></section>')
      .join('');

    pages.push(`
    <div style="width:${PLAN_PAGE_WIDTH}px;height:${PLAN_PAGE_HEIGHT}px;box-sizing:border-box;background:#eef0f4;font-family:${FONT};display:flex;flex-direction:column;-webkit-font-smoothing:antialiased;">
      <div style="height:176px;flex-shrink:0;box-sizing:border-box;background:${DARK};padding:0 40px 8px;display:flex;align-items:center;justify-content:space-between;border-bottom:8px solid ${RED};">
        <div>
          <div style="font-size:92px;line-height:1;font-weight:800;color:#fff;letter-spacing:-0.5px;">ÜBUNGSPLAN</div>
          <div style="font-size:27px;line-height:1.25;font-weight:500;color:#fff;margin-top:14px;">${esc(opts.subtitle)}</div>
        </div>
        <div style="background:#fff;border-radius:9px;padding:14px 24px;line-height:0;">
          <img src="${ffmLogo}" alt="FF Marchtrenk" style="height:92px;width:auto;display:inline-block;vertical-align:top;" />
        </div>
      </div>
      <main style="height:902px;flex-shrink:0;box-sizing:border-box;display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));column-gap:24px;padding:20px 40px 0;color:${DARK};">${columns}${emptyCols}</main>
      <div style="flex:1;display:flex;justify-content:space-between;align-items:center;padding:0 40px;font-size:14px;line-height:18px;color:${DARK};">
        <span>Stand ${stand}</span>
        <span style="font-weight:600;">www.feuerwehr-marchtrenk.at</span>
      </div>
    </div>`);
  }
  return pages;
}

/** Untertitel aus dem gewählten Zeitraum */
export function planSubtitle(period: string, sessions: PrintSession[]): string {
  const first = sessions[0]?.date ?? new Date();
  const last = sessions[sessions.length - 1]?.date ?? first;
  const year = first.getFullYear();
  const base = 'Übungs- und Dienstplan · ';
  if (/^Q[1-4]$/.test(period)) return `${base}${period[1]}. Quartal ${year}`;
  if (period === 'H1') return `${base}1. Halbjahr ${year}`;
  if (period === 'H2') return `${base}2. Halbjahr ${year}`;
  if (period === 'all' && first.getFullYear() === last.getFullYear()) return `${base}${year}`;
  const fmt = (d: Date) => d.toLocaleDateString('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return `${base}${fmt(first)} – ${fmt(last)}`;
}
