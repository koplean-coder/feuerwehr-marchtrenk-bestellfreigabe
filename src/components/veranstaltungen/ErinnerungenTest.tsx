import { useMemo } from 'react';
import { Bell } from 'lucide-react';
import { Badge, Card } from '@/components/veranstaltungen/ui';
import {
  addDaysStr, formatDatum, isoToViennaDate, todayVienna,
  type AreaRow, type EventRow, type TaskRow,
} from '@/components/veranstaltungen/utils';

interface Eintrag { datum: string; empfaenger: string; text: string; ueberfaellig: boolean }

export function ErinnerungenTest({
  event, tasks, areas, profileName,
}: {
  event: EventRow; tasks: TaskRow[]; areas: AreaRow[];
  profileName: (id: string | null | undefined) => string;
}) {
  const heute = todayVienna();

  const tage = useMemo(() => {
    if (event.status === 'abgeschlossen') return [] as { datum: string; eintraege: Eintrag[] }[];
    const out: Eintrag[] = [];
    for (const t of tasks) {
      if (t.status === 'erledigt' || !t.due_date) continue;
      const angelegt = isoToViennaDate(t.created_at);
      const bereich = areas.find((a) => a.id === t.area_id);
      const empfaengerId = t.assignee_id ?? bereich?.responsible_id ?? event.responsible_id;
      const daten: { datum: string; text: string; ueberfaellig: boolean }[] = [
        { datum: addDaysStr(t.due_date, -7), text: '7 Tage vorher', ueberfaellig: false },
        { datum: addDaysStr(t.due_date, -1), text: '1 Tag vorher', ueberfaellig: false },
        { datum: t.due_date, text: 'am Tag', ueberfaellig: false },
      ];
      for (let d = 3; d <= 30; d += 3) {
        daten.push({ datum: addDaysStr(t.due_date, d), text: `${d} Tage überfällig`, ueberfaellig: true });
      }
      for (const d of daten) {
        if (angelegt && d.datum < angelegt) continue;
        out.push({ datum: d.datum, empfaenger: profileName(empfaengerId), text: `${t.title} – ${d.text}`, ueberfaellig: d.ueberfaellig });
        if (d.ueberfaellig && event.responsible_id !== empfaengerId) {
          out.push({
            datum: d.datum, empfaenger: profileName(event.responsible_id),
            text: `${t.title} – ${d.text} (an Verantwortlichen)`, ueberfaellig: true,
          });
        }
      }
    }
    out.sort((a, b) => a.datum.localeCompare(b.datum) || a.text.localeCompare(b.text));
    const gruppen: { datum: string; eintraege: Eintrag[] }[] = [];
    for (const e of out) {
      const letzte = gruppen[gruppen.length - 1];
      if (letzte && letzte.datum === e.datum) letzte.eintraege.push(e);
      else gruppen.push({ datum: e.datum, eintraege: [e] });
    }
    return gruppen;
  }, [event, tasks, areas, profileName]);

  return (
    <div data-ev-id="ev_2316297d2b" className="flex flex-col gap-3">
      <Card className="border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 text-pretty">
        <span data-ev-id="ev_fbce043030" className="flex items-center gap-2 font-medium"><Bell className="h-4 w-4" /> Erinnerungen (Test, wird nicht versendet)</span>
        <p data-ev-id="ev_889a402246" className="mt-1 text-xs">
          Nur berechnet – es wird nichts gespeichert und nichts versendet.
        </p>
      </Card>
      {tage.length === 0 ? (
        <Card className="px-4 py-8 text-center text-sm text-muted-foreground">
          Keine offenen Aufgaben mit Termin.
        </Card>
      ) : (
        <div data-ev-id="ev_44099019c3" className="flex flex-col gap-4">
          {tage.map((tag) => (
            <div data-ev-id="ev_b64f394224" key={tag.datum} className="flex flex-col gap-1">
              <p data-ev-id="ev_6bc7dfa878" className={`text-xs font-semibold ${tag.datum < heute ? 'text-red-700' : 'text-muted-foreground'}`}>
                {formatDatum(tag.datum)}
                {tag.datum === heute ? ' · heute' : ''}
              </p>
              {tag.eintraege.map((e, i) => (
                <div data-ev-id="ev_9cadac4cdc" key={`${tag.datum}-${i}`} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm">
                  <span data-ev-id="ev_0fc7026e7b" className="flex-1 text-pretty">{e.text}</span>
                  <Badge tone={e.ueberfaellig ? 'danger' : 'neutral'}>{e.empfaenger}</Badge>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
