import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import logoImage from '@/assets/uploads/logo.png';
import {
  formatDatumKurz, formatTermin, gruppiereAufgaben, todayVienna,
  type AreaRow, type EventRow, type HelperRow, type TaskRow,
} from '@/components/veranstaltungen/utils';
import { OEFFENTLICHE_ADRESSE } from '@/components/veranstaltungen/WerMachtWas';

export function DruckAnsicht({
  mode, areaId, event, areas, tasks, helpers, profileName, onClose,
}: {
  mode: 'uebersicht' | 'abhakliste'; areaId: string | null;
  event: EventRow; areas: AreaRow[]; tasks: TaskRow[]; helpers: HelperRow[];
  profileName: (id: string | null | undefined) => string;
  onClose: () => void;
}) {
  const [qr, setQr] = useState('');
  const [stand, setStand] = useState('');
  const heute = todayVienna();

  useEffect(() => {
    setStand(new Date().toLocaleString('de-AT', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    }));
    QRCode.toDataURL(`${OEFFENTLICHE_ADRESSE}/veranstaltungen/${event.id}`, { margin: 0, width: 200 })
      .then(setQr).catch(() => undefined);
  }, [event.id]);

  useEffect(() => {
    const t = setTimeout(() => window.print(), 350);
    const nachDruck = () => onClose();
    window.addEventListener('afterprint', nachDruck);
    return () => { clearTimeout(t); window.removeEventListener('afterprint', nachDruck); };
  }, [onClose]);

  const teamGroesse = (a: AreaRow) => {
    const ids = new Set<string>();
    for (const t of tasks.filter((x) => x.area_id === a.id)) {
      if (t.assignee_id) ids.add(t.assignee_id);
      for (const h of helpers.filter((x) => x.task_id === t.id)) ids.add(h.user_id);
    }
    return ids.size;
  };

  const kopf = (
    <div data-ev-id="ev_5bb1713989" className="mb-4 flex items-start justify-between gap-4 border-b border-black pb-3">
      <div data-ev-id="ev_d32164144c" className="flex items-center gap-3">
        <img data-ev-id="ev_14cff5389d" src={logoImage} alt="Feuerwehr Marchtrenk" className="h-14 w-auto" />
        <div data-ev-id="ev_d85d819cb8">
          <p data-ev-id="ev_8ad569b1b0" className="text-[11px] uppercase tracking-wide">Freiwillige Feuerwehr Marchtrenk</p>
          <p data-ev-id="ev_60a93b0814" className="text-lg font-bold">{event.name}</p>
          <p data-ev-id="ev_a9cd6a184e" className="text-xs">{formatTermin(event.starts_at)}{event.location ? ` · ${event.location}` : ''}</p>
        </div>
      </div>
      <div data-ev-id="ev_ca4da4152d" className="text-right text-[11px]">
        <p data-ev-id="ev_2e5aadf419" className="font-semibold uppercase">{mode === 'uebersicht' ? 'Wer macht was?' : 'Abhakliste'}</p>
        <p data-ev-id="ev_c056bedc3e">Stand: {stand}</p>
      </div>
    </div>
  );

  const abhakBereiche = areaId ? areas.filter((a) => a.id === areaId) : areas;

  const inhalt = mode === 'uebersicht' ? (
    <div data-ev-id="ev_c323324439">
      {kopf}
      <table data-ev-id="ev_923f7f53a2" className="mb-4 w-full text-xs">
        <tbody data-ev-id="ev_35d77de715">
          <tr data-ev-id="ev_a85699305b">
            <td data-ev-id="ev_c9f34dce48" className="w-40 py-1 font-semibold">Gesamtverantwortung</td>
            <td data-ev-id="ev_6366f13e0a" className="py-1">{event.responsible_id ? profileName(event.responsible_id) : 'noch offen'}</td>
          </tr>
          <tr data-ev-id="ev_1541b0a869">
            <td data-ev-id="ev_d5b9643a1c" className="py-1 font-semibold">Vertretung</td>
            <td data-ev-id="ev_8cfeca8da5" className="py-1">{event.deputy_id ? profileName(event.deputy_id) : 'noch offen'}</td>
          </tr>
        </tbody>
      </table>
      <table data-ev-id="ev_b27c6de072" className="w-full border-collapse text-xs">
        <thead data-ev-id="ev_124f53a606">
          <tr data-ev-id="ev_3b3388def4">
            <th data-ev-id="ev_a2a1b22cb2" className="border border-black px-2 py-1 text-left">Bereich</th>
            <th data-ev-id="ev_bafbb481a3" className="border border-black px-2 py-1 text-left">Hauptverantwortlich</th>
            <th data-ev-id="ev_0730bb93d5" className="border border-black px-2 py-1 text-left">Team</th>
          </tr>
        </thead>
        <tbody data-ev-id="ev_31fc8ecacf">
          {areas.map((a) => (
            <tr data-ev-id="ev_c2aacddf57" key={a.id}>
              <td data-ev-id="ev_de03e9f29d" className="border border-black px-2 py-1">{a.name}</td>
              <td data-ev-id="ev_b209534b82" className="border border-black px-2 py-1">
                {a.responsible_id ? profileName(a.responsible_id) : 'noch offen'}
              </td>
              <td data-ev-id="ev_6d28f71449" className="border border-black px-2 py-1">{teamGroesse(a)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div data-ev-id="ev_759a137a9b" className="mt-4 flex items-center gap-3">
        {qr ? <img data-ev-id="ev_2e9a8ed4d3" src={qr} alt="" className="h-20 w-20" /> : null}
        <p data-ev-id="ev_6bc834f2ee" className="text-[10px] break-all">{OEFFENTLICHE_ADRESSE}/veranstaltungen/{event.id}</p>
      </div>
    </div>
  ) : (
    <div data-ev-id="ev_0d3112c1b4">
      {abhakBereiche.map((a, i) => {
        const gruppen = gruppiereAufgaben(tasks.filter((t) => t.area_id === a.id), heute);
        const erledigt = tasks.filter((t) => t.area_id === a.id && t.status === 'erledigt');
        return (
          <div data-ev-id="ev_aefadfce4b" key={a.id} className={i > 0 ? 'break-before-page' : ''}>
            {kopf}
            <p data-ev-id="ev_81eb6e0113" className="mb-2 text-sm font-bold">Bereich: {a.name}</p>
            <table data-ev-id="ev_4d88ed7411" className="w-full border-collapse text-xs">
              <thead data-ev-id="ev_1ec89e04f0">
                <tr data-ev-id="ev_3a1e233aac">
                  <th data-ev-id="ev_b26f25ee4d" className="w-8 border border-black px-1 py-1">✓</th>
                  <th data-ev-id="ev_99af33fb36" className="border border-black px-2 py-1 text-left">Aufgabe</th>
                  <th data-ev-id="ev_a519483aaa" className="w-24 border border-black px-2 py-1 text-left">Termin</th>
                  <th data-ev-id="ev_415ebff21d" className="w-40 border border-black px-2 py-1 text-left">Person</th>
                </tr>
              </thead>
              <tbody data-ev-id="ev_26c4946314">
                {gruppen.flatMap((g) => g.tasks).map((t) => (
                  <tr data-ev-id="ev_9518d60cb1" key={t.id}>
                    <td data-ev-id="ev_6cedb8902d" className="border border-black px-1 py-1 text-center">
                      <span data-ev-id="ev_f9e9819819" className="inline-block h-3 w-3 border border-black align-middle" />
                    </td>
                    <td data-ev-id="ev_22bd51e2df" className="border border-black px-2 py-1">{t.title}</td>
                    <td data-ev-id="ev_71ff8ceedd" className="border border-black px-2 py-1">{t.due_date ? formatDatumKurz(t.due_date) : '–'}</td>
                    <td data-ev-id="ev_e431b323aa" className="border border-black px-2 py-1">
                      {t.assignee_id ? profileName(t.assignee_id) : 'noch offen'}
                    </td>
                  </tr>
                ))}
                {erledigt.map((t) => (
                  <tr data-ev-id="ev_2be8f6c327" key={t.id}>
                    <td data-ev-id="ev_ef6ab212a2" className="border border-black px-1 py-1 text-center">
                      <span data-ev-id="ev_f71483c273" className="inline-block h-3 w-3 border border-black align-middle bg-black" />
                    </td>
                    <td data-ev-id="ev_06883741a2" className="border border-black px-2 py-1 line-through">{t.title}</td>
                    <td data-ev-id="ev_2e3bfccb97" className="border border-black px-2 py-1">{t.due_date ? formatDatumKurz(t.due_date) : '–'}</td>
                    <td data-ev-id="ev_2613f28767" className="border border-black px-2 py-1">
                      {t.assignee_id ? profileName(t.assignee_id) : 'noch offen'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );

  return createPortal(
    <>
      <style data-ev-id="ev_b81d90ea7a">{`
        @media print {
          @page { size: A4 portrait; margin: 12mm; }
          body > *:not(#druckbereich) { display: none !important; }
          #druckbereich { display: block !important; }
          #druckbereich * { color: #000 !important; background: #fff !important; }
        }
      `}</style>
      <div data-ev-id="ev_469fbbf65f" id="druckbereich" className="fixed inset-0 z-[100] overflow-auto bg-white p-6 text-black">
        <div data-ev-id="ev_f8996b5a9e" className="mx-auto max-w-[190mm]">{inhalt}</div>
        <div data-ev-id="ev_bbe550fcdd" className="mt-4 flex justify-end print:hidden">
          <button data-ev-id="ev_8910415cbb" type="button" onClick={onClose} className="min-h-11 rounded-lg border border-black px-4 text-sm">
            Schließen
          </button>
        </div>
      </div>
    </>,
    document.body,
  );
}
