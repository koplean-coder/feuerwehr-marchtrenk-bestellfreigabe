import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Bell, CheckCircle2, Copy, FilePlus2, MoreVertical, Pencil, Unlock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useVeranstaltung, abschliessen, wiedereroeffnen, updateTask } from '@/hooks/use-veranstaltung';
import { useVeranstaltungenRechte } from '@/hooks/use-veranstaltungen';
import {
  Badge, Bestaetigung, Btn, Card, EingabeDialog, Fehler, Progress, Sheet, Tabs,
} from '@/components/veranstaltungen/ui';
import { AufgabeSheet } from '@/components/veranstaltungen/AufgabeSheet';
import { BearbeitenSheet } from '@/components/veranstaltungen/BearbeitenSheet';
import { BereicheTab } from '@/components/veranstaltungen/BereicheTab';
import { MeineAufgabenTab } from '@/components/veranstaltungen/MeineAufgabenTab';
import { BedarfeTab } from '@/components/veranstaltungen/BedarfeTab';
import { PersonenTab } from '@/components/veranstaltungen/PersonenTab';
import { VerlaufTab } from '@/components/veranstaltungen/VerlaufTab';
import { ErinnerungenTest } from '@/components/veranstaltungen/ErinnerungenTest';
import {
  EVENT_STATUS_LABEL, eventStatus, fortschritt, formatTermin, istBeendet,
  type TaskRow,
} from '@/components/veranstaltungen/utils';

interface Toast { text: string; undo?: () => void }

export function VeranstaltungDetail({ id }: { id: string }) {
  const { daten, loading, fehler: ladeFehler, reload } = useVeranstaltung(id);
  const { rechte, profiles, profileName } = useVeranstaltungenRechte();
  const [tab, setTab] = useState<string>('');
  const [fehler, setFehler] = useState<string | null>(null);
  const [aufgabeId, setAufgabeId] = useState<string | null>(null);
  const [mehrOffen, setMehrOffen] = useState(false);
  const [bearbeitenOffen, setBearbeitenOffen] = useState(false);
  const [abschlussFrage, setAbschlussFrage] = useState(false);
  const [vorlageDialog, setVorlageDialog] = useState(false);
  const [erinnerungenOffen, setErinnerungenOffen] = useState(false);
  const [vorlageName, setVorlageName] = useState('');
  const [toast, setToast] = useState<Toast | null>(null);
  const [busy, setBusy] = useState(false);
  const [offen, setOffen] = useState<Record<string, boolean>>({});
  const startGesetzt = useRef(false);
  const offenInit = useRef(false);

  const meineId = rechte.userId;
  const hatEigene = useMemo(() => {
    if (!daten) return false;
    return daten.tasks.some((t) => t.assignee_id === meineId
      || daten.helpers.some((h) => h.task_id === t.id && h.user_id === meineId));
  }, [daten, meineId]);

  useEffect(() => {
    if (!startGesetzt.current && daten) {
      startGesetzt.current = true;
      setTab(hatEigene ? 'meine' : 'bereiche');
    }
  }, [daten, hatEigene]);

  useEffect(() => {
    if (!daten || offenInit.current) return;
    offenInit.current = true;
    const init: Record<string, boolean> = {};
    daten.areas.forEach((a, i) => { init[a.id] = daten.areas.length > 4 ? i === 0 : true; });
    setOffen(init);
  }, [daten]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  if (loading) {
    return (
      <div data-ev-id="ev_509a7f2aae" className="flex justify-center py-16">
        <div data-ev-id="ev_174a34a90f" className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
      </div>
    );
  }

  if (!daten) {
    return (
      <div data-ev-id="ev_f10e3c5eb9" className="flex flex-col gap-4">
        <Fehler text={ladeFehler ?? 'Veranstaltung nicht gefunden.'} />
        <Link data-ev-id="ev_83aa047894" to="/veranstaltungen" className="text-sm text-primary underline">Zur Übersicht</Link>
      </div>
    );
  }

  const { event, members, areas, tasks, helpers, needs, photos, log } = daten;
  const st = eventStatus(event);
  const f = fortschritt(tasks);
  const darfVerwalten = rechte.darfVerwalten(event);
  const darfBearbeiten = rechte.darfBearbeiten(event);
  const abgeschlossen = event.status === 'abgeschlossen';
  const beendet = istBeendet(event);
  const aufgabe = aufgabeId ? tasks.find((t) => t.id === aufgabeId) ?? null : null;

  const lauf = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try { await fn(); await reload(); }
    catch (e) { setFehler(e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'); }
    finally { setBusy(false); }
  };

  const statusSetzen = async (t: TaskRow, status: string) => {
    const vorher = t.status;
    const patch: Record<string, unknown> = { status };
    if (status === 'erledigt') { patch.completed_at = new Date().toISOString(); patch.completed_by = meineId; }
    else { patch.completed_at = null; patch.completed_by = null; }
    if (status === 'uebernommen' && !t.assignee_id) patch.assignee_id = meineId;
    try {
      await updateTask(t.id, patch);
      await reload();
      if (status === 'erledigt') {
        setToast({
          text: `„${t.title}“ erledigt`,
          undo: () => {
            const undoPatch: Record<string, unknown> = { status: vorher, completed_at: null, completed_by: null };
            updateTask(t.id, undoPatch).then(() => reload()).catch(() => undefined);
          },
        });
      }
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Nicht gespeichert.');
    }
  };

  const tabs = [
    { key: 'meine', label: 'Meine Aufgaben' },
    { key: 'bereiche', label: 'Bereiche' },
    { key: 'bedarfe', label: 'Bedarfsliste', count: needs.length },
    { key: 'personen', label: 'Personen', count: members.length },
    { key: 'verlauf', label: 'Verlauf' },
  ];

  const offeneAufgaben = tasks.filter((t) => t.status !== 'erledigt');
  const offeneBedarfe = needs.filter((n) => n.status === 'offen' || n.status === 'organisiert');

  const alsVorlageSpeichern = async () => {
    const name = vorlageName.trim();
    if (!name || !supabase) return;
    setVorlageDialog(false);
    await lauf(async () => {
      const { data: tpl, error } = await supabase.from('event_templates')
        .insert({ name, description: event.description, is_system: false, created_by: meineId }).select('id').single();
      if (error || !tpl) throw new Error(error?.message ?? 'Vorlage konnte nicht angelegt werden.');
      const map = new Map<string, string>();
      for (const a of areas) {
        const { data, error: e2 } = await supabase.from('event_template_areas')
          .insert({ template_id: tpl.id, name: a.name, sort_order: a.sort_order }).select('id').single();
        if (e2 || !data) throw new Error(e2?.message ?? 'Bereich konnte nicht gespeichert werden.');
        map.set(a.id, data.id);
      }
      for (const t of tasks) {
        const { error: e3 } = await supabase.from('event_template_tasks').insert({
          template_id: tpl.id, area_id: t.area_id ? map.get(t.area_id) ?? null : null,
          title: t.title, days_before: t.days_before ?? 0, sort_order: t.sort_order,
        });
        if (e3) throw new Error(e3.message);
      }
      for (const n of needs) {
        const { error: e4 } = await supabase.from('event_template_need_items').insert({
          template_id: tpl.id, what: n.what, quantity: n.quantity, unit: n.unit, source: n.source,
          notes: n.notes, sort_order: n.sort_order,
        });
        if (e4) throw new Error(e4.message);
      }
      setMehrOffen(false);
      setToast({ text: `Vorlage „${name}“ gespeichert` });
    });
  };

  const kopieren = async () => {
    setMehrOffen(false);
    if (!supabase) return;
    await lauf(async () => {
      const { data: neu, error } = await supabase.from('events').insert({
        name: `${event.name} (Kopie)`, kind: event.kind, description: event.description,
        starts_at: event.starts_at, ends_at: event.ends_at, location: event.location,
        expected_visitors: event.expected_visitors, responsible_id: meineId, created_by: meineId,
      }).select('id').single();
      if (error || !neu) throw new Error(error?.message ?? 'Kopie fehlgeschlagen.');
      const map = new Map<string, string>();
      for (const a of areas) {
        const { data, error: e2 } = await supabase.from('event_areas')
          .insert({ event_id: neu.id, name: a.name, sort_order: a.sort_order, created_by: meineId }).select('id').single();
        if (e2 || !data) throw new Error(e2?.message ?? 'Bereich konnte nicht kopiert werden.');
        map.set(a.id, data.id);
      }
      for (const t of tasks) {
        const { error: e3 } = await supabase.from('event_tasks').insert({
          event_id: neu.id, area_id: t.area_id ? map.get(t.area_id) ?? null : null,
          title: t.title, days_before: t.days_before, sort_order: t.sort_order, created_by: meineId,
        });
        if (e3) throw new Error(e3.message);
      }
      for (const n of needs) {
        const { error: e4 } = await supabase.from('event_need_items').insert({
          event_id: neu.id, what: n.what, quantity: n.quantity, unit: n.unit, source: n.source,
          notes: n.notes, sort_order: n.sort_order, created_by: meineId,
        });
        if (e4) throw new Error(e4.message);
      }
      setToast({ text: 'Veranstaltung kopiert' });
    });
  };

  return (
    <div data-ev-id="ev_62dadb4ffb" className="flex flex-col gap-4 overflow-x-hidden pb-24">
      <div data-ev-id="ev_7dbcaac8cd" className="flex items-start gap-2">
        <Link data-ev-id="ev_784eef682e" to="/veranstaltungen" aria-label="Zur Übersicht"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div data-ev-id="ev_3a71716ade" className="min-w-0 flex-1">
          <h1 data-ev-id="ev_89452e9954" className="text-xl font-semibold text-balance">{event.name}</h1>
          <p data-ev-id="ev_eb208d6013" className="mt-0.5 text-sm text-muted-foreground text-pretty">
            {formatTermin(event.starts_at)} · {event.location}
          </p>
        </div>
        <button data-ev-id="ev_ed60c914e9" type="button" aria-label="Mehr" onClick={() => setMehrOffen(true)}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
          <MoreVertical className="h-5 w-5" />
        </button>
      </div>

      <div data-ev-id="ev_2bfcb7fc9a" className="flex flex-wrap items-center gap-2">
        <Badge tone={abgeschlossen ? 'neutral' : st === 'laeuft' ? 'ok' : 'info'}>{EVENT_STATUS_LABEL[st]}</Badge>
        <span data-ev-id="ev_fb84ed1acc" className="text-xs text-muted-foreground">{f.erledigt} von {f.gesamt} Aufgaben erledigt</span>
      </div>
      <Progress value={f.prozent} />

      {beendet && !abgeschlossen && darfVerwalten ? (
        <Btn variant="outline" onClick={() => setAbschlussFrage(true)}>
          <CheckCircle2 className="h-4 w-4" /> Veranstaltung abschließen
        </Btn>
      ) : null}

      <Fehler text={fehler} onClose={() => setFehler(null)} />

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'meine' ? (
        <MeineAufgabenTab
          event={event} tasks={tasks} areas={areas} helpers={helpers} rechte={rechte}
          onOpenTask={(tid) => setAufgabeId(tid)} onStatus={statusSetzen}
        />
      ) : null}

      {tab === 'bereiche' ? (
        <BereicheTab
          event={event} areas={areas} tasks={tasks} helpers={helpers} profiles={profiles}
          rechte={rechte} profileName={profileName} offen={offen} setOffen={setOffen}
          onOpenTask={(tid) => setAufgabeId(tid)} onStatus={statusSetzen}
          onChanged={reload} onFehler={setFehler}
        />
      ) : null}

      {tab === 'bedarfe' ? (
        <BedarfeTab
          event={event} needs={needs} areas={areas} members={members} profiles={profiles}
          rechte={rechte} profileName={profileName} onChanged={reload} onFehler={setFehler}
        />
      ) : null}

      {tab === 'personen' ? (
        <PersonenTab
          event={event} members={members} tasks={tasks} profiles={profiles}
          rechte={rechte} profileName={profileName} onChanged={reload} onFehler={setFehler}
        />
      ) : null}

      {tab === 'verlauf' ? <VerlaufTab log={log} profileName={profileName} /> : null}

      {aufgabe ? (
        <AufgabeSheet
          key={aufgabe.id}
          event={event} task={aufgabe} areas={areas} tasks={tasks} helpers={helpers}
          photos={photos} members={members} profiles={profiles} rechte={rechte}
          profileName={profileName}
          onClose={() => setAufgabeId(null)} onChanged={reload} onFehler={setFehler}
        />
      ) : null}

      {bearbeitenOffen ? (
        <BearbeitenSheet
          event={event} tasks={tasks} profiles={profiles} profileName={profileName}
          onClose={() => setBearbeitenOffen(false)}
          onChanged={async () => { await reload(); setToast({ text: 'Gespeichert' }); }}
          onFehler={setFehler}
        />
      ) : null}

      <Sheet open={mehrOffen} title="Mehr" onClose={() => setMehrOffen(false)}>
        <div data-ev-id="ev_6d93754e0d" className="flex flex-col gap-2">
          {darfBearbeiten ? (
            <Btn variant="outline" onClick={() => { setMehrOffen(false); setBearbeitenOffen(true); }}>
              <Pencil className="h-4 w-4" /> Bearbeiten
            </Btn>
          ) : null}
          {darfVerwalten && !abgeschlossen ? (
            <Btn variant="outline" onClick={() => { setMehrOffen(false); setAbschlussFrage(true); }}>
              <CheckCircle2 className="h-4 w-4" /> Veranstaltung abschließen
            </Btn>
          ) : null}
          {darfVerwalten && abgeschlossen ? (
            <Btn variant="outline" disabled={busy} onClick={() => { setMehrOffen(false); lauf(() => wiedereroeffnen(event.id)); }}>
              <Unlock className="h-4 w-4" /> Wieder öffnen
            </Btn>
          ) : null}
          {rechte.isAdmin ? (
            <Btn variant="outline" onClick={() => { setMehrOffen(false); setErinnerungenOffen(true); }}>
              <Bell className="h-4 w-4" /> Erinnerungen (Test)
            </Btn>
          ) : null}
          {rechte.isAdminOderKdt ? (
            <Btn variant="outline" onClick={() => { setMehrOffen(false); setVorlageName(event.name); setVorlageDialog(true); }}>
              <FilePlus2 className="h-4 w-4" /> Als Vorlage speichern
            </Btn>
          ) : null}
          {rechte.istAnleger ? (
            <Btn variant="outline" disabled={busy} onClick={kopieren}>
              <Copy className="h-4 w-4" /> Kopieren
            </Btn>
          ) : null}
        </div>
      </Sheet>

      {erinnerungenOffen && rechte.isAdmin ? (
        <Sheet open title="Erinnerungen (Test)" onClose={() => setErinnerungenOffen(false)}>
          <ErinnerungenTest event={event} tasks={tasks} areas={areas} profileName={profileName} />
        </Sheet>
      ) : null}

      <EingabeDialog
        open={vorlageDialog}
        title="Als Vorlage speichern"
        label="Name der Vorlage"
        wert={vorlageName}
        onChange={setVorlageName}
        onCancel={() => setVorlageDialog(false)}
        onConfirm={alsVorlageSpeichern}
      />

      <Bestaetigung
        open={abschlussFrage}
        title="Veranstaltung abschließen?"
        confirmLabel="Trotzdem abschließen"
        cancelLabel="Zurück"
        variant="danger"
        onCancel={() => setAbschlussFrage(false)}
        onConfirm={() => { setAbschlussFrage(false); lauf(() => abschliessen(event.id)); }}
      >
        {offeneAufgaben.length === 0 && offeneBedarfe.length === 0 ? (
          <p data-ev-id="ev_7b28c4ae31" className="text-muted-foreground">Alle Aufgaben und Bedarfe sind erledigt.</p>
        ) : (
          <div data-ev-id="ev_3f09123dc4" className="flex flex-col gap-3">
            <p data-ev-id="ev_6b563b86f0" className="text-pretty">Danach ist die Veranstaltung nur noch lesbar. Noch offen:</p>
            {offeneAufgaben.length > 0 ? (
              <div data-ev-id="ev_92961a9882">
                <p data-ev-id="ev_b12024b6da" className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
                  Aufgaben ({offeneAufgaben.length})
                </p>
                <ul data-ev-id="ev_b9cef48281" className="list-disc pl-5">
                  {offeneAufgaben.map((t) => <li data-ev-id="ev_f859e5cd96" key={t.id}>{t.title}</li>)}
                </ul>
              </div>
            ) : null}
            {offeneBedarfe.length > 0 ? (
              <div data-ev-id="ev_6e5558009d">
                <p data-ev-id="ev_ac07481d85" className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
                  Bedarfe ({offeneBedarfe.length})
                </p>
                <ul data-ev-id="ev_b67b4b265e" className="list-disc pl-5">
                  {offeneBedarfe.map((n) => <li data-ev-id="ev_c93d5c7240" key={n.id}>{n.what}</li>)}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </Bestaetigung>

      {toast ? (
        <div data-ev-id="ev_6f0e9fcbc0" className="fixed inset-x-0 bottom-20 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-xl bg-foreground px-4 py-3 text-sm text-background shadow-lg">
          <span data-ev-id="ev_6ef1850e6e" className="flex-1 text-pretty">{toast.text}</span>
          {toast.undo ? (
            <button data-ev-id="ev_a01c5366a1" type="button" className="min-h-11 font-semibold underline"
              onClick={() => { const u = toast.undo; setToast(null); u?.(); }}>
              Rückgängig
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
