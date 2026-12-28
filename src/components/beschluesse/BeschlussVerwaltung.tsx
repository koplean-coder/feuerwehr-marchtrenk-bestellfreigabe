import { useMemo, useState } from 'react';
import { Tags, Link2, Paperclip, Upload, Trash2, Eye, EyeOff, CheckCircle2, Unlink } from 'lucide-react';
import type { BeschlussRegister } from '@/hooks/useBeschlussRegister';
import type { BeschlussKategorie } from '@/hooks/useBeschlussKategorien';
import { useBeschlussDokumente } from '@/hooks/useBeschlussDokumente';
import { suggestKategorien } from '@/utils/beschlussMatching';
import { KategorieChips } from './KategorieChips';
import { AehnlicheBeschluesse, type VerknuepfungAuswahl } from './AehnlicheBeschluesse';

interface Props {
  beschluss: BeschlussRegister;
  alleBeschluesse: BeschlussRegister[];
  gueltigeBeschluesse: BeschlussRegister[];
  kategorien: BeschlussKategorie[];
  canManage: boolean;
  onUpdateKategorien: (id: string, ids: string[]) => Promise<{ error: unknown }>;
  onVerknuepfen: (altId: string, neuId: string, notiz: string | undefined, typ: 'ersetzt' | 'aendert') => Promise<{ error: Error | null }>;
  onVerknuepfungLoesen: (neuId: string) => Promise<{ error: unknown }>;
  onFreigeben: (id: string) => Promise<{ error: unknown }>;
}

export function BeschlussVerwaltung({
  beschluss: b,
  alleBeschluesse,
  gueltigeBeschluesse,
  kategorien,
  canManage,
  onUpdateKategorien,
  onVerknuepfen,
  onVerknuepfungLoesen,
  onFreigeben,
}: Props) {
  const { dokumente, uploadDokument, setSichtbar, removeDokument, openDokument } = useBeschlussDokumente(b.id);
  const [auswahl, setAuswahl] = useState<VerknuepfungAuswahl | null>(null);
  const [manuellId, setManuellId] = useState('');
  const [manuellTyp, setManuellTyp] = useState<'ersetzt' | 'aendert'>('ersetzt');
  const [notiz, setNotiz] = useState('');
  const [saving, setSaving] = useState(false);
  const [neuSichtbar, setNeuSichtbar] = useState(false);
  const [uploading, setUploading] = useState(false);

  const text = `${b.titel} ${b.beschreibung || ''}`;
  const vorschlaege = useMemo(() => suggestKategorien(text, kategorien), [text, kategorien]);
  const hebtAuf = b.hebt_auf_id ? alleBeschluesse.find((x) => x.id === b.hebt_auf_id) : undefined;
  const kandidaten = useMemo(
    () => gueltigeBeschluesse.filter((g) => g.id !== b.id && new Date(g.erstellt_am) <= new Date(b.erstellt_am)),
    [gueltigeBeschluesse, b.id, b.erstellt_am],
  );

  const verknuepfen = async (ziel: VerknuepfungAuswahl) => {
    setSaving(true);
    const { error } = await onVerknuepfen(ziel.id, b.id, notiz.trim() || undefined, ziel.typ);
    setSaving(false);
    if (error) alert('Fehler: ' + error.message);
    else {
      setAuswahl(null);
      setManuellId('');
      setNotiz('');
    }
  };

  if (!canManage) return null;

  return (
    <div data-ev-id="ev_96b777b50c" className="mb-6 flex flex-col gap-4">
      {b.pruef_status === 'zu_pruefen' && (
        <div data-ev-id="ev_7d30149271" className="flex flex-col gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 sm:flex-row sm:items-center sm:justify-between">
          <p data-ev-id="ev_d2aaa7fadd" className="text-sm text-amber-800">Aus dem Altbestand importiert – erst nach Prüfung für alle sichtbar.</p>
          <button data-ev-id="ev_ddee3efaaf"
            onClick={() => onFreigeben(b.id)}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4" /> Geprüft – freigeben
          </button>
        </div>
      )}

      {/* Kategorien */}
      <section data-ev-id="ev_afd182e1d1" className="rounded-lg border border-gray-200 p-3">
        <h4 data-ev-id="ev_c9bf5ce574" className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground"><Tags className="h-4 w-4" /> Kategorien</h4>
        {kategorien.length === 0 ? (
          <p data-ev-id="ev_7c2cbc84b3" className="text-sm text-muted-foreground">Noch keine Kategorien angelegt (Einstellungen → Beschluss-Kategorien).</p>
        ) : (
          <KategorieChips
            kategorien={kategorien}
            selected={b.kategorie_ids || []}
            vorschlaege={vorschlaege}
            onChange={(ids) => onUpdateKategorien(b.id, ids)}
          />
        )}
      </section>

      {/* Bezug */}
      <section data-ev-id="ev_1981a86ba8" className="rounded-lg border border-gray-200 p-3">
        <h4 data-ev-id="ev_1587222872" className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground"><Link2 className="h-4 w-4" /> Ersetzt / ändert</h4>
        {hebtAuf ? (
          <div data-ev-id="ev_e58f443ac7" className="flex items-center justify-between gap-2 rounded-md bg-blue-50 p-2 text-sm text-blue-800">
            <span data-ev-id="ev_e5c7cfe521">
              {b.beziehung_typ === 'aendert' ? 'Ändert' : 'Ersetzt'} <span data-ev-id="ev_accc0ceb6f" className="font-mono font-medium">{hebtAuf.beschluss_nummer}</span> – {hebtAuf.titel}
            </span>
            <button data-ev-id="ev_1bd2d20224"
              onClick={() => {
                if (confirm('Verknüpfung lösen? Ein ersetzter Beschluss wird wieder gültig.')) onVerknuepfungLoesen(b.id);
              }}
              className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs hover:bg-blue-100"
            >
              <Unlink className="h-3.5 w-3.5" /> Lösen
            </button>
          </div>
        ) : (
          <div data-ev-id="ev_99ad005c52" className="flex flex-col gap-3">
            <AehnlicheBeschluesse text={text} kandidaten={kandidaten} excludeId={b.id} value={auswahl} onChange={setAuswahl} />
            {!auswahl && (
              <div data-ev-id="ev_3f00e13a46" className="flex flex-col gap-2 sm:flex-row">
                <select data-ev-id="ev_dae2cbe31e" value={manuellId} onChange={(e) => setManuellId(e.target.value)} className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
                  <option data-ev-id="ev_4cbf1877e1" value="">Anderen Beschluss manuell wählen…</option>
                  {kandidaten.map((k) => (
                    <option data-ev-id="ev_8e2e7f3dfa" key={k.id} value={k.id}>{k.beschluss_nummer} – {k.titel}</option>
                  ))}
                </select>
                <select data-ev-id="ev_70d72f9003" value={manuellTyp} onChange={(e) => setManuellTyp(e.target.value as 'ersetzt' | 'aendert')} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
                  <option data-ev-id="ev_0d0d68fdec" value="ersetzt">ersetzt</option>
                  <option data-ev-id="ev_adc76ba9a1" value="aendert">ändert</option>
                </select>
              </div>
            )}
            {(auswahl || manuellId) && (
              <div data-ev-id="ev_9689ba8d3d" className="flex flex-col gap-2 sm:flex-row">
                <input data-ev-id="ev_80543700c7" value={notiz} onChange={(e) => setNotiz(e.target.value)} placeholder="Notiz (optional)" className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm" />
                <button data-ev-id="ev_8dd3c1bfb4"
                  disabled={saving}
                  onClick={() => verknuepfen(auswahl || { id: manuellId, typ: manuellTyp })}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? 'Speichere…' : 'Bezug speichern'}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Dokumente */}
      <section data-ev-id="ev_bac3e61871" className="rounded-lg border border-gray-200 p-3">
        <h4 data-ev-id="ev_d76ee2b37f" className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground"><Paperclip className="h-4 w-4" /> Dokumente</h4>
        {dokumente.length > 0 && (
          <ul data-ev-id="ev_26d6b2abcc" className="mb-3 flex flex-col divide-y divide-gray-100">
            {dokumente.map((d) => (
              <li data-ev-id="ev_5b5f8218c3" key={d.id} className="flex items-center justify-between gap-2 py-2">
                <button data-ev-id="ev_5a89c38ee4" onClick={() => openDokument(d)} className="min-w-0 truncate text-left text-sm text-foreground hover:text-primary hover:underline">{d.name}</button>
                <div data-ev-id="ev_ba8d0bf487" className="flex shrink-0 items-center gap-1">
                  <button data-ev-id="ev_a1cfa1782b"
                    onClick={() => setSichtbar(d.id, !d.im_register_sichtbar)}
                    className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${d.im_register_sichtbar ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}
                    title="Im Beschlussregister für alle anzeigen"
                  >
                    {d.im_register_sichtbar ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    {d.im_register_sichtbar ? 'Im Register' : 'Nur Kommando'}
                  </button>
                  <button data-ev-id="ev_9aeb923f61"
                    onClick={() => confirm(`„${d.name}“ löschen?`) && removeDokument(d)}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                    aria-label="Dokument löschen"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div data-ev-id="ev_0be8fe5716" className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label data-ev-id="ev_9de5172f25" className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
            <input data-ev-id="ev_427b875432" type="checkbox" checked={neuSichtbar} onChange={(e) => setNeuSichtbar(e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
            Im Beschlussregister anzeigen
          </label>
          <label data-ev-id="ev_df67b0fdb2" className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50 sm:ml-auto ${uploading ? 'pointer-events-none opacity-50' : ''}`}>
            <Upload className="h-4 w-4" /> {uploading ? 'Lade hoch…' : 'Dokument hochladen'}
            <input data-ev-id="ev_724267a4ff"
              type="file"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                setUploading(true);
                const { error } = await uploadDokument(file, neuSichtbar);
                setUploading(false);
                if (error) alert('Upload fehlgeschlagen: ' + error.message);
              }}
            />
          </label>
        </div>
        <p data-ev-id="ev_090463603d" className="mt-1 text-xs text-muted-foreground">Standard: nur für das Kommando. Mit Haken sehen es alle, die den Beschluss sehen.</p>
      </section>
    </div>
  );
}
