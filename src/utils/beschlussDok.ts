import type { BeschlussRegister } from '@/hooks/useBeschlussRegister';

export const RED = '#B42828';
export const A4_WIDTH_PX = 794; // 210mm bei 96dpi

export const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '–';

/** Status eines Beschlusses, wie er im Dokument erscheint */
export function beschlussDokStatus(b: BeschlussRegister) {
  const abgelaufen = !!b.gueltig_bis && new Date(b.gueltig_bis) < new Date() && b.status !== 'aufgehoben';
  const aufgehoben = b.status === 'aufgehoben';
  const storniert = b.status === 'storniert';
  const gegenstandslos = b.status === 'gegenstandslos';
  const zuPruefen = b.pruef_status === 'zu_pruefen';
  const ja = b.abstimmung_ja || 0;
  const nein = b.abstimmung_nein || 0;
  const abgelehnt = b.status === 'abgelehnt';
  const genehmigt = b.status === 'genehmigt' || b.status === 'aufgehoben' || b.status === 'abgelaufen' || (!abgelehnt && ja > nein);
  const gueltig = genehmigt && !aufgehoben && !abgelaufen && !zuPruefen && !abgelehnt && !storniert && !gegenstandslos;
  return { abgelaufen, aufgehoben, storniert, gegenstandslos, zuPruefen, ja, nein, abgelehnt, genehmigt, gueltig };
}
