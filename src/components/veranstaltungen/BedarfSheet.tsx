import { useState } from 'react';
import { Bestaetigung, Btn, Feld, Sheet, TextBtn, inputClass } from '@/components/veranstaltungen/ui';
import { deleteNeed, updateNeed } from '@/hooks/use-veranstaltung';
import { PersonenAuswahl } from '@/components/veranstaltungen/PersonenAuswahl';
import {
  BEDARF_STATUS_LABEL, HERKUNFT_LABEL, druckName, needStatusKeys,
  type AreaRow, type EventRow, type NeedRow, type ProfileLite, type Rechte,
} from '@/components/veranstaltungen/utils';

const HERKUNFT_KEYS = ['kaufen', 'auf_lager', 'spende', 'kommission', 'leihe'];

export function BedarfSheet({
  need, event, areas, profiles, rechte, onClose, onChanged, onFehler,
}: {
  need: NeedRow; event: EventRow; areas: AreaRow[]; profiles: ProfileLite[]; rechte: Rechte;
  onClose: () => void; onChanged: () => void; onFehler: (m: string) => void;
}) {
  const [f, setF] = useState({
    what: need.what, quantity: need.quantity != null ? String(need.quantity) : '', unit: need.unit ?? '',
    source: need.source ?? '', supplier: need.supplier ?? '', storage_location: need.storage_location ?? '',
    buyer_id: need.buyer_id ?? '', due_date: need.due_date ?? '', notes: need.notes ?? '',
    status: need.status, area_id: need.area_id ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [loeschenFrage, setLoeschenFrage] = useState(false);
  const [personOffen, setPersonOffen] = useState(false);
  const voll = rechte.darfBereich(event, need.area_id, areas);
  const nurStatus = !voll && need.buyer_id === rechte.userId;
  const statusKeys = needStatusKeys(f.source);

  const dirty = f.what !== need.what
    || f.quantity !== (need.quantity != null ? String(need.quantity) : '')
    || f.unit !== (need.unit ?? '')
    || f.source !== (need.source ?? '')
    || f.supplier !== (need.supplier ?? '')
    || f.storage_location !== (need.storage_location ?? '')
    || f.buyer_id !== (need.buyer_id ?? '')
    || f.due_date !== (need.due_date ?? '')
    || f.notes !== (need.notes ?? '')
    || f.status !== need.status
    || f.area_id !== (need.area_id ?? '');

  const speichern = async () => {
    setBusy(true);
    try {
      const patch = nurStatus
        ? { status: f.status, notes: f.notes || null }
        : {
          what: f.what.trim(), quantity: f.quantity ? Number(f.quantity) : null, unit: f.unit || null,
          source: f.source || null, supplier: f.supplier || null, storage_location: f.storage_location || null,
          buyer_id: f.buyer_id || null, due_date: f.due_date || null, notes: f.notes || null,
          status: f.status, area_id: f.area_id || null,
        };
      await updateNeed(need.id, patch);
      onChanged();
      onClose();
    } catch (e) {
      onFehler(e instanceof Error ? e.message : 'Nicht gespeichert.');
    } finally { setBusy(false); }
  };

  const buyerName = f.buyer_id
    ? druckName(profiles.find((p) => p.id === f.buyer_id)?.full_name ?? 'Unbekannte Person')
    : '';

  return (
    <>
      <Sheet
        open
        title="Bedarf"
        dirty={dirty}
        onClose={onClose}
        footer={
          <div data-ev-id="ev_b2c1d84c4e" className="flex justify-end gap-2">
            <Btn variant="ghost" onClick={onClose}>Abbrechen</Btn>
            <Btn onClick={speichern} disabled={busy || !f.what.trim()}>Speichern</Btn>
          </div>
        }
      >
        <div data-ev-id="ev_09b9c6ec66" className="flex flex-col gap-3">
          <Feld label="Was *">
            <input data-ev-id="ev_e0ecba7939" className={inputClass} value={f.what} disabled={nurStatus}
              onChange={(e) => setF({ ...f, what: e.target.value })} />
          </Feld>
          <div data-ev-id="ev_8dd33ce9b3" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Menge">
              <input data-ev-id="ev_bcf58dde04" type="number" step="any" className={inputClass} value={f.quantity} disabled={nurStatus}
                onChange={(e) => setF({ ...f, quantity: e.target.value })} />
            </Feld>
            <Feld label="Einheit">
              <input data-ev-id="ev_ec613e7541" className={inputClass} value={f.unit} disabled={nurStatus}
                onChange={(e) => setF({ ...f, unit: e.target.value })} />
            </Feld>
          </div>
          <div data-ev-id="ev_7ad9349d55" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Herkunft">
              <select data-ev-id="ev_709c53b1af" className={inputClass} value={f.source} disabled={nurStatus}
                onChange={(e) => setF({ ...f, source: e.target.value })}>
                <option data-ev-id="ev_4602bc0cb8" value="">– offen –</option>
                {HERKUNFT_KEYS.map((s) => <option data-ev-id="ev_b3bb8f3955" key={s} value={s}>{HERKUNFT_LABEL[s]}</option>)}
              </select>
            </Feld>
            <Feld label="Status">
              <select data-ev-id="ev_d06a61708d" className={inputClass} value={f.status}
                onChange={(e) => setF({ ...f, status: e.target.value })}>
                {statusKeys.map((s) => <option data-ev-id="ev_7d486fd8e4" key={s} value={s}>{BEDARF_STATUS_LABEL[s]}</option>)}
              </select>
            </Feld>
          </div>
          <div data-ev-id="ev_b5bce6be5b" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Von wem">
              <input data-ev-id="ev_bc3c923764" className={inputClass} value={f.supplier} disabled={nurStatus}
                onChange={(e) => setF({ ...f, supplier: e.target.value })} />
            </Feld>
            <Feld label="Lagerort">
              <input data-ev-id="ev_39f032ef58" className={inputClass} value={f.storage_location} disabled={nurStatus}
                onChange={(e) => setF({ ...f, storage_location: e.target.value })} />
            </Feld>
          </div>
          <div data-ev-id="ev_080fefa950" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Wer besorgt es">
              <button data-ev-id="ev_c8eb83900f" type="button" disabled={nurStatus}
                onClick={() => setPersonOffen(true)}
                className={`${inputClass} flex items-center justify-between gap-2 text-left disabled:opacity-60`}>
                <span data-ev-id="ev_56df137966" className="min-w-0 truncate">{buyerName || '– niemand –'}</span>
              </button>
            </Feld>
            <Feld label="Bis wann">
              <input data-ev-id="ev_46bfbf8403" type="date" className={inputClass} value={f.due_date} disabled={nurStatus}
                onChange={(e) => setF({ ...f, due_date: e.target.value })} />
            </Feld>
          </div>
          {voll ? (
            <Feld label="Bereich">
              <select data-ev-id="ev_556130da63" className={inputClass} value={f.area_id}
                onChange={(e) => setF({ ...f, area_id: e.target.value })}>
                <option data-ev-id="ev_eab575f5e6" value="">– kein Bereich –</option>
                {areas.map((a) => <option data-ev-id="ev_00d47e8eba" key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </Feld>
          ) : null}
          <Feld label="Bemerkung">
            <textarea data-ev-id="ev_012a1778e8" className={`${inputClass} min-h-20 py-2`} value={f.notes}
              onChange={(e) => setF({ ...f, notes: e.target.value })} />
          </Feld>
          {voll ? (
            <div data-ev-id="ev_4cd40f1997" className="flex justify-start">
              <TextBtn tone="danger" onClick={() => setLoeschenFrage(true)}>Bedarf löschen</TextBtn>
            </div>
          ) : null}
        </div>
      </Sheet>

      <Bestaetigung
        open={loeschenFrage}
        title="Bedarf löschen?"
        text={`„${need.what}“ wird gelöscht.`}
        confirmLabel="Löschen"
        cancelLabel="Zurück"
        variant="danger"
        onCancel={() => setLoeschenFrage(false)}
        onConfirm={() => {
          setLoeschenFrage(false);
          setBusy(true);
          deleteNeed(need.id).then(() => { onChanged(); onClose(); })
            .catch((e) => onFehler(e instanceof Error ? e.message : 'Löschen fehlgeschlagen.'))
            .finally(() => setBusy(false));
        }}
      />

      <PersonenAuswahl
        open={personOffen}
        title="Wer besorgt es?"
        mode="single"
        profiles={profiles}
        value={f.buyer_id ? [f.buyer_id] : []}
        allowNone
        onClose={() => setPersonOffen(false)}
        onConfirm={(ids) => { setPersonOffen(false); setF({ ...f, buyer_id: ids[0] ?? '' }); }}
      />
    </>
  );
}
