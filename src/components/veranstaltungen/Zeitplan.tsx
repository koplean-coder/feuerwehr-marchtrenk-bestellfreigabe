import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Badge, Card } from '@/components/veranstaltungen/ui';
import { BereichSymbol } from '@/components/veranstaltungen/BereichSymbol';
import {
  formatDatumKurz, gruppiereAufgaben, initialen, istUeberfaellig,
  type AreaRow, type EventRow, type HelperRow, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

export function Zeitplan({
  event, tasks, areas, helpers, rechte, heute, filter, onOpenTask, onStatus, profileName,
}: {
  event: EventRow; tasks: TaskRow[]; areas: AreaRow[]; helpers: HelperRow[]; rechte: Rechte;
  heute: string; filter: 'heute' | 'ohne' | null;
  onOpenTask: (id: string) => void; onStatus: (t: TaskRow, status: string) => void;
  profileName: (id: string | null | undefined) => string;
}) {
  const [nurMeine, setNurMeine] = useState(false);
  const meineId = rechte.userId;

  const sichtbar = tasks.filter((t) => {
    if (nurMeine) {
      const istMein = t.assignee_id === meineId
        || helpers.some((h) => h.task_id === t.id && h.user_id === meineId)
        || areas.some((a) => a.id === t.area_id && a.responsible_id === meineId);
      if (!istMein) return false;
    }
    if (filter === 'heute') return !!t.due_date && t.due_date <= heute && t.status !== 'erledigt';
    if (filter === 'ohne') return !t.assignee_id && t.status !== 'erledigt';
    return true;
  });

  const gruppen = gruppiereAufgaben(sichtbar, heute);
  const erledigt = sichtbar.filter((t) => t.status === 'erledigt');

  return (
    <Card className="flex flex-col gap-3 p-3">
      <div data-ev-id="ev_8d7a3b0c88" className="flex items-center gap-2">
        <div data-ev-id="ev_3d31d66396" className="inline-flex rounded-lg border border-border p-0.5" role="group" aria-label="Auswahl">
          {[{ k: false, l: 'Alle' }, { k: true, l: 'Nur meine' }].map((o) => (
            <button data-ev-id="ev_ba914e206f" key={o.l} type="button" onClick={() => setNurMeine(o.k)}
              aria-pressed={nurMeine === o.k}
              className={`min-h-11 rounded-md px-3 text-sm font-medium ${
                nurMeine === o.k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
              }`}>
              {o.l}
            </button>
          ))}
        </div>
      </div>

      {gruppen.length === 0 ? (
        <p data-ev-id="ev_c63831519a" className="py-6 text-center text-sm text-muted-foreground">Keine Aufgaben sichtbar.</p>
      ) : (
        <div data-ev-id="ev_e09a042542" className="flex flex-col gap-3">
          {gruppen.map((g) => (
            <div data-ev-id="ev_8d91600d21" key={g.key} className="flex flex-col gap-1">
              <p data-ev-id="ev_bfc2744cf9" className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${
                g.tone === 'danger' ? 'text-red-700' : g.tone === 'warn' ? 'text-amber-700' : 'text-muted-foreground'
              }`}>
                {g.label}
                <Badge tone={g.tone === 'danger' ? 'danger' : g.tone === 'warn' ? 'warn' : 'neutral'}>{g.tasks.length}</Badge>
              </p>
              {g.tasks.map((t) => {
                const a = areas.find((x) => x.id === t.area_id);
                const darf = rechte.darfAufgabe(event, t, areas, helpers);
                const ueber = istUeberfaellig(t, heute);
                return (
                  <div data-ev-id="ev_4421a79c3b" key={t.id} className="flex min-h-11 items-center gap-1 rounded-lg hover:bg-muted/60">
                    {darf ? (
                      <button data-ev-id="ev_d7a7522f4e" type="button" aria-label={`„${t.title}“ erledigt`}
                        onClick={() => onStatus(t, 'erledigt')}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center">
                        <span data-ev-id="ev_40aee18a1c" className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-muted-foreground/40" />
                      </button>
                    ) : (
                      <span data-ev-id="ev_581c5740d3" className="inline-flex h-11 w-11 shrink-0 items-center justify-center">
                        <span data-ev-id="ev_5c0a43abaf" className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
                      </span>
                    )}
                    <button data-ev-id="ev_3ab936d960" type="button" onClick={() => onOpenTask(t.id)}
                      className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 text-left">
                      <span data-ev-id="ev_019ef27bce" className="flex min-w-0 flex-1 flex-col">
                        <span data-ev-id="ev_abac299e48" className="truncate text-sm">{t.title}</span>
                        <span data-ev-id="ev_5c770e6817" className="flex items-center gap-1 text-xs text-muted-foreground">
                          <BereichSymbol name={a?.name ?? 'Ohne Bereich'} className="h-3 w-3" />
                          <span data-ev-id="ev_14e2bbbc13" className="truncate">{a?.name ?? 'Ohne Bereich'}</span>
                        </span>
                      </span>
                      {t.due_date ? (
                        <span data-ev-id="ev_a5203b2f4d" className={`shrink-0 text-xs ${ueber ? 'font-medium text-red-700' : 'text-muted-foreground'}`}>
                          {ueber ? <AlertTriangle className="mr-0.5 inline h-3 w-3" aria-hidden="true" /> : null}
                          {formatDatumKurz(t.due_date)}
                        </span>
                      ) : null}
                      {t.assignee_id ? (
                        <span data-ev-id="ev_8ec205293f" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                          {initialen(profileName(t.assignee_id))}
                        </span>
                      ) : null}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {erledigt.length > 0 ? (
        <p data-ev-id="ev_63d1ea1750" className="text-xs text-muted-foreground">{erledigt.length} erledigt</p>
      ) : null}
    </Card>
  );
}
