import { useEffect, useMemo, useState } from 'react';
import { Camera, Check, Loader2, Trash2, X } from 'lucide-react';
import { Badge, Btn, Card, Feld, Sheet, inputClass } from '@/components/veranstaltungen/ui';
import { ladeFotoHoch, loescheFotoDatei, signierteLinks } from '@/components/veranstaltungen/fotos';
import {
  deleteHelper, deletePhotoRow, deleteTask, insertHelper, insertPhoto, updateTask,
} from '@/hooks/use-veranstaltung';
import {
  TASK_STATUS_LABEL, formatDatumKurz, todayVienna,
  type AreaRow, type EventRow, type HelperRow, type MemberRow, type PhotoRow,
  type ProfileLite, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

const MAX_FOTOS = 10;

export function AufgabeSheet({
  event, task, areas, tasks, helpers, photos, members, profiles, rechte, profileName,
  onClose, onChanged, onFehler,
}: {
  event: EventRow; task: TaskRow; areas: AreaRow[]; tasks: TaskRow[]; helpers: HelperRow[];
  photos: PhotoRow[]; members: MemberRow[]; profiles: ProfileLite[]; rechte: Rechte;
  profileName: (id: string | null | undefined) => string;
  onClose: () => void; onChanged: () => void; onFehler: (m: string) => void;
}) {
  const [notiz, setNotiz] = useState(task.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [fotoBusy, setFotoBusy] = useState(false);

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
  const waehlbarePersonen = useMemo(
    () => profiles.filter((p) => freigegeben.includes(p.id) || p.id === event.responsible_id || p.id === event.deputy_id),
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

  return (
    <Sheet open title={task.title} onClose={onClose}>
      <div data-ev-id="ev_7f3b1c527a" className="flex flex-col gap-4">
        <div data-ev-id="ev_52b150e15c" className="flex flex-wrap items-center gap-2">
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
          <div data-ev-id="ev_68ff4dd64f" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Btn variant={task.status === 'uebernommen' ? 'primary' : 'outline'} disabled={busy}
              onClick={() => statusSetzen('uebernommen')}>
              <Check className="h-4 w-4" /> Übernehme ich
            </Btn>
            <Btn variant={task.status === 'abgelehnt' ? 'danger' : 'outline'} disabled={busy}
              onClick={() => statusSetzen('abgelehnt')}>
              <X className="h-4 w-4" /> Kann nicht
            </Btn>
            <Btn variant={task.status === 'erledigt' ? 'success' : 'outline'} disabled={busy}
              onClick={() => statusSetzen(task.status === 'erledigt' ? 'offen' : 'erledigt')}>
              <Check className="h-4 w-4" /> {task.status === 'erledigt' ? 'Doch nicht erledigt' : 'Erledigt'}
            </Btn>
          </div>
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

        <Feld label="Notiz">
          <textarea data-ev-id="ev_91e2824d71"
            className={`${inputClass} min-h-20 py-2`}
            value={notiz}
            disabled={!darfAendern}
            onChange={(e) => setNotiz(e.target.value)}
            onBlur={() => { if (darfAendern && notiz !== (task.notes ?? '')) lauf(() => updateTask(task.id, { notes: notiz || null })); }}
          />
        </Feld>

        <div data-ev-id="ev_bb4937dac0" className="grid gap-3 sm:grid-cols-2">
          <Feld label="Termin">
            <input data-ev-id="ev_a0095dd5e5"
              type="date"
              className={inputClass}
              disabled={!darfAendern}
              value={task.due_date ?? ''}
              onChange={(e) => lauf(() => updateTask(task.id, { due_date: e.target.value || null, due_date_clamped: false }))}
            />
          </Feld>
          <Feld label="Zugewiesen an">
            <select data-ev-id="ev_4b4a526dc5"
              className={inputClass}
              disabled={!darfBereich}
              value={task.assignee_id ?? ''}
              onChange={(e) => lauf(() => updateTask(task.id, { assignee_id: e.target.value || null }))}
            >
              <option data-ev-id="ev_38226ddc80" value="">– niemand –</option>
              {waehlbarePersonen.map((p) => <option data-ev-id="ev_52a206c4f7" key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          </Feld>
        </div>

        <div data-ev-id="ev_710f15a1c2" className="flex flex-col gap-2">
          <p data-ev-id="ev_2852b2739a" className="text-sm font-medium">Helfer</p>
          {taskHelfer.length === 0 ? <p data-ev-id="ev_c4c96a796c" className="text-sm text-muted-foreground">Noch keine Helfer.</p> : null}
          <div data-ev-id="ev_fff1e2d533" className="flex flex-wrap gap-2">
            {taskHelfer.map((h) => (
              <span data-ev-id="ev_ff1054705c" key={h.id} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm">
                {profileName(h.user_id)}
                {darfAendern ? (
                  <button data-ev-id="ev_99cd7cf2fd" type="button" aria-label="Helfer entfernen" disabled={busy}
                    onClick={() => lauf(() => deleteHelper(h.id))} className="text-muted-foreground">
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </span>
            ))}
          </div>
          {darfAendern ? (
            <select data-ev-id="ev_2481d6e7f9"
              className={inputClass}
              value=""
              onChange={(e) => { if (e.target.value) lauf(() => insertHelper({ event_id: event.id, task_id: task.id, user_id: e.target.value, created_by: meineId })); }}
            >
              <option data-ev-id="ev_81cd7e68df" value="">Helfer hinzufügen …</option>
              {waehlbarePersonen.filter((p) => !taskHelfer.some((h) => h.user_id === p.id)).map((p) => (
                <option data-ev-id="ev_af67ad2733" key={p.id} value={p.id}>{p.full_name}</option>
              ))}
            </select>
          ) : null}
        </div>

        <div data-ev-id="ev_6126c85fdb" className="flex flex-col gap-2">
          <p data-ev-id="ev_5cfab4ec12" className="text-sm font-medium">Fotos ({taskFotos.length}/{MAX_FOTOS})</p>
          <div data-ev-id="ev_28cad9a18b" className="grid grid-cols-3 gap-2">
            {taskFotos.map((p) => (
              <div data-ev-id="ev_f7c5edfc21" key={p.id} className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                {urls[p.storage_path] ? (
                  <img data-ev-id="ev_e4502592b0" src={urls[p.storage_path]} alt="Foto zur Aufgabe" className="h-full w-full object-cover" />
                ) : null}
                {darfAendern ? (
                  <button data-ev-id="ev_5f84baeb20" type="button" aria-label="Foto löschen" disabled={fotoBusy}
                    onClick={() => fotoLoeschen(p)}
                    className="absolute right-1 top-1 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white">
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
          {darfAendern && taskFotos.length < MAX_FOTOS ? (
            <label data-ev-id="ev_24d67beb62" className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium">
              {fotoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
              Foto aufnehmen
              <input data-ev-id="ev_ea485eb7be"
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
          <Btn variant="danger" disabled={busy} onClick={() => {
            if (!window.confirm(`Aufgabe „${task.title}“ wirklich löschen?`)) return;
            lauf(async () => { await deleteTask(task.id); onClose(); });
          }}>
            <Trash2 className="h-4 w-4" /> Aufgabe löschen
          </Btn>
        ) : null}
      </div>
    </Sheet>
  );
}
