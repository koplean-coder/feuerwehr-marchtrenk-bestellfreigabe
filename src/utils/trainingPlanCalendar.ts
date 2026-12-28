import QRCode from 'qrcode';

export interface CalendarSession {
  date: Date;
  topic: string;
  time?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

function fmtLocal(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}

function escIcs(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function parseTime(time?: string): { h: number; m: number } {
  const m = /^(\d{1,2}):(\d{2})$/.exec((time ?? '').trim());
  if (!m) return { h: 18, m: 20 };
  return { h: Math.min(23, Number(m[1])), m: Math.min(59, Number(m[2])) };
}

function buildIcs(sessions: CalendarSession[], descLimit: number, title: string): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FF Marchtrenk//Uebungsplan//DE',
    'CALSCALE:GREGORIAN',
  ];
  sessions.forEach((s) => {
    const { h, m } = parseTime(s.time);
    const start = new Date(s.date);
    start.setHours(h, m, 0, 0);
    const end = new Date(start.getTime() + 90 * 60 * 1000);
    const desc = s.topic.trim().slice(0, descLimit);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${fmtLocal(start)}-${Math.abs(hash(s.topic))}@feuerwehr-marchtrenk.at`);
    lines.push('DTSTAMP:20260101T000000Z');
    lines.push(`DTSTART:${fmtLocal(start)}`);
    lines.push(`DTEND:${fmtLocal(end)}`);
    lines.push(`SUMMARY:${escIcs(title)}`);
    if (desc) lines.push(`DESCRIPTION:${escIcs(desc)}`);
    lines.push('END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Max. Nutzlast eines QR-Codes (Byte-Modus, Fehlerkorrektur L) */
const MAX_QR_BYTES = 2800;

/** Erzeugt eine Kalenderdatei (.ics) mit allen Terminen; Texte werden bei Bedarf gekürzt, damit sie in einen QR-Code passen. */
export function buildCalendarIcs(sessions: CalendarSession[], title = 'Mittwochsübung'): string {
  const enc = new TextEncoder();
  let limit = 2000;
  let ics = buildIcs(sessions, limit, title);
  while (enc.encode(ics).length > MAX_QR_BYTES && limit > 10) {
    limit = Math.floor(limit * 0.7);
    ics = buildIcs(sessions, limit, title);
  }
  return ics;
}

/** QR-Code (PNG-Data-URL) mit der Kalenderdatei aller Termine */
export async function buildCalendarQrDataUrl(sessions: CalendarSession[], title = 'Mittwochsübung'): Promise<string | null> {
  const list = sessions.filter((s) => s.topic.trim().length > 0);
  if (list.length === 0) return null;
  const ics = buildCalendarIcs(list, title);
  try {
    return await QRCode.toDataURL(ics, { errorCorrectionLevel: 'L', margin: 1, width: 640 });
  } catch (e) {
    console.error('QR-Code konnte nicht erstellt werden:', e);
    return null;
  }
}

/** QR-Codes je Monat (Schlüssel: JJJJ-M), damit alle Termintexte vollständig hineinpassen */
export async function buildMonthlyQrMap(sessions: CalendarSession[], title = 'Mittwochsübung'): Promise<Record<string, string>> {
  const groups = new Map<string, CalendarSession[]>();
  sessions
    .filter((s) => s.topic.trim().length > 0)
    .forEach((s) => {
      const key = `${s.date.getFullYear()}-${s.date.getMonth()}`;
      const arr = groups.get(key) ?? [];
      arr.push(s);
      groups.set(key, arr);
    });
  const map: Record<string, string> = {};
  for (const [key, list] of groups) {
    const url = await buildCalendarQrDataUrl(list, title);
    if (url) map[key] = url;
  }
  return map;
}
