import { useState } from 'react';
import { Tags, Plus, Trash2, EyeOff } from 'lucide-react';
import { SectionHeader, SectionCard } from '../SettingsContent';
import { useBeschlussKategorien, type BeschlussKategorie } from '@/hooks/useBeschlussKategorien';

function KategorieZeile({ k, onUpdate, onDelete }: {
  k: BeschlussKategorie;
  onUpdate: (id: string, u: Partial<Omit<BeschlussKategorie, 'id'>>) => void;
  onDelete: (k: BeschlussKategorie) => void;
}) {
  const [name, setName] = useState(k.name);
  const [schlagwoerter, setSchlagwoerter] = useState(k.schlagwoerter.join(', '));

  return (
    <div data-ev-id="ev_3a826e5cb1" className="flex flex-col gap-3 border-b border-border py-4 last:border-b-0 md:flex-row md:items-start">
      <div data-ev-id="ev_252987b054" className="flex items-center gap-2 md:w-64">
        <input data-ev-id="ev_dcbf0e3750"
          type="color"
          value={k.farbe}
          onChange={(e) => onUpdate(k.id, { farbe: e.target.value })}
          className="h-9 w-9 shrink-0 cursor-pointer rounded border border-border"
          aria-label="Farbe"
        />
        <input data-ev-id="ev_7792e04182"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() && name.trim() !== k.name && onUpdate(k.id, { name: name.trim() })}
          className="flex-1 rounded-lg border border-border px-3 py-2 text-sm font-medium"
        />
      </div>
      <div data-ev-id="ev_f389eeaf86" className="flex-1">
        <input data-ev-id="ev_ed3d4da328"
          value={schlagwoerter}
          onChange={(e) => setSchlagwoerter(e.target.value)}
          onBlur={() => onUpdate(k.id, { schlagwoerter: schlagwoerter.split(',').map((s) => s.trim()).filter(Boolean) })}
          placeholder="Schlagwörter für automatischen Vorschlag, mit Komma getrennt"
          className="w-full rounded-lg border border-border px-3 py-2 text-sm"
        />
        <p data-ev-id="ev_87d3ada44a" className="mt-1 text-xs text-muted-foreground">Kommt eines dieser Wörter im Beschluss vor, wird die Kategorie vorgeschlagen.</p>
      </div>
      <div data-ev-id="ev_000335cb83" className="flex items-center gap-3">
        <label data-ev-id="ev_3f3408e5c8" className="flex cursor-pointer items-center gap-2 whitespace-nowrap text-sm" title="Im Register beim Öffnen zunächst ausgeblendet – jeder kann sie per Filter einblenden">
          <input data-ev-id="ev_103561cd3b"
            type="checkbox"
            checked={k.standard_ausgeblendet}
            onChange={(e) => onUpdate(k.id, { standard_ausgeblendet: e.target.checked })}
            className="h-4 w-4 rounded border-gray-300"
          />
          <EyeOff className="h-4 w-4 text-muted-foreground" /> Standardmäßig ausblenden
        </label>
        <button data-ev-id="ev_20d84a5b7f" onClick={() => onDelete(k)} className="rounded-lg p-2 text-muted-foreground hover:bg-red-50 hover:text-red-600" aria-label="Kategorie löschen">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function BeschlussKategorienSection() {
  const { kategorien, loading, createKategorie, updateKategorie, deleteKategorie } = useBeschlussKategorien();
  const [neu, setNeu] = useState('');
  const [fehler, setFehler] = useState('');

  const add = async () => {
    if (!neu.trim()) return;
    const { error } = await createKategorie(neu);
    if (error) setFehler(error.message.includes('duplicate') ? 'Diese Kategorie gibt es schon.' : error.message);
    else {
      setNeu('');
      setFehler('');
    }
  };

  return (
    <div data-ev-id="ev_7a8aa09b8e">
      <SectionHeader icon={Tags} title="Beschluss-Kategorien" description="Kategorien für das Beschlussregister: Filter, automatische Vorschläge und was beim Öffnen ausgeblendet ist." />
      <SectionCard
        title="Kategorien"
        description="Ein Beschluss kann mehrere Kategorien haben. „Standardmäßig ausblenden“ eignet sich z. B. für Aufnahmen – sie bleiben gültig und sind per Filter jederzeit sichtbar."
      >
        {loading ? (
          <p data-ev-id="ev_091a99405f" className="py-4 text-sm text-muted-foreground">Lade…</p>
        ) : (
          <div data-ev-id="ev_d0d207415e">
            {kategorien.map((k) => (
              <KategorieZeile
                key={k.id}
                k={k}
                onUpdate={updateKategorie}
                onDelete={(kat) => {
                  if (confirm(`Kategorie „${kat.name}“ löschen? Bestehende Beschlüsse verlieren diese Zuordnung.`)) deleteKategorie(kat.id);
                }}
              />
            ))}
          </div>
        )}
        <div data-ev-id="ev_4980de57f0" className="mt-4 flex gap-2">
          <input data-ev-id="ev_2a3c10b1d1"
            value={neu}
            onChange={(e) => setNeu(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder="Neue Kategorie"
            className="flex-1 rounded-lg border border-border px-3 py-2 text-sm"
          />
          <button data-ev-id="ev_048904bcc4" onClick={add} className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary/90">
            <Plus className="h-4 w-4" /> Hinzufügen
          </button>
        </div>
        {fehler && <p data-ev-id="ev_95dc6c3d05" className="mt-2 text-sm text-red-600">{fehler}</p>}
      </SectionCard>
    </div>
  );
}
