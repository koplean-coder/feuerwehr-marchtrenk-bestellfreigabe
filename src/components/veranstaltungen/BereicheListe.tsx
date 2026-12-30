import { useState } from 'react';
import { AlertTriangle, Check, HandHelping, Plus, X } from 'lucide-react';
import { Badge, Btn, inputClass } from '@/components/veranstaltungen/ui';
import { BereichSymbol } from '@/components/veranstaltungen/BereichSymbol';
import { deleteAreaMember, insertAreaMember } from '@/hooks/use-veranstaltung';
import {
  fortschritt,
  type AreaMemberRow, type AreaRow, type BereichUebersicht, type EventRow,
  type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

export function BereicheListe({
  areas, tasks, overview, uebersichtFehler, selectedId, onSelect, onAdd, onDropTask, dragTaskId,
  gruppieren, darfAnlegen, event, areaMembers, rechte, profileName, kannMithelfen,
  onChanged, onFehler,
}: {
  areas: AreaRow[]; tasks: TaskRow[]; overview: BereichUebersicht[]; uebersichtFehler?: string | null;
  selectedId: string | null; onSelect: (id: string) => void;
  onAdd: (name: string) => void;
  onDropTask: (areaId: string, taskId: string) => void;
  dragTaskId: string | null;
  gruppieren: boolean;
  darfAnlegen: boolean;
  event: EventRow;
  areaMembers: AreaMemberRow[];
  rechte: Rechte;
  profileName: (id: string | null | undefined) => string;
  kannMithelfen: boolean;
  onChanged: () => void;
  onFehler: (m: string) => void;
}) {
  const [neu, setNeu] = useState('');
  const [ziel, setZiel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const ovVon = (a: AreaRow) => overview.find((o) => o.area_id === a.id);

  const fortschrittText = (a: AreaRow) => {
    const ov = ovVon(a);
    if (ov) {
      if (ov.task_count == null || ov.done_count == null) return '';
      return `${ov.done_count}/${ov.task_count}`;
    }
    if (a.confidential) return '';
    const f = fortschritt(tasks.filter((t) => t.area_id === a.id));
    return `${f.erledigt}/${f.gesamt}`;
  };

  const leitungText = (a: AreaRow) => {
    const ov = ovVon(a);
    const id = ov?.responsible_id ?? a.responsible_id;
    return id ? profileName(id) : '–';
  };

  const hilfeGesucht = (a: AreaRow) => {
    const ov = ovVon(a);
    if (ov) return !!ov.needs_help;
    if (a.confidential) return false;
    return tasks.some((t) => t.area_id === a.id && t.status !== 'erledigt' && !t.assignee_id);
  };

  const meineAnfrage = (a: AreaRow) =>
    areaMembers.find((m) => m.area_id === a.id && m.user_id === rechte.userId);

  const lauf = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try { await fn(); onChanged(); }
    catch (e) { onFehler(e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'); }
    finally { setBusy(false); }
  };

  const anfragen = (a: AreaRow) => {
    if (!rechte.userId) return;
    lauf(() => insertAreaMember({ event_id: event.id, area_id: a.id, user_id: rechte.userId as string }));
  };

  const zurueckziehen = (id: string) => lauf(() => deleteAreaMember(id));

  const erneutAnfragen = (a: AreaRow, id: string) => {
    if (!rechte.userId) return;
    lauf(async () => {
      await deleteAreaMember(id);
      await insertAreaMember({ event_id: event.id, area_id: a.id, user_id: rechte.userId as string });
    });
  };

  const grosserEintrag = (a: AreaRow) => {
    const ov = ovVon(a);
    const f = fortschritt(tasks.filter((t) => t.area_id === a.id));
    const fertig = ov
      ? (ov.task_count ?? 0) > 0 && ov.done_count === ov.task_count
      : f.gesamt > 0 && f.erledigt === f.gesamt;
    const aktiv = selectedId === a.id;
    const istZiel = ziel === a.id && !!dragTaskId;
    const text = fortschrittText(a);
    return (
      <button data-ev-id="ev_990ecddcb8"
        key={a.id}
        type="button"
        onClick={() => onSelect(a.id)}
        onDragOver={(e) => { if (dragTaskId) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setZiel(a.id); } }}
        onDragLeave={() => setZiel((z) => (z === a.id ? null : z))}
        onDrop={(e) => {
          e.preventDefault();
          setZiel(null);
          const id = e.dataTransfer.getData('text/plain');
          onDropTask(a.id, id || dragTaskId || '');
        }}
        className={`flex min-h-11 w-full flex-col gap-1 rounded-lg border p-2 text-left transition md:flex-row md:items-center md:gap-2 md:px-2 md:py-1.5 ${
          istZiel
            ? 'border-primary bg-primary/10'
            : aktiv
              ? 'border-border bg-card md:border-primary md:bg-primary md:text-primary-foreground'
              : 'border-border bg-card hover:bg-muted md:border-transparent'
        }`}
      >
        <span data-ev-id="ev_2da0e6d54e" className="flex min-w-0 items-center gap-2 md:flex-1">
          <span data-ev-id="ev_7184cca2cc" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            aktiv
              ? 'bg-muted text-muted-foreground md:bg-white/20 md:text-primary-foreground'
              : fertig ? 'bg-emerald-100 text-emerald-700' : 'bg-muted text-muted-foreground'
          }`}>
            {fertig && !aktiv ? <Check className="h-4 w-4" /> : <BereichSymbol name={a.name} />}
          </span>
          <span data-ev-id="ev_1c9b76dbfa" className="min-w-0 flex-1 text-sm font-medium text-pretty md:truncate">{a.name}</span>
        </span>
        <span data-ev-id="ev_b69903050a" className={`shrink-0 text-xs ${
          aktiv ? 'text-muted-foreground md:text-primary-foreground/80' : 'text-muted-foreground'
        }`}>
          {text}
        </span>
      </button>
    );
  };

  const kleinerEintrag = (a: AreaRow) => {
    const ov = ovVon(a);
    const vertraulich = a.confidential;
    const zugriff = ov ? ov.full_access : false;
    const text = fortschrittText(a);
    const anfrage = meineAnfrage(a);
    const aktiv = selectedId === a.id;
    const zeigeDetails = !vertraulich || zugriff;
    return (
      <div data-ev-id="ev_bl_klein" key={a.id}
        className={`flex flex-col gap-1 rounded-lg border px-2 py-1.5 ${
          aktiv ? 'border-primary bg-primary/5' : 'border-border bg-muted/40'
        }`}>
        <button data-ev-id="ev_bl_klein_btn" type="button" onClick={() => onSelect(a.id)}
          className="flex min-h-11 w-full items-center gap-2 text-left">
          <span data-ev-id="ev_bl_klein_name" className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{a.name}</span>
          {zeigeDetails && text ? (
            <span data-ev-id="ev_bl_klein_fort" className="shrink-0 text-xs text-muted-foreground">{text}</span>
          ) : null}
        </button>
        <div data-ev-id="ev_bl_klein_meta" className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-0.5 text-xs text-muted-foreground">
          <span data-ev-id="ev_bl_klein_leitung" className="min-w-0 truncate">Leitung: {leitungText(a)}</span>
          {zeigeDetails && hilfeGesucht(a) ? <Badge tone="warn">Hilfe gesucht</Badge> : null}
        </div>
        {!vertraulich && kannMithelfen && event.status !== 'abgeschlossen' ? (
          <div data-ev-id="ev_bl_hilfe" className="flex flex-wrap items-center gap-2">
            {!anfrage ? (
              <Btn size="sm" variant="outline" disabled={busy} onClick={() => anfragen(a)}>
                <HandHelping className="h-3.5 w-3.5" /> Ich helfe mit
              </Btn>
            ) : anfrage.status === 'angefragt' ? (
              <>
                <Badge tone="info">Angefragt</Badge>
                <Btn size="sm" variant="ghost" disabled={busy} onClick={() => zurueckziehen(anfrage.id)}>
                  <X className="h-3.5 w-3.5" /> Zurückziehen
                </Btn>
              </>
            ) : anfrage.status === 'abgelehnt' ? (
              <>
                <Badge tone="danger">Abgelehnt</Badge>
                <Btn size="sm" variant="ghost" disabled={busy} onClick={() => erneutAnfragen(a, anfrage.id)}>
                  Erneut anfragen
                </Btn>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  };

  const meine = gruppieren ? areas.filter((a) => ovVon(a)?.full_access) : areas;
  const weitere = gruppieren ? areas.filter((a) => !ovVon(a)?.full_access) : [];

  return (
    <div data-ev-id="ev_9df64e04a0" className="flex flex-col gap-3">
      {uebersichtFehler ? (
        <p data-ev-id="ev_bl_uebersicht_fehler" role="status"
          className="flex items-start gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1.5 text-xs text-amber-900 text-pretty">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span data-ev-id="ev_bl_uebersicht_fehler_t">
            Bereichsübersicht nicht verfügbar ({uebersichtFehler}). Fortschritt wird aus den Aufgaben berechnet.
          </span>
        </p>
      ) : null}
      {gruppieren ? (
        <>
          {meine.length > 0 ? (
            <div data-ev-id="ev_e24e1b7791" className="flex flex-col gap-1">
              <p data-ev-id="ev_38b2deb0f3" className="px-1 text-sm font-semibold text-foreground">Meine Bereiche</p>
              <div data-ev-id="ev_95db42d938" className="grid grid-cols-2 gap-2 md:flex md:flex-col md:gap-1">
                {meine.map(grosserEintrag)}
              </div>
            </div>
          ) : null}
          {weitere.length > 0 ? (
            <div data-ev-id="ev_7194a3fd82" className="flex flex-col gap-1">
              <p data-ev-id="ev_b5e4e9847f" className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Weitere Bereiche</p>
              <div data-ev-id="ev_bl_weitere" className="flex flex-col gap-1.5">
                {weitere.map(kleinerEintrag)}
              </div>
            </div>
          ) : null}
          {meine.length === 0 && weitere.length === 0 ? (
            <p data-ev-id="ev_bl_leer" className="px-1 py-4 text-sm text-muted-foreground">Keine Bereiche sichtbar.</p>
          ) : null}
        </>
      ) : (
        <div data-ev-id="ev_95db42d938" className="grid grid-cols-2 gap-2 md:flex md:flex-col md:gap-1">
          {meine.map(grosserEintrag)}
        </div>
      )}

      {darfAnlegen ? (
        <div data-ev-id="ev_3d566b5334" className="flex gap-2">
          <input data-ev-id="ev_bc18b6c0cb"
            className={inputClass}
            placeholder="Neuer Bereich …"
            value={neu}
            onChange={(e) => setNeu(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !neu.trim()) return;
              onAdd(neu.trim());
              setNeu('');
            }}
          />
          <Btn variant="outline" aria-label="Bereich anlegen" onClick={() => { if (!neu.trim()) return; onAdd(neu.trim()); setNeu(''); }}>
            <Plus className="h-4 w-4" />
          </Btn>
        </div>
      ) : null}
    </div>
  );
}
