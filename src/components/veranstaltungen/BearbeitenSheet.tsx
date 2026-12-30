import { useState } from 'react';
import { Bestaetigung, Btn, Feld, Sheet, inputClass } from '@/components/veranstaltungen/ui';
import { updateEvent, updateTask } from '@/hooks/use-veranstaltung';
import {
  addDaysStr, diffDaysStr, formatUhrzeit, hatUhrzeit, isoToViennaDate, todayVienna, viennaToIso,
  type EventRow, type ProfileLite, type TaskRow,
} from '@/components/veranstaltungen/utils';

type Frage =
  | { art: 'verantwortung'; neuerName: string }
  | { art: 'verschieben'; delta: number; anzahl: number };

export function BearbeitenSheet({
  event, tasks, profiles, profileName, onClose, onChanged, onFehler,
}: {
  event: EventRow; tasks: TaskRow[]; profiles: ProfileLite[];
  profileName: (id: string | null | undefined) => string;
  onClose: () => void; onChanged: () => void; onFehler: (m: string) => void;
}) {
  const [f, setF] = useState({
    name: event.name,
    kind: event.kind ?? '',
    description: event.description ?? '',
    datum: isoToViennaDate(event.starts_at),
    uhrzeit: hatUhrzeit(event.starts_at) ? formatUhrzeit(event.starts_at) : '',
    endeDatum: isoToViennaDate(event.ends_at ?? event.starts_at),
    endeUhrzeit: hatUhrzeit(event.ends_at) ? formatUhrzeit(event.ends_at) : '',
    location: event.location,
    besucher: event.expected_visitors != null ? String(event.expected_visitors) : '',
    responsible_id: event.responsible_id ?? '',
    deputy_id: event.deputy_id ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [frage, setFrage] = useState<Frage | null>(null);

  const geaendert = f.name !== event.name || f.kind !== (event.kind ?? '')
    || f.description !== (event.description ?? '')
    || f.datum !== isoToViennaDate(event.starts_at)
    || f.uhrzeit !== (hatUhrzeit(event.starts_at) ? formatUhrzeit(event.starts_at) : '')
    || f.endeDatum !== isoToViennaDate(event.ends_at ?? event.starts_at)
    || f.endeUhrzeit !== (hatUhrzeit(event.ends_at) ? formatUhrzeit(event.ends_at) : '')
    || f.location !== event.location
    || f.besucher !== (event.expected_visitors != null ? String(event.expected_visitors) : '')
    || f.responsible_id !== (event.responsible_id ?? '')
    || f.deputy_id !== (event.deputy_id ?? '');

  const gueltig = f.name.trim().length > 0 && !!f.datum && f.location.trim().length > 0;

  const speichern = async () => {
    if (!gueltig) return;
    setBusy(true);
    try {
      await updateEvent(event.id, {
        name: f.name.trim(),
        kind: f.kind.trim() || null,
        description: f.description.trim() || null,
        starts_at: viennaToIso(f.datum, f.uhrzeit || '00:00'),
        ends_at: viennaToIso(f.endeDatum || f.datum, f.endeUhrzeit || '23:59'),
        location: f.location.trim(),
        expected_visitors: f.besucher ? Number(f.besucher) : null,
        responsible_id: f.responsible_id || null,
        deputy_id: f.deputy_id || null,
      });
      const altDatum = isoToViennaDate(event.starts_at);
      const delta = diffDaysStr(f.datum, altDatum);
      const betroffene = tasks.filter((t) => t.status !== 'erledigt' && t.due_date);
      if (delta !== 0 && betroffene.length > 0) {
        setFrage({ art: 'verschieben', delta, anzahl: betroffene.length });
      } else {
        onChanged();
        onClose();
      }
    } catch (e) {
      onFehler(e instanceof Error ? e.message : 'Nicht gespeichert.');
    } finally { setBusy(false); }
  };

  const verschieben = async (delta: number) => {
    setBusy(true);
    try {
      const heute = todayVienna();
      for (const t of tasks.filter((x) => x.status !== 'erledigt' && x.due_date)) {
        const neu = addDaysStr(t.due_date as string, delta);
        await updateTask(t.id, { due_date: neu < heute ? heute : neu, due_date_clamped: neu < heute });
      }
      onChanged();
      onClose();
    } catch (e) {
      onFehler(e instanceof Error ? e.message : 'Nicht gespeichert.');
    } finally { setBusy(false); }
  };

  const absenden = () => {
    if (f.responsible_id !== (event.responsible_id ?? '')) {
      setFrage({ art: 'verantwortung', neuerName: profileName(f.responsible_id) });
      return;
    }
    speichern();
  };

  return (
    <>
      <Sheet
        open
        title="Veranstaltung bearbeiten"
        dirty={geaendert}
        onClose={onClose}
        footer={
          <div data-ev-id="ev_6a326a0e2d" className="flex justify-end gap-2">
            <Btn variant="ghost" onClick={onClose}>Abbrechen</Btn>
            <Btn onClick={absenden} disabled={busy || !gueltig}>Speichern</Btn>
          </div>
        }
      >
        <div data-ev-id="ev_498bde5c04" className="flex flex-col gap-3">
          <Feld label="Name *">
            <input data-ev-id="ev_4d9351999e" className={inputClass} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Feld>
          <Feld label="Ort *">
            <input data-ev-id="ev_e73ae31a42" className={inputClass} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
          </Feld>
          <div data-ev-id="ev_5d91892a11" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Beginn (Datum) *">
              <input data-ev-id="ev_f6a134fc3b" type="date" className={inputClass} value={f.datum} onChange={(e) => setF({ ...f, datum: e.target.value })} />
            </Feld>
            <Feld label="Beginn (Uhrzeit)" hint="Leer lassen, wenn keine Uhrzeit bekannt ist.">
              <input data-ev-id="ev_e42f415351" type="time" className={inputClass} value={f.uhrzeit} onChange={(e) => setF({ ...f, uhrzeit: e.target.value })} />
            </Feld>
          </div>
          <div data-ev-id="ev_071f93283a" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Ende (Datum)">
              <input data-ev-id="ev_93d0c86585" type="date" className={inputClass} value={f.endeDatum} onChange={(e) => setF({ ...f, endeDatum: e.target.value })} />
            </Feld>
            <Feld label="Ende (Uhrzeit)">
              <input data-ev-id="ev_8cffb037c6" type="time" className={inputClass} value={f.endeUhrzeit} onChange={(e) => setF({ ...f, endeUhrzeit: e.target.value })} />
            </Feld>
          </div>
          <div data-ev-id="ev_d21f834f4f" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Verantwortlich">
              <select data-ev-id="ev_ec7895dd00" className={inputClass} value={f.responsible_id} onChange={(e) => setF({ ...f, responsible_id: e.target.value })}>
                <option data-ev-id="ev_1a39e5fa46" value="">– niemand –</option>
                {profiles.filter((p) => p.is_active !== false).map((p) => (
                  <option data-ev-id="ev_5b5ce69482" key={p.id} value={p.id}>{p.full_name}</option>
                ))}
              </select>
            </Feld>
            <Feld label="Vertreter">
              <select data-ev-id="ev_d3f378f1a9" className={inputClass} value={f.deputy_id} onChange={(e) => setF({ ...f, deputy_id: e.target.value })}>
                <option data-ev-id="ev_5fb1acebe8" value="">– niemand –</option>
                {profiles.filter((p) => p.is_active !== false && p.id !== f.responsible_id).map((p) => (
                  <option data-ev-id="ev_229d66041b" key={p.id} value={p.id}>{p.full_name}</option>
                ))}
              </select>
            </Feld>
          </div>
          <div data-ev-id="ev_ceb5a12d03" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Art">
              <input data-ev-id="ev_9f36e91d1a" className={inputClass} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} />
            </Feld>
            <Feld label="Besucherzahl">
              <input data-ev-id="ev_cdef98c0f9" type="number" min={0} className={inputClass} value={f.besucher} onChange={(e) => setF({ ...f, besucher: e.target.value })} />
            </Feld>
          </div>
          <Feld label="Beschreibung">
            <textarea data-ev-id="ev_2605e9fb9f" className={`${inputClass} min-h-24 py-2`} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          </Feld>
        </div>
      </Sheet>

      <Bestaetigung
        open={frage?.art === 'verantwortung'}
        title="Verantwortung übergeben?"
        text={frage?.art === 'verantwortung'
          ? `Die Veranstaltung wird künftig von ${frage.neuerName} verantwortet. Du kannst danach nur noch bearbeiten, wenn du Admin, Kommandant oder Vertreter bist.`
          : ''}
        confirmLabel="Übergeben"
        cancelLabel="Zurück"
        onCancel={() => setFrage(null)}
        onConfirm={() => { setFrage(null); speichern(); }}
      />

      <Bestaetigung
        open={frage?.art === 'verschieben'}
        title="Aufgaben-Termine mitverschieben?"
        text={frage?.art === 'verschieben'
          ? `Der Termin hat sich um ${Math.abs(frage.delta)} Tag(e) verschoben. ${frage.anzahl} offene Aufgaben haben einen Termin.`
          : ''}
        confirmLabel="Mitverschieben"
        cancelLabel="Nicht verschieben"
        onCancel={() => { setFrage(null); onChanged(); onClose(); }}
        onConfirm={() => { const d = frage?.art === 'verschieben' ? frage.delta : 0; setFrage(null); verschieben(d); }}
      />
    </>
  );
}
