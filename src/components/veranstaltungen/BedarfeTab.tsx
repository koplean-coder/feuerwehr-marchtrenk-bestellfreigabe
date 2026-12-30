import { useMemo, useState } from 'react';
import writeXlsxFile from 'write-excel-file/browser';
import { Badge, Bestaetigung, Btn, Card, Feld, Sheet, TextBtn, inputClass } from '@/components/veranstaltungen/ui';
import { deleteNeed, insertNeed, updateNeed } from '@/hooks/use-veranstaltung';
import { PersonenAuswahl } from '@/components/veranstaltungen/PersonenAuswahl';
import { BedarfImport } from '@/components/veranstaltungen/BedarfImport';
import { EXPORT_SPALTEN, exportZeilen, rueckgaengigMachen, type RueckgaengigInfo } from '@/components/veranstaltungen/bedarfImport';
import type { DruckOptionen } from '@/components/veranstaltungen/WerMachtWas';
import {
  BEDARF_STATUS_LABEL, HERKUNFT_LABEL, formatDatumKurz, formatZahl, naechsterBedarfStatus, needStatusKeys,
  type AreaRow, type EventRow, type MemberRow, type NeedRow, type ProfileLite, type Rechte,
} from '@/components/veranstaltungen/utils';

const STATUS_KEYS = ['offen', 'organisiert', 'vor_ort', 'zurueckgegeben'];
const HERKUNFT_KEYS = ['kaufen', 'auf_lager', 'spende', 'kommission', 'leihe'];

export function BedarfeTab({
  event, needs, areas, members, profiles, rechte, profileName, onChanged, onFehler, onDruck,
}: {
  event: EventRow; needs: NeedRow[]; areas: AreaRow[]; members: MemberRow[]; profiles: ProfileLite[];
  rechte: Rechte; profileName: (id: string | null | undefined) => string;
  onChanged: () => void; onFehler: (m: string) => void;
  onDruck: (o: DruckOptionen) => void;
}) {
  const [importOffen, setImportOffen] = useState(false);
  const [undo, setUndo] = useState<RueckgaengigInfo | null>(null);
  const [druckWahl, setDruckWahl] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);

  const abgeschlossen = event.status === 'abgeschlossen';
  const darfAlles = rechte.darfBearbeiten(event);
  const istBereichsleitung = areas.some((a) => a.responsible_id === rechte.userId || a.deputy_id === rechte.userId);
  const darfImportieren = !abgeschlossen && (darfAlles || istBereichsleitung);
  const darfExportieren = rechte.darfSehen(event, members) || darfAlles || istBereichsleitung;

  const excelSchreiben = async (zeilen: (string | number)[][], name: string) => {
    setExportBusy(true);
    try {
      await writeXlsxFile(zeilen, {
        columns: EXPORT_SPALTEN.map((c) => ({ width: c === 'Was' ? 32 : 18 })),
      }).toFile(name);
    } catch (e) {
      onFehler(e instanceof Error ? e.message : 'Excel-Datei konnte nicht erstellt werden.');
    } finally { setExportBusy(false); }
  };

  const exportDaten = () => exportZeilen(
    needs,
    (id) => (id ? areas.find((a) => a.id === id)?.name ?? '' : ''),
    (id) => (id ? profileName(id) : ''),
    (s) => (s ? HERKUNFT_LABEL[s] ?? s : ''),
    (s) => BEDARF_STATUS_LABEL[s] ?? s,
  );

  const alsExcel = () => {
    const kopf = [...EXPORT_SPALTEN];
    void excelSchreiben([kopf, ...exportDaten()], `Bedarfe_${event.name.replace(/[^A-Za-zÄÖÜäöüß0-9]+/g, '_')}.xlsx`);
  };

  const leereVorlage = () => {
    void excelSchreiben([[...EXPORT_SPALTEN]], 'Bedarfe_Vorlage.xlsx');
  };

  const rueckgaengig = async () => {
    if (!undo) return;
    try {
      const r = await rueckgaengigMachen(undo);
      setUndo(null);
      onChanged();
      if (r.uebersprungen.length > 0) {
        onFehler(`${r.entfernt} Einträge entfernt, ${r.zurueckgesetzt} Mengen zurückgesetzt. Zwischenzeitlich geändert und daher nicht angefasst: ${r.uebersprungen.join(', ')}.`);
      }
    } catch (e) {
      onFehler(e instanceof Error ? e.message : 'Rückgängig fehlgeschlagen.');
    }
  };
  const [filterStatus, setFilterStatus] = useState('');
  const [filterHerkunft, setFilterHerkunft] = useState('');
  const [bearbeitenId, setBearbeitenId] = useState<string | null>(null);
  const [was, setWas] = useState('');

  const bearbeiten = bearbeitenId ? needs.find((n) => n.id === bearbeitenId) ?? null : null;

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

  const organisiert = needs.filter((n) => n.status !== 'offen').length;

  const schnellAnlegen = () => {
    if (!was.trim()) return;
    lauf(async () => {
      await insertNeed({ event_id: event.id, what: was.trim(), created_by: rechte.userId });
      setWas('');
    });
  };

  return (
    <div data-ev-id="ev_8edb35e6a9" className="flex flex-col gap-3">
      {rechte.darfBearbeiten(event) ? (
        <div data-ev-id="ev_ba4cc25945" className="flex gap-2">
          <input data-ev-id="ev_90a38944ac"
            className={inputClass}
            placeholder="Was wird benötigt?"
            value={was}
            onChange={(e) => setWas(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') schnellAnlegen(); }}
          />
          <Btn onClick={schnellAnlegen} disabled={!was.trim()}>Anlegen</Btn>
          {darfImportieren ? <Btn variant="ghost" onClick={() => setImportOffen(true)}>Importieren</Btn> : null}
        </div>
      ) : darfImportieren ? (
        <div data-ev-id="ev_ba4cc25945b" className="flex justify-end">
          <Btn variant="ghost" onClick={() => setImportOffen(true)}>Importieren</Btn>
        </div>
      ) : null}

      {undo ? (
        <div data-ev-id="ev_bt_undo" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted px-3 py-2 text-sm">
          <span data-ev-id="ev_bt_undo_t">
            {undo.insertedIds.length} Einträge angelegt{undo.updates.length > 0 ? `, ${undo.updates.length} Mengen geändert` : ''}.
          </span>
          <TextBtn onClick={() => void rueckgaengig()}>Rückgängig</TextBtn>
        </div>
      ) : null}

      {darfExportieren ? (
        <div data-ev-id="ev_bt_export" className="flex flex-wrap gap-2">
          <TextBtn onClick={alsExcel}>Als Excel</TextBtn>
          <TextBtn onClick={() => setDruckWahl(true)}>Einkaufsliste drucken</TextBtn>
          <TextBtn onClick={leereVorlage}>Leere Vorlage</TextBtn>
          {exportBusy ? <span data-ev-id="ev_bt_export_busy" className="text-xs text-muted-foreground">Erstelle Datei…</span> : null}
        </div>
      ) : null}

      <p data-ev-id="ev_0be8cd61e5" className="text-sm text-muted-foreground">
        {organisiert} von {needs.length} organisiert
      </p>

      <div data-ev-id="ev_308212a54a" className="flex flex-wrap gap-2">
        <select data-ev-id="ev_8b59cd5b58" className={`${inputClass} max-w-44`} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option data-ev-id="ev_542e017464" value="">Alle Status</option>
          {STATUS_KEYS.map((s) => <option data-ev-id="ev_930be282a1" key={s} value={s}>{BEDARF_STATUS_LABEL[s]}</option>)}
        </select>
        <select data-ev-id="ev_8987ce6582" className={`${inputClass} max-w-44`} value={filterHerkunft} onChange={(e) => setFilterHerkunft(e.target.value)}>
          <option data-ev-id="ev_a8007bb1ec" value="">Alle Herkünfte</option>
          {HERKUNFT_KEYS.map((s) => <option data-ev-id="ev_36d31ced2e" key={s} value={s}>{HERKUNFT_LABEL[s]}</option>)}
        </select>
      </div>

      {sichtbar.length === 0 ? (
        <Card className="px-4 py-8 text-center text-sm text-muted-foreground">
          Keine Bedarfe in dieser Auswahl.
        </Card>
      ) : (
        <div data-ev-id="ev_af187d1b3b" className="flex flex-col gap-2">
          {sichtbar.map((n) => {
            const darf = rechte.darfBereich(event, n.area_id, areas) || n.buyer_id === rechte.userId;
            return (
              <div data-ev-id="ev_08df225e72" key={n.id} className="flex items-stretch gap-1 rounded-xl border border-border bg-card px-2 py-1">
                <button data-ev-id="ev_e6f65f2d82" type="button" onClick={() => setBearbeitenId(n.id)}
                  className="flex min-h-11 min-w-0 flex-1 flex-col gap-1 rounded-lg px-1 py-1 text-left hover:bg-muted">
                  <span data-ev-id="ev_ae140f4b0d" className="text-sm font-medium text-pretty">{n.what}</span>
                  <span data-ev-id="ev_cd6efa4644" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {n.quantity != null ? <span data-ev-id="ev_8b05fd19ee">{formatZahl(n.quantity)} {n.unit ?? ''}</span> : null}
                    {n.source ? <span data-ev-id="ev_225b32fb49">{HERKUNFT_LABEL[n.source]}</span> : null}
                    {n.buyer_id ? <span data-ev-id="ev_d6035e4664">besorgt: {profileName(n.buyer_id)}</span> : null}
                    {n.due_date ? <span data-ev-id="ev_e2c1b93288">bis {formatDatumKurz(n.due_date)}</span> : null}
                    {n.notes && n.notes.toLowerCase().includes('richtwert') ? <Badge tone="warn">Richtwert</Badge> : null}
                  </span>
                </button>
                {darf ? (
                  <button data-ev-id="ev_4d35080353"
                    type="button"
                    aria-label={`Status ändern, aktuell ${BEDARF_STATUS_LABEL[n.status] ?? n.status}`}
                    onClick={() => lauf(() => updateNeed(n.id, { status: naechsterBedarfStatus(n.source, n.status) }))}
                    className="flex min-h-11 shrink-0 items-center justify-center rounded-lg px-2 hover:bg-muted"
                  >
                    <Badge tone={n.status === 'offen' ? 'neutral' : n.status === 'zurueckgegeben' ? 'ok' : 'info'}>
                      {BEDARF_STATUS_LABEL[n.status] ?? n.status}
                    </Badge>
                  </button>
                ) : (
                  <span data-ev-id="ev_79609084fc" className="flex min-h-11 shrink-0 items-center justify-center px-2">
                    <Badge tone={n.status === 'offen' ? 'neutral' : n.status === 'zurueckgegeben' ? 'ok' : 'info'}>
                      {BEDARF_STATUS_LABEL[n.status] ?? n.status}
                    </Badge>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {importOffen ? (
        <BedarfImport
          open event={event} needs={needs} areas={areas} rechte={rechte}
          onClose={() => setImportOffen(false)}
          onSaved={(info) => { setUndo(info); onChanged(); }}
          onFehler={onFehler}
        />
      ) : null}

      {druckWahl ? (
        <Sheet open title="Einkaufsliste drucken" onClose={() => setDruckWahl(false)}>
          <div data-ev-id="ev_bt_druckwahl" className="flex flex-col gap-2">
            <p data-ev-id="ev_bt_druckwahl_t" className="text-sm text-muted-foreground">Gruppieren nach:</p>
            {([['bereich', 'Bereich'], ['besorger', 'Besorger'], ['lieferant', 'Lieferant']] as const).map(([k, l]) => (
              <Btn key={k} variant="ghost" onClick={() => {
                setDruckWahl(false);
                onDruck({ mode: 'einkauf', areaIds: null, eigeneSeite: false, gruppe: k });
              }}>{l}</Btn>
            ))}
          </div>
        </Sheet>
      ) : null}

      {bearbeiten ? (
        <BedarfSheet
          key={bearbeiten.id}
          need={bearbeiten} event={event} areas={areas} profiles={freigegeben} rechte={rechte}
          onClose={() => setBearbeitenId(null)} onChanged={onChanged} onFehler={onFehler}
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

  return (
    <>
      <Sheet
        open
        title="Bedarf"
        dirty={dirty}
        onClose={onClose}
        footer={
          <div data-ev-id="ev_3eb78248c0" className="flex justify-end gap-2">
            <Btn variant="ghost" onClick={onClose}>Abbrechen</Btn>
            <Btn onClick={speichern} disabled={busy || !f.what.trim()}>Speichern</Btn>
          </div>
        }
      >
        <div data-ev-id="ev_5abed71537" className="flex flex-col gap-3">
          <Feld label="Was *">
            <input data-ev-id="ev_c78d741d4d" className={inputClass} value={f.what} disabled={nurStatus}
              onChange={(e) => setF({ ...f, what: e.target.value })} />
          </Feld>
          <div data-ev-id="ev_ecfdb4302f" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Menge">
              <input data-ev-id="ev_81227f3638" type="number" step="any" className={inputClass} value={f.quantity} disabled={nurStatus}
                onChange={(e) => setF({ ...f, quantity: e.target.value })} />
            </Feld>
            <Feld label="Einheit">
              <input data-ev-id="ev_4586ed50d5" className={inputClass} value={f.unit} disabled={nurStatus}
                onChange={(e) => setF({ ...f, unit: e.target.value })} />
            </Feld>
          </div>
          <div data-ev-id="ev_6904d9acf5" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Herkunft">
              <select data-ev-id="ev_456e8406b7" className={inputClass} value={f.source} disabled={nurStatus}
                onChange={(e) => setF({ ...f, source: e.target.value })}>
                <option data-ev-id="ev_af540b43a2" value="">– offen –</option>
                {HERKUNFT_KEYS.map((s) => <option data-ev-id="ev_5cd8e51a2e" key={s} value={s}>{HERKUNFT_LABEL[s]}</option>)}
              </select>
            </Feld>
            <Feld label="Status">
              <select data-ev-id="ev_3e6904977b" className={inputClass} value={f.status}
                onChange={(e) => setF({ ...f, status: e.target.value })}>
                {statusKeys.map((s) => <option data-ev-id="ev_fff9cfd28e" key={s} value={s}>{BEDARF_STATUS_LABEL[s]}</option>)}
              </select>
            </Feld>
          </div>
          <div data-ev-id="ev_2db345570b" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Von wem">
              <input data-ev-id="ev_8646e1cb92" className={inputClass} value={f.supplier} disabled={nurStatus}
                onChange={(e) => setF({ ...f, supplier: e.target.value })} />
            </Feld>
            <Feld label="Lagerort">
              <input data-ev-id="ev_a26091a774" className={inputClass} value={f.storage_location} disabled={nurStatus}
                onChange={(e) => setF({ ...f, storage_location: e.target.value })} />
            </Feld>
          </div>
          <div data-ev-id="ev_41c3608067" className="grid gap-3 sm:grid-cols-2">
            <Feld label="Wer besorgt es">
              <button data-ev-id="ev_bt_buyer" type="button" disabled={nurStatus}
                onClick={() => setPersonOffen(true)}
                className={`${inputClass} flex items-center justify-between gap-2 text-left disabled:opacity-60`}>
                <span data-ev-id="ev_bt_buyer_t" className="min-w-0 truncate">
                  {f.buyer_id ? (profiles.find((p) => p.id === f.buyer_id)?.full_name ?? 'Unbekannte Person') : '– niemand –'}
                </span>
              </button>
            </Feld>
            <Feld label="Bis wann">
              <input data-ev-id="ev_3d5c7ebcc7" type="date" className={inputClass} value={f.due_date} disabled={nurStatus}
                onChange={(e) => setF({ ...f, due_date: e.target.value })} />
            </Feld>
          </div>
          {voll ? (
            <Feld label="Bereich">
              <select data-ev-id="ev_ef0a27dedb" className={inputClass} value={f.area_id}
                onChange={(e) => setF({ ...f, area_id: e.target.value })}>
                <option data-ev-id="ev_5b368e9285" value="">– kein Bereich –</option>
                {areas.map((a) => <option data-ev-id="ev_b112cc4038" key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </Feld>
          ) : null}
          <Feld label="Bemerkung">
            <textarea data-ev-id="ev_9af1d1ae41" className={`${inputClass} min-h-20 py-2`} value={f.notes}
              onChange={(e) => setF({ ...f, notes: e.target.value })} />
          </Feld>
          {voll ? (
            <div data-ev-id="ev_7342764bb7" className="flex justify-start">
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
