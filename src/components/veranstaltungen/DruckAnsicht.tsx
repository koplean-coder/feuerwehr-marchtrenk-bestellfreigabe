import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { QRCodeSVG } from 'qrcode.react';
import { FileDown, Printer, X } from 'lucide-react';
import ffLogo from '@/assets/uploads/ff-marchtrenk-logo.png';
import { RED, A4_WIDTH_PX } from '@/utils/beschlussDok';
import {
  druckName, formatDatumKurz, formatTermin, formatZahl, teamText, todayVienna,
  type AreaRow, type BereichUebersicht, type ContactRow, type EventRow, type HelperRow, type NeedRow, type TaskRow,
} from '@/components/veranstaltungen/utils';
import { OEFFENTLICHE_ADRESSE, type DruckOptionen } from '@/components/veranstaltungen/WerMachtWas';
import { baueAbhakSeiten, type Seite } from '@/components/veranstaltungen/druckSeiten';

const ART_LABEL: Record<DruckOptionen['mode'], string> = {
  aushang: 'Aushang',
  intern: 'Interne Liste',
  abhakliste: 'Abhakliste',
  einkauf: 'Einkaufsliste',
};

const TITEL: Record<DruckOptionen['mode'], string> = {
  aushang: 'Wer macht was?',
  intern: 'Wer macht was? – Intern',
  abhakliste: 'Abhakliste',
  einkauf: 'Einkaufsliste',
};


function Heading({ children }: { children: ReactNode }) {
  return (
    <div data-ev-id="ev_dr_heading" className="mt-[5mm] mb-[2mm] flex items-end gap-[2mm]">
      <span data-ev-id="ev_dr_heading_t" className="text-[11pt] font-bold" style={{ color: RED }}>{children}</span>
      <span data-ev-id="ev_dr_heading_l" className="mb-[1.2mm] h-px flex-1" style={{ backgroundColor: RED }} />
    </div>
  );
}

export function DruckAnsicht({
  optionen, event, areas, tasks, helpers, contacts, overview, needs = [], profileName, onClose,
}: {
  optionen: DruckOptionen;
  event: EventRow; areas: AreaRow[]; tasks: TaskRow[]; helpers: HelperRow[];
  contacts: ContactRow[]; overview: BereichUebersicht[]; needs?: NeedRow[];
  profileName: (id: string | null | undefined) => string;
  onClose: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sheetRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [scale, setScale] = useState(1);
  const [stand, setStand] = useState('');
  const [exporting, setExporting] = useState(false);
  const heute = todayVienna();

  useEffect(() => {
    setStand(new Date().toLocaleString('de-AT', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    }));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useLayoutEffect(() => {
    const update = () => {
      const w = containerRef.current?.clientWidth || window.innerWidth;
      setScale(Math.min(1, (w - 24) / A4_WIDTH_PX));
    };
    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const sichtbar = overview.length > 0
    ? areas.filter((a) => overview.find((o) => o.area_id === a.id)?.full_access)
    : areas;

  const zeigeTeam = overview.length === 0
    ? true
    : areas.every((a) => overview.find((o) => o.area_id === a.id)?.full_access);

  const teamGroesse = (a: AreaRow) => {
    const ids = new Set<string>();
    for (const t of tasks.filter((x) => x.area_id === a.id)) {
      if (t.assignee_id) ids.add(t.assignee_id);
      for (const h of helpers.filter((x) => x.task_id === t.id)) ids.add(h.user_id);
    }
    return ids.size;
  };

  const telefonVon = (userId: string | null | undefined) => {
    if (!userId) return null;
    return contacts.find((c) => c.user_id === userId && c.consent_at)?.phone ?? null;
  };

  const name = (id: string | null | undefined) => (id ? druckName(profileName(id)) : '');
  const offen = <span data-ev-id="ev_dr_offen" className="italic">noch offen</span>;
  const personZelle = (id: string | null | undefined) => (id ? name(id) : offen);

  const kopfBlock = (
    <>
      <div data-ev-id="ev_dr_kopf" className="flex items-start justify-between gap-[6mm]">
        <div data-ev-id="ev_dr_kopf_links" className="text-[9pt] leading-snug text-[#505050]">
          <p data-ev-id="ev_dr_art" className="font-bold text-black">{ART_LABEL[optionen.mode]}</p>
          <p data-ev-id="ev_dr_veranstaltung">{event.name}</p>
          <p data-ev-id="ev_dr_stand">Stand: {stand || '–'}</p>
        </div>
        <img data-ev-id="ev_dr_logo" src={ffLogo} alt="Freiwillige Feuerwehr Marchtrenk"
          className="h-[19mm] w-[75mm] shrink-0 object-contain object-right" crossOrigin="anonymous" />
      </div>
      <div data-ev-id="ev_dr_linie" className="mt-[3mm] h-[0.3mm]" style={{ backgroundColor: RED }} />
      <h1 data-ev-id="ev_dr_titel" className="mt-[7mm] inline-block self-start border-b-[0.5mm] text-[16pt] font-bold uppercase leading-none"
        style={{ color: RED, borderColor: RED }}>
        {TITEL[optionen.mode]}
      </h1>
      <p data-ev-id="ev_dr_evname" className="mt-[4mm] text-[13pt] font-bold leading-snug">{event.name}</p>
      <p data-ev-id="ev_dr_termin" className="mt-[1mm] text-[10pt] text-[#3c3c3c]">
        {formatTermin(event.starts_at)}{event.location ? ` · ${event.location}` : ''}
      </p>
      {optionen.mode !== 'abhakliste' ? (
        <div data-ev-id="ev_dr_gesamt" className="mt-[4mm] flex flex-col gap-[1mm] text-[10pt]">
          <p data-ev-id="ev_dr_gesamt_hv">
            <span data-ev-id="ev_dr_gesamt_hv_l" className="font-bold">Gesamtverantwortung: </span>
            {event.responsible_id ? name(event.responsible_id) : offen}
          </p>
          <p data-ev-id="ev_dr_gesamt_stv">
            <span data-ev-id="ev_dr_gesamt_stv_l" className="font-bold">Vertretung: </span>
            {event.deputy_id ? name(event.deputy_id) : offen}
          </p>
        </div>
      ) : null}
    </>
  );

  const fussBlock = (nr: number, gesamt: number) => (
    <div data-ev-id="ev_dr_fuss" className="mt-auto flex items-end justify-between gap-[6mm] border-t border-[#dcdcdc] pt-[3mm] text-[8pt] text-[#505050]">
      <div data-ev-id="ev_dr_fuss_links" className="flex items-center gap-[3mm]">
        <QRCodeSVG value={`${OEFFENTLICHE_ADRESSE}/veranstaltungen/${event.id}`} size={44} level="M" />
        <div data-ev-id="ev_dr_fuss_txt">
          <p data-ev-id="ev_dr_fuss_portal" className="font-bold text-[#3c3c3c]">Aktuelle Liste im Portal</p>
          <p data-ev-id="ev_dr_fuss_stand">Stand: {stand || '–'}</p>
        </div>
      </div>
      <p data-ev-id="ev_dr_fuss_seite">Seite {nr} von {gesamt}</p>
    </div>
  );

  const tabellenKopf = (spalten: { label: string; className?: string }[]) => (
    <thead data-ev-id="ev_dr_thead">
      <tr data-ev-id="ev_dr_thead_tr" className="text-white" style={{ backgroundColor: RED }}>
        {spalten.map((s) => (
          <th data-ev-id="ev_dr_th" key={s.label} className={`px-[2mm] py-[1.5mm] text-left font-bold ${s.className ?? ''}`}>{s.label}</th>
        ))}
      </tr>
    </thead>
  );

  const personMitTel = (id: string | null | undefined) => {
    if (!id) return offen;
    const nr = telefonVon(id);
    return (
      <span data-ev-id="ev_dr_person_tel">
        <span data-ev-id="ev_dr_person_name" className="font-bold">{name(id)}</span>
        {nr ? <span data-ev-id="ev_dr_person_nr"> · {nr}</span> : <span data-ev-id="ev_dr_person_leer"> · –</span>}
      </span>
    );
  };

  // ---------- Einkaufsliste: nach Besorger, Lieferant oder Bereich gruppiert ----------
  const einkaufGruppen = (): { titel: string; rows: NeedRow[] }[] => {
    const art = optionen.gruppe ?? 'bereich';
    const key = (n: NeedRow) => {
      if (art === 'besorger') return n.buyer_id ? name(n.buyer_id) : 'Ohne Besorger';
      if (art === 'lieferant') return (n.supplier ?? '').trim() || 'Ohne Lieferant';
      return n.area_id ? (areas.find((a) => a.id === n.area_id)?.name ?? 'Ohne Bereich') : 'Ohne Bereich';
    };
    const map = new Map<string, NeedRow[]>();
    for (const n of needs) {
      const k = key(n);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(n);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], 'de'))
      .map(([titel, rows]) => ({ titel, rows: [...rows].sort((a, b) => a.what.localeCompare(b.what, 'de')) }));
  };

  const einkaufSeiten: { kopf: boolean; gruppen: { titel: string; rows: NeedRow[] }[] }[] = (() => {
    if (optionen.mode !== 'einkauf') return [];
    const maxProSeite = 20;
    const out: { kopf: boolean; gruppen: { titel: string; rows: NeedRow[] }[] }[] = [];
    let aktuell: { kopf: boolean; gruppen: { titel: string; rows: NeedRow[] }[] } = { kopf: true, gruppen: [] };
    let anzahl = 0;
    for (const g of einkaufGruppen()) {
      let rest = g.rows;
      let erster = true;
      while (rest.length > 0) {
        const platz = maxProSeite - anzahl;
        if (platz <= 0) {
          out.push(aktuell);
          aktuell = { kopf: false, gruppen: [] };
          anzahl = 0;
          continue;
        }
        const teil = rest.slice(0, platz);
        rest = rest.slice(platz);
        aktuell.gruppen.push({ titel: erster ? g.titel : `${g.titel} (Fortsetzung)`, rows: teil });
        erster = false;
        anzahl += teil.length;
      }
    }
    if (aktuell.gruppen.length > 0 || out.length === 0) out.push(aktuell);
    return out;
  })();

  // ---------- Seiten aufbauen ----------
  const seiten: Seite[] = optionen.mode === 'abhakliste'
    ? baueAbhakSeiten(sichtbar, tasks, optionen.areaIds, optionen.eigeneSeite)
    : optionen.mode === 'einkauf'
      ? einkaufSeiten.map((e) => ({ kopf: e.kopf, bereiche: [] }))
      : [{ kopf: true, bereiche: [] }];

  const inhaltSeite = (s: Seite, nr: number) => {
    if (optionen.mode === 'einkauf') {
      const gruppen = einkaufSeiten[nr - 1]?.gruppen ?? [];
      return (
        <>
          {s.kopf ? kopfBlock : null}
          {gruppen.length === 0 ? (
            <p data-ev-id="ev_dr_leer" className="mt-[6mm] text-[10pt] italic text-[#505050]">Keine offenen Bedarfe.</p>
          ) : null}
          {gruppen.map((g, gi) => (
            <div data-ev-id="ev_dr_ek_gruppe" key={`${g.titel}-${gi}`} className={gi > 0 || s.kopf ? 'mt-[5mm]' : 'mt-[6mm]'}>
              <Heading>{g.titel}</Heading>
              <table data-ev-id="ev_dr_tabelle" className="w-full border-collapse text-[9pt]">
                {tabellenKopf([
                  { label: '✓', className: 'w-[8mm] text-center' },
                  { label: 'Was' },
                  { label: 'Menge', className: 'w-[18mm]' },
                  { label: 'Einheit', className: 'w-[18mm]' },
                  { label: 'Von wem', className: 'w-[34mm]' },
                  { label: 'Lagerort', className: 'w-[30mm]' },
                ])}
                <tbody data-ev-id="ev_dr_tbody">
                  {g.rows.map((n) => (
                    <tr data-ev-id="ev_dr_tr" key={n.id} className="border-b border-[#dcdcdc] align-top">
                      <td data-ev-id="ev_dr_td_check" className="px-[2mm] py-[1.5mm] text-center">
                        <span data-ev-id="ev_dr_check" className="inline-block h-[3.2mm] w-[3.2mm] border border-black align-middle" />
                      </td>
                      <td data-ev-id="ev_dr_td_titel" className="px-[2mm] py-[1.5mm]">{n.what}</td>
                      <td data-ev-id="ev_dr_td_menge" className="px-[2mm] py-[1.5mm]">{n.quantity != null ? `${(n.notes ?? '').toLowerCase().includes('richtwert') ? 'ca. ' : ''}${formatZahl(n.quantity)}` : '–'}</td>
                      <td data-ev-id="ev_dr_td_einheit" className="px-[2mm] py-[1.5mm]">{n.unit ?? '–'}</td>
                      <td data-ev-id="ev_dr_td_von" className="px-[2mm] py-[1.5mm]">{n.supplier || '–'}</td>
                      <td data-ev-id="ev_dr_td_lager" className="px-[2mm] py-[1.5mm]">{n.storage_location || '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </>
      );
    }
    if (optionen.mode === 'abhakliste') {
      return (
        <>
          {s.kopf ? kopfBlock : null}
          {s.bereiche.map((b, bi) => (
            <div data-ev-id="ev_dr_bereich" key={`${b.area.id}-${bi}`} className={bi > 0 || s.kopf ? 'mt-[5mm]' : 'mt-[6mm]'}>
              <div data-ev-id="ev_dr_bereich_kopf" className="mb-[1.5mm] flex flex-wrap items-baseline justify-between gap-x-[4mm]">
                <p data-ev-id="ev_dr_bereich_name" className="text-[11pt] font-bold">
                  {b.area.name}{b.fortsetzung ? ' (Fortsetzung)' : ''}
                </p>
                <p data-ev-id="ev_dr_bereich_verant" className="text-[9pt] text-[#505050]">
                  Verantwortlich: {b.area.responsible_id ? <span data-ev-id="ev_dr_verant_name" className="font-bold text-black">{name(b.area.responsible_id)}</span> : offen}
                </p>
              </div>
              <table data-ev-id="ev_dr_tabelle" className="w-full border-collapse text-[9pt]">
                {tabellenKopf([
                  { label: '✓', className: 'w-[8mm] text-center' },
                  { label: 'Aufgabe' },
                  { label: 'Termin', className: 'w-[24mm]' },
                  { label: 'Person', className: 'w-[42mm]' },
                ])}
                <tbody data-ev-id="ev_dr_tbody">
                  {b.rows.map((t) => {
                    const erledigt = t.status === 'erledigt';
                    return (
                      <tr data-ev-id="ev_dr_tr" key={t.id} className="border-b border-[#dcdcdc] align-top">
                        <td data-ev-id="ev_dr_td_check" className="px-[2mm] py-[1.5mm] text-center">
                          <span data-ev-id="ev_dr_check" className={`inline-block h-[3.2mm] w-[3.2mm] border border-black align-middle ${erledigt ? 'bg-black' : ''}`} />
                        </td>
                        <td data-ev-id="ev_dr_td_titel" className={`px-[2mm] py-[1.5mm] ${erledigt ? 'line-through text-[#505050]' : ''} ${t.parent_task_id ? 'pl-[6mm]' : ''}`}>
                          {t.title}
                        </td>
                        <td data-ev-id="ev_dr_td_termin" className="px-[2mm] py-[1.5mm]">{t.due_date ? formatDatumKurz(t.due_date) : '–'}</td>
                        <td data-ev-id="ev_dr_td_person" className="px-[2mm] py-[1.5mm]">{personZelle(t.assignee_id)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </>
      );
    }

    const liste = optionen.mode === 'aushang'
      ? sichtbar.filter((a) => a.show_on_posting && !a.confidential)
      : sichtbar;
    return (
      <>
        {kopfBlock}
        <Heading>{optionen.mode === 'aushang' ? 'Bereiche und Verantwortliche' : 'Bereiche mit Telefonnummern'}</Heading>
        {liste.length === 0 ? (
          <p data-ev-id="ev_dr_leer" className="text-[10pt] italic text-[#505050]">Keine Bereiche freigegeben.</p>
        ) : (
          <table data-ev-id="ev_dr_tabelle" className="w-full border-collapse text-[9pt]">
            {tabellenKopf([
              { label: 'Bereich' },
              { label: 'Hauptverantwortlich' },
              { label: 'Stellvertretung' },
              ...(zeigeTeam ? [{ label: 'Team', className: 'w-[24mm]' }] : []),
            ])}
            <tbody data-ev-id="ev_dr_tbody">
              {liste.map((a) => (
                <tr data-ev-id="ev_dr_tr" key={a.id} className="border-b border-[#dcdcdc] align-top">
                  <td data-ev-id="ev_dr_td_bereich" className="px-[2mm] py-[1.5mm] font-bold">{a.name}</td>
                  <td data-ev-id="ev_dr_td_hv" className="px-[2mm] py-[1.5mm]">
                    {optionen.mode === 'intern' ? personMitTel(a.responsible_id) : personZelle(a.responsible_id)}
                  </td>
                  <td data-ev-id="ev_dr_td_stv" className="px-[2mm] py-[1.5mm]">
                    {optionen.mode === 'intern' ? personMitTel(a.deputy_id) : personZelle(a.deputy_id)}
                  </td>
                  {zeigeTeam ? <td data-ev-id="ev_dr_td_team" className="px-[2mm] py-[1.5mm]">{teamText(teamGroesse(a))}</td> : null}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </>
    );
  };

  const handlePdf = async () => {
    const els = sheetRefs.current.filter(Boolean) as HTMLDivElement[];
    if (els.length === 0) return;
    setExporting(true);
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      for (let i = 0; i < els.length; i++) {
        const canvas = await html2canvas(els[i], {
          scale: 2, useCORS: true, backgroundColor: '#ffffff',
          onclone: (doc) => {
            doc.querySelectorAll<HTMLElement>('.a4-scale').forEach((el) => { el.style.transform = 'none'; });
          },
        });
        if (i > 0) pdf.addPage();
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, (canvas.height * 210) / canvas.width);
      }
      pdf.save(`${TITEL[optionen.mode].replace(/[^A-Za-zÄÖÜäöüß]+/g, '_')}_${event.name.replace(/[^A-Za-zÄÖÜäöüß0-9]+/g, '_')}.pdf`);
    } catch (err) {
      console.error('PDF-Export fehlgeschlagen:', err);
    } finally {
      setExporting(false);
    }
  };

  return createPortal(
    <div data-ev-id="ev_dr_overlay" className="a4-overlay fixed inset-0 z-[100] flex flex-col bg-neutral-700/95">
      <style data-ev-id="ev_dr_style">{`
        @media print {
          @page { size: A4; margin: 0; }
          body * { visibility: hidden !important; }
          .a4-overlay, .a4-overlay * { visibility: visible !important; }
          .a4-overlay { position: absolute !important; inset: 0 !important; background: #fff !important; overflow: visible !important; height: auto !important; display: block !important; }
          .a4-toolbar { display: none !important; }
          .a4-scroll { overflow: visible !important; padding: 0 !important; height: auto !important; }
          .a4-holder { height: auto !important; width: auto !important; }
          .a4-scale { transform: none !important; }
          .a4-sheet { box-shadow: none !important; margin: 0 !important; break-after: page; page-break-after: always; }
          .a4-sheet:last-child { break-after: auto; page-break-after: auto; }
          .a4-noprint { display: none !important; }
        }
      `}</style>

      <div data-ev-id="ev_dr_toolbar" className="a4-toolbar flex items-center justify-between gap-2 bg-neutral-900 px-3 py-2 text-white">
        <div data-ev-id="ev_dr_toolbar_txt" className="min-w-0">
          <p data-ev-id="ev_dr_toolbar_titel" className="truncate text-sm font-semibold">{TITEL[optionen.mode]}</p>
          <p data-ev-id="ev_dr_toolbar_sub" className="truncate text-xs text-neutral-400">{event.name}</p>
        </div>
        <div data-ev-id="ev_dr_toolbar_btns" className="flex shrink-0 items-center gap-1">
          <button data-ev-id="ev_dr_btn_print" type="button" onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm hover:bg-white/10" title="Drucken">
            <Printer className="h-4 w-4" /><span data-ev-id="ev_dr_btn_print_t" className="hidden sm:inline">Drucken</span>
          </button>
          <button data-ev-id="ev_dr_btn_pdf" type="button" onClick={handlePdf} disabled={exporting}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-50" title="PDF herunterladen">
            <FileDown className="h-4 w-4" /><span data-ev-id="ev_dr_btn_pdf_t" className="hidden sm:inline">{exporting ? 'Erstelle…' : 'PDF'}</span>
          </button>
          <button data-ev-id="ev_dr_btn_close" type="button" onClick={onClose}
            className="rounded-lg p-2 hover:bg-white/10" title="Schließen" aria-label="Schließen">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div data-ev-id="ev_dr_scroll" ref={containerRef} className="a4-scroll flex-1 overflow-auto px-3 py-4">
        <div data-ev-id="ev_dr_sheets" className="mx-auto flex flex-col items-center gap-4">
          {seiten.map((s, i) => (
            <div data-ev-id="ev_dr_holder" key={i} className="a4-holder" style={{ width: A4_WIDTH_PX * scale }}>
              <div data-ev-id="ev_dr_scale" className="a4-scale origin-top-left" style={{ transform: `scale(${scale})`, width: A4_WIDTH_PX }}>
                <div data-ev-id="ev_dr_sheet"
                  ref={(el) => { sheetRefs.current[i] = el; }}
                  className="a4-sheet relative flex min-h-[297mm] w-[210mm] flex-col bg-white px-[15mm] pt-[10mm] pb-[12mm] text-black shadow-2xl"
                  style={{ fontFamily: 'Roboto, Arial, sans-serif' }}>
                  {inhaltSeite(s, i + 1)}
                  {fussBlock(i + 1, seiten.length)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
