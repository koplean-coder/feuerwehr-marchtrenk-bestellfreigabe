import { AlertTriangle } from 'lucide-react';
import { Badge, Card } from '@/components/veranstaltungen/ui';
import {
  TASK_STATUS_LABEL, formatDatumKurz, istUeberfaellig, todayVienna,
  type AreaRow, type HelperRow, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

export function MeineAufgabenTab({
  tasks, areas, helpers, rechte, onOpenTask,
}: {
  tasks: TaskRow[]; areas: AreaRow[]; helpers: HelperRow[]; rechte: Rechte;
  onOpenTask: (t: TaskRow) => void;
}) {
  const heute = todayVienna();
  const meine = tasks.filter((t) => t.assignee_id === rechte.userId);
  const alsHelfer = tasks.filter((t) => t.assignee_id !== rechte.userId
    && helpers.some((h) => h.task_id === t.id && h.user_id === rechte.userId));

  const liste = (items: TaskRow[], titel: string) => {
    if (items.length === 0) return null;
    const sortiert = [...items].sort((a, b) => {
      const ae = a.status === 'erledigt' ? 1 : 0;
      const be = b.status === 'erledigt' ? 1 : 0;
      if (ae !== be) return ae - be;
      return (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999');
    });
    return (
      <div data-ev-id="ev_a91478b057" className="flex flex-col gap-2">
        <p data-ev-id="ev_d8eadd092a" className="text-sm font-semibold">{titel}</p>
        {sortiert.map((t) => {
          const bereich = areas.find((a) => a.id === t.area_id);
          const ueberfaellig = istUeberfaellig(t, heute);
          return (
            <button data-ev-id="ev_f6ccfa0855" key={t.id} type="button" onClick={() => onOpenTask(t)}
              className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-3 py-2 text-left hover:border-primary/40">
              <span data-ev-id="ev_b6ecdac2bc" className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                t.status === 'erledigt' ? 'bg-emerald-500' : t.status === 'abgelehnt' ? 'bg-red-500' : 'bg-muted-foreground/40'
              }`} />
              <span data-ev-id="ev_4df468128e" className="flex-1 text-sm text-pretty">
                <span data-ev-id="ev_a6f0bb12ce" className={t.status === 'erledigt' ? 'line-through text-muted-foreground' : ''}>{t.title}</span>
                {bereich ? <span data-ev-id="ev_5d23dd779a" className="block text-xs text-muted-foreground">{bereich.name}</span> : null}
              </span>
              {t.due_date ? (
                <span data-ev-id="ev_d39a1c2b8d" className={`text-xs ${ueberfaellig ? 'font-medium text-red-700' : 'text-muted-foreground'}`}>
                  {ueberfaellig ? <AlertTriangle className="mr-0.5 inline h-3 w-3" /> : null}
                  {formatDatumKurz(t.due_date)}
                </span>
              ) : null}
              <Badge tone={t.status === 'erledigt' ? 'ok' : t.status === 'abgelehnt' ? 'danger' : 'neutral'}>
                {TASK_STATUS_LABEL[t.status] ?? t.status}
              </Badge>
            </button>
          );
        })}
      </div>
    );
  };

  if (meine.length === 0 && alsHelfer.length === 0) {
    return (
      <Card className="px-4 py-10 text-center text-sm text-muted-foreground">
        Dir sind in dieser Veranstaltung noch keine Aufgaben zugewiesen.
      </Card>
    );
  }

  return (
    <div data-ev-id="ev_8383a4efce" className="flex flex-col gap-4">
      {liste(meine, 'Mir zugewiesen')}
      {liste(alsHelfer, 'Als Helfer')}
    </div>
  );
}
