import { useEffect, useMemo, useState } from 'react';
import { Camera, Check, ChevronDown, Loader2, Plus, Trash2, X } from 'lucide-react';
import {
  Badge, Bestaetigung, Btn, Card, Feld, TextBtn, inputClass,
} from '@/components/veranstaltungen/ui';
import { PersonenAuswahl } from '@/components/veranstaltungen/PersonenAuswahl';
import { ladeFotoHoch, loescheFotoDatei, signierteLinks } from '@/components/veranstaltungen/fotos';
import {
  deleteHelper, deletePhotoRow, deleteTask, insertHelper, insertPhoto, insertTask, updateTask,
} from '@/hooks/use-veranstaltung';
import {
  TASK_STATUS_LABEL, formatDatumKurz, todayVienna,
  type AreaRow, type EventRow, type HelperRow, type MemberRow, type PhotoRow,
  type ProfileLite, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

const MAX_FOTOS = 10;

export function AufgabeInhalt({
  event, task, areas, tasks, helpers, photos, members, profiles, rechte, profileName,
  onClose, onChanged, onFehler,
}: {
  event: EventRow; task: TaskRow; areas: AreaRow[]; tasks: TaskRow[]; helpers: HelperRow[];
  photos: PhotoRow[]; members: MemberRow[]; profiles: ProfileLite[]; rechte: Rechte;
  profileName: (id: string | null | undefined) => string;
  onClose: () => void; onChanged: () => void; onFehler: (m: string) => void;
}) {
  const [titel, setTitel] = useState(task.title);
  const [notiz, setNotiz] = useState(task.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [fotoBusy, setFotoBusy] = useState(false);
  const [subText, setSubText] = useState('');
  const [loeschenFrage, setLoeschenFrage] = useState(false);
  const [personOffen, setPersonOffen] = useState<'assignee' | 'helpers' | null>(null);

  const heute = todayVienna();
  const meineId = rechte.userId;
  const darfAendern = rechte.darfAufgabe(event, task, areas, helpers);
  const darfBereich = rechte.darfBereich(event, task.area_id, areas);
  const taskFotos = photos.filter((p) => p.task_id === task.id);
  const taskHelfer = helpers.filter((h) => h.task_id === task.id);
  const unteraufgaben = tasks.filter((t) => t.parent_task_id === task.id);
  const offeneUnteraufgaben = unteraufgaben.filter((t) => t.status !== 'erledigt').length;

  const freigegeben = useMemo(
    () => members.filter((m) => m.status === 'freigegeben').map((m) => m.user_id),
    [members],
  );
  const waehlbareIds = useMemo(
    () => profiles.filter((p) => freigegeben.includes(p.id) || p.id === event.responsible_id || p.id === event.deputy_id).map((p) => p.id),
    [profiles, freigegeben, event.responsible_id, event.deputy_id],
  );

  const pfadKey = taskFotos.map((p) => p.storage_path).join('|');

  useEffect(() => {
    let alive = true;
    signierteLinks(pfadKey ? pfadKey.split('|') : []).then((u) => { if (alive) setUrls(u); });
    return () => { alive = false; };
  }, [pfadKey]);

  const lauf = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try { await fn(); onChanged(); }
    catch (e) { onFehler(e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'); }
    finally { setBusy(false); }
  };

  const statusSetzen = (status: string) => lauf(async () => {
    const patch: Record<string, unknown> = { status };
    if (status === 'erledigt') { patch.completed_at = new Date().toISOString(); patch.completed_by = meineId; }
    else { patch.completed_at = null; patch.completed_by = null; }
    if (status === 'uebernommen' && !task.assignee_id) patch.assignee_id = meineId;
    await updateTask(task.id, patch);
  });

  const titelSpeichern = () => {
    const neu = titel.trim();
    if (!neu || neu === task.title) { setTitel(task.title); return; }
    lauf(() => updateTask(task.id, { title: neu }));
  };

  const unteraufgabeAnlegen = () => {
    const t = subText.trim();
    if (!t) return;
    lauf(async () => {
      await insertTask({
        event_id: event.id, parent_task_id: task.id, title: t,
        assignee_id: meineId, created_by: meineId,
      });
      setSubText('');
    });
  };

  const fotoHochladen = async (file: File) => {
    if (taskFotos.length >= MAX_FOTOS) { onFehler(`Höchstens ${MAX_FOTOS} Fotos pro Aufgabe.`); return; }
    setFotoBusy(true);
    try {
      const pfad = await ladeFotoHoch(event.id, task.id, file);
      await insertPhoto({ event_id: event.id, task_id: task.id, storage_path: pfad, uploaded_by: meineId });
      onChanged();
    } catch (e) {
      onFehler(e instanceof Error ? e.message : 'Foto konnte nicht hochgeladen werden.');
    } finally { setFotoBusy(false); }
  };

  const fotoLoeschen = async (p: PhotoRow) => {
    setFotoBusy(true);
    try {
      await deletePhotoRow(p.id);
      await loescheFotoDatei(p.storage_path);
      onChanged();
    } catch (e) {
      onFehler(e instanceof Error ? e.message : 'Foto konnte nicht gelöscht werden.');
    } finally { setFotoBusy(false); }
  };

  const helferSpeichern = (ids: string[]) => {
    setPersonOffen(null);
    const alt = taskHelfer.map((h) => h.user_id);
    const neu = ids.filter((id) => !alt.includes(id));
    const weg = taskHelfer.filter((h) => !ids.includes(h.user_id));
    if (neu.length === 0 && weg.length === 0) return;
    lauf(async () => {
      for (const id of neu) {
        await insertHelper({ event_id: event.id, task_id: task.id, user_id: id, created_by: meineId });
      }
      for (const h of weg) await deleteHelper(h.id);
    });
  };

  return (
    <>
      <div data-ev-id="ev_389b750a3b" className="flex flex-col gap-4">
        {darfAendern ? (
          <Feld label="Titel">
            <input data-ev-id="ev_a5d8705d82" className={inputClass} value={titel}
              onChange={(e) => setTitel(e.target.value)}
              onBlur={titelSpeichern}
              onKeyDown={(e) => { if (e.key === 'Enter') titelSpeichern(); }} />
          </Feld>
        ) : (
          <p data-ev-id="ev_ab7096d40b" className="text-base font-semibold text-pretty">{task.title}</p>
        )}

        <div data-ev-id="ev_6dd28260af" className="flex flex-wrap items-center gap-2">
          <Badge tone={task.status === 'erledigt' ? 'ok' : task.status === 'abgelehnt' ? 'danger' : 'neutral'}>
            {TASK_STATUS_LABEL[task.status] ?? task.status}
          </Badge>
          {task.due_date ? (
            <Badge tone={task.due_date < heute && task.status !== 'erledigt' ? 'danger' : 'neutral'}>
              {formatDatumKurz(task.due_date)}{task.due_date_clamped ? ' · auf heute gesetzt' : ''}
            </Badge>
          ) : null}
          {task.assignee_id ? <Badge tone="info">{profileName(task.assignee_id)}</Badge> : null}
        </div>

        {darfAendern ? (
          task.status === 'erledigt' ? (
            <Btn variant="outline" disabled={busy} onClick={() => statusSetzen('offen')}>
              Doch nicht erledigt
            </Btn>
          ) : task.status === 'uebernommen' ? (
            <div data-ev-id="ev_8b73a79b48" className="flex items-center gap-2">
              <Btn variant="success" className="flex-1 whitespace-nowrap" disabled={busy} onClick={() => statusSetzen('erledigt')}>
                <Check className="h-4 w-4" /> Erledigt
              </Btn>
              <TextBtn onClick={() => statusSetzen('offen')}>Doch nicht</TextBtn>
            </div>
          ) : (
            <div data-ev-id="ev_c9c895304b" className="flex flex-wrap gap-2">
              <Btn variant="outline" className="flex-1 whitespace-nowrap" disabled={busy} onClick={() => statusSetzen('uebernommen')}>
                Übernehme ich
              </Btn>
              {task.status === 'offen' ? (
                <Btn variant="outline" className="flex-1 whitespace-nowrap" disabled={busy} onClick={() => statusSetzen('abgelehnt')}>
                  <X className="h-4 w-4" /> Kann nicht
                </Btn>
              ) : null}
              <Btn variant="success" className="flex-1 whitespace-nowrap" disabled={busy} onClick={() => statusSetzen('erledigt')}>
                <Check className="h-4 w-4" /> Erledigt
              </Btn>
            </div>
          )
        ) : null}

        {task.status !== 'erledigt' && unteraufgaben.length > 0 && offeneUnteraufgaben === 0 ? (
          <Card className="border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            Alle Unteraufgaben sind erledigt.
            {darfAendern ? (
              <Btn className="mt-2 w-full" variant="success" onClick={() => statusSetzen('erledigt')}>
                Aufgabe abhaken
              </Btn>
            ) : null}
          </Card>
        ) : null}

        <div data-ev-id="ev_56ec79d09e" className="flex flex-col gap-2">
          <p data-ev-id="ev_257f5b49d9" className="text-sm font-medium">Unteraufgaben</p>
          {unteraufgaben.length === 0 ? (
            <p data-ev-id="ev_b47abd01c7" className="text-sm text-muted-foreground">Keine Unteraufgaben.</p>
          ) : (
            <div data-ev-id="ev_618f5377d3" className="flex flex-col gap-1">
              {unteraufgaben.map((s) => (
                <div data-ev-id="ev_8a9f30828e" key={s.id} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                  <span data-ev-id="ev_7063374484" className="flex-1 text-pretty">{s.title}</span>
                  <Badge tone={s.status === 'erledigt' ? 'ok' : 'neutral'}>
                    {TASK_STATUS_LABEL[s.status] ?? s.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
          {darfAendern ? (
            <div data-ev-id="ev_e25984283c" className="flex gap-2">
              <input data-ev-id="ev_42426b0c23" className={inputClass} placeholder="Unteraufgabe …" value={subText}
                onChange={(e) => setSubText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') unteraufgabeAnlegen(); }} />
              <Btn variant="outline" disabled={busy || !subText.trim()} onClick={unteraufgabeAnlegen} aria-label="Unteraufgabe anlegen">
                <Plus className="h-4 w-4" />
              </Btn>
            </div>
          ) : null}
        </div>

        <Feld label="Notiz">
          <textarea data-ev-id="ev_28d2796cfe"
            className={`${inputClass} min-h-20 py-2`}
            value={notiz}
            disabled={!darfAendern}
            onChange={(e) => setNotiz(e.target.value)}
            onBlur={() => { if (darfAendern && notiz !== (task.notes ?? '')) lauf(() => updateTask(task.id, { notes: notiz || null })); }}
          />
        </Feld>

        <div data-ev-id="ev_0ae83e42d0" className="grid gap-3 sm:grid-cols-2">
          <Feld label="Termin">
            <input data-ev-id="ev_38d206d653"
              type="date"
              className={inputClass}
              disabled={!darfAendern}
              value={task.due_date ?? ''}
              onChange={(e) => lauf(() => updateTask(task.id, { due_date: e.target.value || null, due_date_clamped: false }))}
            />
          </Feld>
          <Feld label="Zugewiesen an">
            <button data-ev-id="ev_ai_assignee" type="button" disabled={!darfBereich}
              onClick={() => setPersonOffen('assignee')}
              className={`${inputClass} flex items-center justify-between gap-2 text-left disabled:opacity-60`}>
              <span data-ev-id="ev_ai_assignee_t" className="min-w-0 truncate">
                {task.assignee_id ? profileName(task.assignee_id) : '– niemand –'}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            </button>
          </Feld>
        </div>

        <div data-ev-id="ev_58ae88e8b2" className="flex flex-col gap-2">
          <p data-ev-id="ev_6af0075bd3" className="text-sm font-medium">Helfer</p>
          {taskHelfer.length === 0 ? <p data-ev-id="ev_6e55babbf0" className="text-sm text-muted-foreground">Noch keine Helfer.</p> : null}
          <div data-ev-id="ev_b5277c2d0e" className="flex flex-wrap gap-2">
            {taskHelfer.map((h) => (
              <span data-ev-id="ev_31cf84100f" key={h.id} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm">
                {profileName(h.user_id)}
                {darfAendern ? (
                  <button data-ev-id="ev_a25d9f7ef1" type="button" aria-label="Helfer entfernen" disabled={busy}
                    onClick={() => lauf(() => deleteHelper(h.id))} className="inline-flex h-7 w-7 items-center justify-center text-muted-foreground">
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </span>
            ))}
          </div>
          {darfAendern ? (
            <Btn variant="outline" onClick={() => setPersonOffen('helpers')}>
              <Plus className="h-4 w-4" /> Helfer wählen
            </Btn>
          ) : null}
        </div>

        <div data-ev-id="ev_6e42290c6e" className="flex flex-col gap-2">
          <p data-ev-id="ev_219f67cf29" className="text-sm font-medium">Fotos ({taskFotos.length}/{MAX_FOTOS})</p>
          <div data-ev-id="ev_f2d5afbf28" className="grid grid-cols-3 gap-2">
            {taskFotos.map((p) => (
              <div data-ev-id="ev_b8d5404deb" key={p.id} className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                {urls[p.storage_path] ? (
                  <img data-ev-id="ev_03313d48e1" src={urls[p.storage_path]} alt="Foto zur Aufgabe" className="h-full w-full object-cover" />
                ) : null}
                {darfAendern ? (
                  <button data-ev-id="ev_6df671d2c4" type="button" aria-label="Foto löschen" disabled={fotoBusy}
                    onClick={() => fotoLoeschen(p)}
                    className="absolute right-1 top-1 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white">
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
          {darfAendern && taskFotos.length < MAX_FOTOS ? (
            <label data-ev-id="ev_572b98aa72" className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium">
              {fotoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
              Foto aufnehmen
              <input data-ev-id="ev_087aa47946"
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) fotoHochladen(f); e.target.value = ''; }}
              />
            </label>
          ) : null}
        </div>

        {darfBereich ? (
          <div data-ev-id="ev_4edb874aeb" className="flex justify-start">
            <TextBtn tone="danger" onClick={() => setLoeschenFrage(true)}>Aufgabe löschen</TextBtn>
          </div>
        ) : null}
      </div>

      <PersonenAuswahl
        open={personOffen === 'assignee'}
        title="Aufgabe zuweisen"
        mode="single"
        profiles={profiles}
        nurIds={waehlbareIds}
        value={task.assignee_id ? [task.assignee_id] : []}
        allowNone
        onClose={() => setPersonOffen(null)}
        onConfirm={(ids) => { setPersonOffen(null); lauf(() => updateTask(task.id, { assignee_id: ids[0] ?? null })); }}
      />

      <PersonenAuswahl
        open={personOffen === 'helpers'}
        title="Helfer wählen"
        mode="multi"
        profiles={profiles}
        nurIds={waehlbareIds}
        value={taskHelfer.map((h) => h.user_id)}
        confirmLabel={(n) => `${n} ${n === 1 ? 'Helfer' : 'Helfer'} übernehmen`}
        onClose={() => setPersonOffen(null)}
        onConfirm={helferSpeichern}
      />

      <Bestaetigung
        open={loeschenFrage}
        title="Aufgabe löschen?"
        text={`„${task.title}“ wird mit ihren Unteraufgaben gelöscht.`}
        confirmLabel="Löschen"
        cancelLabel="Zurück"
        variant="danger"
        onCancel={() => setLoeschenFrage(false)}
        onConfirm={() => {
          setLoeschenFrage(false);
          lauf(async () => { await deleteTask(task.id); onClose(); });
        }}
      />
    </>
  );
}
