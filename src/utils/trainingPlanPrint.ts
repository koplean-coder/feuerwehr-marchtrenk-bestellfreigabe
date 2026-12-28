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

const tag = (label: string, dark: boolean, size = 14) =>
  `<span style="display:inline-block;vertical-align:${Math.round(size * 0.12)}px;margin-right:${Math.round(size * 0.6)}px;padding:${Math.round(size * 0.2)}px ${Math.round(size * 0.5)}px;border-radius:4px;font-size:${size}px;font-weight:800;letter-spacing:0.05em;line-height:${Math.round(size * 1.15)}px;color:#fff;background:${dark ? '#2b2b30' : '#a8201d'};">${esc(label)}</span>`;

/** Wandelt das Thema in Zeilen mit Gruppen-Tags um. Eigene Tags: „[Gruppe] Text“. */
export function renderTopicHtml(topic: string, tagSize = 14): string {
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
  const groups = groupSessionsByMonth(sessions);
  const pages: string[] = [];
  const stand = (opts.standDate ?? new Date()).toLocaleDateString('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const FONT = "Inter,'Segoe UI',Arial,sans-serif";
  const DARK = '#2b2b30';
  const RED = '#a8201d';

  for (let p = 0; p < groups.length; p += MONTHS_PER_PAGE) {
    const chunk = groups.slice(p, p + MONTHS_PER_PAGE);
    const slots = Math.max(MIN_SLOTS, ...chunk.map((g) => g.sessions.length));
    const gridHeight = 818; // Höhe des Kartenbereichs (5 Karten à 153 px + 4 Abstände à 13 px)
    const gap = 13;
    const cardH = Math.floor((gridHeight - gap * (slots - 1)) / slots);
    const k = Math.min(1, cardH / 153); // Verkleinerung bei mehr als 5 Terminen
    const dateW = Math.round(83 * Math.max(0.8, k));
    const wdSize = Math.round(13.5 * Math.max(0.8, k));
    const daySize = Math.round(41 * k);
    const monSize = Math.round(15.5 * Math.max(0.8, k));
    const textSize = Math.round(19.5 * Math.max(0.75, k));
    const tagSize = Math.round(14 * Math.max(0.75, k));
    let reminderPlaced = false;

    const columns = chunk
      .map((g, colIdx) => {
        const cards = g.sessions
          .map(
            (s) => `
          <div style="display:flex;height:${cardH}px;box-sizing:border-box;background:#fff;border:1.5px solid #d9dde4;border-radius:9px;overflow:hidden;">
            <div style="width:${dateW}px;flex-shrink:0;background:${DARK};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
              <span style="display:block;font-size:${wdSize}px;line-height:${Math.round(wdSize * 1.2)}px;font-weight:700;letter-spacing:0.02em;">${weekdayShort(s.date)}</span>
              <span style="display:block;font-size:${daySize}px;line-height:${Math.round(daySize * 1.08)}px;font-weight:800;letter-spacing:-0.01em;margin:${Math.round(2 * k)}px 0 ${Math.round(3 * k)}px;">${String(s.date.getDate()).padStart(2, '0')}</span>
              <span style="display:block;font-size:${monSize}px;line-height:${Math.round(monSize * 1.2)}px;font-weight:700;letter-spacing:0.06em;">${monthShort(s.date)}</span>
            </div>
            <div style="flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:${Math.round(5 * k)}px;padding:${Math.round(12 * k)}px 22px;font-size:${textSize}px;line-height:${Math.round(textSize * 1.32)}px;font-weight:400;color:#2a2c31;overflow:hidden;">
              ${renderTopicHtml(s.topic, tagSize)}
            </div>
          </div>`,
          )
          .join('');

        const free = slots - g.sessions.length;
        let filler = '';
        if (free > 0) {
          let remaining = free * (cardH + gap);
          if (!reminderPlaced && free >= 2) {
            reminderPlaced = true;
            remaining -= cardH + gap;
            filler += `
            <div style="height:${cardH}px;box-sizing:border-box;border:2px dashed ${RED};border-radius:9px;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
              <span style="display:block;font-size:27px;line-height:34px;font-weight:800;color:${RED};">Termine vormerken!</span>
              <span style="display:block;font-size:17px;line-height:24px;font-weight:500;color:#2a2c31;margin-top:2px;">Schau gleich, an welchen Tagen du kannst.</span>
            </div>`;
          }
          if (remaining >= 120) {
            const img = VEHICLE_IMAGES[(p + colIdx) % VEHICLE_IMAGES.length];
            filler += `
            <div style="flex:1;display:flex;align-items:center;justify-content:center;min-height:0;">
              <img src="${img}" alt="" style="display:block;max-height:${Math.min(remaining - gap, 190)}px;max-width:62%;object-fit:contain;" />
            </div>`;
          }
        }

        return `
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;">
          <div style="background:${RED};color:#fff;text-align:center;border-radius:6px;height:45px;line-height:45px;font-size:26px;font-weight:800;letter-spacing:0.2em;padding-left:0.2em;margin-bottom:13px;">${monthLong(g.first)}</div>
          <div style="flex:1;display:flex;flex-direction:column;gap:${gap}px;">${cards}${filler}</div>
        </div>`;
      })
      .join('');

    const emptyCols = Array.from({ length: MONTHS_PER_PAGE - chunk.length })
      .map(() => '<div style="flex:1;min-width:0;"></div>')
      .join('');

    pages.push(`
    <div style="width:${PLAN_PAGE_WIDTH}px;height:${PLAN_PAGE_HEIGHT}px;box-sizing:border-box;background:#eef0f4;font-family:${FONT};display:flex;flex-direction:column;-webkit-font-smoothing:antialiased;">
      <div style="height:160px;box-sizing:border-box;background:${DARK};padding:0 40px;display:flex;align-items:center;justify-content:space-between;border-bottom:8px solid ${RED};">
        <div>
          <span style="display:block;font-size:92px;line-height:96px;font-weight:800;color:#fff;letter-spacing:-0.005em;">ÜBUNGSPLAN</span>
          <span style="display:block;font-size:27px;line-height:34px;font-weight:600;color:#fff;margin-top:6px;">${esc(opts.subtitle)}</span>
        </div>
        <div style="background:#fff;border-radius:9px;padding:14px 24px;">
          <img src="${ffmLogo}" alt="FF Marchtrenk" style="height:92px;width:auto;display:block;" />
        </div>
      </div>
      <div style="flex:1;display:flex;gap:25px;padding:27px 40px 0;min-height:0;">${columns}${emptyCols}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;height:42px;padding:0 40px;font-size:12px;line-height:16px;color:#2a2c31;">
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
