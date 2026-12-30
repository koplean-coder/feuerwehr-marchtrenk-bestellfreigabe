import { useEffect, useMemo, useRef, useState } from 'react';
import readXlsxFile from 'read-excel-file/browser';
import { Btn, Feld, Sheet, TextBtn, inputClass } from '@/components/veranstaltungen/ui';
import { supabase } from '@/integrations/supabase/client';
import {
  baueVorschauZeilen, csvTrenner, decodeText, erkenneZuordnung, gleicheEinheit, insertNeedsBulk,
  normName, parseCsv, parseText, zeilenAusTabelle,
  type DuplikatAktion, type ImportZeile, type RueckgaengigInfo, type SpaltenZuordnung,
} from '@/components/veranstaltungen/bedarfImport';
import {
  HERKUNFT_LABEL, formatZahl,
  type AreaRow, type EventRow, type NeedRow, type Rechte,
} from '@/components/veranstaltungen/utils';

const HERKUNFT_KEYS = ['kaufen', 'auf_lager', 'spende', 'kommission', 'leihe'];
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ZEILEN = 500;

type Weg = 'text' | 'datei' | 'frueher';
type Roh = { what: string; quantity: number | null; unit: string | null };

export function BedarfImport({
  open, event, needs, areas, rechte, onClose, onSaved, onFehler,
}: {
  open: boolean; event: EventRow; needs: NeedRow[]; areas: AreaRow[]; rechte: Rechte;
  onClose: () => void; onSaved: (info: RueckgaengigInfo) => void; onFehler: (m: string) => void;
}) {
  const darfAlles = rechte.darfBearbeiten(event);
  const meineBereiche = useMemo(
    () => areas.filter((a) => a.responsible_id === rechte.userId || a.deputy_id === rechte.userId),
    [areas, rechte.userId],
  );
  const bereicheWahl = darfAlles ? areas : meineBereiche;

  const [schritt, setSchritt] = useState<'quelle' | 'vorschau'>('quelle');
  const [weg, setWeg] = useState<Weg>('text');
  const [text, setText] = useState('');
  const [dateiName, setDateiName] = useState('');
  const [dateiArt, setDateiArt] = useState<'csv' | 'xlsx' | null>(null);
  const [dateiText, setDateiText] = useState('');
  const [trenner, setTrenner] = useState(';');
  const [kodierung, setKodierung] = useState('');
  const [blaetter, setBlaetter] = useState<string[]>([]);
  const [blatt, setBlatt] = useState<string>('');
  const [blattDaten, setBlattDaten] = useState<Record<string, string[][]>>({});
  const [tabelle, setTabelle] = useState<string[][]>([]);
  const [kopf, setKopf] = useState(true);
  const [zuordnung, setZuordnung] = useState<SpaltenZuordnung>({ name: 0, menge: null, einheit: null });
  const [fruehere, setFruehere] = useState<{ id: string; name: string; starts_at: string }[]>([]);
  const [frueherId, setFrueherId] = useState('');
  const [frueherNeeds, setFrueherNeeds] = useState<NeedRow[]>([]);
  const [frueherWahl, setFrueherWahl] = useState<Record<string, boolean>>({});
  const [laden, setLaden] = useState(false);
  const [zeilen, setZeilen] = useState<ImportZeile[]>([]);
  const [bereichAlle, setBereichAlle] = useState<string>(darfAlles ? '' : (meineBereiche[0]?.id ?? ''));
  const [herkunftAlle, setHerkunftAlle] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const dateiRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || weg !== 'frueher' || fruehere.length > 0) return;
    if (!supabase) return;
    supabase.from('events').select('id, name, starts_at').neq('id', event.id)
      .order('starts_at', { ascending: false }).limit(60)
      .then(({ data }) => setFruehere((data ?? []) as { id: string; name: string; starts_at: string }[]));
  }, [open, weg, fruehere.length, event.id]);

  const ladeFrueher = async (id: string) => {
    setFrueherId(id);
    setFrueherNeeds([]);
    setFrueherWahl({});
    if (!id || !supabase) return;
    setLaden(true);
    const { data, error } = await supabase.from('event_need_items').select('*').eq('event_id', id).order('sort_order');
    setLaden(false);
    if (error) { onFehler(error.message); return; }
    setFrueherNeeds((data ?? []) as NeedRow[]);
  };

  const csvLaden = (t: string) => {
    const tr = csvTrenner(t);
    setTrenner(tr);
    const rows = parseCsv(t, tr);
    const erkannt = erkenneZuordnung(rows);
    setTabelle(rows);
    setKopf(erkannt.kopf);
    setZuordnung(erkannt.zuordnung);
  };

  const tabelleSetzen = (str: string[][]) => {
    const erkannt = erkenneZuordnung(str);
    setTabelle(str);
    setKopf(erkannt.kopf);
    setZuordnung(erkannt.zuordnung);
  };

  const dateiWaehlen = async (file: File | null) => {
    if (!file) return;
    setDateiName(file.name);
    setTabelle([]);
    setBlaetter([]);
    setBlatt('');
    if (file.size > MAX_BYTES) { onFehler('Die Datei ist größer als 5 MB.'); return; }
    const endung = file.name.toLowerCase().split('.').pop() ?? '';
    if (endung === 'csv' || endung === 'txt') {
      const buf = await file.arrayBuffer();
      const { text: t, encoding } = decodeText(buf);
      setDateiArt('csv');
      setKodierung(encoding);
      setDateiText(t);
      csvLaden(t);
    } else if (endung === 'xlsx') {
      setDateiArt('xlsx');
      try {
        const sheets = await readXlsxFile(file);
        const daten: Record<string, string[][]> = {};
        for (const sh of sheets) {
          daten[sh.sheet] = sh.data.map((r) => r.map((c) => (c == null ? '' : c instanceof Date ? c.toLocaleDateString('de-AT') : String(c))));
        }
        const namen = sheets.map((sh) => sh.sheet);
        setBlattDaten(daten);
        setBlaetter(namen);
        setBlatt(namen[0] ?? '');
        if (namen[0]) tabelleSetzen(daten[namen[0]] ?? []);
      } catch {
        onFehler('Die Excel-Datei konnte nicht gelesen werden.');
      }
    } else {
      onFehler('Bitte eine Excel-Datei (.xlsx) oder CSV-Datei wählen.');
    }
  };

  const rohDaten = (): Roh[] | null => {
    if (weg === 'text') {
      const r = parseText(text);
      if (r.length === 0) { onFehler('Bitte zuerst Text einfügen.'); return null; }
      return r;
    }
    if (weg === 'datei') {
      if (tabelle.length === 0) { onFehler('Bitte zuerst eine Datei wählen.'); return null; }
      const r = zeilenAusTabelle(tabelle, kopf, zuordnung);
      if (r.length === 0) { onFehler('In der Datei wurden keine Einträge gefunden.'); return null; }
      return r;
    }
    const r = frueherNeeds.filter((n) => frueherWahl[n.id]).map((n) => ({ what: n.what, quantity: n.quantity, unit: n.unit }));
    if (r.length === 0) { onFehler('Bitte mindestens einen Eintrag anhaken.'); return null; }
    return r;
  };

  const zurVorschau = () => {
    const roh = rohDaten();
    if (!roh) return;
    if (roh.length > MAX_ZEILEN) { onFehler(`Es sind ${roh.length} Zeilen. Höchstens ${MAX_ZEILEN} Zeilen sind erlaubt.`); return; }
    setZeilen(baueVorschauZeilen(roh, needs, bereichAlle || null, herkunftAlle || null));
    setSchritt('vorschau');
  };

  const setZeile = (key: string, patch: Partial<ImportZeile>) =>
    setZeilen((zs) => zs.map((z) => (z.key === key ? { ...z, ...patch } : z)));

  const alleSetzen = (patch: Partial<ImportZeile>) => setZeilen((zs) => zs.map((z) => ({ ...z, ...patch })));

  const zuSpeichern = zeilen.filter((z) => !z.skip && (z.duplikat === 'neu' || z.aktion !== 'ueberspringen'));

  const speichern = async () => {
    setBusy(true);
    try {
      const inserts: ImportZeile[] = [];
      const insertIdx = new Map<string, number>();
      const updates = new Map<string, RueckgaengigInfo['updates'][number]>();
      for (const z of zuSpeichern) {
        const nn = normName(z.what);
        if (z.duplikat === 'vorhanden') {
          const ex = needs.find((n) => normName(n.what) === nn);
          if (!ex) continue;
          const cur = updates.get(ex.id) ?? {
            id: ex.id, what: ex.what, oldQty: ex.quantity, oldUnit: ex.unit, newQty: ex.quantity, newUnit: ex.unit,
          };
          if (z.aktion === 'ersetzen') { cur.newQty = z.quantity; cur.newUnit = z.unit ?? cur.newUnit; }
          else if (z.aktion === 'addieren') {
            if (!gleicheEinheit(cur.newUnit, z.unit)) continue;
            cur.newQty = (cur.newQty ?? 0) + (z.quantity ?? 0);
          }
          updates.set(ex.id, cur);
        } else if (z.duplikat === 'intern' && insertIdx.has(nn)) {
          const t = inserts[insertIdx.get(nn)!];
          if (z.aktion === 'ersetzen') { t.quantity = z.quantity; t.unit = z.unit ?? t.unit; }
          else if (z.aktion === 'addieren') {
            if (!gleicheEinheit(t.unit, z.unit)) continue;
            t.quantity = (t.quantity ?? 0) + (z.quantity ?? 0);
          }
        } else {
          insertIdx.set(nn, inserts.length);
          inserts.push({ ...z });
        }
      }

      const insertedIds = await insertNeedsBulk(inserts.map((z) => ({
        event_id: event.id, what: z.what.trim(), quantity: z.quantity, unit: z.unit || null,
        source: z.source || null, area_id: z.area_id || null, created_by: rechte.userId,
      })));

      const erledigt: RueckgaengigInfo['updates'] = [];
      const fehler: string[] = [];
      for (const u of updates.values()) {
        if (!supabase) break;
        const { error } = await supabase.from('event_need_items')
          .update({ quantity: u.newQty, unit: u.newUnit }).eq('id', u.id);
        if (error) fehler.push(u.what); else erledigt.push(u);
      }

      onSaved({ insertedIds, updates: erledigt });
      if (fehler.length > 0) {
        onFehler(`${insertedIds.length} Einträge gespeichert. Nicht geändert: ${fehler.join(', ')}.`);
      }
      onClose();
    } catch (e) {
      onFehler(`Nicht gespeichert: ${e instanceof Error ? e.message : 'Unbekannter Fehler'}`);
    } finally { setBusy(false); }
  };

  const spaltenAnzahl = Math.max(...tabelle.slice(0, 5).map((r) => r.length), 1);
  const spaltenOptionen = Array.from({ length: spaltenAnzahl }, (_, i) => i);

  return (
    <Sheet
      open={open}
      title="Bedarfe importieren"
      dirty={schritt === 'vorschau' || text.trim() !== '' || tabelle.length > 0}
      onClose={onClose}
      footer={schritt === 'vorschau' ? (
        <div data-ev-id="ev_bi_footer" className="flex items-center justify-between gap-2">
          <TextBtn onClick={() => setSchritt('quelle')}>Zurück</TextBtn>
          <Btn onClick={speichern} disabled={busy || zuSpeichern.length === 0}>
            {zuSpeichern.length} {zuSpeichern.length === 1 ? 'Eintrag' : 'Einträge'} übernehmen
          </Btn>
        </div>
      ) : (
        <div data-ev-id="ev_bi_footer2" className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Abbrechen</Btn>
          <Btn onClick={zurVorschau}>Vorschau</Btn>
        </div>
      )}
    >
      {schritt === 'quelle' ? (
        <div data-ev-id="ev_bi_quelle" className="flex flex-col gap-3">
          <div data-ev-id="ev_bi_wege" className="grid grid-cols-3 gap-2">
            {([['text', 'Einfügen'], ['datei', 'Datei'], ['frueher', 'Frühere Veranstaltung']] as [Weg, string][]).map(([k, l]) => (
              <button data-ev-id={`ev_bi_weg_${k}`} key={k} type="button" onClick={() => setWeg(k)}
                className={`min-h-11 rounded-xl border px-2 py-2 text-sm ${weg === k ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card'}`}>
                {l}
              </button>
            ))}
          </div>

          {weg === 'text' ? (
            <Feld label="Text einfügen (Excel, Word, WhatsApp, E-Mail)">
              <textarea data-ev-id="ev_bi_text" className={`${inputClass} min-h-44 py-2`} value={text}
                placeholder={'z. B.\n60 kg Bratwürstel\n4x Heizstrahler\n2,5 l Rum'}
                onChange={(e) => setText(e.target.value)} />
            </Feld>
          ) : null}

          {weg === 'datei' ? (
            <div data-ev-id="ev_bi_datei" className="flex flex-col gap-3">
              <input data-ev-id="ev_bi_file" ref={dateiRef} type="file" accept=".xlsx,.csv,.txt" className="hidden"
                onChange={(e) => { void dateiWaehlen(e.target.files?.[0] ?? null); e.target.value = ''; }} />
              <Btn variant="ghost" onClick={() => dateiRef.current?.click()}>
                {dateiName || 'Datei wählen (.xlsx, .csv)'}
              </Btn>
              <p data-ev-id="ev_bi_datei_hinweis" className="text-xs text-muted-foreground">
                Die Datei wird nur im Browser verarbeitet und nicht hochgeladen. Höchstens 5 MB und 500 Zeilen.
              </p>
              {dateiArt === 'csv' && kodierung ? (
                <p data-ev-id="ev_bi_kodierung" className="text-xs text-muted-foreground">
                  Zeichensatz: {kodierung} · Trennzeichen: {trenner === '\t' ? 'Tabulator' : trenner}
                </p>
              ) : null}
              {dateiArt === 'xlsx' && blaetter.length > 0 ? (
                <Feld label="Tabellenblatt">
                  <select data-ev-id="ev_bi_blatt" className={inputClass} value={blatt}
                    onChange={(e) => { setBlatt(e.target.value); tabelleSetzen(blattDaten[e.target.value] ?? []); }}>
                    {blaetter.map((b) => <option data-ev-id="ev_bi_blatt_opt" key={b} value={b}>{b}</option>)}
                  </select>
                </Feld>
              ) : null}
              {tabelle.length > 0 ? (
                <div data-ev-id="ev_bi_zuordnung" className="flex flex-col gap-2 rounded-xl border border-border p-3">
                  <p data-ev-id="ev_bi_zuordnung_t" className="text-sm font-medium">Spalten zuordnen ({tabelle.length} Zeilen)</p>
                  <label data-ev-id="ev_bi_kopf_l" className="flex min-h-11 items-center gap-2 text-sm">
                    <input data-ev-id="ev_bi_kopf" type="checkbox" className="h-5 w-5" checked={kopf}
                      onChange={(e) => setKopf(e.target.checked)} />
                    Erste Zeile ist eine Überschrift
                  </label>
                  <div data-ev-id="ev_bi_zuordnung_grid" className="grid gap-2 sm:grid-cols-3">
                    <Feld label="Was">
                      <select data-ev-id="ev_bi_z_name" className={inputClass} value={zuordnung.name}
                        onChange={(e) => setZuordnung({ ...zuordnung, name: Number(e.target.value) })}>
                        {spaltenOptionen.map((i) => <option data-ev-id="ev_bi_z_name_o" key={i} value={i}>Spalte {i + 1}</option>)}
                      </select>
                    </Feld>
                    <Feld label="Menge">
                      <select data-ev-id="ev_bi_z_menge" className={inputClass} value={zuordnung.menge ?? ''}
                        onChange={(e) => setZuordnung({ ...zuordnung, menge: e.target.value === '' ? null : Number(e.target.value) })}>
                        <option data-ev-id="ev_bi_z_menge_o0" value="">– keine –</option>
                        {spaltenOptionen.map((i) => <option data-ev-id="ev_bi_z_menge_o" key={i} value={i}>Spalte {i + 1}</option>)}
                      </select>
                    </Feld>
                    <Feld label="Einheit">
                      <select data-ev-id="ev_bi_z_einheit" className={inputClass} value={zuordnung.einheit ?? ''}
                        onChange={(e) => setZuordnung({ ...zuordnung, einheit: e.target.value === '' ? null : Number(e.target.value) })}>
                        <option data-ev-id="ev_bi_z_einheit_o0" value="">– keine –</option>
                        {spaltenOptionen.map((i) => <option data-ev-id="ev_bi_z_einheit_o" key={i} value={i}>Spalte {i + 1}</option>)}
                      </select>
                    </Feld>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {weg === 'frueher' ? (
            <div data-ev-id="ev_bi_frueher" className="flex flex-col gap-3">
              <Feld label="Veranstaltung">
                <select data-ev-id="ev_bi_frueher_sel" className={inputClass} value={frueherId}
                  onChange={(e) => void ladeFrueher(e.target.value)}>
                  <option data-ev-id="ev_bi_frueher_o0" value="">– wählen –</option>
                  {fruehere.map((f) => <option data-ev-id="ev_bi_frueher_o" key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </Feld>
              {laden ? <p data-ev-id="ev_bi_frueher_laden" className="text-sm text-muted-foreground">Lade Einträge…</p> : null}
              {frueherNeeds.length > 0 ? (
                <div data-ev-id="ev_bi_frueher_liste" className="flex flex-col gap-1">
                  <div data-ev-id="ev_bi_frueher_alle" className="flex items-center justify-between">
                    <span data-ev-id="ev_bi_frueher_anz" className="text-sm text-muted-foreground">
                      {Object.values(frueherWahl).filter(Boolean).length} von {frueherNeeds.length} gewählt
                    </span>
                    <TextBtn onClick={() => setFrueherWahl(Object.fromEntries(frueherNeeds.map((n) => [n.id, true])))}>Alle</TextBtn>
                  </div>
                  {frueherNeeds.map((n) => (
                    <label data-ev-id="ev_bi_frueher_row" key={n.id} className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-2 text-sm">
                      <input data-ev-id="ev_bi_frueher_cb" type="checkbox" className="h-5 w-5"
                        checked={!!frueherWahl[n.id]}
                        onChange={(e) => setFrueherWahl({ ...frueherWahl, [n.id]: e.target.checked })} />
                      <span data-ev-id="ev_bi_frueher_name" className="min-w-0 flex-1 truncate">{n.what}</span>
                      {n.quantity != null ? <span data-ev-id="ev_bi_frueher_menge" className="text-xs text-muted-foreground">{formatZahl(n.quantity)} {n.unit ?? ''}</span> : null}
                    </label>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : (
        <div data-ev-id="ev_bi_vorschau" className="flex flex-col gap-3">
          <div data-ev-id="ev_bi_alle" className="grid gap-2 sm:grid-cols-2">
            <Feld label="Bereich für alle">
              <select data-ev-id="ev_bi_alle_bereich" className={inputClass} value={bereichAlle}
                onChange={(e) => { setBereichAlle(e.target.value); alleSetzen({ area_id: e.target.value || null }); }}>
                <option data-ev-id="ev_bi_alle_bereich_o0" value="">– kein Bereich –</option>
                {bereicheWahl.map((a) => <option data-ev-id="ev_bi_alle_bereich_o" key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </Feld>
            <Feld label="Herkunft für alle">
              <select data-ev-id="ev_bi_alle_herkunft" className={inputClass} value={herkunftAlle}
                onChange={(e) => { setHerkunftAlle(e.target.value); alleSetzen({ source: e.target.value || null }); }}>
                <option data-ev-id="ev_bi_alle_herkunft_o0" value="">– offen –</option>
                {HERKUNFT_KEYS.map((s) => <option data-ev-id="ev_bi_alle_herkunft_o" key={s} value={s}>{HERKUNFT_LABEL[s]}</option>)}
              </select>
            </Feld>
          </div>

          <div data-ev-id="ev_bi_liste" className="flex flex-col gap-2">
            {zeilen.map((z) => {
              const ex = z.duplikat === 'vorhanden' ? needs.find((n) => normName(n.what) === normName(z.what)) : null;
              const addierenMoeglich = z.duplikat === 'vorhanden'
                ? gleicheEinheit(ex?.unit ?? null, z.unit)
                : true;
              return (
                <div data-ev-id="ev_bi_karte" key={z.key}
                  className={`flex flex-col gap-2 rounded-xl border p-2 ${z.skip ? 'border-border bg-muted/40 opacity-70' : 'border-border bg-card'}`}>
                  <div data-ev-id="ev_bi_karte_kopf" className="flex items-start gap-2">
                    <input data-ev-id="ev_bi_skip" type="checkbox" className="mt-2 h-5 w-5 shrink-0" checked={!z.skip}
                      aria-label="Übernehmen" onChange={(e) => setZeile(z.key, { skip: !e.target.checked })} />
                    <input data-ev-id="ev_bi_what" className={`${inputClass} min-w-0 flex-1`} value={z.what}
                      onChange={(e) => setZeile(z.key, { what: e.target.value })} />
                  </div>
                  <div data-ev-id="ev_bi_karte_menge" className="grid grid-cols-2 gap-2">
                    <input data-ev-id="ev_bi_qty" type="number" step="any" className={inputClass} placeholder="Menge"
                      value={z.quantity != null ? String(z.quantity) : ''}
                      onChange={(e) => setZeile(z.key, { quantity: e.target.value === '' ? null : Number(e.target.value.replace(',', '.')) })} />
                    <input data-ev-id="ev_bi_unit" className={inputClass} placeholder="Einheit" value={z.unit ?? ''}
                      onChange={(e) => setZeile(z.key, { unit: e.target.value || null })} />
                  </div>
                  <div data-ev-id="ev_bi_karte_rest" className="grid grid-cols-2 gap-2">
                    <select data-ev-id="ev_bi_source" className={inputClass} value={z.source ?? ''}
                      onChange={(e) => setZeile(z.key, { source: e.target.value || null })}>
                      <option data-ev-id="ev_bi_source_o0" value="">– Herkunft –</option>
                      {HERKUNFT_KEYS.map((s) => <option data-ev-id="ev_bi_source_o" key={s} value={s}>{HERKUNFT_LABEL[s]}</option>)}
                    </select>
                    <select data-ev-id="ev_bi_area" className={inputClass} value={z.area_id ?? ''}
                      onChange={(e) => setZeile(z.key, { area_id: e.target.value || null })}>
                      <option data-ev-id="ev_bi_area_o0" value="">– kein Bereich –</option>
                      {bereicheWahl.map((a) => <option data-ev-id="ev_bi_area_o" key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                  </div>
                  {z.duplikat !== 'neu' ? (
                    <div data-ev-id="ev_bi_dupl" className="flex flex-col gap-1 rounded-lg bg-muted px-2 py-1">
                      <p data-ev-id="ev_bi_dupl_t" className="text-xs text-muted-foreground">{z.hinweis}</p>
                      <select data-ev-id="ev_bi_aktion" className={inputClass} value={z.aktion}
                        onChange={(e) => setZeile(z.key, { aktion: e.target.value as DuplikatAktion })}>
                        <option data-ev-id="ev_bi_aktion_o0" value="ueberspringen">Überspringen</option>
                        <option data-ev-id="ev_bi_aktion_o1" value="ersetzen">Menge ersetzen</option>
                        <option data-ev-id="ev_bi_aktion_o2" value="addieren" disabled={!addierenMoeglich}>
                          Dazuzählen{addierenMoeglich ? '' : ' (andere Einheit)'}
                        </option>
                      </select>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Sheet>
  );
}
