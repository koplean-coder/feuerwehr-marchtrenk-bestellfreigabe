import { useState } from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronRight, X } from 'lucide-react';
import { Badge, Btn, Card, TextBtn } from '@/components/veranstaltungen/ui';
import {
  TASK_STATUS_LABEL, formatDatumKurz, istUeberfaellig, todayVienna,
  type AreaRow, type EventRow, type HelperRow, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

export function MeineAufgabenTab({
  event, tasks, areas, helpers, rechte, onOpenTask, onStatus,
}: {
  event: EventRow; tasks: TaskRow[]; areas: AreaRow[]; helpers: HelperRow[]; rechte: Rechte;
  onOpenTask: (id: string) => void; onStatus: (t: TaskRow, status: string) => void;
}) {
  const [erledigtOffen, setErledigtOffen] = useState(false);
  const heute = todayVienna();
  const meineId = rechte.userId;

  const meine = tasks.filter((t) => t.assignee_id === meineId
    || helpers.some((h) => h.task_id === t.id && h.user_id === meineId));

  const rang = (t: TaskRow) => {
    if (t.status === 'erledigt') return 3;
    if (t.due_date && t.due_date <= heute) return 0;
    if (t.due_date) return 1;
    return 2;
  };
  const sortiert = [...meine].sort((a, b) => {
    const ra = rang(a);
    const rb = rang(b);
    if (ra !== rb) return ra - rb;
    return (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999');
  });
  const offene = sortiert.filter((t) => t.status !== 'erledigt');
  const erledigte = sortiert.filter((t) => t.status === 'erledigt');

  if (meine.length === 0) {
    return (
      <Card className="px-4 py-10 text-center text-sm text-muted-foreground">
        Dir sind in dieser Veranstaltung noch keine Aufgaben zugewiesen.
      </Card>
    );
  }

  const knoepfe = (t: TaskRow) => {
    if (t.status === 'erledigt') {
      return (
        <Btn variant="outline" size="sm" className="w-full whitespace-nowrap" onClick={() => onStatus(t, 'offen')}>
          Doch nicht erledigt
        </Btn>
      );
    }
    if (t.status === 'uebernommen') {
      return (
        <div data-ev-id="ev_bdfb721df0" className="flex items-center gap-2">
          <Btn variant="success" size="sm" className="flex-1 whitespace-nowrap" onClick={() => onStatus(t, 'erledigt')}>
            <Check className="h-4 w-4" /> Erledigt
          </Btn>
          <TextBtn onClick={() => onStatus(t, 'offen')}>Doch nicht</TextBtn>
        </div>
      );
    }
    return (
      <div data-ev-id="ev_12a9af571e" className="flex flex-wrap gap-2">
        <Btn variant="outline" size="sm" className="flex-1 whitespace-nowrap" onClick={() => onStatus(t, 'uebernommen')}>
          Übernehme ich
        </Btn>
        {t.status === 'offen' ? (
          <Btn variant="outline" size="sm" className="flex-1 whitespace-nowrap" onClick={() => onStatus(t, 'abgelehnt')}>
            <X className="h-4 w-4" /> Kann nicht
          </Btn>
        ) : null}
        <Btn variant="success" size="sm" className="flex-1 whitespace-nowrap" onClick={() => onStatus(t, 'erledigt')}>
          <Check className="h-4 w-4" /> Erledigt
        </Btn>
      </div>
    );
  };

  const karte = (t: TaskRow) => {
    const bereich = areas.find((a) => a.id === t.area_id);
    const ueberfaellig = istUeberfaellig(t, heute);
    const alsHelfer = t.assignee_id !== meineId;
    const darf = rechte.darfAufgabe(event, t, areas, helpers);
    return (
      <Card key={t.id} className="flex flex-col gap-2 p-3">
        <button data-ev-id="ev_39e5eb7722" type="button" onClick={() => onOpenTask(t.id)} className="flex items-start gap-2 text-left">
          <span data-ev-id="ev_6f88bcc23f" className="min-w-0 flex-1">
            <span data-ev-id="ev_e8070234a3" className="block text-sm font-medium text-pretty">{t.title}</span>
            <span data-ev-id="ev_f0f108784b" className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              {bereich ? <span data-ev-id="ev_cdcd5370fd">{bereich.name}</span> : null}
              {alsHelfer ? <span data-ev-id="ev_773ca6622c">als Helfer</span> : null}
              {t.due_date ? (
                <span data-ev-id="ev_a8ef5ecd36" className={ueberfaellig ? 'font-medium text-red-700' : ''}>
                  {ueberfaellig ? <AlertTriangle className="mr-0.5 inline h-3 w-3" /> : null}
                  {formatDatumKurz(t.due_date)}
                  {t.due_date_clamped ? ' · auf heute gesetzt' : ''}
                </span>
              ) : null}
            </span>
          </span>
          <Badge tone={t.status === 'abgelehnt' ? 'danger' : t.status === 'uebernommen' ? 'info' : 'neutral'}>
            {TASK_STATUS_LABEL[t.status] ?? t.status}
          </Badge>
        </button>
        {darf ? knoepfe(t) : null}
      </Card>
    );
  };

  return (
    <div data-ev-id="ev_38c5b56eed" className="flex flex-col gap-2">
      {offene.length === 0 ? (
        <Card className="px-4 py-8 text-center text-sm text-muted-foreground">
          Alle deine Aufgaben sind erledigt.
        </Card>
      ) : offene.map(karte)}

      {erledigte.length > 0 ? (
        <div data-ev-id="ev_cc0ebba381" className="mt-2 flex flex-col gap-2">
          <button data-ev-id="ev_d8a00b28d5" type="button" onClick={() => setErledigtOffen((v) => !v)}
            className="flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground">
            {erledigtOffen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            Erledigt ({erledigte.length})
          </button>
          {erledigtOffen ? erledigte.map((t) => (
            <button data-ev-id="ev_162ab32b64" key={t.id} type="button" onClick={() => onOpenTask(t.id)}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-left">
              <Check className="h-4 w-4 shrink-0 text-emerald-600" />
              <span data-ev-id="ev_b6b9a85434" className="flex-1 text-sm text-muted-foreground line-through text-pretty">{t.title}</span>
            </button>
          )) : null}
        </div>
      ) : null}
    </div>
  );
}
