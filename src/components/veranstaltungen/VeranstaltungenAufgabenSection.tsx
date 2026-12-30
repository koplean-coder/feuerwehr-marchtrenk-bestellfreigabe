import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { CalendarDays } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/hooks/use-veranstaltung';
import { useVeranstaltungenSichtbar } from '@/hooks/use-veranstaltungen';
import { useSimulation } from '@/contexts/SimulationContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatDatumKurz, istUeberfaellig, todayVienna, type TaskRow } from '@/components/veranstaltungen/utils';

interface Zeile { task: TaskRow; eventName: string }

export function VeranstaltungenAufgabenSection() {
  const sichtbar = useVeranstaltungenSichtbar();
  const { effectiveUserId } = useSimulation();
  const { profile } = useAuth();
  const userId = effectiveUserId ?? profile?.id ?? null;
  const [zeilen, setZeilen] = useState<Zeile[]>([]);

  useEffect(() => {
    if (!sichtbar || !supabase || !userId) return;
    let alive = true;
    (async () => {
      try {
        const [tasks, events] = await Promise.all([
          fetchAllRows<TaskRow>((f, t) => supabase!.from('event_tasks').select('*').eq('assignee_id', userId).range(f, t)),
          fetchAllRows<{ id: string; name: string }>((f, t) => supabase!.from('events').select('id, name').range(f, t)),
        ]);
        if (!alive) return;
        const namen = new Map(events.map((e) => [e.id, e.name]));
        setZeilen(tasks
          .filter((t) => t.status !== 'erledigt')
          .map((t) => ({ task: t, eventName: namen.get(t.event_id) ?? 'Veranstaltung' })));
      } catch {
        if (alive) setZeilen([]);
      }
    })();
    return () => { alive = false; };
  }, [sichtbar, userId]);

  if (!sichtbar || zeilen.length === 0) return null;
  const heute = todayVienna();

  return (
    <div data-ev-id="ev_b58e03d69f" className="mb-7 rounded-xl border border-border bg-card p-3 sm:mb-9">
      <p data-ev-id="ev_e352789d90" className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <CalendarDays className="h-4 w-4" /> Aus Veranstaltungen
      </p>
      <div data-ev-id="ev_f1a9d807e9" className="flex flex-col gap-1">
        {zeilen.map(({ task, eventName }) => (
          <Link data-ev-id="ev_7b6e003574" key={task.id} to={`/veranstaltungen/${task.event_id}`}
            className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm hover:bg-muted">
            <span data-ev-id="ev_14f17b4baa" className="flex-1 text-pretty">{task.title}</span>
            <span data-ev-id="ev_3bad699f70" className="text-xs text-muted-foreground">{eventName}</span>
            {task.due_date ? (
              <span data-ev-id="ev_d2500cc517" className={`text-xs ${istUeberfaellig(task, heute) ? 'font-medium text-red-700' : 'text-muted-foreground'}`}>
                {formatDatumKurz(task.due_date)}
              </span>
            ) : null}
          </Link>
        ))}
      </div>
    </div>
  );
}
