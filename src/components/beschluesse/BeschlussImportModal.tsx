import { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { X, Download, Upload, AlertTriangle, CheckCircle2, Info, FileSpreadsheet } from 'lucide-react';
import type { BeschlussRegister } from '@/hooks/useBeschlussRegister';
import type { BeschlussKategorie } from '@/hooks/useBeschlussKategorien';
import { findAehnlicheBeschluesse, normalizeText, suggestKategorien } from '@/utils/beschlussMatching';

type Typ = 'umlauf' | 'sitzung' | 'banf';

interface ImportZeile {
  zeile: number;
  original_nummer: string;
  datum: string; // ISO yyyy-mm-dd
  titel: string;
  beschreibung: string;
  kategorie_ids: string[];
  typ: Typ;
  betrag?: number;
  gueltig_bis?: string;
  ersetzt_nr?: string;
  aendert_nr?: string;
  anmerkung?: string;
  fehler: string[];
  hinweise: string[];
  aktiv: boolean;
}

export interface ImportDaten {
  jahr: number;
  typ: Typ;
  titel: string;
  beschreibung?: string;
  betrag?: number;
  status: 'genehmigt';
  beschlussDatum: string;
  gueltig_bis?: string;
  anmerkungen?: string;
  kategorie_ids: string[];
  original_nummer?: string;
  pruef_status: 'zu_pruefen';
  skipRefresh: true;
}

interface Props {
  bestehende: BeschlussRegister[];
  kategorien: BeschlussKategorie[];
  onCreate: (d: ImportDaten) => Promise<{ data: { id: string } | null; error: Error | null }>;
  onVerknuepfen: (altId: string, neuId: string, notiz: string | undefined, typ: 'ersetzt' | 'aendert', skipRefresh: boolean) => Promise<{ error: Error | null }>;
  onDone: () => Promise<void> | void;
  onClose: () => void;
}

const HEADERS = ['Original-Nr.', 'Datum', 'Titel', 'Beschlusstext', 'Kategorie', 'Art', 'Betrag', 'Gültig bis', 'Ersetzt Nr.', 'Ändert Nr.', 'Anmerkung'];

const KEY_MAP: Record<string, keyof ImportZeile | 'kategorie' | 'art'> = {
  'original nr': 'original_nummer', 'originalnr': 'original_nummer', 'nr': 'original_nummer', 'nummer': 'original_nummer',
  datum: 'datum', 'beschlussdatum': 'datum',
  titel: 'titel', betreff: 'titel',
  beschlusstext: 'beschreibung', text: 'beschreibung', beschreibung: 'beschreibung',
  kategorie: 'kategorie', kategorien: 'kategorie',
  art: 'art', typ: 'art',
  betrag: 'betrag',
  'gueltig bis': 'gueltig_bis', 'befristet bis': 'gueltig_bis',
  'ersetzt nr': 'ersetzt_nr', ersetzt: 'ersetzt_nr',
  'aendert nr': 'aendert_nr', aendert: 'aendert_nr',
  anmerkung: 'anmerkung', notiz: 'anmerkung',
};

function parseDatum(v: unknown): string | null {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`;
  }
  const s = String(v ?? '').trim();
  if (!s) return null;
  let m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/);
  if (m) {
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return null;
}

function parseTyp(v: string): Typ {
  const n = normalizeText(v);
  if (n.includes('umlauf')) return 'umlauf';
  if (n.includes('banf')) return 'banf';
  return 'sitzung';
}

export function BeschlussImportModal({ bestehende, kategorien, onCreate, onVerknuepfen, onDone, onClose }: Props) {
  const [zeilen, setZeilen] = useState<ImportZeile[]>([]);
  const [dateiname, setDateiname] = useState('');
  const [importing, setImporting] = useState(false);
  const [fortschritt, setFortschritt] = useState(0);
  const [ergebnis, setErgebnis] = useState<{ ok: number; fehler: string[] } | null>(null);

  const vorlageHerunterladen = () => {
    const ws = XLSX.utils.aoa_to_sheet([
      HEADERS,
      ['K-12/2019', '14.03.2019', 'Dienstkleidung bei Ausrückungen', 'Bei offiziellen Ausrückungen ist die Dienstbekleidung Form 1 zu tragen.', 'Regelung', 'Sitzung', '', '', '', '', 'Protokoll KS 03/2019'],
    ]);
    ws['!cols'] = [14, 12, 40, 60, 20, 12, 10, 12, 12, 12, 30].map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Beschlüsse');
    XLSX.writeFile(wb, 'Vorlage_Altbeschluesse.xlsx');
  };

  const datei = async (file: File) => {
    setDateiname(file.name);
    setErgebnis(null);
    const wb = XLSX.read(await file.arrayBuffer(), { cellDates: true });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: '' });
    if (rows.length < 2) {
      setZeilen([]);
      return;
    }
    const header = (rows[0] as unknown[]).map((h) => KEY_MAP[normalizeText(String(h))] || null);
    const bestehendeNr = new Set(bestehende.map((b) => (b.original_nummer || '').trim().toLowerCase()).filter(Boolean));
    const gueltig = bestehende.filter((b) => b.status === 'genehmigt');
    const katByName = new Map(kategorien.map((k) => [normalizeText(k.name), k.id]));
    const imDateiNr = new Set<string>();

    const parsed: ImportZeile[] = [];
    rows.slice(1).forEach((r, idx) => {
      const cells = r as unknown[];
      if (cells.every((c) => String(c ?? '').trim() === '')) return;
      const get = (key: string) => {
        const i = header.findIndex((h) => h === key);
        return i >= 0 ? cells[i] : '';
      };
      const fehler: string[] = [];
      const hinweise: string[] = [];
      const titel = String(get('titel') ?? '').trim();
      const beschreibung = String(get('beschreibung') ?? '').trim();
      const datum = parseDatum(get('datum'));
      const original = String(get('original_nummer') ?? '').trim();
      if (!titel) fehler.push('Titel fehlt');
      if (!datum) fehler.push('Datum fehlt oder ungültig (TT.MM.JJJJ)');
      if (original) {
        const key = original.toLowerCase();
        if (bestehendeNr.has(key)) fehler.push('Original-Nr. ist schon im Register');
        if (imDateiNr.has(key)) fehler.push('Original-Nr. doppelt in der Datei');
        imDateiNr.add(key);
      }

      // Kategorien: Namen aus Datei, sonst Vorschlag aus Schlagwörtern
      const katText = String(get('kategorie') ?? '').trim();
      let katIds: string[] = [];
      if (katText) {
        katText.split(/[,;/]+/).map((t) => t.trim()).filter(Boolean).forEach((name) => {
          const id = katByName.get(normalizeText(name));
          if (id) katIds.push(id);
          else hinweise.push(`Kategorie „${name}“ unbekannt`);
        });
      }
      if (katIds.length === 0) {
        katIds = suggestKategorien(`${titel} ${beschreibung}`, kategorien);
        if (katIds.length) hinweise.push('Kategorie automatisch vorgeschlagen');
      }

      const gb = get('gueltig_bis');
      const gueltigBis = String(gb ?? '').trim() ? parseDatum(gb) : null;
      if (String(gb ?? '').trim() && !gueltigBis) hinweise.push('„Gültig bis“ nicht lesbar – ignoriert');
      const betragRaw = String(get('betrag') ?? '').replace(/[€\s.]/g, '').replace(',', '.');
      const betrag = betragRaw ? Number(betragRaw) : undefined;

      const ersetzt = String(get('ersetzt_nr') ?? '').trim();
      const aendert = String(get('aendert_nr') ?? '').trim();
      if (!ersetzt && !aendert && titel) {
        const t = findAehnlicheBeschluesse(`${titel} ${beschreibung}`, gueltig, { limit: 1, min: 0.45 });
        if (t.length) hinweise.push(`Ähnlich zu ${t[0].beschluss.beschluss_nummer} („${t[0].beschluss.titel}“) – Bezug nach Import prüfen`);
      }

      parsed.push({
        zeile: idx + 2,
        original_nummer: original,
        datum: datum || '',
        titel,
        beschreibung,
        kategorie_ids: katIds,
        typ: parseTyp(String(get('art') ?? '')),
        betrag: betrag !== undefined && !isNaN(betrag) ? betrag : undefined,
        gueltig_bis: gueltigBis || undefined,
        ersetzt_nr: ersetzt || undefined,
        aendert_nr: aendert || undefined,
        anmerkung: String(get('anmerkung') ?? '').trim() || undefined,
        fehler,
        hinweise,
        aktiv: fehler.length === 0,
      });
    });
    setZeilen(parsed);
  };

  const aktive = useMemo(() => zeilen.filter((z) => z.aktiv && z.fehler.length === 0), [zeilen]);
  const fehlerhaft = zeilen.filter((z) => z.fehler.length > 0).length;

  const starten = async () => {
    setImporting(true);
    setFortschritt(0);
    const fehlerListe: string[] = [];
    const neueIds = new Map<string, string>(); // original-nr → id
    const erstellt: Array<{ z: ImportZeile; id: string }> = [];
    // chronologisch, damit Nummern in der richtigen Reihenfolge vergeben werden
    const sortiert = [...aktive].sort((a, b) => a.datum.localeCompare(b.datum));
    for (let i = 0; i < sortiert.length; i++) {
      const z = sortiert[i];
      const { data, error } = await onCreate({
        jahr: Number(z.datum.slice(0, 4)),
        typ: z.typ,
        titel: z.titel,
        beschreibung: z.beschreibung || undefined,
        betrag: z.betrag,
        status: 'genehmigt',
        beschlussDatum: z.datum,
        gueltig_bis: z.gueltig_bis,
        anmerkungen: z.anmerkung,
        kategorie_ids: z.kategorie_ids,
        original_nummer: z.original_nummer || undefined,
        pruef_status: 'zu_pruefen',
        skipRefresh: true,
      });
      if (error || !data) fehlerListe.push(`Zeile ${z.zeile}: ${error?.message || 'unbekannter Fehler'}`);
      else {
        erstellt.push({ z, id: data.id });
        if (z.original_nummer) neueIds.set(z.original_nummer.toLowerCase(), data.id);
      }
      setFortschritt(i + 1);
    }

    // Bezüge (ersetzt / ändert) auflösen
    const findeZiel = (nr: string) => {
      const key = nr.trim().toLowerCase();
      return neueIds.get(key) || bestehende.find((b) => (b.original_nummer || '').toLowerCase() === key || b.beschluss_nummer.toLowerCase() === key)?.id;
    };
    for (const { z, id } of erstellt) {
      const bezug = z.ersetzt_nr ? { nr: z.ersetzt_nr, typ: 'ersetzt' as const } : z.aendert_nr ? { nr: z.aendert_nr, typ: 'aendert' as const } : null;
      if (!bezug) continue;
      const ziel = findeZiel(bezug.nr);
      if (!ziel) {
        fehlerListe.push(`Zeile ${z.zeile}: Bezug „${bezug.nr}“ nicht gefunden – bitte manuell verknüpfen`);
        continue;
      }
      const { error } = await onVerknuepfen(ziel, id, 'Aus Altbestand-Import', bezug.typ, true);
      if (error) fehlerListe.push(`Zeile ${z.zeile}: Bezug konnte nicht gesetzt werden (${error.message})`);
    }

    await onDone();
    setImporting(false);
    setErgebnis({ ok: erstellt.length, fehler: fehlerListe });
    setZeilen([]);
  };

  return (
    <div data-ev-id="ev_eae9069760" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4">
      <div data-ev-id="ev_c1583880e2" className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white">
        <div data-ev-id="ev_d94480dabc" className="flex items-center justify-between border-b border-border p-4">
          <div data-ev-id="ev_554ab598b1" className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-teal-600" />
            <h2 data-ev-id="ev_b208d7df81" className="text-lg font-bold text-foreground">Altbestand importieren</h2>
          </div>
          <button data-ev-id="ev_8ef48005c8" onClick={onClose} disabled={importing} className="rounded-lg p-2 hover:bg-muted" aria-label="Schließen"><X className="h-5 w-5" /></button>
        </div>

        <div data-ev-id="ev_403787664b" className="flex-1 overflow-y-auto p-4">
          <div data-ev-id="ev_2e260920e9" className="mb-4 grid gap-3 sm:grid-cols-3">
            <div data-ev-id="ev_1023986f7a" className="rounded-lg border border-gray-200 p-3">
              <p data-ev-id="ev_744a84dcc7" className="text-sm font-semibold">1. Vorlage füllen</p>
              <p data-ev-id="ev_188cb1c530" className="mb-2 text-xs text-muted-foreground">Ein Beschluss pro Zeile. Kategorie und Art per Name, Datum als TT.MM.JJJJ.</p>
              <button data-ev-id="ev_48fad18d64" onClick={vorlageHerunterladen} className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-1.5 text-sm hover:bg-gray-200">
                <Download className="h-4 w-4" /> Excel-Vorlage
              </button>
            </div>
            <div data-ev-id="ev_d6b6cadc6a" className="rounded-lg border border-gray-200 p-3">
              <p data-ev-id="ev_30ac9a2a01" className="text-sm font-semibold">2. Datei hochladen</p>
              <p data-ev-id="ev_d40837f0fa" className="mb-2 text-xs text-muted-foreground">Excel (.xlsx) oder CSV. Vorschau mit Fehlerprüfung folgt.</p>
              <label data-ev-id="ev_7ef3017d54" className="flex w-fit cursor-pointer items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-sm text-white hover:bg-teal-700">
                <Upload className="h-4 w-4" /> Datei wählen
                <input data-ev-id="ev_376c362d78" type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) datei(f); }} />
              </label>
            </div>
            <div data-ev-id="ev_8014da7832" className="rounded-lg border border-gray-200 p-3">
              <p data-ev-id="ev_68629cea8a" className="text-sm font-semibold">3. Prüfen & freigeben</p>
              <p data-ev-id="ev_04b71385b5" className="text-xs text-muted-foreground">Importierte Beschlüsse landen im Status „zu prüfen“ und sind erst nach Freigabe für alle sichtbar. Protokolle danach als Dokument anhängen.</p>
            </div>
          </div>

          {ergebnis && (
            <div data-ev-id="ev_f3e5d4a685" className={`mb-4 rounded-lg border p-3 text-sm ${ergebnis.fehler.length ? 'border-amber-300 bg-amber-50' : 'border-emerald-300 bg-emerald-50'}`}>
              <p data-ev-id="ev_edd82a7f92" className="flex items-center gap-1.5 font-medium"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> {ergebnis.ok} Beschlüsse importiert (Status „zu prüfen“).</p>
              {ergebnis.fehler.map((f) => <p data-ev-id="ev_faaf107b28" key={f} className="mt-1 text-amber-800">• {f}</p>)}
            </div>
          )}

          {zeilen.length > 0 && (
            <>
              <p data-ev-id="ev_34ca85fbaf" className="mb-2 text-sm text-muted-foreground">
                <span data-ev-id="ev_e79e7b569b" className="font-medium text-foreground">{dateiname}</span>: {zeilen.length} Zeilen, {aktive.length} zum Import ausgewählt
                {fehlerhaft > 0 && <span data-ev-id="ev_b238028a59" className="text-red-600">, {fehlerhaft} mit Fehlern (werden übersprungen)</span>}
              </p>
              <div data-ev-id="ev_c2044d3d1f" className="overflow-x-auto rounded-lg border border-gray-200">
                <table data-ev-id="ev_fcf9feb94c" className="w-full text-sm">
                  <thead data-ev-id="ev_196f4d407d" className="bg-gray-50 text-left text-xs text-muted-foreground">
                    <tr data-ev-id="ev_c9854f704f">
                      <th data-ev-id="ev_9cb0a672ca" className="w-8 px-2 py-2"></th>
                      <th data-ev-id="ev_05da9440aa" className="px-2 py-2">Zeile</th>
                      <th data-ev-id="ev_3c55269b78" className="px-2 py-2">Orig.-Nr.</th>
                      <th data-ev-id="ev_2d6b0929e3" className="px-2 py-2">Datum</th>
                      <th data-ev-id="ev_1739b13b85" className="px-2 py-2">Titel</th>
                      <th data-ev-id="ev_f37753bf39" className="px-2 py-2">Kategorie</th>
                      <th data-ev-id="ev_230826f379" className="px-2 py-2">Bezug</th>
                      <th data-ev-id="ev_b815a79972" className="px-2 py-2">Prüfung</th>
                    </tr>
                  </thead>
                  <tbody data-ev-id="ev_840ebb4b1c">
                    {zeilen.map((z) => (
                      <tr data-ev-id="ev_a84b220375" key={z.zeile} className={`border-t border-gray-100 align-top ${z.fehler.length ? 'bg-red-50/60' : ''}`}>
                        <td data-ev-id="ev_6e84618caa" className="px-2 py-2">
                          <input data-ev-id="ev_da13d067b7"
                            type="checkbox"
                            disabled={z.fehler.length > 0}
                            checked={z.aktiv && z.fehler.length === 0}
                            onChange={(e) => setZeilen((prev) => prev.map((x) => (x.zeile === z.zeile ? { ...x, aktiv: e.target.checked } : x)))}
                            className="h-4 w-4"
                          />
                        </td>
                        <td data-ev-id="ev_67254d9b05" className="px-2 py-2 text-muted-foreground">{z.zeile}</td>
                        <td data-ev-id="ev_48d79fde67" className="px-2 py-2 font-mono text-xs">{z.original_nummer || '–'}</td>
                        <td data-ev-id="ev_c9d222a005" className="whitespace-nowrap px-2 py-2">{z.datum ? new Date(z.datum).toLocaleDateString('de-AT') : '–'}</td>
                        <td data-ev-id="ev_66da4fa8a7" className="max-w-xs px-2 py-2"><p data-ev-id="ev_db7c69072c" className="font-medium">{z.titel || '–'}</p>{z.beschreibung && <p data-ev-id="ev_99881d1432" className="line-clamp-2 text-xs text-muted-foreground">{z.beschreibung}</p>}</td>
                        <td data-ev-id="ev_bc052bb076" className="px-2 py-2 text-xs">{kategorien.filter((k) => z.kategorie_ids.includes(k.id)).map((k) => k.name).join(', ') || '–'}</td>
                        <td data-ev-id="ev_f4982bf6cb" className="px-2 py-2 text-xs">{z.ersetzt_nr ? `ersetzt ${z.ersetzt_nr}` : z.aendert_nr ? `ändert ${z.aendert_nr}` : '–'}</td>
                        <td data-ev-id="ev_9726d820e7" className="px-2 py-2 text-xs">
                          {z.fehler.map((f) => <p data-ev-id="ev_1de8fde3c6" key={f} className="flex items-start gap-1 text-red-700"><AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />{f}</p>)}
                          {z.hinweise.map((h) => <p data-ev-id="ev_a0d730b0f7" key={h} className="flex items-start gap-1 text-amber-700"><Info className="mt-0.5 h-3 w-3 shrink-0" />{h}</p>)}
                          {z.fehler.length === 0 && z.hinweise.length === 0 && <span data-ev-id="ev_701a67c77e" className="text-emerald-700">OK</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div data-ev-id="ev_3461f6655c" className="flex items-center justify-end gap-2 border-t border-border p-4">
          {importing && <span data-ev-id="ev_377437c4b3" className="mr-auto text-sm text-muted-foreground">Importiere {fortschritt} / {aktive.length}…</span>}
          <button data-ev-id="ev_f17cfcc8f2" onClick={onClose} disabled={importing} className="rounded-lg border border-border px-4 py-2 hover:bg-muted">Schließen</button>
          <button data-ev-id="ev_1445f7e9a2"
            onClick={starten}
            disabled={importing || aktive.length === 0}
            className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" /> {aktive.length} Beschlüsse importieren
          </button>
        </div>
      </div>
    </div>
  );
}
