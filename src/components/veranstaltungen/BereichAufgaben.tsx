import { useState } from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronRight, MoreVertical, Plus } from 'lucide-react';
import { Badge, Bestaetigung, Btn, Card, EingabeDialog, Progress, Sheet, inputClass } from '@/components/veranstaltungen/ui';
import { BereichSymbol } from '@/components/veranstaltungen/BereichSymbol';
import { deleteArea, insertTask, updateArea } from '@/hooks/use-veranstaltung';
import {
  fortschritt, formatDatumKurz, gruppiereAufgaben, initialen, istUeberfaellig,
  type AreaRow, type EventRow, type HelperRow, type MemberRow, type ProfileLite, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

export function BereichAufgaben({
  event, area, areas, tasks, helpers, members, profiles, rechte, profileName, heute, filter,
  onOpenTask, onStatus, onChanged, onFehler, onDragStart, onDragEnd, dragTaskId, onAssign, onMove,
}: {
  event: EventRow; area: AreaRow | null; areas: AreaRow[]; tasks: TaskRow[]; helpers: HelperRow[];
  members: MemberRow[]; profiles: ProfileLite[]; rechte: Rechte;
  profileName: (id: string | null | undefined) => string;
  heute: string; filter: 'heute' | 'ohne' | null;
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
  const [zuweisenId, setZuweisenId] = useState<string | null>(null);
  const [erledigtOffen, setErledigtOffen] = useState(false);
  const [moveTask, setMoveTask] = useState<TaskRow | null>(null);
  const [moveMenuId, setMoveMenuId] = useState<string | null>(null);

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
  const f = fortschritt(bereichTasks);
  const darfBereich = area ? rechte.darfBereich(event, area.id, areas) : rechte.darfBearbeiten(event);
  const darfVerwalten = rechte.darfBearbeiten(event);
  const freigegeben = profiles.filter((p) => members.some((m) => m.user_id === p.id && m.status === 'freigegeben')
    || p.id === event.responsible_id || p.id === event.deputy_id);

  const lauf = async (fn: () => Promise<unknown>) => {
    try { await fn(); onChanged(); }
    catch (e) { onFehler(e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'); }
  };

  const aufgabeAnlegen = () => {
    const titel = neu.trim();
    if (!titel) return;
    lauf(async () => {
      await insertTask({
        event_id: event.id, area_id: area?.id ?? null, title: titel, created_by: rechte.userId,
        assignee_id: area?.responsible_id ?? null,
      });
      setNeu('');
    });
  };

  const zeile = (t: TaskRow, tief = false) => {
    const subs = tasks.filter((x) => x.parent_task_id === t.id);
    const ueberfaellig = istUeberfaellig(t, heute);
    const darf = rechte.darfAufgabe(event, t, areas, helpers);
    const erledigt = t.status === 'erledigt';
    const person = t.assignee_id ? profileName(t.assignee_id) : '';
    const zeigeZuweisen = zuweisenId === t.id;
    const zeigeMoveMenu = moveMenuId === t.id;
    const darfVerschieben = darfVerwalten && !tief;
    return (
      <div data-ev-id="ev_d555b037fe" key={t.id} className={tief ? 'pl-6' : ''}>
        <div data-ev-id="ev_ccfa4ff391"
          className="flex min-h-11 items-center gap-1 rounded-lg hover:bg-muted/60"
          draggable={darfVerschieben}
          onDragStart={(e) => { if (!darfVerschieben) return; e.dataTransfer.effectAllowed = 'move'; onDragStart(t.id); }}
          onDragEnd={onDragEnd}
        >
          {darf ? (
            <button data-ev-id="ev_9de2460026"
              type="button"
              aria-label={erledigt ? `„${t.title}“ wieder öffnen` : `„${t.title}“ erledigt`}
              onClick={() => onStatus(t, erledigt ? 'offen' : 'erledigt')}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center"
            >
              <span data-ev-id="ev_bd178a10eb" className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                erledigt ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-muted-foreground/40'
              }`}>
                {erledigt ? <Check className="h-4 w-4" /> : null}
              </span>
            </button>
          ) : (
            <span data-ev-id="ev_7aaa8a3b91" className="inline-flex h-11 w-11 shrink-0 items-center justify-center">
              <span data-ev-id="ev_edeb82640c" className={`h-2.5 w-2.5 rounded-full ${erledigt ? 'bg-emerald-500' : 'bg-muted-foreground/40'}`} />
            </span>
          )}

          <button data-ev-id="ev_1b3796356d" type="button" onClick={() => onOpenTask(t.id)}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 text-left">
            <span data-ev-id="ev_1e4513086a" className="min-w-0 flex-1 text-sm text-pretty">
              <span data-ev-id="ev_78b56a0dc0" className={erledigt ? 'line-through text-muted-foreground' : ''}>{t.title}</span>
              {subs.length > 0 ? (
                <span data-ev-id="ev_02eac4db89" className="ml-1 text-xs text-muted-foreground">
                  {subs.filter((s) => s.status === 'erledigt').length}/{subs.length}
                </span>
              ) : null}
            </span>
            {t.due_date ? (
              <span data-ev-id="ev_79a7a4e1c8" className={`shrink-0 text-xs ${ueberfaellig ? 'font-medium text-red-700' : 'text-muted-foreground'}`}>
                {ueberfaellig ? <AlertTriangle className="mr-0.5 inline h-3 w-3" aria-hidden="true" /> : null}
                {formatDatumKurz(t.due_date)}
              </span>
            ) : null}
          </button>

          {t.assignee_id ? (
            <button data-ev-id="ev_43e49eabc6" type="button" title={person} aria-label={`Zugewiesen an ${person}`}
              onClick={() => setZuweisenId(zeigeZuweisen ? null : t.id)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center">
              <span data-ev-id="ev_0028d3ea90" className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {initialen(person)}
              </span>
            </button>
          ) : (
            <button data-ev-id="ev_b2ee317089" type="button" onClick={() => setZuweisenId(zeigeZuweisen ? null : t.id)}
              className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-dashed border-muted-foreground/50 px-2 text-xs text-muted-foreground">
              Zuweisen
            </button>
          )}

          {darfVerschieben ? (
            <div data-ev-id="ev_2b37ce3f10" className="relative shrink-0">
              <button data-ev-id="ev_d6f9452523" type="button" aria-label={`Menü für „${t.title}“`}
                onClick={() => setMoveMenuId(zeigeMoveMenu ? null : t.id)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
                <MoreVertical className="h-4 w-4" />
              </button>
              {zeigeMoveMenu ? (
                <div data-ev-id="ev_663389d659" className="absolute right-0 top-full z-20 mt-1 w-56 rounded-lg border border-border bg-card py-1 shadow-lg">
                  <button data-ev-id="ev_bb513b9058" type="button"
                    onClick={() => { setMoveMenuId(null); setMoveTask(t); }}
                    className="flex min-h-11 w-full items-center px-3 text-left text-sm hover:bg-muted">
                    In anderen Bereich verschieben
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {zeigeZuweisen ? (
          <div data-ev-id="ev_f56bfc022e" className="mb-1 flex flex-wrap gap-1 rounded-lg border border-border bg-card p-2">
            {freigegeben.map((p) => (
              <button data-ev-id="ev_d0c558f5e0" key={p.id} type="button"
                onClick={() => { setZuweisenId(null); onAssign(t, p.id); }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-3 text-xs">
                <span data-ev-id="ev_d1193ea944" className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-[10px] font-semibold">
                  {initialen(p.full_name)}
                </span>
                {p.full_name}
              </button>
            ))}
            {t.assignee_id ? (
              <button data-ev-id="ev_63ffdef5ea" type="button" onClick={() => { setZuweisenId(null); onAssign(t, null); }}
                className="inline-flex min-h-11 items-center rounded-full border border-border px-3 text-xs text-muted-foreground">
                Niemand
              </button>
            ) : null}
          </div>
        ) : null}

        {subs.map((s) => zeile(s, true))}
      </div>
    );
  };

  const ziele = areas.filter((a) => a.id !== area?.id && rechte.darfBereich(event, a.id, areas));

  return (
    <Card className="flex flex-col gap-3 p-3">
      <div data-ev-id="ev_873617a8ce" className="flex items-start gap-2">
        <span data-ev-id="ev_8c3a1cbe7b" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <BereichSymbol name={area?.name ?? 'Ohne Bereich'} className="h-4 w-4" />
        </span>
        <div data-ev-id="ev_ea6102883b" className="min-w-0 flex-1">
          <h2 data-ev-id="ev_19a2015704" className="text-base font-semibold text-balance">{area?.name ?? 'Ohne Bereich'}</h2>
          {area ? (
            <div data-ev-id="ev_4cf1c76d9d" className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span data-ev-id="ev_0d5c8a9c3b">Bereichsverantwortlich:</span>
              {darfVerwalten ? (
                <select data-ev-id="ev_6d86d4a4c9"
                  aria-label="Bereichsverantwortlich"
                  className="min-h-11 min-w-0 max-w-full rounded-lg border border-input bg-card px-2 text-xs"
                  value={area.responsible_id ?? ''}
                  onChange={(e) => lauf(() => updateArea(area.id, { responsible_id: e.target.value || null }))}
                >
                  <option data-ev-id="ev_14fdf4580a" value="">– niemand –</option>
                  {profiles.filter((p) => p.is_active !== false).map((p) => (
                    <option data-ev-id="ev_d1d840bc10" key={p.id} value={p.id}>{p.full_name}</option>
                  ))}
                </select>
              ) : (
                <span data-ev-id="ev_355c97d297" className="inline-flex items-center gap-1.5">
                  {area.responsible_id ? (
                    <>
                      <span data-ev-id="ev_a307d2c055" className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                        {initialen(profileName(area.responsible_id))}
                      </span>
                      {profileName(area.responsible_id)}
                    </>
                  ) : '–'}
                </span>
              )}
            </div>
          ) : null}
        </div>
        {area && darfVerwalten ? (
          <div data-ev-id="ev_79e4b4835c" className="relative shrink-0">
            <button data-ev-id="ev_21e86de179" type="button" aria-label="Bereichsmenü" onClick={() => setMenu((m) => !m)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
              <MoreVertical className="h-5 w-5" />
            </button>
            {menu ? (
              <div data-ev-id="ev_279649c9ea" className="absolute right-0 top-full z-20 mt-1 w-48 rounded-lg border border-border bg-card py-1 shadow-lg">
                <button data-ev-id="ev_16f8af6ad1" type="button" onClick={() => { setMenu(false); setNeuerName(area.name); setUmbenennen(true); }}
                  className="flex min-h-11 w-full items-center px-3 text-left text-sm hover:bg-muted">
                  Umbenennen
                </button>
                <button data-ev-id="ev_8a651a48ac" type="button" onClick={() => { setMenu(false); setLoeschenFrage(true); }}
                  className="flex min-h-11 w-full items-center px-3 text-left text-sm text-destructive hover:bg-muted">
                  Löschen
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <Progress value={f.prozent} />
      <p data-ev-id="ev_5a1be02fc8" className="text-xs text-muted-foreground">{f.erledigt} von {f.gesamt} Aufgaben erledigt</p>

      {darfBereich ? (
        <div data-ev-id="ev_22e4841632" className="flex gap-2">
          <input data-ev-id="ev_e98d2dc70b"
            className={inputClass}
            placeholder="Neue Aufgabe"
            value={neu}
            onChange={(e) => setNeu(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') aufgabeAnlegen(); }}
          />
          <Btn variant="outline" onClick={aufgabeAnlegen} disabled={!neu.trim()} aria-label="Aufgabe anlegen">
            <Plus className="h-4 w-4" />
          </Btn>
        </div>
      ) : null}

      {gruppen.length === 0 ? (
        <p data-ev-id="ev_b80bec0ee8" className="py-6 text-center text-sm text-muted-foreground">
          {filter ? 'Keine Aufgaben für diesen Filter.' : 'Noch keine Aufgaben.'}
        </p>
      ) : (
        <div data-ev-id="ev_d61031d854" className="flex flex-col gap-3">
          {gruppen.map((g) => (
            <div data-ev-id="ev_e3928098aa" key={g.key} className="flex flex-col gap-1">
              <p data-ev-id="ev_a9fb2644c0" className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${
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

      {erledigte.length > 0 ? (
        <div data-ev-id="ev_1e762cb2c4" className="flex flex-col gap-1">
          <button data-ev-id="ev_61dc6740ee" type="button" onClick={() => setErledigtOffen((v) => !v)}
            className="flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground">
            {erledigtOffen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            {erledigte.length} erledigt
          </button>
          {erledigtOffen ? erledigte.map((t) => zeile(t)) : null}
        </div>
      ) : null}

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
        <div data-ev-id="ev_99571e671c" className="flex flex-col gap-2">
          <p data-ev-id="ev_3ea07dcefd" className="text-sm text-muted-foreground text-pretty">
            „{moveTask?.title}“ wird in den gewählten Bereich verschoben. Unteraufgaben wandern mit.
          </p>
          {ziele.length === 0 ? (
            <p data-ev-id="ev_52f761e778" className="text-sm text-muted-foreground">Kein anderer Bereich verfügbar.</p>
          ) : ziele.map((a) => (
            <button data-ev-id="ev_5c47c5f024" key={a.id} type="button"
              onClick={() => { const t = moveTask; setMoveTask(null); if (t) onMove(t.id, a.id); }}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-left text-sm hover:bg-muted">
              <BereichSymbol name={a.name} />
              <span data-ev-id="ev_3715218737" className="min-w-0 flex-1 truncate">{a.name}</span>
            </button>
          ))}
        </div>
      </Sheet>
    </Card>
  );
}
