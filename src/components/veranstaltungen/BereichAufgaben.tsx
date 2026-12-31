import { useEffect, useState } from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronRight, GripVertical, MoreVertical, Plus } from 'lucide-react';
import { Badge, Bestaetigung, Btn, Card, EingabeDialog, Progress, Sheet, inputClass } from '@/components/veranstaltungen/ui';
import { BereichSymbol } from '@/components/veranstaltungen/BereichSymbol';
import { PersonenAuswahl } from '@/components/veranstaltungen/PersonenAuswahl';
import { deleteArea, deleteAreaMember, insertAreaMember, insertTask, updateArea, updateAreaMember } from '@/hooks/use-veranstaltung';
import {
  fortschritt, formatDatumKurz, gruppiereAufgaben, initialen, istUeberfaellig,
  type AreaMemberRow, type AreaRow, type BereichUebersicht, type EventRow, type HelperRow, type MemberRow, type ProfileLite, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

type PickerArt = { art: 'responsible' | 'deputy' | 'assignee'; task?: TaskRow };

export function BereichAufgaben({
  event, area, areas, tasks, helpers, members, profiles, rechte, profileName, heute, filter,
  areaMembers, overview, onOpenTask, onStatus, onChanged, onFehler, onDragStart, onDragEnd, dragTaskId, onAssign, onMove,
}: {
  event: EventRow; area: AreaRow | null; areas: AreaRow[]; tasks: TaskRow[]; helpers: HelperRow[];
  overview: BereichUebersicht[];
  members: MemberRow[]; profiles: ProfileLite[]; rechte: Rechte;
  profileName: (id: string | null | undefined) => string;
  heute: string; filter: 'heute' | 'ohne' | null;
  areaMembers: AreaMemberRow[];
  onOpenTask: (id: string) => void; onStatus: (t: TaskRow, status: string) => void;
  onChanged: () => void; onFehler: (m: string) => void;
  onDragStart: (id: string) => void; onDragEnd: () => void; dragTaskId: string | null;
  onAssign: (t: TaskRow, userId: string | null) => void;
  onMove: (taskId: string, areaId: string) => void;
}) {
  const [neu, setNeu] = useState('');
  const [menu, setMenu] = useState(false);
  const [umbenennen, setUmbenennen] = useState(false);
  const [neuerName, setNeuerName] = useState('');
  const [loeschenFrage, setLoeschenFrage] = useState(false);
  const [picker, setPicker] = useState<PickerArt | null>(null);
  const [erledigtOffen, setErledigtOffen] = useState(false);
  const [moveTask, setMoveTask] = useState<TaskRow | null>(null);
  const [moveMenuId, setMoveMenuId] = useState<string | null>(null);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false); };
    const onDown = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && el.closest('[data-bereichsmenu]')) return;
      setMenu(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('mousedown', onDown); };
  }, [menu]);

  useEffect(() => {
    if (picker || umbenennen || loeschenFrage || moveTask) setMenu(false);
  }, [picker, umbenennen, loeschenFrage, moveTask]);

  const bereichTasks = tasks.filter((t) => (area ? t.area_id === area.id : !t.area_id));
  const topLevel = bereichTasks.filter((t) => !t.parent_task_id);
  const erledigte = topLevel.filter((t) => t.status === 'erledigt');
  const offene = topLevel.filter((t) => t.status !== 'erledigt');

  const gefiltert = offene.filter((t) => {
    if (filter === 'heute') return !!t.due_date && t.due_date <= heute;
    if (filter === 'ohne') return !t.assignee_id;
    return true;
  });

  const gruppen = gruppiereAufgaben(gefiltert, heute);
  const darfBereich = area ? rechte.darfBereich(event, area.id, areas) : rechte.darfBearbeiten(event);
  const ov = area ? overview.find((o) => o.area_id === area.id) : undefined;
  const vollerEinblick = !area || (ov ? ov.full_access : darfBereich);
  const vertraulich = !!area?.confidential && !vollerEinblick;
  const f = ov && ov.task_count != null && ov.done_count != null
    ? { erledigt: ov.done_count, gesamt: ov.task_count, prozent: ov.task_count > 0 ? Math.round((ov.done_count / ov.task_count) * 100) : 0 }
    : fortschritt(topLevel);
  const meinMember = members.find((m) => m.user_id === rechte.userId);
  const kannMithelfen = event.status !== 'abgeschlossen'
    && (meinMember?.status === 'freigegeben' || event.responsible_id === rechte.userId || event.deputy_id === rechte.userId);
  const meineAnfrage = area ? areaMembers.find((m) => m.area_id === area.id && m.user_id === rechte.userId) : undefined;
  const darfVerwalten = rechte.darfBearbeiten(event);
  const istLeitung = !!area && (area.responsible_id === rechte.userId || area.deputy_id === rechte.userId);
  const darfLeitung = darfVerwalten || istLeitung;
  const freigegebenIds = profiles.filter((p) => members.some((m) => m.user_id === p.id && m.status === 'freigegeben')
    || p.id === event.responsible_id || p.id === event.deputy_id).map((p) => p.id);
  const anfragen = area ? areaMembers.filter((m) => m.area_id === area.id && m.status === 'angefragt') : [];

  const lauf = async (fn: () => Promise<unknown>) => {
    try { await fn(); onChanged(); }
    catch (e) { onFehler(e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'); }
  };

  const neueZeilen = neu.split(/\r?\n/).map((z) => z.replace(/^\s*([-–—•*·]|\d+[.)])\s+/, '').trim()).filter(Boolean);
  const mehrzeilig = neu.includes('\n') && neueZeilen.length > 1;

  const aufgabeAnlegen = () => {
    const titelListe = neueZeilen;
    if (titelListe.length === 0) return;
    lauf(async () => {
      for (const titel of titelListe) {
        await insertTask({
          event_id: event.id, area_id: area?.id ?? null, title: titel, created_by: rechte.userId,
          assignee_id: area?.responsible_id ?? null,
        });
      }
      setNeu('');
    });
  };

  const pickerValue = (): string[] => {
    if (!picker) return [];
    if (picker.art === 'responsible') return area?.responsible_id ? [area.responsible_id] : [];
    if (picker.art === 'deputy') return area?.deputy_id ? [area.deputy_id] : [];
    return picker.task?.assignee_id ? [picker.task.assignee_id] : [];
  };

  const pickerConfirm = (ids: string[]) => {
    const p = picker;
    setPicker(null);
    if (!p) return;
    const id = ids[0] ?? null;
    if (p.art === 'responsible' && area) lauf(() => updateArea(area.id, { responsible_id: id }));
    else if (p.art === 'deputy' && area) lauf(() => updateArea(area.id, { deputy_id: id }));
    else if (p.art === 'assignee' && p.task) onAssign(p.task, id);
  };

  const ziele = areas.filter((a) => a.id !== area?.id && rechte.darfBereich(event, a.id, areas));

  const zeile = (t: TaskRow, tief = false) => {
    const subs = tasks.filter((x) => x.parent_task_id === t.id);
    const ueberfaellig = istUeberfaellig(t, heute);
    const darf = rechte.darfAufgabe(event, t, areas, helpers);
    const erledigt = t.status === 'erledigt';
    const person = t.assignee_id ? profileName(t.assignee_id) : '';
    const zeigeMoveMenu = moveMenuId === t.id;
    const darfVerschieben = darfVerwalten && !tief && ziele.length > 0;
    const darfZuweisen = rechte.darfBereich(event, t.area_id, areas);
    const startDrag = (e: React.DragEvent) => {
      if (!darfVerschieben) { e.preventDefault(); return; }
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', t.id);
      onDragStart(t.id);
    };
    return (
      <div data-ev-id="ev_c51a4f2a7e" key={t.id} className={tief ? 'pl-6' : ''}>
        <div data-ev-id="ev_a623625eb0"
          className="flex min-h-11 items-center gap-1 rounded-lg hover:bg-muted/60"
          draggable={darfVerschieben}
          onDragStart={startDrag}
          onDragEnd={onDragEnd}
        >
          {darfVerschieben ? (
            <span data-ev-id="ev_bbc545774e" aria-hidden="true" title="Ziehen, um in einen anderen Bereich zu verschieben"
              className="hidden h-11 w-5 shrink-0 cursor-grab items-center justify-center text-muted-foreground/60 md:inline-flex">
              <GripVertical className="h-4 w-4" />
            </span>
          ) : null}

          {darf ? (
            <button data-ev-id="ev_705f6f48ba"
              type="button"
              aria-label={erledigt ? `„${t.title}“ wieder öffnen` : `„${t.title}“ erledigt`}
              onClick={() => onStatus(t, erledigt ? 'offen' : 'erledigt')}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center"
            >
              <span data-ev-id="ev_b13e2b13c4" className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                erledigt ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-muted-foreground/40'
              }`}>
                {erledigt ? <Check className="h-4 w-4" /> : null}
              </span>
            </button>
          ) : (
            <span data-ev-id="ev_3c9d2ce891" className="inline-flex h-11 w-11 shrink-0 items-center justify-center">
              <span data-ev-id="ev_8d2ab8a85c" className={`h-2.5 w-2.5 rounded-full ${erledigt ? 'bg-emerald-500' : 'bg-muted-foreground/40'}`} />
            </span>
          )}

          <button data-ev-id="ev_157f81fb16" type="button" onClick={() => onOpenTask(t.id)}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 text-left">
            <span data-ev-id="ev_eb64524ff1" className="min-w-0 flex-1 text-sm text-pretty">
              <span data-ev-id="ev_5291f75d73" className={erledigt ? 'line-through text-muted-foreground' : ''}>{t.title}</span>
              {subs.length > 0 ? (
                <span data-ev-id="ev_12a5ab0c06" className="ml-1 text-xs text-muted-foreground">
                  {subs.filter((s) => s.status === 'erledigt').length}/{subs.length}
                </span>
              ) : null}
            </span>
            {t.due_date ? (
              <span data-ev-id="ev_88e2207e58" className={`shrink-0 text-xs ${ueberfaellig ? 'font-medium text-red-700' : 'text-muted-foreground'}`}>
                {ueberfaellig ? <AlertTriangle className="mr-0.5 inline h-3 w-3" aria-hidden="true" /> : null}
                {formatDatumKurz(t.due_date)}
              </span>
            ) : null}
          </button>

          {darfZuweisen ? (
            t.assignee_id ? (
              <button data-ev-id="ev_0a123476ba" type="button" title={person} aria-label={`Zugewiesen an ${person}`}
                onClick={() => setPicker({ art: 'assignee', task: t })}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center">
                <span data-ev-id="ev_2366c7094e" className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {initialen(person)}
                </span>
              </button>
            ) : (
              <button data-ev-id="ev_5af53a77c7" type="button" onClick={() => setPicker({ art: 'assignee', task: t })}
                className="inline-flex h-11 shrink-0 items-center px-1">
                <span data-ev-id="ev_9c67fcdbd8" className="inline-flex h-7 items-center rounded-full border border-dashed border-muted-foreground/50 px-2.5 text-xs text-muted-foreground">
                  Zuweisen
                </span>
              </button>
            )
          ) : t.assignee_id ? (
            <span data-ev-id="ev_zu_text" className="inline-flex h-11 shrink-0 items-center px-1 text-xs text-muted-foreground">{person}</span>
          ) : (
            <span data-ev-id="ev_zu_offen" className="inline-flex h-11 shrink-0 items-center px-1 text-xs italic text-muted-foreground">noch offen</span>
          )}

          {darfVerschieben ? (
            <div data-ev-id="ev_2d20327c67" className="relative shrink-0">
              <button data-ev-id="ev_cc703b1cf5" type="button" aria-label={`Menü für „${t.title}“`}
                onClick={() => setMoveMenuId(zeigeMoveMenu ? null : t.id)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
                <MoreVertical className="h-4 w-4" />
              </button>
              {zeigeMoveMenu ? (
                <div data-ev-id="ev_2dace5893c" className="absolute right-0 top-full z-20 mt-1 w-56 rounded-lg border border-border bg-card py-1 shadow-lg">
                  <button data-ev-id="ev_065ba94c68" type="button"
                    onClick={() => { setMoveMenuId(null); setMoveTask(t); }}
                    className="flex min-h-11 w-full items-center px-3 text-left text-sm hover:bg-muted">
                    In anderen Bereich verschieben
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {subs.map((s) => zeile(s, true))}
      </div>
    );
  };

  return (
    <Card className="flex flex-col gap-3 p-3">
      <div data-ev-id="ev_971e3b0098" className="flex items-start gap-2">
        <span data-ev-id="ev_7803911b5d" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <BereichSymbol name={area?.name ?? 'Ohne Bereich'} className="h-4 w-4" />
        </span>
        <div data-ev-id="ev_9c9529c803" className="min-w-0 flex-1">
          <h2 data-ev-id="ev_490b0627fd" className="flex flex-wrap items-center gap-2 text-base font-semibold text-balance">
            {area?.name ?? 'Ohne Bereich'}
            {area?.confidential ? <Badge tone="warn">Vertraulich</Badge> : null}
          </h2>
          {area ? (
            <div data-ev-id="ev_b461ee6ab4" className="mt-1 flex flex-col gap-1 text-xs text-muted-foreground">
              <div data-ev-id="ev_88508e1d00" className="flex flex-wrap items-center gap-2">
                <span data-ev-id="ev_88508e1d01">Bereichsverantwortlich:</span>
                {darfVerwalten ? (
                  <button data-ev-id="ev_7c101990c7" type="button" onClick={() => setPicker({ art: 'responsible' })}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-input bg-card px-2 text-xs text-foreground">
                    {area.responsible_id ? (
                      <>
                        <span data-ev-id="ev_ec6bed395c" className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                          {initialen(profileName(area.responsible_id))}
                        </span>
                        {profileName(area.responsible_id)}
                      </>
                    ) : '– niemand –'}
                  </button>
                ) : (
                  <span data-ev-id="ev_db678f732f" className="inline-flex items-center gap-1.5">
                    {area.responsible_id ? (
                      <>
                        <span data-ev-id="ev_ec6bed395c" className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                          {initialen(profileName(area.responsible_id))}
                        </span>
                        {profileName(area.responsible_id)}
                      </>
                    ) : '–'}
                  </span>
                )}
              </div>
              <div data-ev-id="ev_deputy_row" className="flex flex-wrap items-center gap-2">
                <span data-ev-id="ev_deputy_label">Stellvertretung:</span>
                {darfLeitung ? (
                  <button data-ev-id="ev_deputy_btn" type="button" onClick={() => setPicker({ art: 'deputy' })}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-input bg-card px-2 text-xs text-foreground">
                    {area.deputy_id ? profileName(area.deputy_id) : '– niemand –'}
                  </button>
                ) : (
                  <span data-ev-id="ev_deputy_name">{area.deputy_id ? profileName(area.deputy_id) : '–'}</span>
                )}
              </div>
            </div>
          ) : null}
        </div>
        {area && darfVerwalten ? (
          <div data-ev-id="ev_bf7976775f" data-bereichsmenu className="relative shrink-0">
            <button data-ev-id="ev_5198b865c3" type="button" aria-label="Bereichsmenü" onClick={() => setMenu((m) => !m)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
              <MoreVertical className="h-5 w-5" />
            </button>
            {menu ? (
              <div data-ev-id="ev_3564d28911" className="absolute right-0 top-full z-20 mt-1 w-64 rounded-lg border border-border bg-card py-1 shadow-lg">
                {darfVerwalten ? (
                  <button data-ev-id="ev_5199402200" type="button" onClick={() => { setMenu(false); setNeuerName(area.name); setUmbenennen(true); }}
                    className="flex min-h-11 w-full items-center px-3 text-left text-sm hover:bg-muted">
                    Umbenennen
                  </button>
                ) : null}
                {darfVerwalten ? (
                  <button data-ev-id="ev_toggle_conf" type="button"
                    onClick={() => { setMenu(false); lauf(() => updateArea(area.id, { confidential: !area.confidential })); }}
                    className="flex min-h-11 w-full flex-col items-start justify-center px-3 py-1.5 text-left text-sm hover:bg-muted">
                    <span data-ev-id="ev_toggle_conf_l">{area.confidential ? 'Nicht mehr vertraulich' : 'Vertraulich machen'}</span>
                    <span data-ev-id="ev_toggle_conf_h" className="text-xs font-normal text-muted-foreground text-pretty">
                      {area.confidential
                        ? 'Alle freigegebenen Personen sehen den Bereich wieder.'
                        : 'Nur Verwaltung, Leitung und bestätigte Helfer sehen Aufgaben und Namen.'}
                    </span>
                  </button>
                ) : null}
                {darfVerwalten ? (
                  <button data-ev-id="ev_toggle_aushang" type="button"
                    onClick={() => { setMenu(false); lauf(() => updateArea(area.id, { show_on_posting: !area.show_on_posting })); }}
                    className="flex min-h-11 w-full flex-col items-start justify-center px-3 py-1.5 text-left text-sm hover:bg-muted">
                    <span data-ev-id="ev_toggle_aushang_l">{area.show_on_posting ? 'Nicht am Aushang zeigen' : 'Am Aushang zeigen'}</span>
                    <span data-ev-id="ev_toggle_aushang_h" className="text-xs font-normal text-muted-foreground text-pretty">
                      {area.show_on_posting
                        ? 'Der Bereich erscheint nicht mehr auf dem gedruckten Aushang.'
                        : 'Der Bereich erscheint auf dem gedruckten Aushang (nur bei nicht vertraulichen Bereichen).'}
                    </span>
                  </button>
                ) : null}
                {darfVerwalten ? (
                  <button data-ev-id="ev_79713d3075" type="button" onClick={() => { setMenu(false); setLoeschenFrage(true); }}
                    className="flex min-h-11 w-full items-center px-3 text-left text-sm text-destructive hover:bg-muted">
                    Löschen
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {area && darfLeitung && anfragen.length > 0 ? (
        <div data-ev-id="ev_anfragen" className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-2">
          <p data-ev-id="ev_anfragen_t" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Mithilfe angefragt ({anfragen.length})
          </p>
          {anfragen.map((m) => (
            <div data-ev-id="ev_anfrage_row" key={m.id} className="flex items-center gap-2">
              <span data-ev-id="ev_anfrage_name" className="min-w-0 flex-1 truncate text-sm">{profileName(m.user_id)}</span>
              <Btn size="sm" variant="outline" onClick={() => lauf(() => updateAreaMember(m.id, { status: 'bestaetigt' }))}>
                Bestätigen
              </Btn>
              <Btn size="sm" variant="ghost" onClick={() => lauf(() => updateAreaMember(m.id, { status: 'abgelehnt' }))}>
                Ablehnen
              </Btn>
            </div>
          ))}
        </div>
      ) : null}

      {!vertraulich ? (
        <>
          <Progress value={f.prozent} />
          <p data-ev-id="ev_d642e2786c" className="text-xs text-muted-foreground">{f.erledigt} von {f.gesamt} Aufgaben erledigt</p>
        </>
      ) : null}

      {!vollerEinblick && !vertraulich ? (
        <div data-ev-id="ev_fremd_hinweis" className="flex flex-col gap-2">
          <p data-ev-id="ev_fremd_hinweis_t" className="text-sm text-muted-foreground text-pretty">
            Die Aufgaben sieht nur das Team dieses Bereichs.
          </p>
          {kannMithelfen ? (
            <div data-ev-id="ev_fremd_hilfe" className="flex flex-wrap items-center gap-2">
              {!meineAnfrage ? (
                <Btn size="sm" variant="outline" onClick={() => area && lauf(() => insertAreaMember({ event_id: event.id, area_id: area.id, user_id: rechte.userId as string }))}>
                  Ich helfe mit
                </Btn>
              ) : meineAnfrage.status === 'angefragt' ? (
                <>
                  <Badge tone="info">Angefragt</Badge>
                  <Btn size="sm" variant="ghost" onClick={() => lauf(() => deleteAreaMember(meineAnfrage.id))}>Zurückziehen</Btn>
                </>
              ) : meineAnfrage.status === 'abgelehnt' ? (
                <>
                  <Badge tone="danger">Abgelehnt</Badge>
                  <Btn size="sm" variant="ghost" onClick={() => area && lauf(async () => {
                    await deleteAreaMember(meineAnfrage.id);
                    await insertAreaMember({ event_id: event.id, area_id: area.id, user_id: rechte.userId as string });
                  })}>Erneut anfragen</Btn>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {darfBereich && vollerEinblick ? (
        <div data-ev-id="ev_1cbd9f1513" className="flex flex-col gap-2">
          <div data-ev-id="ev_1cbd9f1513r" className="flex items-start gap-2">
            <textarea data-ev-id="ev_519bccf373"
              rows={mehrzeilig ? Math.min(neueZeilen.length, 6) : 1}
              className={`${inputClass} min-h-11 resize-y py-2`}
              placeholder="Neue Aufgabe"
              value={neu}
              onChange={(e) => setNeu(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !mehrzeilig) { e.preventDefault(); aufgabeAnlegen(); } }}
            />
            <Btn variant="outline" onClick={aufgabeAnlegen} disabled={neueZeilen.length === 0} aria-label="Aufgabe anlegen">
              <Plus className="h-4 w-4" />
            </Btn>
          </div>
          {mehrzeilig ? (
            <div data-ev-id="ev_auf_vorschau" className="flex flex-col gap-1 rounded-xl border border-border bg-muted/40 p-2">
              <p data-ev-id="ev_auf_vorschau_t" className="text-sm font-medium">{neueZeilen.length} Aufgaben anlegen</p>
              <ol data-ev-id="ev_auf_vorschau_l" className="flex list-decimal flex-col gap-0.5 pl-5 text-sm text-muted-foreground">
                {neueZeilen.map((z, i) => <li data-ev-id="ev_auf_vorschau_i" key={i}>{z}</li>)}
              </ol>
              <div data-ev-id="ev_auf_vorschau_b" className="flex justify-end">
                <Btn onClick={aufgabeAnlegen}>{neueZeilen.length} Aufgaben anlegen</Btn>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {!vollerEinblick ? null : gruppen.length === 0 ? (
        <p data-ev-id="ev_6826c4d9be" className="py-6 text-center text-sm text-muted-foreground">
          {filter ? 'Keine Aufgaben für diesen Filter.' : 'Noch keine Aufgaben.'}
        </p>
      ) : (
        <div data-ev-id="ev_dfc74ffa1b" className="flex flex-col gap-3">
          {gruppen.map((g) => (
            <div data-ev-id="ev_926bc46816" key={g.key} className="flex flex-col gap-1">
              <p data-ev-id="ev_05e84d2d5d" className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${
                g.tone === 'danger' ? 'text-red-700' : g.tone === 'warn' ? 'text-amber-700' : 'text-muted-foreground'
              }`}>
                {g.label}
                <Badge tone={g.tone === 'danger' ? 'danger' : g.tone === 'warn' ? 'warn' : 'neutral'}>{g.tasks.length}</Badge>
              </p>
              {g.tasks.map((t) => zeile(t))}
            </div>
          ))}
        </div>
      )}

      {vollerEinblick && erledigte.length > 0 ? (
        <div data-ev-id="ev_ad452756aa" className="flex flex-col gap-1">
          <button data-ev-id="ev_f46ca70b82" type="button" onClick={() => setErledigtOffen((v) => !v)}
            className="flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground">
            {erledigtOffen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            {erledigte.length} erledigt
          </button>
          {erledigtOffen ? erledigte.map((t) => zeile(t)) : null}
        </div>
      ) : null}

      <PersonenAuswahl
        open={!!picker}
        title={picker?.art === 'responsible' ? 'Bereichsverantwortlich wählen'
          : picker?.art === 'deputy' ? 'Stellvertretung wählen'
          : 'Aufgabe zuweisen'}
        mode="single"
        profiles={profiles}
        value={pickerValue()}
        nurIds={picker?.art === 'assignee' ? freigegebenIds : undefined}
        allowNone
        noneLabel={picker?.art === 'assignee' ? 'Niemand' : '– niemand –'}
        onConfirm={pickerConfirm}
        onClose={() => setPicker(null)}
      />

      <EingabeDialog
        open={umbenennen}
        title="Bereich umbenennen"
        label="Name des Bereichs"
        wert={neuerName}
        onChange={setNeuerName}
        onCancel={() => setUmbenennen(false)}
        onConfirm={() => {
          const name = neuerName.trim();
          setUmbenennen(false);
          if (!area || !name || name === area.name) return;
          lauf(() => updateArea(area.id, { name }));
        }}
      />

      <Bestaetigung
        open={loeschenFrage}
        title="Bereich löschen?"
        text={area ? `„${area.name}“ wird gelöscht. Die Aufgaben bleiben erhalten und erscheinen unter „Ohne Bereich“.` : ''}
        confirmLabel="Löschen"
        cancelLabel="Zurück"
        variant="danger"
        onCancel={() => setLoeschenFrage(false)}
        onConfirm={() => {
          setLoeschenFrage(false);
          if (area) lauf(() => deleteArea(area.id));
        }}
      />

      <Sheet open={!!moveTask} title="In anderen Bereich verschieben" onClose={() => setMoveTask(null)}>
        <div data-ev-id="ev_bbb38fa8e4" className="flex flex-col gap-2">
          <p data-ev-id="ev_57d7929059" className="text-sm text-muted-foreground text-pretty">
            „{moveTask?.title}“ wird in den gewählten Bereich verschoben. Unteraufgaben wandern mit.
          </p>
          {ziele.length === 0 ? (
            <p data-ev-id="ev_82b5635130" className="text-sm text-muted-foreground">Kein anderer Bereich verfügbar.</p>
          ) : ziele.map((a) => (
            <button data-ev-id="ev_270352ea1d" key={a.id} type="button"
              onClick={() => { const t = moveTask; setMoveTask(null); if (t) onMove(t.id, a.id); }}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-left text-sm hover:bg-muted">
              <BereichSymbol name={a.name} />
              <span data-ev-id="ev_0442d513e2" className="min-w-0 flex-1 truncate">{a.name}</span>
            </button>
          ))}
        </div>
      </Sheet>
    </Card>
  );
}
