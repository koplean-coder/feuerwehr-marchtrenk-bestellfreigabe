import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Printer, FileDown, X, Paperclip } from 'lucide-react';
import ffLogo from '@/assets/uploads/ff-marchtrenk-logo.png';
import type { BeschlussRegister } from '@/hooks/useBeschlussRegister';
import type { BeschlussKategorie } from '@/hooks/useBeschlussKategorien';
import { useBeschlussDokumente } from '@/hooks/useBeschlussDokumente';
import { resolveAssetUrl } from '@/utils/assetUrl';

const RED = '#B42828';
const A4_WIDTH_PX = 794; // 210mm bei 96dpi

const TYP_LABEL: Record<string, string> = {
  umlauf: 'Umlaufbeschluss',
  sitzung: 'Sitzungsbeschluss',
  banf: 'BANF-Beschluss',
};

interface Props {
  beschluss: BeschlussRegister;
  alleBeschluesse: BeschlussRegister[];
  kategorien: BeschlussKategorie[];
  showVotes: boolean;
  fallbackSignatureUrl?: string;
  fallbackStampUrl?: string;
  fallbackSignerName?: string;
  onClose: () => void;
  onOpenBeschluss?: (id: string) => void;
}

const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '–';

const fmtCurrency = (v: number | null) =>
  v === null || v === undefined ? null : new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' }).format(v);

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div data-ev-id="ev_bfb2bb795e" className="flex items-stretch gap-[2mm]">
    <div data-ev-id="ev_007b309b6d" className="w-[50mm] shrink-0 py-[1.5mm] text-[10pt] font-bold text-black">{label}</div>
    <div data-ev-id="ev_9e41ed2748" className="flex-1 border border-[#c8c8c8] bg-[#fcfcfc] px-[2mm] py-[1.5mm] text-[10pt] font-bold text-[#3c3c3c]">{value}</div>
  </div>
);
}

function Heading({ children }: { children: ReactNode }) {
return (
  <div data-ev-id="ev_063ef1416e" className="mt-[7mm] mb-[3mm] flex items-end gap-[2mm]">
    <span data-ev-id="ev_475f7d8cb5" className="text-[11pt] font-bold" style={{ color: RED }}>{children}</span>
    <span data-ev-id="ev_fec32838c9" className="mb-[1.2mm] h-px flex-1" style={{ backgroundColor: RED }} />
  </div>
);
}


export function BeschlussDokument({
  beschluss: b,
  alleBeschluesse,
  kategorien,
  showVotes,
  fallbackSignatureUrl,
  fallbackStampUrl,
  fallbackSignerName,
  onClose,
  onOpenBeschluss,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [sheetHeight, setSheetHeight] = useState(1123);
  const [signatureUrl, setSignatureUrl] = useState('');
  const [stampUrl, setStampUrl] = useState('');
  const [exporting, setExporting] = useState(false);
  const { dokumente, openDokument } = useBeschlussDokumente(b.id);
  const sichtbareDokumente = dokumente.filter((d) => d.im_register_sichtbar);

  // Status
  const abgelaufen = !!b.gueltig_bis && new Date(b.gueltig_bis) < new Date() && b.status !== 'aufgehoben';
  const aufgehoben = b.status === 'aufgehoben';
  const zuPruefen = b.pruef_status === 'zu_pruefen';
  const ja = b.abstimmung_ja || 0;
  const nein = b.abstimmung_nein || 0;
  const genehmigt = b.status === 'genehmigt' || b.status === 'aufgehoben' || b.status === 'abgelaufen' || (b.status !== 'abgelehnt' && ja > nein);
  const abgelehnt = b.status === 'abgelehnt';
  const gueltig = genehmigt && !aufgehoben && !abgelaufen && !zuPruefen && !abgelehnt;
  const watermark = zuPruefen ? 'ZU PRÜFEN' : aufgehoben ? 'AUFGEHOBEN' : abgelaufen ? 'ABGELAUFEN' : abgelehnt ? 'ABGELEHNT' : null;

  const hebtAuf = b.hebt_auf_id ? alleBeschluesse.find((x) => x.id === b.hebt_auf_id) : undefined;
  const aufgehobenDurch = b.aufgehoben_durch_id ? alleBeschluesse.find((x) => x.id === b.aufgehoben_durch_id) : undefined;
  const kats = kategorien.filter((k) => b.kategorie_ids?.includes(k.id));

  const beschlussDatum = b.genehmigt_am || b.erstellt_am;
  const signerName = b.unterzeichner_name || fallbackSignerName || '';
  // Beschlusstext aufbereiten: Bezug „KA-2026-0002 Pkt. 1:“ abtrennen, Text nur einmal zeigen
  const rawText = (b.beschreibung || '').trim();
  const refMatch = rawText.match(/^\s*([A-Z]{2,}-\d{4}-\d+)\s*(?:Pkt\.?|Punkt)\s*(\d+)\s*:\s*/);
  const grundlage = refMatch ? `${refMatch[1]}, Punkt ${refMatch[2]}` : null;
  const bodyText = refMatch ? rawText.slice(refMatch[0].length).trim() : rawText;
  const norm = (t: string) => t.toLowerCase().replace(/[^a-zäöüß0-9]+/g, ' ').trim();
  const kernText = bodyText || b.titel;
  const beschlussSatz = abgelehnt
    ? `Das Kommando hat den Antrag „${kernText}“ abgelehnt.`
    : /^[a-zäöü]/.test(kernText)
      ? `Das Kommando beschließt, ${kernText}`
      : kernText;
  const titelDoppelt = !!bodyText && (norm(bodyText).startsWith(norm(b.titel)) || norm(b.titel).startsWith(norm(bodyText)));

  const verifyUrl = `${window.location.origin}/beschluesse?beschluss=${b.id}`;

  useEffect(() => {
    let active = true;
    if (!gueltig || b.ist_historisch) return;
    (async () => {
      const sig = await resolveAssetUrl(b.unterschrift_url || fallbackSignatureUrl);
      const st = await resolveAssetUrl(b.stempel_url || fallbackStampUrl);
      if (active) {
        setSignatureUrl(sig);
        setStampUrl(st);
      }
    })();
    return () => {
      active = false;
    };
  }, [gueltig, b.ist_historisch, b.unterschrift_url, b.stempel_url, fallbackSignatureUrl, fallbackStampUrl]);

  useLayoutEffect(() => {
    const update = () => {
      const w = containerRef.current?.clientWidth || window.innerWidth;
      setScale(Math.min(1, (w - 24) / A4_WIDTH_PX));
      if (sheetRef.current) setSheetHeight(sheetRef.current.offsetHeight);
    };
    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    if (sheetRef.current) ro.observe(sheetRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handlePdf = async () => {
    if (!sheetRef.current) return;
    setExporting(true);
    try {
      const canvas = await html2canvas(sheetRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        onclone: (doc) => {
          const el = doc.querySelector('.a4-scale') as HTMLElement | null;
          if (el) el.style.transform = 'none';
        },
      });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageHeightPx = Math.floor((canvas.width * 297) / 210);
      let offset = 0;
      let page = 0;
      while (offset < canvas.height) {
        const sliceH = Math.min(pageHeightPx, canvas.height - offset);
        const slice = document.createElement('canvas');
        slice.width = canvas.width;
        slice.height = sliceH;
        const ctx = slice.getContext('2d');
        if (!ctx) break;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, slice.width, slice.height);
        ctx.drawImage(canvas, 0, offset, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
        if (page > 0) pdf.addPage();
        pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, (sliceH * 210) / canvas.width);
        offset += pageHeightPx;
        page++;
      }
      pdf.save(`Kommandobeschluss_${b.beschluss_nummer}.pdf`);
    } catch (err) {
      console.error('PDF-Export fehlgeschlagen:', err);
      alert('PDF konnte nicht erstellt werden. Bitte „Drucken“ → „Als PDF speichern“ verwenden.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div data-ev-id="ev_71843bfcaf" className="a4-overlay fixed inset-0 z-[60] flex flex-col bg-neutral-700/95">
      <style data-ev-id="ev_aaf0afa8c6">{`
        @media print {
          @page { size: A4; margin: 0; }
          body * { visibility: hidden !important; }
          .a4-overlay, .a4-overlay * { visibility: visible !important; }
          .a4-overlay { position: absolute !important; inset: 0 !important; background: #fff !important; overflow: visible !important; height: auto !important; display: block !important; }
          .a4-toolbar { display: none !important; }
          .a4-scroll { overflow: visible !important; padding: 0 !important; height: auto !important; }
          .a4-holder { height: auto !important; width: auto !important; }
          .a4-scale { transform: none !important; }
          .a4-sheet { box-shadow: none !important; margin: 0 !important; }
          .a4-noprint { display: none !important; }
        }
      `}</style>

      {/* Werkzeugleiste */}
      <div data-ev-id="ev_990c3b827c" className="a4-toolbar flex items-center justify-between gap-2 bg-neutral-900 px-3 py-2 text-white">
        <div data-ev-id="ev_8478051305" className="min-w-0">
          <p data-ev-id="ev_ca90bdee7e" className="truncate text-sm font-semibold">Kommandobeschluss {b.beschluss_nummer}</p>
          <p data-ev-id="ev_a4c6105d49" className="truncate text-xs text-neutral-400">{b.titel}</p>
        </div>
        <div data-ev-id="ev_f0bf57f685" className="flex shrink-0 items-center gap-1">
          <button data-ev-id="ev_89ce60321c" onClick={() => window.print()} className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm hover:bg-white/10" title="Drucken">
            <Printer className="h-4 w-4" /><span data-ev-id="ev_24a343f90a" className="hidden sm:inline">Drucken</span>
          </button>
          <button data-ev-id="ev_2f0e7fe547" onClick={handlePdf} disabled={exporting} className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-50" title="PDF herunterladen">
            <FileDown className="h-4 w-4" /><span data-ev-id="ev_ce2ec4f42b" className="hidden sm:inline">{exporting ? 'Erstelle…' : 'PDF'}</span>
          </button>
          <button data-ev-id="ev_ca98ae09cd" onClick={onClose} className="rounded-lg p-2 hover:bg-white/10" title="Schließen" aria-label="Schließen">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Blatt */}
      <div data-ev-id="ev_a98b02aec3" ref={containerRef} className="a4-scroll flex-1 overflow-auto px-3 py-4">
        <div data-ev-id="ev_c6736b0bb0" className="a4-holder mx-auto" style={{ width: A4_WIDTH_PX * scale, height: sheetHeight * scale }}>
          <div data-ev-id="ev_8e05a40ece" className="a4-scale origin-top-left" style={{ transform: `scale(${scale})`, width: A4_WIDTH_PX }}>
            <div data-ev-id="ev_04c559db7c"
              ref={sheetRef}
              className="a4-sheet relative flex min-h-[297mm] w-[210mm] flex-col bg-white px-[15mm] pt-[10mm] pb-[12mm] text-black shadow-2xl"
              style={{ fontFamily: 'Roboto, Arial, sans-serif' }}
            >
              {watermark && (
                <div data-ev-id="ev_01dbcea216" className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                  <span data-ev-id="ev_94400d062d" className="-rotate-[30deg] border-[3mm] px-[8mm] py-[2mm] text-[48pt] font-black tracking-widest opacity-15" style={{ color: RED, borderColor: RED }}>
                    {watermark}
                  </span>
                </div>
              )}

              {/* Kopf */}
              <div data-ev-id="ev_5f9a03d478" className="flex items-start justify-between">
                <img data-ev-id="ev_6f57936a3b" src={ffLogo} alt="Freiwillige Feuerwehr Marchtrenk" className="h-[19mm] w-[75mm] object-contain object-left" crossOrigin="anonymous" />
                <div data-ev-id="ev_8d84356838" className="text-right text-[9pt] leading-tight text-[#505050]">
                  <p data-ev-id="ev_a412ba3a3b" className="font-bold text-black">Beschlussregister</p>
                  <p data-ev-id="ev_e4462bf9a8">Nr. {b.beschluss_nummer}</p>
                  <p data-ev-id="ev_99365ece39">{fmtDate(beschlussDatum)}</p>
                </div>
              </div>
              <div data-ev-id="ev_1f9f947406" className="mt-[3mm] h-[0.3mm]" style={{ backgroundColor: RED }} />

              <h1 data-ev-id="ev_103e938fb6" className="mt-[9mm] inline-block self-start border-b-[0.5mm] text-[16pt] font-bold uppercase leading-none" style={{ color: RED, borderColor: RED }}>
                Kommandobeschluss
              </h1>
              {!titelDoppelt && <p data-ev-id="ev_2f4a51feb7" className="mt-[5mm] text-[13pt] font-bold leading-snug">{b.titel}</p>}

              <div data-ev-id="ev_71d06f881c" className="mt-[6mm] flex flex-col gap-[2.5mm]">
                <Field label="Kommandobeschluss-Nr." value={b.beschluss_nummer} />
                <Field label="Beschlussdatum" value={fmtDate(beschlussDatum)} />
                <Field label="Art" value={TYP_LABEL[b.typ] || b.typ} />
                {grundlage && <Field label="Grundlage" value={grundlage} />}
                {kats.length > 0 && <Field label="Kategorie" value={kats.map((k) => k.name).join(', ')} />}
                <Field
                  label="Gültigkeit"
                  value={aufgehoben ? `Aufgehoben${b.aufgehoben_am ? ' am ' + fmtDate(b.aufgehoben_am) : ''}` : abgelaufen ? `Abgelaufen am ${fmtDate(b.gueltig_bis)}` : b.gueltig_bis ? `Gültig bis ${fmtDate(b.gueltig_bis)}` : 'Unbefristet'}
                />
                {fmtCurrency(b.betrag) && <Field label="Betrag" value={fmtCurrency(b.betrag)} />}
                {b.original_nummer && <Field label="Original-Nr. (Altbestand)" value={b.original_nummer} />}
              </div>

              <Heading>Beschlusstext</Heading>
              <div data-ev-id="ev_68b51f35b2" className="whitespace-pre-wrap text-[10.5pt] leading-relaxed text-[#1e1e1e]">
                {beschlussSatz}</div>

              <Heading>Ergebnis</Heading>
              {showVotes ? (
                <table data-ev-id="ev_523aea21e7" className="w-full border-collapse text-[9pt]">
                  <thead data-ev-id="ev_0dd36809be">
                    <tr data-ev-id="ev_5dfd7d8da2" className="text-white" style={{ backgroundColor: RED }}>
                      <th data-ev-id="ev_fa115f05b2" className="px-[2mm] py-[1.5mm] text-left font-bold">Ergebnis</th>
                      <th data-ev-id="ev_59afb76f4e" className="px-[2mm] py-[1.5mm] text-center font-bold">Ja</th>
                      <th data-ev-id="ev_d6557891d4" className="px-[2mm] py-[1.5mm] text-center font-bold">Nein</th>
                      <th data-ev-id="ev_e32065c191" className="px-[2mm] py-[1.5mm] text-center font-bold">Enthaltung</th>
                    </tr>
                  </thead>
                  <tbody data-ev-id="ev_ea19828a80">
                    <tr data-ev-id="ev_c38f9f20fd" className="bg-[#fcfcfc] text-[#3c3c3c]">
                      <td data-ev-id="ev_6077b5bae8" className="border-b border-[#dcdcdc] px-[2mm] py-[1.5mm] font-bold">{abgelehnt ? 'Abgelehnt' : genehmigt ? 'Angenommen' : 'Offen'}</td>
                      <td data-ev-id="ev_a260087327" className="border-b border-[#dcdcdc] px-[2mm] py-[1.5mm] text-center">{ja}</td>
                      <td data-ev-id="ev_a4c09f3496" className="border-b border-[#dcdcdc] px-[2mm] py-[1.5mm] text-center">{nein}</td>
                      <td data-ev-id="ev_1e24a36534" className="border-b border-[#dcdcdc] px-[2mm] py-[1.5mm] text-center">{b.abstimmung_enthaltung || 0}</td>
                    </tr>
                  </tbody>
                </table>
              ) : (
                <p data-ev-id="ev_43bb52322f" className="text-[10.5pt] font-bold">{abgelehnt ? 'Abgelehnt' : genehmigt ? 'Angenommen' : 'Offen'}</p>
              )}

              {(hebtAuf || aufgehobenDurch || (b.geaendert_durch && b.geaendert_durch.length > 0)) && (
                <>
                  <Heading>Bezug zu anderen Beschlüssen</Heading>
                  <ul data-ev-id="ev_e395f5e903" className="flex flex-col gap-[1.5mm] text-[10pt]">
                    {hebtAuf && (
                      <li data-ev-id="ev_c1ad6ddb2d">
                        {b.beziehung_typ === 'aendert' ? 'Ändert' : 'Ersetzt'} Beschluss{' '}
                        <button data-ev-id="ev_dd4b650f58" onClick={() => onOpenBeschluss?.(hebtAuf.id)} className="font-bold underline decoration-dotted">{hebtAuf.beschluss_nummer}</button>
                        {' – '}{hebtAuf.titel}
                      </li>
                    )}
                    {aufgehobenDurch && (
                      <li data-ev-id="ev_dd6034cfdc">
                        Ersetzt durch Beschluss{' '}
                        <button data-ev-id="ev_0101109eef" onClick={() => onOpenBeschluss?.(aufgehobenDurch.id)} className="font-bold underline decoration-dotted">{aufgehobenDurch.beschluss_nummer}</button>
                        {' – '}{aufgehobenDurch.titel}
                      </li>
                    )}
                    {b.geaendert_durch?.map((g) => (
                      <li data-ev-id="ev_643dfc753c" key={g.id}>
                        Geändert durch Beschluss{' '}
                        <button data-ev-id="ev_ec11dd5c80" onClick={() => onOpenBeschluss?.(g.id)} className="font-bold underline decoration-dotted">{g.nummer}</button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {sichtbareDokumente.length > 0 && (
                <>
                  <Heading>Anlagen</Heading>
                  <ul data-ev-id="ev_28d158eb32" className="flex flex-col gap-[1mm] text-[10pt]">
                    {sichtbareDokumente.map((d, i) => (
                      <li data-ev-id="ev_9d89a94ada" key={d.id} className="flex items-center gap-[2mm]">
                        <span data-ev-id="ev_c3ef765c68" className="text-[#505050]">{i + 1}.</span>
                        <button data-ev-id="ev_7d2303cabc" onClick={() => openDokument(d)} className="flex items-center gap-[1.5mm] text-left underline decoration-dotted">
                          <Paperclip className="a4-noprint h-3 w-3" />{d.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {/* Unterschrift */}
              <div data-ev-id="ev_d6e7779fcd" className="mt-auto pt-[12mm]">
                {gueltig && !b.ist_historisch ? (
                  <div data-ev-id="ev_33894df69b" className="flex items-end justify-between gap-[8mm]">
                    <div data-ev-id="ev_1ed2637428" className="text-[10pt] text-[#3c3c3c]">Marchtrenk, am {fmtDate(beschlussDatum)}</div>
                    <div data-ev-id="ev_f1710f9b5a" className="relative w-[75mm] text-center">
                      <div data-ev-id="ev_62c56acd0d" className="relative h-[26mm]">
                        {stampUrl && <img data-ev-id="ev_b5099a09bf" src={stampUrl} alt="Stempel" crossOrigin="anonymous" className="absolute left-0 top-0 h-[26mm] w-[26mm] object-contain opacity-90" />}
                        {signatureUrl && <img data-ev-id="ev_404bf06f2c" src={signatureUrl} alt="Unterschrift" crossOrigin="anonymous" className="absolute bottom-[1mm] left-[14mm] h-[18mm] w-[50mm] object-contain" />}
                      </div>
                      <div data-ev-id="ev_ac67444f4b" className="border-t border-black pt-[1mm] text-[9.5pt] font-bold">{signerName || 'Kommandant'}</div>
                      <div data-ev-id="ev_a2f51b46ec" className="text-[8.5pt] text-[#505050]">{b.unterzeichner_funktion || 'Kommandant'}</div>
                    </div>
                  </div>
                ) : b.ist_historisch ? (
                  <p data-ev-id="ev_6c7d4f58b1" className="border-l-[1mm] pl-[3mm] text-[9.5pt] text-[#3c3c3c]" style={{ borderColor: RED }}>
                    Aus dem Altbestand übernommen{b.original_nummer ? ` (Original-Nr. ${b.original_nummer})` : ''}. Original unterzeichnet – siehe Protokoll
                    {sichtbareDokumente.length > 0 ? ' in den Anlagen' : ''}.
                    {zuPruefen && ' Die Übernahme ist noch nicht geprüft.'}
                  </p>
                ) : (
                  <p data-ev-id="ev_a2e450d2b5" className="border-l-[1mm] pl-[3mm] text-[9.5pt] font-bold" style={{ borderColor: RED, color: RED }}>
                    {aufgehoben
                      ? `Dieser Kommandobeschluss ist nicht mehr gültig${aufgehobenDurch ? ` – ersetzt durch ${aufgehobenDurch.beschluss_nummer}` : ''}.`
                      : abgelaufen
                        ? `Dieser Kommandobeschluss ist am ${fmtDate(b.gueltig_bis)} abgelaufen.`
                        : abgelehnt
                          ? 'Dieser Antrag wurde abgelehnt.'
                          : 'Dieser Kommandobeschluss ist noch nicht genehmigt.'}
                  </p>
                )}
              </div>

              {/* Fuß */}
              <div data-ev-id="ev_37bb8bb33b" className="mt-[8mm] flex items-end justify-between gap-[6mm] border-t border-[#dcdcdc] pt-[3mm] text-[8pt] text-[#505050]">
                <div data-ev-id="ev_efc8d19e9a">
                  <p data-ev-id="ev_1bf07f8eb4" className="font-bold text-[#3c3c3c]">Freiwillige Feuerwehr Marchtrenk</p>
                  <p data-ev-id="ev_f976770e9c">Beschlussregister · {b.beschluss_nummer} · erstellt am {fmtDate(new Date().toISOString())}</p>
                  <p data-ev-id="ev_b236712486">Echtheit und aktuelle Gültigkeit per QR-Code in der App prüfen.</p>
                </div>
                <QRCodeSVG value={verifyUrl} size={64} level="M" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
