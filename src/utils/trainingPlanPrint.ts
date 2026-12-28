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

const tag = (label: string, dark: boolean) =>
  `<span style="display:inline-block;vertical-align:2px;margin-right:8px;padding:2px 7px;border-radius:3px;font-size:11px;font-weight:800;letter-spacing:0.04em;line-height:15px;color:#fff;background:${dark ? '#2b2b30' : '#b3171f'};">${esc(label)}</span>`;

/** Wandelt das Thema in Zeilen mit Gruppen-Tags um. Eigene Tags: „[Gruppe] Text“. */
export function renderTopicHtml(topic: string): string {
  const lines = topic.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return '<span style="color:#9ca3af;">–</span>';
  return lines
    .map((line) => {
      const custom = line.match(/^\[([^\]]+)\]\s*(.*)$/);
      if (custom) return `<div>${tag(custom[1].toUpperCase(), false)}${esc(custom[2])}</div>`;
      for (const g of GROUP_TAGS) {
        if (g.pattern.test(line)) return `<div>${tag(g.label, g.dark)}${esc(line.replace(g.pattern, ''))}</div>`;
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

/** Erzeugt die HTML-Seiten (je max. 3 Monate) im Design „Übungsplan“ */
export function buildTrainingPlanPages(sessions: PrintSession[], opts: PlanPageOptions): string[] {
  const groups = groupSessionsByMonth(sessions);
  const pages: string[] = [];
  const stand = (opts.standDate ?? new Date()).toLocaleDateString('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric' });

  for (let p = 0; p < groups.length; p += MONTHS_PER_PAGE) {
    const chunk = groups.slice(p, p + MONTHS_PER_PAGE);
    const slots = Math.max(MIN_SLOTS, ...chunk.map((g) => g.sessions.length));
    const gridHeight = 820; // verfügbare Höhe unter den Monatsköpfen
    const gap = 14;
    const cardH = Math.floor((gridHeight - gap * (slots - 1)) / slots);
    const dayFont = Math.max(22, Math.min(40, Math.round(cardH * 0.36)));
    const textFont = Math.max(11, Math.min(17, Math.round(cardH * 0.16)));
    let reminderPlaced = false;

    const columns = chunk
      .map((g, colIdx) => {
        const cards = g.sessions
          .map(
            (s) => `
          <div style="display:flex;height:${cardH}px;background:#fff;border:1px solid #dfe2e7;border-radius:6px;overflow:hidden;">
            <div style="width:${Math.round(cardH * 0.52) + 16}px;flex-shrink:0;background:#2b2b30;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;">
              <div style="font-size:${Math.max(9, textFont - 5)}px;font-weight:700;letter-spacing:0.05em;">${weekdayShort(s.date)}</div>
              <div style="font-size:${dayFont}px;font-weight:900;margin:4px 0;">${String(s.date.getDate()).padStart(2, '0')}</div>
              <div style="font-size:${Math.max(9, textFont - 5)}px;font-weight:700;letter-spacing:0.05em;">${monthShort(s.date)}</div>
            </div>
            <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:8px 14px;font-size:${textFont}px;line-height:1.35;color:#1f2329;overflow:hidden;">
              ${renderTopicHtml(s.topic)}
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
            <div style="height:${cardH}px;border:2px dashed #b3171f;border-radius:6px;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
              <div style="font-size:${textFont + 5}px;font-weight:800;color:#b3171f;">Termine vormerken!</div>
              <div style="font-size:${textFont - 1}px;color:#30343a;margin-top:4px;">Schau gleich, an welchen Tagen du kannst.</div>
            </div>`;
          }
          if (remaining >= 120) {
            const img = VEHICLE_IMAGES[(p + colIdx) % VEHICLE_IMAGES.length];
            filler += `
            <div style="flex:1;display:flex;align-items:center;justify-content:center;min-height:0;">
              <img src="${img}" alt="" style="max-height:${Math.min(remaining - gap, 230)}px;max-width:80%;object-fit:contain;" />
            </div>`;
          }
        }

        return `
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;">
          <div style="background:#b3171f;color:#fff;text-align:center;border-radius:5px;padding:9px 0;font-size:22px;font-weight:800;letter-spacing:0.18em;margin-bottom:12px;">${monthLong(g.first)}</div>
          <div style="flex:1;display:flex;flex-direction:column;gap:${gap}px;">${cards}${filler}</div>
        </div>`;
      })
      .join('');

    // Leere Spalten auffüllen, damit das Raster immer 3-spaltig bleibt
    const emptyCols = Array.from({ length: MONTHS_PER_PAGE - chunk.length })
      .map(() => '<div style="flex:1;min-width:0;"></div>')
      .join('');

    pages.push(`
    <div style="width:${PLAN_PAGE_WIDTH}px;height:${PLAN_PAGE_HEIGHT}px;box-sizing:border-box;background:#eef0f3;font-family:Inter,'Segoe UI',Arial,sans-serif;display:flex;flex-direction:column;">
      <div style="background:#2b2b30;padding:22px 40px 22px;display:flex;align-items:center;justify-content:space-between;border-bottom:9px solid #b3171f;">
        <div>
          <div style="font-size:74px;font-weight:900;color:#fff;line-height:1;letter-spacing:0.01em;">ÜBUNGSPLAN</div>
          <div style="font-size:24px;font-weight:700;color:#fff;margin-top:16px;">${esc(opts.subtitle)}</div>
        </div>
        <div style="background:#fff;border-radius:8px;padding:12px 18px;">
          <img src="${ffmLogo}" alt="FF Marchtrenk" style="height:100px;width:auto;display:block;" />
        </div>
      </div>
      <div style="flex:1;display:flex;gap:22px;padding:22px 40px 0;min-height:0;">${columns}${emptyCols}</div>
      <div style="display:flex;justify-content:space-between;padding:12px 40px 16px;font-size:12px;color:#30343a;">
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
