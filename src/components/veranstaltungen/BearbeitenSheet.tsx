import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Bestaetigung, Btn, Fehler, Feld, Sheet, inputClass } from '@/components/veranstaltungen/ui';
import { supabase } from '@/integrations/supabase/client';
import { updateEvent, updateTask } from '@/hooks/use-veranstaltung';
import { PersonenAuswahl } from '@/components/veranstaltungen/PersonenAuswahl';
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
  onClose: () => void; onChanged: () => Promise<unknown>; onFehler: (m: string) => void;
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
  const [personOffen, setPersonOffen] = useState<'responsible' | 'deputy' | null>(null);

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

  const endeVorBeginn = !!f.endeDatum && !!f.datum && f.endeDatum < f.datum;
  const gueltig = f.name.trim().length > 0 && !!f.datum && f.location.trim().length > 0 && !endeVorBeginn;

  const datumAendern = (neu: string) => {
    const delta = f.datum && neu ? diffDaysStr(neu, f.datum) : 0;
    setF({ ...f, datum: neu, endeDatum: f.endeDatum ? addDaysStr(f.endeDatum, delta) : neu });
  };

  const verschieben = async (delta: number, neuesDatum: string) => {
    setBusy(true);
    try {
      const tplMap = new Map<string, Set<number>>();
      if (supabase) {
        const { data } = await supabase.from('event_template_tasks').select('title, days_before');
        for (const row of (data ?? []) as { title: string; days_before: number | null }[]) {
          if (row.days_before == null) continue;
          const set = tplMap.get(row.title) ?? new Set<number>();
          set.add(row.days_before);
          tplMap.set(row.title, set);
        }
      }
      const heute = todayVienna();
      const updates = tasks.filter((t) => t.status !== 'erledigt' && t.due_date).map((t) => {
        let abstand: number | null = t.days_before != null ? t.days_before : null;
        if (abstand == null) {
          const set = tplMap.get(t.title);
          if (set && set.size === 1) abstand = Array.from(set)[0];
        }
        const roh = abstand != null
          ? addDaysStr(neuesDatum, -abstand)
          : addDaysStr(t.due_date as string, delta);
        const clamped = roh < heute;
        return { id: t.id, due_date: clamped ? heute : roh, due_date_clamped: clamped };
      });
      await Promise.all(updates.map((u) => updateTask(u.id, { due_date: u.due_date, due_date_clamped: u.due_date_clamped })));
      await onChanged();
      onClose();
    } catch (e) {
      onFehler(e instanceof Error ? e.message : 'Nicht gespeichert.');
    } finally { setBusy(false); }
  };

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
        setBusy(false);
        setFrage({ art: 'verschieben', delta, anzahl: betroffene.length });
        return;
      }
      await onChanged();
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
          <div data-ev-id="ev_4eadc3a4c2" className="flex justify-end gap-2">
            <Btn variant="ghost" onClick={onClose} disabled={busy}>Abbrechen</Btn>
            <Btn onClick={absenden} disabled={busy || !gueltig}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {busy ? 'Speichert …' : 'Speichern'}
            </Btn>
          </div>
        }
      >
        <div data-ev-id="ev_46029f6aa1" className="flex flex-col gap-3">
          <Feld label="Name *">
            <input data-ev-id="ev_9fa4e9794e" className={inputClass} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Feld>
          <Feld label="Ort *">
            <input data-ev-id="ev_10853f89eb" className={inputClass} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
          </Feld>
          <div data-ev-id="ev_92ae4e180c" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Beginn (Datum) *">
              <input data-ev-id="ev_ff199f89bc" type="date" className={inputClass} value={f.datum} onChange={(e) => datumAendern(e.target.value)} />
            </Feld>
            <Feld label="Beginn (Uhrzeit)" hint="Leer lassen, wenn keine Uhrzeit bekannt ist.">
              <input data-ev-id="ev_9f36e91d1a" type="time" className={inputClass} value={f.uhrzeit} onChange={(e) => setF({ ...f, uhrzeit: e.target.value })} />
            </Feld>
          </div>
          <div data-ev-id="ev_b1f451e98d" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Ende (Datum)">
              <input data-ev-id="ev_c031ec684c" type="date" className={inputClass} value={f.endeDatum} onChange={(e) => setF({ ...f, endeDatum: e.target.value })} />
            </Feld>
            <Feld label="Ende (Uhrzeit)">
              <input data-ev-id="ev_feef24aae1" type="time" className={inputClass} value={f.endeUhrzeit} onChange={(e) => setF({ ...f, endeUhrzeit: e.target.value })} />
            </Feld>
          </div>
          {endeVorBeginn ? (
            <Fehler text="Das Ende liegt vor dem Beginn. Bitte das Enddatum anpassen." />
          ) : null}
          <div data-ev-id="ev_5d856064d4" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Verantwortlich">
              <button data-ev-id="ev_bs_resp" type="button" onClick={() => setPersonOffen('responsible')}
                className={`${inputClass} flex items-center justify-between gap-2 text-left`}>
                <span data-ev-id="ev_bs_resp_t" className="min-w-0 truncate">
                  {f.responsible_id ? profileName(f.responsible_id) : '– niemand –'}
                </span>
              </button>
            </Feld>
            <Feld label="Vertreter">
              <button data-ev-id="ev_bs_dep" type="button" onClick={() => setPersonOffen('deputy')}
                className={`${inputClass} flex items-center justify-between gap-2 text-left`}>
                <span data-ev-id="ev_bs_dep_t" className="min-w-0 truncate">
                  {f.deputy_id ? profileName(f.deputy_id) : '– niemand –'}
                </span>
              </button>
            </Feld>
          </div>
          <div data-ev-id="ev_470b52b224" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Art">
              <input data-ev-id="ev_2cf133686a" className={inputClass} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} />
            </Feld>
            <Feld label="Besucherzahl">
              <input data-ev-id="ev_a7785f2b2d" type="number" min={0} className={inputClass} value={f.besucher} onChange={(e) => setF({ ...f, besucher: e.target.value })} />
            </Feld>
          </div>
          <Feld label="Beschreibung">
            <textarea data-ev-id="ev_8a69b85539" className={`${inputClass} min-h-24 py-2`} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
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
        onCancel={() => { setFrage(null); onChanged().then(onClose).catch(() => undefined); }}
        onConfirm={() => {
          const d = frage?.art === 'verschieben' ? frage.delta : 0;
          setFrage(null);
          verschieben(d, f.datum);
        }}
      />

      <PersonenAuswahl
        open={personOffen === 'responsible'}
        title="Verantwortlich"
        mode="single"
        profiles={profiles}
        value={f.responsible_id ? [f.responsible_id] : []}
        allowNone
        onClose={() => setPersonOffen(null)}
        onConfirm={(ids) => { setPersonOffen(null); setF({ ...f, responsible_id: ids[0] ?? '' }); }}
      />
      <PersonenAuswahl
        open={personOffen === 'deputy'}
        title="Vertreter"
        mode="single"
        profiles={profiles}
        nurIds={profiles.filter((p) => p.id !== f.responsible_id).map((p) => p.id)}
        value={f.deputy_id ? [f.deputy_id] : []}
        allowNone
        onClose={() => setPersonOffen(null)}
        onConfirm={(ids) => { setPersonOffen(null); setF({ ...f, deputy_id: ids[0] ?? '' }); }}
      />
    </>
  );
}
