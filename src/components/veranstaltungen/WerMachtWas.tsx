import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer } from 'lucide-react';
import { Badge, Btn } from '@/components/veranstaltungen/ui';
import { BereichSymbol } from '@/components/veranstaltungen/BereichSymbol';
import { updateArea } from '@/hooks/use-veranstaltung';
import {
  type AreaRow, type EventRow, type HelperRow, type ProfileLite, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

export const OEFFENTLICHE_ADRESSE = 'https://portal.feuerwehr-marchtrenk.at';

export function WerMachtWas({
  event, areas, tasks, helpers, profiles, rechte, profileName, onChanged, onFehler, onDruck,
}: {
  event: EventRow; areas: AreaRow[]; tasks: TaskRow[]; helpers: HelperRow[];
  profiles: ProfileLite[]; rechte: Rechte;
  profileName: (id: string | null | undefined) => string;
  onChanged: () => void; onFehler: (m: string) => void;
  onDruck: (mode: 'uebersicht' | 'abhakliste', areaId: string | null) => void;
}) {
  const [qr, setQr] = useState<string>('');
  const [abhakWahl, setAbhakWahl] = useState(false);
  const darfVerwalten = rechte.darfBearbeiten(event);
  const url = `${OEFFENTLICHE_ADRESSE}/veranstaltungen/${event.id}`;

  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(url, { margin: 0, width: 240 }).then((d) => { if (alive) setQr(d); }).catch(() => undefined);
    return () => { alive = false; };
  }, [url]);

  const teamGroesse = (a: AreaRow) => {
    const ids = new Set<string>();
    for (const t of tasks.filter((x) => x.area_id === a.id)) {
      if (t.assignee_id) ids.add(t.assignee_id);
      for (const h of helpers.filter((x) => x.task_id === t.id)) ids.add(h.user_id);
    }
    return ids.size;
  };

  const person = (id: string | null | undefined) => {
    if (!id) return <Badge tone="warn">noch offen</Badge>;
    return <span data-ev-id="ev_66d50a935b" className="font-medium">{profileName(id)}</span>;
  };

  const einteilen = async (areaId: string, userId: string) => {
    try { await updateArea(areaId, { responsible_id: userId || null }); onChanged(); }
    catch (e) { onFehler(e instanceof Error ? e.message : 'Nicht gespeichert.'); }
  };

  return (
    <div data-ev-id="ev_03ca2415b7" className="flex flex-col gap-4">
      <div data-ev-id="ev_8cd9d2dab8" className="grid gap-2 sm:grid-cols-2">
        <div data-ev-id="ev_836f6393d6" className="rounded-lg border border-border p-3">
          <p data-ev-id="ev_5ea3efe1a1" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Gesamtverantwortung</p>
          <p data-ev-id="ev_bb4aefe279" className="mt-1 text-sm">{person(event.responsible_id)}</p>
        </div>
        <div data-ev-id="ev_7d9ec85f2c" className="rounded-lg border border-border p-3">
          <p data-ev-id="ev_6c5260328b" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Vertretung</p>
          <p data-ev-id="ev_8fe9040756" className="mt-1 text-sm">{person(event.deputy_id)}</p>
        </div>
      </div>

      <div data-ev-id="ev_366d249684" className="overflow-x-auto">
        <table data-ev-id="ev_fbf6d7636e" className="w-full text-sm">
          <thead data-ev-id="ev_16def3cec0">
            <tr data-ev-id="ev_b10e724ae4" className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th data-ev-id="ev_024f63eade" className="py-2 pr-2 font-semibold">Bereich</th>
              <th data-ev-id="ev_c12fc981ae" className="py-2 pr-2 font-semibold">Hauptverantwortlich</th>
              <th data-ev-id="ev_e6761f1443" className="py-2 font-semibold">Team</th>
            </tr>
          </thead>
          <tbody data-ev-id="ev_46f440fc08">
            {areas.map((a) => (
              <tr data-ev-id="ev_6881ce704e" key={a.id} className="border-b border-border/60">
                <td data-ev-id="ev_2e549df2bb" className="py-2 pr-2">
                  <span data-ev-id="ev_5edf13cbe1" className="flex items-center gap-2">
                    <BereichSymbol name={a.name} />
                    <span data-ev-id="ev_71be2021ca" className="min-w-0 truncate">{a.name}</span>
                  </span>
                </td>
                <td data-ev-id="ev_ef625d4c8a" className="py-2 pr-2">
                  {darfVerwalten ? (
                    <select data-ev-id="ev_6d2ceb4e05"
                      aria-label={`Hauptverantwortlich für ${a.name}`}
                      className="min-h-11 w-full min-w-0 max-w-full rounded-lg border border-input bg-card px-2 text-sm"
                      value={a.responsible_id ?? ''}
                      onChange={(e) => einteilen(a.id, e.target.value)}
                    >
                      <option data-ev-id="ev_f1c8df703c" value="">noch offen</option>
                      {profiles.filter((p) => p.is_active !== false).map((p) => (
                        <option data-ev-id="ev_c433c748db" key={p.id} value={p.id}>{p.full_name}</option>
                      ))}
                    </select>
                  ) : person(a.responsible_id)}
                </td>
                <td data-ev-id="ev_65923be57b" className="py-2">{teamGroesse(a)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div data-ev-id="ev_9e44a2337e" className="flex flex-wrap gap-2">
        <Btn variant="outline" onClick={() => onDruck('uebersicht', null)}>
          <Printer className="h-4 w-4" /> Drucken / PDF
        </Btn>
        <Btn variant="outline" onClick={() => setAbhakWahl((v) => !v)}>
          <Printer className="h-4 w-4" /> Abhakliste drucken
        </Btn>
      </div>

      {abhakWahl ? (
        <div data-ev-id="ev_0983764300" className="flex flex-col gap-2 rounded-lg border border-border p-3">
          <p data-ev-id="ev_6b22718cdb" className="text-sm font-medium">Abhakliste für …</p>
          <div data-ev-id="ev_c9a461fe71" className="flex flex-wrap gap-2">
            <Btn variant="outline" onClick={() => { setAbhakWahl(false); onDruck('abhakliste', null); }}>
              Alle Bereiche
            </Btn>
            {areas.map((a) => (
              <Btn key={a.id} variant="outline" onClick={() => { setAbhakWahl(false); onDruck('abhakliste', a.id); }}>
                {a.name}
              </Btn>
            ))}
          </div>
        </div>
      ) : null}

      <div data-ev-id="ev_f7042e694a" className="flex items-center gap-3 rounded-lg border border-border p-3">
        {qr ? <img data-ev-id="ev_e11258c449" src={qr} alt="QR-Code zur Übersicht" className="h-24 w-24 shrink-0" /> : <div data-ev-id="ev_a3693e2df5" className="h-24 w-24 shrink-0 rounded bg-muted" />}
        <div data-ev-id="ev_f5ca45d6a3" className="min-w-0 text-xs text-muted-foreground">
          <p data-ev-id="ev_7784fdfa1c" className="font-medium text-foreground">QR-Code zur Übersicht</p>
          <p data-ev-id="ev_574dd8632d" className="break-all text-pretty">{url}</p>
        </div>
      </div>
    </div>
  );
}
