import { useMemo } from 'react';
import { Bell } from 'lucide-react';
import { Badge, Card } from '@/components/veranstaltungen/ui';
import {
  addDaysStr, formatDatumKurz, todayVienna,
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

  const eintraege = useMemo(() => {
    if (event.status === 'abgeschlossen') return [] as Eintrag[];
    const out: Eintrag[] = [];
    for (const t of tasks) {
      if (t.status === 'erledigt' || !t.due_date) continue;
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
        out.push({ datum: d.datum, empfaenger: profileName(empfaengerId), text: `${t.title} – ${d.text}`, ueberfaellig: d.ueberfaellig });
        if (d.ueberfaellig && event.responsible_id !== empfaengerId) {
          out.push({
            datum: d.datum, empfaenger: profileName(event.responsible_id),
            text: `${t.title} – ${d.text} (an Verantwortlichen)`, ueberfaellig: true,
          });
        }
      }
    }
    return out.sort((a, b) => a.datum.localeCompare(b.datum));
  }, [event, tasks, areas, profileName]);

  return (
    <div data-ev-id="ev_9f21c343fb" className="flex flex-col gap-3">
      <Card className="border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 text-pretty">
        <span data-ev-id="ev_2e0b37cd3b" className="flex items-center gap-2 font-medium"><Bell className="h-4 w-4" /> Erinnerungen (Test, wird nicht versendet)</span>
        <p data-ev-id="ev_cbf1d83b46" className="mt-1 text-xs">
          Nur berechnet – es wird nichts gespeichert und nichts versendet.
        </p>
      </Card>
      {eintraege.length === 0 ? (
        <Card className="px-4 py-8 text-center text-sm text-muted-foreground">
          Keine offenen Aufgaben mit Termin.
        </Card>
      ) : (
        <div data-ev-id="ev_3081aff294" className="flex flex-col gap-1">
          {eintraege.map((e, i) => (
            <div data-ev-id="ev_25a74c024f" key={`${e.datum}-${i}`} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm">
              <span data-ev-id="ev_d5177475b9" className={`w-14 shrink-0 text-xs ${e.datum < heute ? 'text-red-700' : 'text-muted-foreground'}`}>
                {formatDatumKurz(e.datum)}
              </span>
              <span data-ev-id="ev_d9f97489bc" className="flex-1 text-pretty">{e.text}</span>
              <Badge tone={e.ueberfaellig ? 'danger' : 'neutral'}>{e.empfaenger}</Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
