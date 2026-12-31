import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Bell, CheckCircle2, ChevronLeft, Copy, Eye, FilePlus2, Pencil, Unlock, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import {
  useVeranstaltung, abschliessen, wiedereroeffnen, updateTask, insertArea,
} from '@/hooks/use-veranstaltung';
import { useVeranstaltungenRechte } from '@/hooks/use-veranstaltungen';
import {
  Badge, Bestaetigung, Btn, Card, EingabeDialog, Fehler, Sheet, Tabs,
} from '@/components/veranstaltungen/ui';
import { DetailKopf } from '@/components/veranstaltungen/DetailKopf';
import { AufgabeSheet } from '@/components/veranstaltungen/AufgabeSheet';
import { AufgabeInhalt } from '@/components/veranstaltungen/AufgabeInhalt';
import { BearbeitenSheet } from '@/components/veranstaltungen/BearbeitenSheet';
import { BereicheListe } from '@/components/veranstaltungen/BereicheListe';
import { BereichAufgaben } from '@/components/veranstaltungen/BereichAufgaben';
import { Zeitplan } from '@/components/veranstaltungen/Zeitplan';
import { WerMachtWas, type DruckOptionen } from '@/components/veranstaltungen/WerMachtWas';
import { DruckAnsicht } from '@/components/veranstaltungen/DruckAnsicht';
import { MeineAufgabenTab } from '@/components/veranstaltungen/MeineAufgabenTab';
import { BedarfeTab } from '@/components/veranstaltungen/BedarfeTab';
import { bereichFuerBedarf } from '@/components/veranstaltungen/bedarfBereich';
import { PersonenTab } from '@/components/veranstaltungen/PersonenTab';
import { VerlaufTab } from '@/components/veranstaltungen/VerlaufTab';
import { ErinnerungenTest } from '@/components/veranstaltungen/ErinnerungenTest';
import { PersonenAuswahl } from '@/components/veranstaltungen/PersonenAuswahl';
import { AnsichtAlsMitglied } from '@/components/veranstaltungen/AnsichtAlsMitglied';
import {
  istUeberfaellig, todayVienna, type TaskRow,
} from '@/components/veranstaltungen/utils';

interface Toast { text: string; undo?: () => void }
type Filter = 'heute' | 'ohne' | null;

export function VeranstaltungDetail({ id }: { id: string }) {
  const { daten, loading, fehler: ladeFehler, uebersichtFehler, reload } = useVeranstaltung(id);
  const { rechte, profiles, profileName } = useVeranstaltungenRechte();
  const [tab, setTab] = useState<string>('');
  const [ansicht, setAnsicht] = useState<'bereiche' | 'zeitplan'>('bereiche');
  const [bereichId, setBereichId] = useState<string | null>(() => {
    try { return localStorage.getItem(`ev-bereich-${id}`); } catch { return null; }
  });
  const [aufgabeId, setAufgabeId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>(null);
  const [vorherigeAnsicht, setVorherigeAnsicht] = useState<'bereiche' | 'zeitplan' | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [mehrOffen, setMehrOffen] = useState(false);
  const [bearbeitenOffen, setBearbeitenOffen] = useState(false);
  const [abschlussFrage, setAbschlussFrage] = useState(false);
  const [vorlageDialog, setVorlageDialog] = useState(false);
  const [erinnerungenOffen, setErinnerungenOffen] = useState(false);
  const [werMachtWasOffen, setWerMachtWasOffen] = useState(false);
  const [ansichtMitglied, setAnsichtMitglied] = useState<string | null>(null);
  const [mitgliedPicker, setMitgliedPicker] = useState(false);
  const [druck, setDruck] = useState<DruckOptionen | null>(null);
  const [vorlageName, setVorlageName] = useState('');
  const [toast, setToast] = useState<Toast | null>(null);
  const [busy, setBusy] = useState(false);
  const [breit, setBreit] = useState(false);
  const [schmal, setSchmal] = useState(false);
  const [mobilBereich, setMobilBereich] = useState(false);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const startGesetzt = useRef(false);
  const bereichStart = useRef(false);

  const meineId = rechte.userId;
  const heute = todayVienna();

  useEffect(() => {
    const mqBreit = window.matchMedia('(min-width: 1280px)');
    const mqSchmal = window.matchMedia('(max-width: 767px)');
    const upd = () => { setBreit(mqBreit.matches); setSchmal(mqSchmal.matches); };
    upd();
    mqBreit.addEventListener('change', upd);
    mqSchmal.addEventListener('change', upd);
    return () => { mqBreit.removeEventListener('change', upd); mqSchmal.removeEventListener('change', upd); };
  }, []);

  useEffect(() => {
    const h = () => setMobilBereich(false);
    window.addEventListener('popstate', h);
    return () => window.removeEventListener('popstate', h);
  }, []);

  useEffect(() => {
    if (!daten) return;
    const ovVon = (aid: string) => daten.overview.find((o) => o.area_id === aid);
    const eigene = daten.areas.filter((a) => ovVon(a.id)?.full_access
      ?? (a.responsible_id === meineId || a.deputy_id === meineId));
    if (!bereichStart.current) {
      if (tab !== 'bereiche') return;
      bereichStart.current = true;
      const gemerkt = bereichId ? daten.areas.find((a) => a.id === bereichId) : null;
      if (gemerkt && eigene.some((a) => a.id === gemerkt.id)) return;
      setBereichId((eigene[0] ?? daten.areas[0])?.id ?? null);
      return;
    }
    if (bereichId && daten.areas.some((a) => a.id === bereichId)) return;
    setBereichId((eigene[0] ?? daten.areas[0])?.id ?? null);
  }, [daten, bereichId, tab, meineId]);

  useEffect(() => {
    if (!bereichId) return;
    try { localStorage.setItem(`ev-bereich-${id}`, bereichId); } catch { /* egal */ }
  }, [bereichId, id]);

  useEffect(() => {
    if (!startGesetzt.current && daten) {
      startGesetzt.current = true;
      const hatEigene = daten.tasks.some((t) => t.assignee_id === meineId
        || daten.helpers.some((h) => h.task_id === t.id && h.user_id === meineId));
      setTab(hatEigene ? 'meine' : 'bereiche');
    }
  }, [daten, meineId]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(t);
  }, [toast]);

  if (loading) {
    return (
      <div data-ev-id="ev_dcc8182580" className="flex justify-center py-16">
        <div data-ev-id="ev_ab3e2cd9ad" className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
      </div>
    );
  }

  if (!daten) {
    return (
      <div data-ev-id="ev_565174ca8f" className="flex flex-col gap-4">
        <Fehler text={ladeFehler ?? 'Veranstaltung nicht gefunden.'} />
        <Link data-ev-id="ev_48879f85aa" to="/veranstaltungen" className="text-sm text-primary underline">Zur Übersicht</Link>
      </div>
    );
  }

  const { event, members, areas, tasks, helpers, needs, photos, log, overview, areaMembers, contacts, fortschritt: fs } = daten;
  const prozent = fs.task_count > 0 ? Math.round((fs.done_count / fs.task_count) * 100) : 0;
  const darfVerwalten = rechte.darfVerwalten(event);
  const darfBearbeiten = rechte.darfBearbeiten(event);
  const abgeschlossen = event.status === 'abgeschlossen';
  const mehrAnzahl = (darfBearbeiten ? 1 : 0) + (darfVerwalten ? 2 : 0) + (rechte.isAdmin ? 1 : 0)
    + (rechte.isAdminOderKdt ? 1 : 0) + (rechte.istAnleger ? 1 : 0);
  const aufgabe = aufgabeId ? tasks.find((t) => t.id === aufgabeId) ?? null : null;
  const bereich = bereichId ? areas.find((a) => a.id === bereichId) ?? null : null;

  const heuteFaellig = tasks.filter((t) => t.status !== 'erledigt' && !!t.due_date && t.due_date <= heute).length;
  const ueberfaellig = tasks.filter((t) => istUeberfaellig(t, heute)).length;
  const ohnePerson = tasks.filter((t) => t.status !== 'erledigt' && !t.assignee_id).length;
  const bedarfFertig = needs.filter((n) => n.status !== 'offen').length;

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
            updateTask(t.id, { status: vorher, completed_at: null, completed_by: null })
              .then(() => reload()).catch(() => undefined);
          },
        });
      }
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Nicht gespeichert.');
    }
  };

  const verschieben = async (taskId: string, zielId: string) => {
    const t = tasks.find((x) => x.id === taskId);
    if (!t || t.area_id === zielId) return;
    const alt = t.area_id;
    try {
      await updateTask(taskId, { area_id: zielId });
      await reload();
      const zielName = areas.find((a) => a.id === zielId)?.name ?? 'Bereich';
      setToast({
        text: `„${t.title}“ nach „${zielName}“ verschoben`,
        undo: () => { updateTask(taskId, { area_id: alt }).then(() => reload()).catch(() => undefined); },
      });
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Verschieben nicht möglich.');
    }
  };

  const zuweisen = async (t: TaskRow, userId: string | null) => {
    try { await updateTask(t.id, { assignee_id: userId }); await reload(); }
    catch (e) { setFehler(e instanceof Error ? e.message : 'Nicht gespeichert.'); }
  };

  const bereichAnlegen = async (name: string) => {
    await lauf(async () => {
      const rows = await insertArea({ event_id: event.id, name, created_by: meineId });
      const neuId = rows[0]?.id;
      if (neuId) setBereichId(neuId);
    });
  };

  const bereichOeffnen = (bid: string) => {
    setBereichId(bid);
    if (schmal) {
      setMobilBereich(true);
      try { window.history.pushState({ evBereich: bid }, ''); } catch { /* egal */ }
    }
  };

  const bereichZurueck = () => {
    if (window.history.state && (window.history.state as { evBereich?: string }).evBereich) window.history.back();
    else setMobilBereich(false);
  };

  const filterSetzen = (f: Exclude<Filter, null>) => {
    if (filter === f) { filterEntfernen(); return; }
    setVorherigeAnsicht(ansicht);
    setFilter(f);
    setTab('bereiche');
    setAnsicht('zeitplan');
  };

  const filterEntfernen = () => {
    setFilter(null);
    if (vorherigeAnsicht) { setAnsicht(vorherigeAnsicht); setVorherigeAnsicht(null); }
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
  const gruppieren = !(rechte.istFuehrung || darfVerwalten);
  const meinMember = members.find((m) => m.user_id === meineId);
  const kannMithelfen = !abgeschlossen && (meinMember?.status === 'freigegeben' || event.responsible_id === meineId || event.deputy_id === meineId);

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
          .insert({ template_id: tpl.id, name: a.name, sort_order: a.sort_order, confidential: a.confidential }).select('id').single();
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
          .insert({ event_id: neu.id, name: a.name, sort_order: a.sort_order, confidential: a.confidential, created_by: meineId }).select('id').single();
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
      const neueBereiche = areas.map((a) => ({ id: map.get(a.id)!, name: a.name }));
      for (const n of needs) {
        const kopierterBereich = n.area_id ? map.get(n.area_id) ?? null : null;
        const { error: e4 } = await supabase.from('event_need_items').insert({
          event_id: neu.id, area_id: kopierterBereich ?? bereichFuerBedarf(n.what, neueBereiche),
          what: n.what, quantity: n.quantity, unit: n.unit, source: n.source,
          notes: n.notes, sort_order: n.sort_order, created_by: meineId,
        });
        if (e4) throw new Error(e4.message);
      }
      setToast({ text: 'Veranstaltung kopiert' });
    });
  };

  const kpi = [
    {
      key: 'heute' as const,
      titel: 'Heute fällig',
      wert: heuteFaellig,
      extra: ueberfaellig > 0 ? `${ueberfaellig} überfällig` : null,
      aktiv: filter === 'heute',
      klick: () => filterSetzen('heute'),
    },
    {
      key: 'ohne' as const,
      titel: 'Ohne Person',
      wert: ohnePerson,
      extra: null,
      aktiv: filter === 'ohne',
      klick: () => filterSetzen('ohne'),
    },
    {
      key: 'bedarf' as const,
      titel: 'Bedarf organisiert',
      wert: `${bedarfFertig}/${needs.length}`,
      extra: null,
      aktiv: tab === 'bedarfe',
      klick: () => setTab('bedarfe'),
    },
  ];

  return (
    <div data-ev-id="ev_14f373c0cb" className="mx-auto flex w-full max-w-[1400px] flex-col gap-4 overflow-x-hidden pb-24">
      <DetailKopf event={event} prozent={prozent} onWerMachtWas={() => setWerMachtWasOffen(true)} onMehr={() => setMehrOffen(true)} zeigeMehr={mehrAnzahl > 0} />

      <div data-ev-id="ev_92fb55a48c" className="grid grid-cols-3 gap-2">
        {kpi.map((k) => (
          <button data-ev-id="ev_70ecb3f103" key={k.key} type="button" onClick={k.klick} aria-pressed={k.aktiv}
            className={`flex min-h-16 flex-col items-start justify-center gap-0.5 rounded-xl border px-2 py-2 text-left transition ${
              k.aktiv ? 'border-primary bg-primary/5' : 'border-border bg-card hover:bg-muted'
            }`}>
            <span data-ev-id="ev_82cd04d314" className="text-[11px] leading-tight text-muted-foreground">{k.titel}</span>
            <span data-ev-id="ev_ce2d45fda1" className="text-lg font-semibold leading-none">{k.wert}</span>
            {k.extra ? <span data-ev-id="ev_76d6c0a85a" className="text-[11px] font-medium leading-tight text-red-700">{k.extra}</span> : null}
          </button>
        ))}
      </div>

      {filter ? (
        <div data-ev-id="ev_a406c3871a" className="flex items-center gap-2">
          <span data-ev-id="ev_bcd6b6d0fb" className="inline-flex items-center gap-1 rounded-full bg-primary/10 py-1 pl-3 pr-1 text-xs font-medium text-primary">
            Filter: {filter === 'heute' ? 'Heute fällig' : 'Ohne Person'}
            <button data-ev-id="ev_51267e3081" type="button" onClick={filterEntfernen} aria-label="Filter entfernen"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-primary/15">
              <X className="h-4 w-4" />
            </button>
          </span>
        </div>
      ) : null}

      <Fehler text={fehler} onClose={() => setFehler(null)} />

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'meine' ? (
        <div data-ev-id="ev_6b57f950db" className="mx-auto w-full max-w-3xl">
          <MeineAufgabenTab
            event={event} tasks={tasks} areas={areas} helpers={helpers} rechte={rechte}
            onOpenTask={(tid) => setAufgabeId(tid)} onStatus={statusSetzen}
          />
        </div>
      ) : null}

      {tab === 'bereiche' ? (
        <div data-ev-id="ev_b2a4ce87cc" className="flex flex-col gap-3">
          <div data-ev-id="ev_8f0de1c871" className="inline-flex self-start rounded-lg border border-border p-0.5" role="group" aria-label="Ansicht">
            {([{ k: 'bereiche', l: 'Bereiche' }, { k: 'zeitplan', l: 'Zeitplan' }] as const).map((o) => (
              <button data-ev-id="ev_c57829d33f" key={o.k} type="button" onClick={() => setAnsicht(o.k)} aria-pressed={ansicht === o.k}
                className={`min-h-11 rounded-md px-3 text-sm font-medium ${
                  ansicht === o.k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
                }`}>
                {o.l}
              </button>
            ))}
          </div>

          {ansicht === 'zeitplan' ? (
            <div data-ev-id="ev_f088cf12c0" className="mx-auto w-full max-w-3xl">
              <Zeitplan
                event={event} tasks={tasks} areas={areas} helpers={helpers} rechte={rechte}
                heute={heute} filter={filter} onOpenTask={(tid) => setAufgabeId(tid)} onStatus={statusSetzen}
                profileName={profileName}
              />
            </div>
          ) : (
            <div data-ev-id="ev_7b2f2a8f5a" className={`grid gap-4 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)] ${
              aufgabe && breit ? 'xl:grid-cols-[minmax(0,240px)_minmax(0,1fr)_minmax(0,380px)]' : 'xl:grid-cols-[minmax(0,240px)_minmax(0,1fr)]'
            }`}>
              <div data-ev-id="ev_f8b2395c6d" className={`${mobilBereich ? 'hidden md:block' : 'block'} min-w-0`}>
                <BereicheListe
                  areas={areas} tasks={tasks} overview={overview} uebersichtFehler={uebersichtFehler}
                  selectedId={bereichId} onSelect={bereichOeffnen}
                  onAdd={bereichAnlegen} onDropTask={(zielId, taskId) => { const tid = taskId || dragTaskId; if (tid) verschieben(tid, zielId); setDragTaskId(null); }}
                  dragTaskId={dragTaskId} gruppieren={gruppieren}
                  darfAnlegen={darfBearbeiten}
                  event={event} areaMembers={areaMembers} rechte={rechte} profileName={profileName}
                  kannMithelfen={kannMithelfen} onChanged={reload} onFehler={setFehler}
                />
              </div>

              <div data-ev-id="ev_de30e67a4d" className={`${mobilBereich ? 'block' : 'hidden md:block'} min-w-0`}>
                {mobilBereich ? (
                  <button data-ev-id="ev_5b9f046867" type="button" onClick={bereichZurueck}
                    className="mb-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary md:hidden">
                    <ChevronLeft className="h-4 w-4" /> Bereiche
                  </button>
                ) : null}
                <BereichAufgaben
                  event={event} area={bereich} areas={areas} tasks={tasks} helpers={helpers} overview={overview}
                  members={members} profiles={profiles} rechte={rechte} profileName={profileName}
                  heute={heute} filter={filter} areaMembers={areaMembers}
                  onOpenTask={(tid) => setAufgabeId(tid)} onStatus={statusSetzen}
                  onChanged={reload} onFehler={setFehler}
                  onDragStart={setDragTaskId} onDragEnd={() => setDragTaskId(null)} dragTaskId={dragTaskId}
                  onAssign={zuweisen} onMove={verschieben}
                />
              </div>

              {aufgabe && breit ? (
                <div data-ev-id="ev_4b3f969098" className="hidden min-w-0 xl:block">
                  <Card className="flex flex-col gap-3 p-3">
                    <div data-ev-id="ev_721546692d" className="flex items-center justify-between gap-2">
                      <h2 data-ev-id="ev_c64e2f286b" className="text-base font-semibold">Aufgabe</h2>
                      <button data-ev-id="ev_954790f974" type="button" onClick={() => setAufgabeId(null)} aria-label="Aufgabe schließen"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                    <AufgabeInhalt
                      key={aufgabe.id}
                      event={event} task={aufgabe} areas={areas} tasks={tasks} helpers={helpers}
                      photos={photos} members={members} profiles={profiles} rechte={rechte}
                      profileName={profileName}
                      onClose={() => setAufgabeId(null)} onChanged={reload} onFehler={setFehler}
                    />
                  </Card>
                </div>
              ) : null}
            </div>
          )}
        </div>
      ) : null}

      {tab === 'bedarfe' ? (
        <div data-ev-id="ev_0d1065530f" className="mx-auto w-full max-w-3xl">
          <BedarfeTab
            event={event} needs={needs} areas={areas} members={members} profiles={profiles}
            rechte={rechte} profileName={profileName} onChanged={reload} onFehler={setFehler}
            onDruck={(o) => setDruck(o)}
          />
        </div>
      ) : null}

      {tab === 'personen' ? (
        <div data-ev-id="ev_8853a32508" className="mx-auto w-full max-w-3xl">
          <PersonenTab
            event={event} members={members} tasks={tasks} profiles={profiles}
            rechte={rechte} profileName={profileName} onChanged={reload} onFehler={setFehler}
          />
        </div>
      ) : null}

      {tab === 'verlauf' ? (
        <div data-ev-id="ev_b8765ecbfa" className="mx-auto w-full max-w-3xl">
          <VerlaufTab log={log} profileName={profileName} areas={areas} />
        </div>
      ) : null}

      {aufgabe && !breit ? (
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

      <Sheet open={werMachtWasOffen} title="Wer macht was?" onClose={() => setWerMachtWasOffen(false)}>
        <WerMachtWas
          event={event} areas={areas} tasks={tasks} helpers={helpers}
          contacts={contacts} members={members}
          rechte={rechte} profileName={profileName} onChanged={reload} onFehler={setFehler}
          onDruck={(o) => { setWerMachtWasOffen(false); setDruck(o); }}
        />
      </Sheet>

      <Sheet open={mehrOffen} title="Mehr" onClose={() => setMehrOffen(false)}>
        <div data-ev-id="ev_a4336874a7" className="flex flex-col gap-2">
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
          {darfVerwalten ? (
            <Btn variant="outline" onClick={() => { setMehrOffen(false); setMitgliedPicker(true); }}>
              <Eye className="h-4 w-4" /> Ansicht als Mitglied
            </Btn>
          ) : null}
        </div>
      </Sheet>

      <PersonenAuswahl
        open={mitgliedPicker}
        title="Ansicht als Mitglied"
        mode="single"
        profiles={profiles}
        value={ansichtMitglied ? [ansichtMitglied] : []}
        onConfirm={(ids) => { setMitgliedPicker(false); if (ids[0]) setAnsichtMitglied(ids[0]); }}
        onClose={() => setMitgliedPicker(false)}
      />

      {ansichtMitglied ? (
        <Sheet open title="Ansicht als Mitglied" onClose={() => setAnsichtMitglied(null)}>
          <AnsichtAlsMitglied
            event={event} areas={areas} tasks={tasks} overview={overview}
            areaMembers={areaMembers} helpers={helpers}
            person={profiles.find((p) => p.id === ansichtMitglied) ?? null}
            profileName={profileName} name={profileName(ansichtMitglied)}
          />
        </Sheet>
      ) : null}

      {erinnerungenOffen && rechte.isAdmin ? (
        <Sheet open title="Erinnerungen (Test)" onClose={() => setErinnerungenOffen(false)}>
          <ErinnerungenTest event={event} tasks={tasks} areas={areas} profileName={profileName} />
        </Sheet>
      ) : null}

      {druck ? (
        <DruckAnsicht
          optionen={druck} event={event} areas={areas} tasks={tasks}
          helpers={helpers} contacts={contacts} overview={overview} needs={needs}
          profileName={profileName} onClose={() => {
            const warEinkauf = druck.mode === 'einkauf';
            setDruck(null);
            if (warEinkauf) setTab('bedarfe'); else setWerMachtWasOffen(true);
          }}
        />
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
          <p data-ev-id="ev_592ee756b5" className="text-muted-foreground">Alle Aufgaben und Bedarfe sind erledigt.</p>
        ) : (
          <div data-ev-id="ev_e231e975cc" className="flex flex-col gap-3">
            <p data-ev-id="ev_7603e9cb2f" className="text-pretty">Danach ist die Veranstaltung nur noch lesbar. Noch offen:</p>
            {offeneAufgaben.length > 0 ? (
              <div data-ev-id="ev_f8ac68010a">
                <p data-ev-id="ev_cfc03c9525" className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
                  Aufgaben ({offeneAufgaben.length})
                </p>
                <ul data-ev-id="ev_61f133ddb5" className="list-disc pl-5">
                  {offeneAufgaben.map((t) => <li data-ev-id="ev_5a9ac85f67" key={t.id}>{t.title}</li>)}
                </ul>
              </div>
            ) : null}
            {offeneBedarfe.length > 0 ? (
              <div data-ev-id="ev_3d48c5ba99">
                <p data-ev-id="ev_d23e3318cf" className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
                  Bedarfe ({offeneBedarfe.length})
                </p>
                <ul data-ev-id="ev_7a633a056c" className="list-disc pl-5">
                  {offeneBedarfe.map((n) => <li data-ev-id="ev_14b70f1876" key={n.id}>{n.what}</li>)}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </Bestaetigung>

      {toast ? (
        <div data-ev-id="ev_027a73c07d" className="fixed inset-x-0 bottom-20 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-xl bg-foreground px-4 py-3 text-sm text-background shadow-lg">
          <span data-ev-id="ev_8133e43d38" className="flex-1 text-pretty">{toast.text}</span>
          {toast.undo ? (
            <button data-ev-id="ev_9e7b74f650" type="button" className="min-h-11 font-semibold underline"
              onClick={() => { const u = toast.undo; setToast(null); u?.(); }}>
              Rückgängig
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
