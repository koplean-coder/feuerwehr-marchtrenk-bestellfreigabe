import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { CalendarPlus, MapPin, CalendarDays, AlertTriangle, Settings } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/hooks/use-veranstaltung';
import { NeueVeranstaltung } from '@/components/veranstaltungen/NeueVeranstaltung';
import { Verwaltung } from '@/components/veranstaltungen/Verwaltung';
import { Badge, Btn, Card, Fehler, Progress, Sheet, Tabs } from '@/components/veranstaltungen/ui';
import {
  EVENT_STATUS_LABEL, eventStatus, fortschritt, formatTermin, istUeberfaellig, todayVienna,
  type EventRow, type ProfileLite, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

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
  const [verwaltungOffen, setVerwaltungOffen] = useState(false);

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
      <div data-ev-id="ev_65ce4245c6" className="flex justify-center py-16">
        <div data-ev-id="ev_a4458e37e0" className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
      </div>
    );
  }

  return (
    <div data-ev-id="ev_64bf5487f8" className="flex flex-col gap-4 pb-24">
      <div data-ev-id="ev_65db89adbc" className="flex flex-wrap items-center justify-between gap-3">
        <h1 data-ev-id="ev_ea36eb0675" className="text-2xl font-semibold text-balance">Veranstaltungen</h1>
        <div data-ev-id="ev_0d829cac8b" className="flex flex-wrap gap-2">
          {rechte.isAdminOderKdt ? (
            <Btn variant="outline" onClick={() => setVerwaltungOffen(true)}>
              <Settings className="h-4 w-4" /> Verwaltung
            </Btn>
          ) : null}
          {rechte.istAnleger ? (
            <Btn onClick={() => setShowNeu(true)}>
              <CalendarPlus className="h-4 w-4" /> Neue Veranstaltung
            </Btn>
          ) : null}
        </div>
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
          <p data-ev-id="ev_c35a59b36e" className="text-base font-medium">
            {tab === 'aktuell' ? 'Noch keine Veranstaltung geplant' : 'Noch keine abgeschlossene Veranstaltung'}
          </p>
          <p data-ev-id="ev_f66faad095" className="max-w-md text-sm text-muted-foreground text-pretty">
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
        <div data-ev-id="ev_b815ac0fee" className="grid gap-3 sm:grid-cols-2">
          {liste.map((ev) => {
            const evTasks = tasks.filter((t) => t.event_id === ev.id);
            const f = fortschritt(evTasks);
            const ueberfaellig = evTasks.filter((t) => istUeberfaellig(t, heute)).length;
            const st = eventStatus(ev);
            return (
              <button data-ev-id="ev_a599c81e46"
                key={ev.id}
                type="button"
                onClick={() => navigate(`/veranstaltungen/${ev.id}`)}
                className="rounded-xl border border-border bg-card p-4 text-left transition hover:border-primary/40 hover:shadow-sm"
              >
                <div data-ev-id="ev_b9b591c804" className="flex items-start justify-between gap-2">
                  <h2 data-ev-id="ev_0c16b21b55" className="text-base font-semibold text-balance">{ev.name}</h2>
                  <Badge tone={st === 'abgeschlossen' ? 'neutral' : st === 'laeuft' ? 'ok' : 'info'}>
                    {EVENT_STATUS_LABEL[st]}
                  </Badge>
                </div>
                <div data-ev-id="ev_e8822e1e26" className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground">
                  <span data-ev-id="ev_afcdd642e3" className="flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4" /> {formatTermin(ev.starts_at)}
                  </span>
                  <span data-ev-id="ev_30cf3f9a42" className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" /> {ev.location}
                  </span>
                </div>
                <div data-ev-id="ev_e8aeafbeef" className="mt-3 flex flex-col gap-1.5">
                  <Progress value={f.prozent} />
                  <div data-ev-id="ev_ad6fd61812" className="flex items-center justify-between text-xs text-muted-foreground">
                    <span data-ev-id="ev_d4b18e831d">{f.erledigt} von {f.gesamt} Aufgaben erledigt</span>
                    {ueberfaellig > 0 ? (
                      <span data-ev-id="ev_3b3cb20db3" className="flex items-center gap-1 font-medium text-red-700">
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

      {verwaltungOffen ? (
        <Sheet open title="Verwaltung" onClose={() => setVerwaltungOffen(false)}>
          <Verwaltung profiles={profiles} rechte={rechte} onFehler={setFehler} />
        </Sheet>
      ) : null}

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
