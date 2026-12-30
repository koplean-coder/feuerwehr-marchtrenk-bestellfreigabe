import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, CalendarClock, Copy, FilePlus2, Lock, MoreVertical, Unlock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useVeranstaltung, abschliessen, wiedereroeffnen, updateEvent, updateTask } from '@/hooks/use-veranstaltung';
import { useVeranstaltungenRechte } from '@/hooks/use-veranstaltungen';
import { Badge, Btn, Card, Fehler, Feld, Progress, Sheet, Tabs, inputClass } from '@/components/veranstaltungen/ui';
import { AufgabeSheet } from '@/components/veranstaltungen/AufgabeSheet';
import { BereicheTab } from '@/components/veranstaltungen/BereicheTab';
import { MeineAufgabenTab } from '@/components/veranstaltungen/MeineAufgabenTab';
import { BedarfeTab } from '@/components/veranstaltungen/BedarfeTab';
import { PersonenTab } from '@/components/veranstaltungen/PersonenTab';
import { VerlaufTab } from '@/components/veranstaltungen/VerlaufTab';
import { ErinnerungenTest } from '@/components/veranstaltungen/ErinnerungenTest';
import { Verwaltung } from '@/components/veranstaltungen/Verwaltung';
import {
  EVENT_STATUS_LABEL, addDaysStr, diffDaysStr, eventStatus, fortschritt, formatDatum, isoToViennaDate,
  todayVienna, viennaToIso,
  type TaskRow,
} from '@/components/veranstaltungen/utils';

export function VeranstaltungDetail({ id }: { id: string }) {
  const { daten, loading, fehler: ladeFehler, reload } = useVeranstaltung(id);
  const { rechte, profiles, profileName, reload: rechteReload } = useVeranstaltungenRechte();
  const [tab, setTab] = useState<string>('');
  const [fehler, setFehler] = useState<string | null>(null);
  const [offeneAufgabe, setOffeneAufgabe] = useState<TaskRow | null>(null);
  const [mehrOffen, setMehrOffen] = useState(false);
  const [terminOffen, setTerminOffen] = useState(false);
  const [neuesDatum, setNeuesDatum] = useState('');
  const [busy, setBusy] = useState(false);
  const startGesetzt = useRef(false);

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

  if (loading) {
    return (
      <div data-ev-id="ev_1c6fe23294" className="flex justify-center py-16">
        <div data-ev-id="ev_9a8ecf2523" className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
      </div>
    );
  }

  if (!daten) {
    return (
      <div data-ev-id="ev_b0454679b3" className="flex flex-col gap-4">
        <Fehler text={ladeFehler ?? 'Veranstaltung nicht gefunden.'} />
        <Link data-ev-id="ev_ba563c4e14" to="/veranstaltungen" className="text-sm text-primary underline">Zur Übersicht</Link>
      </div>
    );
  }

  const { event, members, areas, tasks, helpers, needs, photos, log } = daten;
  const st = eventStatus(event);
  const f = fortschritt(tasks);
  const darfVerwalten = rechte.darfVerwalten(event);
  const darfBearbeiten = rechte.darfBearbeiten(event);
  const abgeschlossen = event.status === 'abgeschlossen';

  const lauf = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try { await fn(); await reload(); }
    catch (e) { setFehler(e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'); }
    finally { setBusy(false); }
  };

  const tabs = [
    { key: 'meine', label: 'Meine Aufgaben' },
    { key: 'bereiche', label: 'Bereiche' },
    { key: 'bedarfe', label: 'Bedarfsliste', count: needs.length },
    { key: 'personen', label: 'Personen', count: members.length },
    { key: 'verlauf', label: 'Verlauf' },
    ...(rechte.isAdmin ? [{ key: 'erinnerungen', label: 'Erinnerungen (Test)' }] : []),
    ...(rechte.isAdminOderKdt ? [{ key: 'verwaltung', label: 'Verwaltung' }] : []),
  ];

  const offeneAufgaben = tasks.filter((t) => t.status !== 'erledigt');
  const offeneBedarfe = needs.filter((n) => n.status === 'offen' || n.status === 'organisiert');

  const terminSpeichern = () => {
    if (!neuesDatum) return;
    const altDatum = isoToViennaDate(event.starts_at);
    const delta = diffDaysStr(neuesDatum, altDatum);
    const betroffene = tasks.filter((t) => t.status !== 'erledigt' && t.due_date);
    lauf(async () => {
      await updateEvent(event.id, {
        starts_at: viennaToIso(neuesDatum, '00:00'),
        ends_at: viennaToIso(neuesDatum, event.ends_at ? '23:59' : '23:59'),
      });
      if (delta !== 0 && betroffene.length > 0) {
        const mit = window.confirm(
          `Der Termin hat sich um ${Math.abs(delta)} Tag(e) verschoben. ${betroffene.length} offene Aufgaben-Termine mitverschieben?`);
        if (mit) {
          for (const t of betroffene) {
            const neu = addDaysStr(t.due_date as string, delta);
            const heute = todayVienna();
            await updateTask(t.id, {
              due_date: neu < heute ? heute : neu,
              due_date_clamped: neu < heute,
            });
          }
        }
      }
      setTerminOffen(false);
    });
  };

  const alsVorlageSpeichern = () => lauf(async () => {
    if (!supabase) return;
    const name = window.prompt('Name der neuen Vorlage:', event.name);
    if (!name) return;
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
  });

  const kopieren = () => lauf(async () => {
    if (!supabase) return;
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
        title: t.title, notes: t.notes, days_before: t.days_before, due_date: t.due_date,
        due_date_clamped: t.due_date_clamped, sort_order: t.sort_order, created_by: meineId,
      });
      if (e3) throw new Error(e3.message);
    }
    for (const n of needs) {
      const { error: e4 } = await supabase.from('event_need_items').insert({
        event_id: neu.id, area_id: n.area_id ? map.get(n.area_id) ?? null : null, what: n.what,
        quantity: n.quantity, unit: n.unit, source: n.source, supplier: n.supplier,
        storage_location: n.storage_location, due_date: n.due_date, notes: n.notes,
        sort_order: n.sort_order, created_by: meineId,
      });
      if (e4) throw new Error(e4.message);
    }
    setMehrOffen(false);
    window.location.assign(`/veranstaltungen/${neu.id}`);
  });

  return (
    <div data-ev-id="ev_c31abcee23" className="flex flex-col gap-4">
      <div data-ev-id="ev_12414fc7d9" className="flex items-start justify-between gap-2">
        <Link data-ev-id="ev_3283da3eb3" to="/veranstaltungen" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Übersicht
        </Link>
        {darfVerwalten ? (
          <button data-ev-id="ev_1d8609e83b" type="button" onClick={() => setMehrOffen(true)} aria-label="Mehr"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted">
            <MoreVertical className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <div data-ev-id="ev_c6356da67e">
        <div data-ev-id="ev_022301b916" className="flex flex-wrap items-center gap-2">
          <h1 data-ev-id="ev_eac530ff35" className="text-2xl font-semibold text-balance">{event.name}</h1>
          <Badge tone={abgeschlossen ? 'neutral' : st === 'laeuft' ? 'ok' : 'info'}>{EVENT_STATUS_LABEL[st]}</Badge>
        </div>
        <p data-ev-id="ev_5b01a00eb4" className="mt-1 text-sm text-muted-foreground">
          {formatDatum(event.starts_at)} · {event.location}
        </p>
        <div data-ev-id="ev_85c5ef7b29" className="mt-2 flex items-center gap-2">
          <Progress value={f.prozent} className="flex-1" />
          <span data-ev-id="ev_daa1e70494" className="text-xs text-muted-foreground">{f.erledigt}/{f.gesamt}</span>
        </div>
      </div>

      <Fehler text={fehler} onClose={() => setFehler(null)} />

      {abgeschlossen ? (
        <Card className="flex flex-wrap items-center gap-2 border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <Lock className="h-4 w-4" />
          <span data-ev-id="ev_085b8844cd" className="flex-1">Diese Veranstaltung ist abgeschlossen und nur lesbar.</span>
          {darfVerwalten ? (
            <Btn variant="outline" disabled={busy} onClick={() => lauf(() => wiedereroeffnen(event.id))}>
              <Unlock className="h-4 w-4" /> Wieder öffnen
            </Btn>
          ) : null}
        </Card>
      ) : darfBearbeiten ? (
        <Btn variant="outline" disabled={busy} onClick={() => {
          const text = [
            offeneAufgaben.length > 0 ? `${offeneAufgaben.length} offene Aufgaben` : null,
            offeneBedarfe.length > 0 ? `${offeneBedarfe.length} offene Bedarfe` : null,
          ].filter(Boolean).join(' und ');
          const frage = text
            ? `Es sind noch ${text} offen. Veranstaltung trotzdem abschließen?`
            : 'Veranstaltung abschließen? Danach ist nichts mehr änderbar.';
          if (!window.confirm(frage)) return;
          lauf(() => abschliessen(event.id));
        }}>
          <Lock className="h-4 w-4" /> Veranstaltung abschließen
        </Btn>
      ) : null}

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'meine' ? (
        <MeineAufgabenTab tasks={tasks} areas={areas} helpers={helpers} rechte={rechte} onOpenTask={setOffeneAufgabe} />
      ) : null}
      {tab === 'bereiche' ? (
        <BereicheTab event={event} areas={areas} tasks={tasks} helpers={helpers} profiles={profiles}
          rechte={rechte} profileName={profileName} onOpenTask={setOffeneAufgabe}
          onChanged={reload} onFehler={setFehler} />
      ) : null}
      {tab === 'bedarfe' ? (
        <BedarfeTab event={event} needs={needs} areas={areas} members={members} profiles={profiles}
          rechte={rechte} profileName={profileName} onChanged={reload} onFehler={setFehler} />
      ) : null}
      {tab === 'personen' ? (
        <PersonenTab event={event} members={members} tasks={tasks} profiles={profiles} rechte={rechte}
          profileName={profileName} onChanged={reload} onFehler={setFehler} />
      ) : null}
      {tab === 'verlauf' ? <VerlaufTab log={log} profileName={profileName} /> : null}
      {tab === 'erinnerungen' && rechte.isAdmin ? (
        <ErinnerungenTest event={event} tasks={tasks} areas={areas} profileName={profileName} />
      ) : null}
      {tab === 'verwaltung' && rechte.isAdminOderKdt ? (
        <Verwaltung profiles={profiles} rechte={rechte} onFehler={setFehler} />
      ) : null}

      {offeneAufgabe ? (
        <AufgabeSheet
          event={event} task={offeneAufgabe} areas={areas} tasks={tasks} helpers={helpers}
          photos={photos} members={members} profiles={profiles} rechte={rechte} profileName={profileName}
          onClose={() => setOffeneAufgabe(null)} onChanged={reload} onFehler={setFehler}
        />
      ) : null}

      <Sheet open={mehrOffen} title="Mehr" onClose={() => setMehrOffen(false)}>
        <div data-ev-id="ev_8e46277bec" className="flex flex-col gap-2">
          <Btn variant="outline" onClick={() => { setNeuesDatum(isoToViennaDate(event.starts_at)); setMehrOffen(false); setTerminOffen(true); }}>
            <CalendarClock className="h-4 w-4" /> Termin verschieben
          </Btn>
          {rechte.isAdminOderKdt ? (
            <Btn variant="outline" onClick={alsVorlageSpeichern} disabled={busy}>
              <FilePlus2 className="h-4 w-4" /> Als Vorlage speichern
            </Btn>
          ) : null}
          <Btn variant="outline" onClick={kopieren} disabled={busy}>
            <Copy className="h-4 w-4" /> Veranstaltung kopieren
          </Btn>
          <p data-ev-id="ev_4247f74bf1" className="text-xs text-muted-foreground text-pretty">
            Vorlage und Kopie enthalten keine Personen, keine Status und keine Fotos.
          </p>
        </div>
      </Sheet>

      <Sheet open={terminOffen} title="Termin verschieben" onClose={() => setTerminOffen(false)}
        footer={<Btn onClick={terminSpeichern} disabled={busy || !neuesDatum}>Speichern</Btn>}>
        <Feld label="Neues Datum">
          <input data-ev-id="ev_ca777b60b2" type="date" className={inputClass} value={neuesDatum} onChange={(e) => setNeuesDatum(e.target.value)} />
        </Feld>
      </Sheet>
    </div>
  );
}
