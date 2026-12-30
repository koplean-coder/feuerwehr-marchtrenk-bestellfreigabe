import { useState } from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronRight, X } from 'lucide-react';
import { Badge, Btn, Card } from '@/components/veranstaltungen/ui';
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

  const karte = (t: TaskRow) => {
    const bereich = areas.find((a) => a.id === t.area_id);
    const ueberfaellig = istUeberfaellig(t, heute);
    const alsHelfer = t.assignee_id !== meineId;
    const darf = rechte.darfAufgabe(event, t, areas, helpers);
    return (
      <Card key={t.id} className="flex flex-col gap-2 p-3">
        <button data-ev-id="ev_33c0bb22fb" type="button" onClick={() => onOpenTask(t.id)} className="flex items-start gap-2 text-left">
          <span data-ev-id="ev_46854c2c0f" className="min-w-0 flex-1">
            <span data-ev-id="ev_fffa037054" className="block text-sm font-medium text-pretty">{t.title}</span>
            <span data-ev-id="ev_acc045abfb" className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              {bereich ? <span data-ev-id="ev_545be35e0c">{bereich.name}</span> : null}
              {alsHelfer ? <span data-ev-id="ev_fd87733c0e">als Helfer</span> : null}
              {t.due_date ? (
                <span data-ev-id="ev_86a3e8c301" className={ueberfaellig ? 'font-medium text-red-700' : ''}>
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
        {darf ? (
          <div data-ev-id="ev_188f58c963" className="flex flex-wrap gap-2">
            <Btn variant={t.status === 'uebernommen' ? 'primary' : 'outline'} className="flex-1"
              onClick={() => onStatus(t, 'uebernommen')}>
              <Check className="h-4 w-4" /> Übernehme ich
            </Btn>
            {t.status === 'offen' ? (
              <Btn variant="outline" className="flex-1" onClick={() => onStatus(t, 'abgelehnt')}>
                <X className="h-4 w-4" /> Kann nicht
              </Btn>
            ) : null}
            <Btn variant="success" className="flex-1" onClick={() => onStatus(t, 'erledigt')}>
              <Check className="h-4 w-4" /> Erledigt
            </Btn>
          </div>
        ) : null}
      </Card>
    );
  };

  return (
    <div data-ev-id="ev_ff4d5bfa67" className="flex flex-col gap-2">
      {offene.length === 0 ? (
        <Card className="px-4 py-8 text-center text-sm text-muted-foreground">
          Alle deine Aufgaben sind erledigt.
        </Card>
      ) : offene.map(karte)}

      {erledigte.length > 0 ? (
        <div data-ev-id="ev_f12cc27999" className="mt-2 flex flex-col gap-2">
          <button data-ev-id="ev_e08d98da12" type="button" onClick={() => setErledigtOffen((v) => !v)}
            className="flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground">
            {erledigtOffen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            Erledigt ({erledigte.length})
          </button>
          {erledigtOffen ? erledigte.map((t) => (
            <button data-ev-id="ev_9c2469bc69" key={t.id} type="button" onClick={() => onOpenTask(t.id)}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-left">
              <Check className="h-4 w-4 shrink-0 text-emerald-600" />
              <span data-ev-id="ev_42c3f3acf1" className="flex-1 text-sm text-muted-foreground line-through text-pretty">{t.title}</span>
            </button>
          )) : null}
        </div>
      ) : null}
    </div>
  );
}
