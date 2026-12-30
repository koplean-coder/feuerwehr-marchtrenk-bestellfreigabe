import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Card } from '@/components/veranstaltungen/ui';
import {
  AKTION_LABEL, BEDARF_STATUS_LABEL, ENTITY_LABEL, TASK_STATUS_LABEL,
  formatDatum, formatUhrzeit, type AreaRow, type LogRow,
} from '@/components/veranstaltungen/utils';

const PLURAL: Record<string, string> = {
  events: 'Veranstaltungen', event_members: 'Personen', event_areas: 'Bereiche',
  event_tasks: 'Aufgaben', event_need_items: 'Bedarfe', event_photos: 'Fotos',
};

interface Gruppe {
  key: string;
  actorId: string | null;
  minute: string;
  action: string;
  entityType: string;
  actingAs: string | null;
  areaName: string | null;
  created: string;
  items: { id: string; bezeichnung: string; status: string | null }[];
}

function statusWort(entityType: string, status: string | null): string {
  if (!status) return '';
  if (entityType === 'event_tasks') return TASK_STATUS_LABEL[status] ?? status;
  if (entityType === 'event_need_items') return BEDARF_STATUS_LABEL[status] ?? status;
  return status;
}

export function VerlaufTab({
  log, profileName, areas = [],
}: { log: LogRow[]; profileName: (id: string | null | undefined) => string; areas?: AreaRow[] }) {
  const [offen, setOffen] = useState<Record<string, boolean>>({});

  if (log.length === 0) {
    return (
      <Card className="px-4 py-10 text-center text-sm text-muted-foreground">
        Noch keine Einträge im Verlauf.
      </Card>
    );
  }

  const gruppen: Gruppe[] = [];
  for (const e of log) {
    const details = (e.details ?? {}) as { bezeichnung?: string; status?: string };
    const minute = `${formatDatum(e.created_at)} ${formatUhrzeit(e.created_at)}`;
    const areaName = e.area_name ?? (e.area_id ? areas.find((a) => a.id === e.area_id)?.name ?? null : null);
    const key = `${e.actor_id ?? 'system'}|${minute}|${e.action}|${e.entity_type ?? ''}|${areaName ?? ''}`;
    const letzte = gruppen[gruppen.length - 1];
    const item = { id: e.id, bezeichnung: details.bezeichnung ?? '', status: details.status ?? null };
    if (letzte && letzte.key === key) {
      letzte.items.push(item);
    } else {
      gruppen.push({
        key, actorId: e.actor_id, minute, action: e.action, entityType: e.entity_type ?? '',
        actingAs: e.acting_as, areaName, created: e.created_at, items: [item],
      });
    }
  }

  return (
    <div data-ev-id="ev_0d117fb25f" className="flex flex-col gap-2">
      {gruppen.map((g) => {
        const wer = g.actorId ? profileName(g.actorId) : 'System';
        const was = ENTITY_LABEL[g.entityType] ?? 'Eintrag';
        const mehrfach = g.items.length > 1;
        const erste = g.items[0];
        const istOffen = !!offen[g.key];
        let satz: string;
        if (g.action === 'angelegt' && mehrfach) {
          satz = `hat ${g.items.length} ${PLURAL[g.entityType] ?? was} angelegt`;
        } else if (g.action === 'status_geaendert') {
          const wort = statusWort(g.entityType, erste.status);
          satz = erste.status === 'erledigt'
            ? `hat „${erste.bezeichnung}“ erledigt`
            : `hat „${erste.bezeichnung}“ auf „${wort}“ gesetzt`;
        } else if (g.action === 'angelegt') {
          satz = `hat ${was} „${erste.bezeichnung}“ angelegt`;
        } else {
          const aktion = AKTION_LABEL[g.action] ?? g.action;
          const bez = erste.bezeichnung ? ` „${erste.bezeichnung}“` : '';
          satz = `hat ${was}${bez} ${aktion}`;
        }
        return (
          <Card key={g.key} className="px-3 py-2">
            <p data-ev-id="ev_49ac0e1f16" className="text-sm text-pretty">
              <span data-ev-id="ev_1fb162b09b" className="font-medium">{wer}</span> {satz}
              {g.actingAs === 'vertreter' ? <span data-ev-id="ev_aeee27cdf9" className="text-muted-foreground"> (als Vertreter)</span> : null}.
              {g.areaName ? <span data-ev-id="ev_verlauf_bereich" className="text-muted-foreground"> · Bereich: {g.areaName}</span> : null}
            </p>
            <p data-ev-id="ev_8fccb671c1" className="mt-0.5 text-xs text-muted-foreground">{g.minute}</p>
            {mehrfach ? (
              <>
                <button data-ev-id="ev_df53733c6d" type="button" onClick={() => setOffen((s) => ({ ...s, [g.key]: !istOffen }))}
                  className="mt-1 inline-flex min-h-11 items-center gap-1 text-xs font-medium text-primary">
                  {istOffen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                  {istOffen ? 'Ausblenden' : `Alle ${g.items.length} anzeigen`}
                </button>
                {istOffen ? (
                  <ul data-ev-id="ev_9f8d798a8f" className="mt-1 list-disc pl-5 text-xs text-muted-foreground">
                    {g.items.map((it) => <li data-ev-id="ev_33bcd1e483" key={it.id}>{it.bezeichnung || '–'}</li>)}
                  </ul>
                ) : null}
              </>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}
