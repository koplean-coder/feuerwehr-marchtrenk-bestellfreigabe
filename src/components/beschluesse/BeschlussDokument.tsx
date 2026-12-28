import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Printer, FileDown, X } from 'lucide-react';
import type { BeschlussRegister } from '@/hooks/useBeschlussRegister';
import type { BeschlussKategorie } from '@/hooks/useBeschlussKategorien';
import { useBeschlussDokumente } from '@/hooks/useBeschlussDokumente';
import { resolveAssetUrl } from '@/utils/assetUrl';
import { BeschlussBlatt } from '@/components/beschluesse/BeschlussBlatt';
import { beschlussDokStatus, A4_WIDTH_PX } from '@/utils/beschlussDok';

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
  const { gueltig } = beschlussDokStatus(b);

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
            <BeschlussBlatt
              sheetRef={sheetRef}
              beschluss={b}
              alleBeschluesse={alleBeschluesse}
              kategorien={kategorien}
              showVotes={showVotes}
              signatureUrl={signatureUrl}
              stampUrl={stampUrl}
              fallbackSignerName={fallbackSignerName}
              dokumente={dokumente}
              onOpenDokument={openDokument}
              onOpenBeschluss={onOpenBeschluss}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
