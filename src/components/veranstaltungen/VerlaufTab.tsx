import { Card } from '@/components/veranstaltungen/ui';
import {
  AKTION_LABEL, ENTITY_LABEL, formatDatum, formatUhrzeit, type LogRow,
} from '@/components/veranstaltungen/utils';

export function VerlaufTab({
  log, profileName,
}: { log: LogRow[]; profileName: (id: string | null | undefined) => string }) {
  if (log.length === 0) {
    return (
      <Card className="px-4 py-10 text-center text-sm text-muted-foreground">
        Noch keine Einträge im Verlauf.
      </Card>
    );
  }
  return (
    <div data-ev-id="ev_d3c2e58745" className="flex flex-col gap-2">
      {log.map((e) => {
        const details = (e.details ?? {}) as { bezeichnung?: string };
        const wer = e.actor_id ? profileName(e.actor_id) : 'System';
        const was = ENTITY_LABEL[e.entity_type ?? ''] ?? 'Eintrag';
        const aktion = AKTION_LABEL[e.action] ?? e.action;
        const bez = details.bezeichnung ? ` „${details.bezeichnung}“` : '';
        return (
          <Card key={e.id} className="px-3 py-2">
            <p data-ev-id="ev_0c4209aff1" className="text-sm text-pretty">
              <span data-ev-id="ev_cc527fc566" className="font-medium">{wer}</span> hat {was}{bez} {aktion}
              {e.acting_as === 'vertreter' ? <span data-ev-id="ev_e4bb04f62c" className="text-muted-foreground"> (als Vertreter)</span> : null}.
            </p>
            <p data-ev-id="ev_1d5ed93448" className="mt-0.5 text-xs text-muted-foreground">
              {formatDatum(e.created_at)}, {formatUhrzeit(e.created_at)}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
