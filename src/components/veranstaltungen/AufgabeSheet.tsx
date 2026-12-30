import { useEffect, useMemo, useState } from 'react';
import { Camera, Check, Loader2, Plus, Trash2, X } from 'lucide-react';
import {
  Badge, Bestaetigung, Btn, Card, Feld, Sheet, TextBtn, inputClass,
} from '@/components/veranstaltungen/ui';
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

export function AufgabeSheet({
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

  const heute = todayVienna();
  const meineId = rechte.userId;
  const darfAendern = rechte.darfAufgabe(event, task, areas, helpers);
  const darfBereich = rechte.darfBereich(event, task.area_id, areas);
  const taskFotos = photos.filter((p) => p.task_id === task.id);
  const taskHelfer = helpers.filter((h) => h.task_id === task.id);
  const unteraufgaben = tasks.filter((t) => t.parent_task_id === task.id);
  const offeneUnteraufgaben = unteraufgaben.filter((t) => t.status !== 'erledigt').length;
  const dirty = titel !== task.title || notiz !== (task.notes ?? '');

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

  return (
    <>
      <Sheet open title="Aufgabe" dirty={dirty} onClose={onClose}>
        <div data-ev-id="ev_562b6470c9" className="flex flex-col gap-4">
          {darfAendern ? (
            <Feld label="Titel">
              <input data-ev-id="ev_72560c017f" className={inputClass} value={titel}
                onChange={(e) => setTitel(e.target.value)}
                onBlur={titelSpeichern}
                onKeyDown={(e) => { if (e.key === 'Enter') titelSpeichern(); }} />
            </Feld>
          ) : (
            <p data-ev-id="ev_9540099aba" className="text-base font-semibold text-pretty">{task.title}</p>
          )}

          <div data-ev-id="ev_04b8bc04d3" className="flex flex-wrap items-center gap-2">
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
              <div data-ev-id="ev_efd61d3094" className="flex items-center gap-2">
                <Btn variant="success" className="flex-1 whitespace-nowrap" disabled={busy} onClick={() => statusSetzen('erledigt')}>
                  <Check className="h-4 w-4" /> Erledigt
                </Btn>
                <TextBtn onClick={() => statusSetzen('offen')}>Doch nicht</TextBtn>
              </div>
            ) : (
              <div data-ev-id="ev_f30894c8e5" className="flex flex-wrap gap-2">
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

          <div data-ev-id="ev_fff1e2d533" className="flex flex-col gap-2">
            <p data-ev-id="ev_2cc17b6b89" className="text-sm font-medium">Unteraufgaben</p>
            {unteraufgaben.length === 0 ? (
              <p data-ev-id="ev_866f4908f6" className="text-sm text-muted-foreground">Keine Unteraufgaben.</p>
            ) : (
              <div data-ev-id="ev_b8078d5a33" className="flex flex-col gap-1">
                {unteraufgaben.map((s) => (
                  <div data-ev-id="ev_633032e255" key={s.id} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                    <span data-ev-id="ev_7231dc7729" className="flex-1 text-pretty">{s.title}</span>
                    <Badge tone={s.status === 'erledigt' ? 'ok' : 'neutral'}>
                      {TASK_STATUS_LABEL[s.status] ?? s.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            {darfAendern ? (
              <div data-ev-id="ev_d6c0ae3a7c" className="flex gap-2">
                <input data-ev-id="ev_44a85e2601" className={inputClass} placeholder="Unteraufgabe …" value={subText}
                  onChange={(e) => setSubText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') unteraufgabeAnlegen(); }} />
                <Btn variant="outline" disabled={busy || !subText.trim()} onClick={unteraufgabeAnlegen}>
                  <Plus className="h-4 w-4" />
                </Btn>
              </div>
            ) : null}
          </div>

          <Feld label="Notiz">
            <textarea data-ev-id="ev_cbe39edb6f"
              className={`${inputClass} min-h-20 py-2`}
              value={notiz}
              disabled={!darfAendern}
              onChange={(e) => setNotiz(e.target.value)}
              onBlur={() => { if (darfAendern && notiz !== (task.notes ?? '')) lauf(() => updateTask(task.id, { notes: notiz || null })); }}
            />
          </Feld>

          <div data-ev-id="ev_d30289a470" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Termin">
              <input data-ev-id="ev_7e1e30a4f8"
                type="date"
                className={inputClass}
                disabled={!darfAendern}
                value={task.due_date ?? ''}
                onChange={(e) => lauf(() => updateTask(task.id, { due_date: e.target.value || null, due_date_clamped: false }))}
              />
            </Feld>
            <Feld label="Zugewiesen an">
              <select data-ev-id="ev_086c65ded3"
                className={inputClass}
                disabled={!darfBereich}
                value={task.assignee_id ?? ''}
                onChange={(e) => lauf(() => updateTask(task.id, { assignee_id: e.target.value || null }))}
              >
                <option data-ev-id="ev_ce18827750" value="">– niemand –</option>
                {waehlbarePersonen.map((p) => <option data-ev-id="ev_8178920cfe" key={p.id} value={p.id}>{p.full_name}</option>)}
              </select>
            </Feld>
          </div>

          <div data-ev-id="ev_43cab8c526" className="flex flex-col gap-2">
            <p data-ev-id="ev_5757a1c981" className="text-sm font-medium">Helfer</p>
            {taskHelfer.length === 0 ? <p data-ev-id="ev_cbc1c03c9f" className="text-sm text-muted-foreground">Noch keine Helfer.</p> : null}
            <div data-ev-id="ev_d34f6f48d6" className="flex flex-wrap gap-2">
              {taskHelfer.map((h) => (
                <span data-ev-id="ev_bf3fa95e6d" key={h.id} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm">
                  {profileName(h.user_id)}
                  {darfAendern ? (
                    <button data-ev-id="ev_cf60050706" type="button" aria-label="Helfer entfernen" disabled={busy}
                      onClick={() => lauf(() => deleteHelper(h.id))} className="text-muted-foreground">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </span>
              ))}
            </div>
            {darfAendern ? (
              <select data-ev-id="ev_d04ba58142"
                className={inputClass}
                value=""
                onChange={(e) => { if (e.target.value) lauf(() => insertHelper({ event_id: event.id, task_id: task.id, user_id: e.target.value, created_by: meineId })); }}
              >
                <option data-ev-id="ev_bbf55fab4c" value="">Helfer hinzufügen …</option>
                {waehlbarePersonen.filter((p) => !taskHelfer.some((h) => h.user_id === p.id)).map((p) => (
                  <option data-ev-id="ev_26dfbfd7e2" key={p.id} value={p.id}>{p.full_name}</option>
                ))}
              </select>
            ) : null}
          </div>

          <div data-ev-id="ev_2dc1002904" className="flex flex-col gap-2">
            <p data-ev-id="ev_1a7019a7e5" className="text-sm font-medium">Fotos ({taskFotos.length}/{MAX_FOTOS})</p>
            <div data-ev-id="ev_8a2eb5c135" className="grid grid-cols-3 gap-2">
              {taskFotos.map((p) => (
                <div data-ev-id="ev_da41e73276" key={p.id} className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                  {urls[p.storage_path] ? (
                    <img data-ev-id="ev_f9e6628242" src={urls[p.storage_path]} alt="Foto zur Aufgabe" className="h-full w-full object-cover" />
                  ) : null}
                  {darfAendern ? (
                    <button data-ev-id="ev_017fa6b4f9" type="button" aria-label="Foto löschen" disabled={fotoBusy}
                      onClick={() => fotoLoeschen(p)}
                      className="absolute right-1 top-1 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
            {darfAendern && taskFotos.length < MAX_FOTOS ? (
              <label data-ev-id="ev_e76392d7f7" className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium">
                {fotoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                Foto aufnehmen
                <input data-ev-id="ev_fa1e2a8951"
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
            <div data-ev-id="ev_6e8193bb7a" className="flex justify-start">
              <TextBtn tone="danger" onClick={() => setLoeschenFrage(true)}>Aufgabe löschen</TextBtn>
            </div>
          ) : null}
        </div>
      </Sheet>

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
