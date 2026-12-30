import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Badge, Btn, Card, Feld, Sheet, inputClass } from '@/components/veranstaltungen/ui';
import { deleteNeed, insertNeed, updateNeed } from '@/hooks/use-veranstaltung';
import {
  BEDARF_STATUS_LABEL, HERKUNFT_LABEL, formatDatumKurz, formatZahl,
  type AreaRow, type EventRow, type MemberRow, type NeedRow, type ProfileLite, type Rechte,
} from '@/components/veranstaltungen/utils';

const STATUS_KEYS = ['offen', 'organisiert', 'vor_ort', 'zurueckgegeben'];
const HERKUNFT_KEYS = ['kaufen', 'auf_lager', 'spende', 'kommission', 'leihe'];

export function BedarfeTab({
  event, needs, areas, members, profiles, rechte, profileName, onChanged, onFehler,
}: {
  event: EventRow; needs: NeedRow[]; areas: AreaRow[]; members: MemberRow[]; profiles: ProfileLite[];
  rechte: Rechte; profileName: (id: string | null | undefined) => string;
  onChanged: () => void; onFehler: (m: string) => void;
}) {
  const [filterStatus, setFilterStatus] = useState('');
  const [filterHerkunft, setFilterHerkunft] = useState('');
  const [bearbeiten, setBearbeiten] = useState<NeedRow | null>(null);
  const [neuOffen, setNeuOffen] = useState(false);
  const [was, setWas] = useState('');

  const freigegeben = useMemo(
    () => profiles.filter((p) => members.some((m) => m.user_id === p.id && m.status === 'freigegeben')
      || p.id === event.responsible_id || p.id === event.deputy_id),
    [profiles, members, event.responsible_id, event.deputy_id],
  );

  const lauf = async (fn: () => Promise<unknown>) => {
    try { await fn(); onChanged(); }
    catch (e) { onFehler(e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'); }
  };

  const sichtbar = needs.filter((n) =>
    (!filterStatus || n.status === filterStatus) && (!filterHerkunft || n.source === filterHerkunft));

  const schnellAnlegen = () => {
    if (!was.trim()) return;
    lauf(async () => {
      await insertNeed({ event_id: event.id, what: was.trim(), created_by: rechte.userId });
      setWas('');
      setNeuOffen(false);
    });
  };

  return (
    <div data-ev-id="ev_43142d5c57" className="flex flex-col gap-3">
      <div data-ev-id="ev_0e1af76d4b" className="flex flex-wrap gap-2">
        <select data-ev-id="ev_f710602d84" className={`${inputClass} max-w-44`} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option data-ev-id="ev_3e0070460b" value="">Alle Status</option>
          {STATUS_KEYS.map((s) => <option data-ev-id="ev_1ea7e595e2" key={s} value={s}>{BEDARF_STATUS_LABEL[s]}</option>)}
        </select>
        <select data-ev-id="ev_6798edf919" className={`${inputClass} max-w-44`} value={filterHerkunft} onChange={(e) => setFilterHerkunft(e.target.value)}>
          <option data-ev-id="ev_12c8f99d16" value="">Alle Herkünfte</option>
          {HERKUNFT_KEYS.map((s) => <option data-ev-id="ev_2b981ea366" key={s} value={s}>{HERKUNFT_LABEL[s]}</option>)}
        </select>
      </div>

      {sichtbar.length === 0 ? (
        <Card className="px-4 py-8 text-center text-sm text-muted-foreground">
          Keine Bedarfe in dieser Auswahl.
        </Card>
      ) : (
        <div data-ev-id="ev_f8c5f7a45a" className="flex flex-col gap-2">
          {sichtbar.map((n) => {
            const darf = rechte.darfBereich(event, n.area_id, areas) || n.buyer_id === rechte.userId;
            return (
              <button data-ev-id="ev_83a7c80f0c" key={n.id} type="button" disabled={!darf} onClick={() => setBearbeiten(n)}
                className="flex min-h-14 flex-col gap-1 rounded-xl border border-border bg-card px-3 py-2 text-left disabled:opacity-70">
                <div data-ev-id="ev_47a3800fc8" className="flex items-center gap-2">
                  <span data-ev-id="ev_f331224930" className="flex-1 text-sm font-medium text-pretty">{n.what}</span>
                  <Badge tone={n.status === 'offen' ? 'neutral' : n.status === 'zurueckgegeben' ? 'ok' : 'info'}>
                    {BEDARF_STATUS_LABEL[n.status] ?? n.status}
                  </Badge>
                </div>
                <div data-ev-id="ev_060a272270" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {n.quantity != null ? <span data-ev-id="ev_cf9bb9b537">{formatZahl(n.quantity)} {n.unit ?? ''}</span> : null}
                  {n.source ? <span data-ev-id="ev_ebe07be0d7">{HERKUNFT_LABEL[n.source]}</span> : null}
                  {n.buyer_id ? <span data-ev-id="ev_37a2ca512b">besorgt: {profileName(n.buyer_id)}</span> : null}
                  {n.due_date ? <span data-ev-id="ev_72c473489a">bis {formatDatumKurz(n.due_date)}</span> : null}
                  {n.notes && n.notes.toLowerCase().includes('richtwert') ? <Badge tone="warn">Richtwert</Badge> : null}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {rechte.darfBearbeiten(event) ? (
        neuOffen ? (
          <div data-ev-id="ev_f8bd3425be" className="flex gap-2">
            <input data-ev-id="ev_a64a4d3372" autoFocus className={inputClass} placeholder="Was wird gebraucht?" value={was}
              onChange={(e) => setWas(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') schnellAnlegen(); }} />
            <Btn onClick={schnellAnlegen}>Anlegen</Btn>
          </div>
        ) : (
          <Btn variant="outline" onClick={() => setNeuOffen(true)}>
            <Plus className="h-4 w-4" /> Bedarf hinzufügen
          </Btn>
        )
      ) : null}

      {bearbeiten ? (
        <BedarfSheet
          need={bearbeiten} event={event} areas={areas} profiles={freigegeben} rechte={rechte}
          onClose={() => setBearbeiten(null)} onChanged={onChanged} onFehler={onFehler}
        />
      ) : null}
    </div>
  );
}

function BedarfSheet({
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
  const voll = rechte.darfBereich(event, need.area_id, areas);
  const nurStatus = !voll && need.buyer_id === rechte.userId;
  const statusKeys = f.source === 'leihe' || f.source === 'kommission' ? STATUS_KEYS : STATUS_KEYS.slice(0, 3);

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

  return (
    <Sheet open title="Bedarf" onClose={onClose}
      footer={
        <div data-ev-id="ev_9381716f76" className="flex flex-wrap justify-between gap-2">
          {voll ? (
            <Btn variant="danger" disabled={busy} onClick={async () => {
              if (!window.confirm(`Bedarf „${need.what}“ löschen?`)) return;
              setBusy(true);
              try { await deleteNeed(need.id); onChanged(); onClose(); }
              catch (e) { onFehler(e instanceof Error ? e.message : 'Löschen fehlgeschlagen.'); }
              finally { setBusy(false); }
            }}>
              <Trash2 className="h-4 w-4" /> Löschen
            </Btn>
          ) : <span data-ev-id="ev_32d8186867" />}
          <Btn onClick={speichern} disabled={busy}>Speichern</Btn>
        </div>
      }
    >
      <div data-ev-id="ev_64d9639f43" className="flex flex-col gap-3">
        <Feld label="Was *">
          <input data-ev-id="ev_5413973365" className={inputClass} value={f.what} disabled={nurStatus}
            onChange={(e) => setF({ ...f, what: e.target.value })} />
        </Feld>
        <div data-ev-id="ev_fb2f6b82f9" className="grid gap-3 sm:grid-cols-2">
          <Feld label="Menge">
            <input data-ev-id="ev_a42ab187b7" type="number" step="any" className={inputClass} value={f.quantity} disabled={nurStatus}
              onChange={(e) => setF({ ...f, quantity: e.target.value })} />
          </Feld>
          <Feld label="Einheit">
            <input data-ev-id="ev_406bddf65f" className={inputClass} value={f.unit} disabled={nurStatus}
              onChange={(e) => setF({ ...f, unit: e.target.value })} />
          </Feld>
        </div>
        <div data-ev-id="ev_68e0bf05f4" className="grid gap-3 sm:grid-cols-2">
          <Feld label="Herkunft">
            <select data-ev-id="ev_3e2595c1ef" className={inputClass} value={f.source} disabled={nurStatus}
              onChange={(e) => setF({ ...f, source: e.target.value })}>
              <option data-ev-id="ev_1c1d5da9f5" value="">– offen –</option>
              {HERKUNFT_KEYS.map((s) => <option data-ev-id="ev_e37ed860e1" key={s} value={s}>{HERKUNFT_LABEL[s]}</option>)}
            </select>
          </Feld>
          <Feld label="Status">
            <select data-ev-id="ev_debbbe28f6" className={inputClass} value={f.status}
              onChange={(e) => setF({ ...f, status: e.target.value })}>
              {statusKeys.map((s) => <option data-ev-id="ev_db60424b9a" key={s} value={s}>{BEDARF_STATUS_LABEL[s]}</option>)}
            </select>
          </Feld>
        </div>
        <div data-ev-id="ev_fb96389420" className="grid gap-3 sm:grid-cols-2">
          <Feld label="Von wem">
            <input data-ev-id="ev_4a4b49be54" className={inputClass} value={f.supplier} disabled={nurStatus}
              onChange={(e) => setF({ ...f, supplier: e.target.value })} />
          </Feld>
          <Feld label="Lagerort">
            <input data-ev-id="ev_17cd8d5b2d" className={inputClass} value={f.storage_location} disabled={nurStatus}
              onChange={(e) => setF({ ...f, storage_location: e.target.value })} />
          </Feld>
        </div>
        <div data-ev-id="ev_a4cecf88bc" className="grid gap-3 sm:grid-cols-2">
          <Feld label="Wer besorgt es">
            <select data-ev-id="ev_b32cff2ca0" className={inputClass} value={f.buyer_id} disabled={nurStatus}
              onChange={(e) => setF({ ...f, buyer_id: e.target.value })}>
              <option data-ev-id="ev_a71fa4df74" value="">– niemand –</option>
              {profiles.map((p) => <option data-ev-id="ev_4674b83fe6" key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          </Feld>
          <Feld label="Bis wann">
            <input data-ev-id="ev_9d260f1f58" type="date" className={inputClass} value={f.due_date} disabled={nurStatus}
              onChange={(e) => setF({ ...f, due_date: e.target.value })} />
          </Feld>
        </div>
        {voll ? (
          <Feld label="Bereich">
            <select data-ev-id="ev_0c1ce9275e" className={inputClass} value={f.area_id}
              onChange={(e) => setF({ ...f, area_id: e.target.value })}>
              <option data-ev-id="ev_d18aafd882" value="">– kein Bereich –</option>
              {areas.map((a) => <option data-ev-id="ev_1e45992dee" key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Feld>
        ) : null}
        <Feld label="Bemerkung">
          <textarea data-ev-id="ev_965101d453" className={`${inputClass} min-h-20 py-2`} value={f.notes}
            onChange={(e) => setF({ ...f, notes: e.target.value })} />
        </Feld>
      </div>
    </Sheet>
  );
}
