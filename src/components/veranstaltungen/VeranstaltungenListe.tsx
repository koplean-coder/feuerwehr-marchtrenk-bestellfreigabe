import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { CalendarPlus, MapPin, CalendarDays, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/hooks/use-veranstaltung';
import { NeueVeranstaltung } from '@/components/veranstaltungen/NeueVeranstaltung';
import { Badge, Btn, Card, Fehler, Progress, Tabs } from '@/components/veranstaltungen/ui';
import {
  EVENT_STATUS_LABEL, eventStatus, fortschritt, istUeberfaellig, todayVienna,
  type EventRow, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';
import type { ProfileLite } from '@/components/veranstaltungen/utils';

function terminText(ev: EventRow): string {
  const d = new Date(ev.starts_at);
  const fmt = new Intl.DateTimeFormat('de-AT', {
    weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Vienna',
  });
  const t = new Intl.DateTimeFormat('de-AT', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Vienna' });
  return `${fmt.format(d)}, ${t.format(d)}`;
}

export function VeranstaltungenListe({
  rechte, profiles, profileName, onRechteGeaendert,
}: {
  rechte: Rechte; profiles: ProfileLite[]; profileName: (id: string | null | undefined) => string;
  onRechteGeaendert: () => void;
}) {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [fehler, setFehler] = useState<string | null>(null);
  const [tab, setTab] = useState('aktuell');
  const [showNeu, setShowNeu] = useState(false);

  const laden = useCallback(async () => {
    if (!supabase) { setLoading(false); return; }
    try {
      const [ev, tk] = await Promise.all([
        fetchAllRows<EventRow>((f, t) => supabase!.from('events').select('*').order('starts_at', { ascending: false }).range(f, t)),
        fetchAllRows<TaskRow>((f, t) => supabase!.from('event_tasks').select('*').range(f, t)),
      ]);
      setEvents(ev);
      setTasks(tk);
      setFehler(null);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Veranstaltungen konnten nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { laden(); }, [laden]);

  const heute = todayVienna();
  const aktuell = useMemo(() => events.filter((e) => e.status !== 'abgeschlossen'), [events]);
  const abgeschlossen = useMemo(() => events.filter((e) => e.status === 'abgeschlossen'), [events]);
  const liste = tab === 'aktuell' ? aktuell : abgeschlossen;

  if (loading) {
    return (
      <div data-ev-id="ev_65db89adbc" className="flex justify-center py-16">
        <div data-ev-id="ev_b336733c92" className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
      </div>
    );
  }

  return (
    <div data-ev-id="ev_c89104cb76" className="flex flex-col gap-4">
      <div data-ev-id="ev_09942761c9" className="flex flex-wrap items-center justify-between gap-3">
        <h1 data-ev-id="ev_d0d426cf73" className="text-2xl font-semibold text-balance">Veranstaltungen</h1>
        {rechte.istAnleger ? (
          <Btn onClick={() => setShowNeu(true)}>
            <CalendarPlus className="h-4 w-4" /> Neue Veranstaltung
          </Btn>
        ) : null}
      </div>

      <Fehler text={fehler} onClose={() => setFehler(null)} />

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'aktuell', label: 'Aktuell', count: aktuell.length },
          { key: 'abgeschlossen', label: 'Abgeschlossen', count: abgeschlossen.length },
        ]}
      />

      {liste.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 px-4 py-12 text-center">
          <CalendarDays className="h-10 w-10 text-muted-foreground" />
          <p data-ev-id="ev_4176e66bc9" className="text-base font-medium">
            {tab === 'aktuell' ? 'Noch keine Veranstaltung geplant' : 'Noch keine abgeschlossene Veranstaltung'}
          </p>
          <p data-ev-id="ev_53f73b78cb" className="max-w-md text-sm text-muted-foreground text-pretty">
            {tab === 'aktuell'
              ? 'Lege eine Veranstaltung an – mit Vorlage sind Bereiche, Aufgaben und Bedarfe sofort vorbereitet.'
              : 'Abgeschlossene Veranstaltungen bleiben hier zum Nachlesen erhalten.'}
          </p>
          {tab === 'aktuell' && rechte.istAnleger ? (
            <Btn onClick={() => setShowNeu(true)}>
              <CalendarPlus className="h-4 w-4" /> Neue Veranstaltung
            </Btn>
          ) : null}
        </Card>
      ) : (
        <div data-ev-id="ev_4c5eea1b69" className="grid gap-3 sm:grid-cols-2">
          {liste.map((ev) => {
            const evTasks = tasks.filter((t) => t.event_id === ev.id);
            const f = fortschritt(evTasks);
            const ueberfaellig = evTasks.filter((t) => istUeberfaellig(t, heute)).length;
            const st = eventStatus(ev);
            return (
              <button data-ev-id="ev_5166e96102"
                key={ev.id}
                type="button"
                onClick={() => navigate(`/veranstaltungen/${ev.id}`)}
                className="rounded-xl border border-border bg-card p-4 text-left transition hover:border-primary/40 hover:shadow-sm"
              >
                <div data-ev-id="ev_afc5de6df0" className="flex items-start justify-between gap-2">
                  <h2 data-ev-id="ev_769422a0f9" className="text-base font-semibold text-balance">{ev.name}</h2>
                  <Badge tone={st === 'abgeschlossen' ? 'neutral' : st === 'laeuft' ? 'ok' : 'info'}>
                    {EVENT_STATUS_LABEL[st]}
                  </Badge>
                </div>
                <div data-ev-id="ev_b2b7a0dcc1" className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground">
                  <span data-ev-id="ev_528ea2fabd" className="flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4" /> {terminText(ev)}
                  </span>
                  <span data-ev-id="ev_fe48469148" className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" /> {ev.location}
                  </span>
                </div>
                <div data-ev-id="ev_e7e8513573" className="mt-3 flex flex-col gap-1.5">
                  <Progress value={f.prozent} />
                  <div data-ev-id="ev_d08cc11c8d" className="flex items-center justify-between text-xs text-muted-foreground">
                    <span data-ev-id="ev_cb3620b90c">{f.erledigt} von {f.gesamt} Aufgaben erledigt</span>
                    {ueberfaellig > 0 ? (
                      <span data-ev-id="ev_99fef7616d" className="flex items-center gap-1 font-medium text-red-700">
                        <AlertTriangle className="h-3.5 w-3.5" /> {ueberfaellig} überfällig
                      </span>
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {showNeu ? (
        <NeueVeranstaltung
          rechte={rechte}
          profiles={profiles}
          profileName={profileName}
          onClose={() => setShowNeu(false)}
          onFertig={(id) => { setShowNeu(false); navigate(`/veranstaltungen/${id}`); }}
          onGeaendert={() => { laden(); onRechteGeaendert(); }}
        />
      ) : null}
    </div>
  );
}
