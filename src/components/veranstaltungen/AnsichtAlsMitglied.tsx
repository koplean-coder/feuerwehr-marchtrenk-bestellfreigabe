import { Eye, Lock } from 'lucide-react';
import { Badge, Card } from '@/components/veranstaltungen/ui';
import { BereichSymbol } from '@/components/veranstaltungen/BereichSymbol';
import type { AreaRow, BereichUebersicht, EventRow, TaskRow } from '@/components/veranstaltungen/utils';

export function AnsichtAlsMitglied({
  event, areas, tasks, overview, profileName, name,
}: {
  event: EventRow;
  areas: AreaRow[];
  tasks: TaskRow[];
  overview: BereichUebersicht[];
  profileName: (id: string | null | undefined) => string;
  name: string;
}) {
  const ovVon = (a: AreaRow) => overview.find((o) => o.area_id === a.id);
  const meine = areas.filter((a) => ovVon(a)?.full_access);
  const weitere = areas.filter((a) => !ovVon(a)?.full_access);
  const verborgen = weitere.filter((a) => a.confidential).length;

  return (
    <div data-ev-id="ev_ansicht_mitglied" className="flex flex-col gap-3">
      <div data-ev-id="ev_am_kopf" className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-2">
        <Eye className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <p data-ev-id="ev_am_hinweis" className="text-xs text-muted-foreground text-pretty">
          So sieht <span data-ev-id="ev_am_name" className="font-medium text-foreground">{name}</span> die Veranstaltung
          „{event.name}“ als freigegebenes Mitglied. Nur lesend, ohne Aktionen.
        </p>
      </div>

      <Card className="flex flex-col gap-2 p-3">
        <p data-ev-id="ev_am_meine_t" className="text-sm font-semibold">Meine Bereiche ({meine.length})</p>
        {meine.length === 0 ? (
          <p data-ev-id="ev_am_meine_leer" className="text-sm text-muted-foreground">Keine Bereiche zugeordnet.</p>
        ) : meine.map((a) => {
          const ov = ovVon(a);
          const text = ov && ov.task_count != null ? `${ov.done_count ?? 0}/${ov.task_count}` : '';
          const leitung = ov?.responsible_id ?? a.responsible_id;
          return (
            <div data-ev-id="ev_am_meine_row" key={a.id} className="flex items-center gap-2 rounded-lg border border-border px-2 py-1.5">
              <span data-ev-id="ev_am_meine_icon" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <BereichSymbol name={a.name} />
              </span>
              <div data-ev-id="ev_am_meine_txt" className="min-w-0 flex-1">
                <p data-ev-id="ev_am_meine_name" className="truncate text-sm font-medium">{a.name}</p>
                <p data-ev-id="ev_am_meine_meta" className="truncate text-xs text-muted-foreground">
                  Leitung: {leitung ? profileName(leitung) : '–'}
                </p>
              </div>
              {ov?.needs_help ? <Badge tone="warn">Hilfe gesucht</Badge> : null}
              {text ? <span data-ev-id="ev_am_meine_fort" className="shrink-0 text-xs text-muted-foreground">{text}</span> : null}
            </div>
          );
        })}
      </Card>

      <Card className="flex flex-col gap-2 p-3">
        <p data-ev-id="ev_am_weitere_t" className="text-sm font-semibold">Weitere Bereiche ({weitere.length})</p>
        {weitere.length === 0 ? (
          <p data-ev-id="ev_am_weitere_leer" className="text-sm text-muted-foreground">Keine weiteren Bereiche.</p>
        ) : weitere.map((a) => {
          const ov = ovVon(a);
          const zugriff = !!ov?.full_access;
          const text = zugriff && ov && ov.task_count != null ? `${ov.done_count ?? 0}/${ov.task_count}` : '';
          const leitung = ov?.responsible_id ?? a.responsible_id;
          return (
            <div data-ev-id="ev_am_weitere_row" key={a.id} className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-2 py-1.5">
              <div data-ev-id="ev_am_weitere_txt" className="min-w-0 flex-1">
                <p data-ev-id="ev_am_weitere_name" className="truncate text-sm text-muted-foreground">{a.name}</p>
                <p data-ev-id="ev_am_weitere_meta" className="truncate text-xs text-muted-foreground">
                  Leitung: {leitung ? profileName(leitung) : '–'}
                </p>
              </div>
              {a.confidential && !zugriff ? (
                <span data-ev-id="ev_am_lock" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Lock className="h-3.5 w-3.5" /> Vertraulich
                </span>
              ) : (
                <>
                  {ov?.needs_help ? <Badge tone="warn">Hilfe gesucht</Badge> : null}
                  {text ? <span data-ev-id="ev_am_weitere_fort" className="shrink-0 text-xs text-muted-foreground">{text}</span> : null}
                </>
              )}
            </div>
          );
        })}
        {verborgen > 0 ? (
          <p data-ev-id="ev_am_verborgen" className="text-xs text-muted-foreground text-pretty">
            {verborgen} vertrauliche {verborgen === 1 ? 'Bereich ist' : 'Bereiche sind'} ohne Zugriff: nur Name und Leitung sichtbar.
          </p>
        ) : null}
      </Card>

      <p data-ev-id="ev_am_aufgaben" className="px-1 text-xs text-muted-foreground">
        Aufgaben insgesamt: {tasks.length}
      </p>
    </div>
  );
}
