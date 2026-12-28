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
}

export interface PlanPageOptions {
  subtitle: string;
  standDate?: Date;
}

const VEHICLE_IMAGES = [vehicleTlf, vehicleDlk, vehicleRlf, vehicleLast];
const MONTHS_PER_PAGE = 3;
const MIN_SLOTS = 5;

/** Gruppen-Kennzeichnungen, die am Zeilenanfang als Tag dargestellt werden */
const GROUP_TAGS: { pattern: RegExp; label: string; dark: boolean }[] = [
  { pattern: /^restliche\s+mannschaft\b[:\s-]*/i, label: 'RESTLICHE MANNSCHAFT', dark: false },
  { pattern: /^fkg\s+und\s+co\.?[:\s-]*/i, label: 'FKG UND CO.', dark: true },
  { pattern: /^mannschaft\b[:\s-]*/i, label: 'MANNSCHAFT', dark: false },
];

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const tag = (label: string, dark: boolean, size = 12) =>
  `<span style="display:inline-block;vertical-align:2px;margin-right:7px;padding:1px 7px;border-radius:4px;font-size:${size}px;font-weight:800;letter-spacing:0.6px;line-height:${(size * 1.32).toFixed(2)}px;text-transform:uppercase;color:#fff;background:${dark ? '#2e2e32' : '#a72920'};">${esc(label)}</span>`;

/** Wandelt das Thema in Zeilen mit Gruppen-Tags um. Eigene Tags: „[Gruppe] Text“. */
export function renderTopicHtml(topic: string, tagSize = 12): string {
  const lines = topic.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return '';
  return lines
    .map((line) => {
      const custom = line.match(/^\[([^\]]+)\]\s*(.*)$/);
      if (custom) return `<div>${tag(custom[1].toUpperCase(), false, tagSize)}${esc(custom[2])}</div>`;
      for (const g of GROUP_TAGS) {
        if (g.pattern.test(line)) return `<div>${tag(g.label, g.dark, tagSize)}${esc(line.replace(g.pattern, ''))}</div>`;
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
    let reminderPlaced = false;

    const columns = chunk
      .map((g, colIdx) => {
        const cells: string[] = g.sessions.map(
          (s) => `
          <div style="display:flex;box-sizing:border-box;height:${cardH}px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;overflow:hidden;">
            <div style="width:82px;flex-shrink:0;background:${DARK};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.15;">
              <div style="font-size:${wdSize}px;line-height:1.2;font-weight:600;letter-spacing:0.5px;">${weekdayShort(s.date)}</div>
              <div style="font-size:${daySize}px;line-height:1.05;font-weight:800;margin-top:${2 * k}px;">${String(s.date.getDate()).padStart(2, '0')}</div>
              <div style="font-size:${monSize}px;line-height:1.3;font-weight:700;letter-spacing:1px;padding-left:1px;margin-top:${5 * k}px;">${monthShort(s.date)}</div>
            </div>
            <div style="flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:3px;padding:4px 14px;font-size:${textSize}px;line-height:1.32;font-weight:400;color:${DARK};overflow:hidden;">
              ${renderTopicHtml(s.topic, tagSize)}
            </div>
          </div>`,
        );

        const free = slots - g.sessions.length;
        let imagePlaced = false;
        for (let i = 0; i < free; i++) {
          if (!reminderPlaced && free >= 2) {
            reminderPlaced = true;
            cells.push(`
          <div style="box-sizing:border-box;height:${cardH}px;padding:8px;border:3px dashed ${RED};border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:${DARK};">
            <div style="font-size:26px;font-weight:800;color:${RED};">Termine vormerken!</div>
            <div style="font-size:17px;font-weight:400;">Schau gleich, an welchen Tagen du kannst.</div>
          </div>`);
          } else if (!imagePlaced && k >= 1) {
            // Fahrzeugbild nur in einer wirklich freien Zeile in voller Kartengröße
            imagePlaced = true;
            const img = VEHICLE_IMAGES[(p + colIdx) % VEHICLE_IMAGES.length];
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
          <h2 style="margin:0;background:${RED};color:#fff;text-align:center;border-radius:8px;padding:8px 16px 8px 20px;font-size:24px;line-height:29px;font-weight:700;letter-spacing:4px;">${monthLong(g.first)}</h2>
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
