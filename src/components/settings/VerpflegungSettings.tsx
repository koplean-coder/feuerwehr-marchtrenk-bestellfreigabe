import { useEffect, useState } from 'react';
import { Plus, Trash2, Save, Euro } from 'lucide-react';
import { useSettings } from '@/hooks/useSettings';
import type { VerpflegungRate } from '@/utils/verpflegung';

export function VerpflegungSettings() {
  const { verpflegungRates, updateVerpflegungRates } = useSettings();
  const [rates, setRates] = useState<VerpflegungRate[]>(verpflegungRates);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setRates(verpflegungRates);
  }, [verpflegungRates]);

  const update = (index: number, patch: Partial<VerpflegungRate>) => {
    setRates((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
    setSaved(false);
  };

  const addRate = () => {
    setRates((prev) => [...prev, { id: `custom_${Date.now()}`, label: '', rate: 0, unit: 'tag', note: '' }]);
    setSaved(false);
  };

  const removeRate = (index: number) => {
    setRates((prev) => prev.filter((_, i) => i !== index));
    setSaved(false);
  };

  const save = async () => {
    setSaving(true);
    const cleaned = rates
      .filter((r) => r.label.trim() !== '')
      .map((r) => ({ ...r, rate: Number(r.rate) || 0 }));
    const { error } = await updateVerpflegungRates(cleaned);
    setSaving(false);
    if (!error) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  };

  return (
    <div data-ev-id="ev_e01d14adaf" className="space-y-4">
      <div data-ev-id="ev_b93cef4f8e" className="flex items-start justify-between gap-4">
        <div data-ev-id="ev_1f90a66f7b">
          <h2 data-ev-id="ev_837fd7998e" className="text-lg font-semibold">Verpflegungsgeld</h2>
          <p data-ev-id="ev_c8472a1c77" className="text-sm text-muted-foreground">
            Sätze für Ansuchen Verpflegungsgeld bei Veranstaltungsteilnahmen. Der Vorschlag im Antrag wird aus Satz × Teilnehmer × Tage berechnet und kann vom Einreicher angepasst werden.
          </p>
        </div>
        <button data-ev-id="ev_c5f49c95c7"
          onClick={addRate}
          className="flex items-center gap-2 px-3 py-2 border border-input rounded-lg hover:bg-muted transition-colors text-sm whitespace-nowrap">
          <Plus className="w-4 h-4" />
          Anlass
        </button>
      </div>

      <div data-ev-id="ev_3833c74132" className="space-y-3">
        {rates.map((r, index) => (
          <div data-ev-id="ev_c11210c831" key={r.id} className="p-3 border border-border rounded-lg bg-card space-y-2">
            <div data-ev-id="ev_3b9624da3f" className="flex items-center gap-2">
              <input data-ev-id="ev_b1f8e1a9ed"
                type="text"
                value={r.label}
                onChange={(e) => update(index, { label: e.target.value })}
                placeholder="Anlass (z. B. Bewerbe der Aktiven)"
                className="flex-1 px-3 py-2 border border-input rounded-lg bg-background text-sm" />
              <button data-ev-id="ev_538359f29b"
                onClick={() => removeRate(index)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Entfernen">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div data-ev-id="ev_b32cd5b810" className="flex flex-wrap items-center gap-2">
              <div data-ev-id="ev_3ff6487a36" className="relative w-32">
                <Euro className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input data-ev-id="ev_d7f9f6381c"
                  type="number"
                  min="0"
                  step="0.01"
                  value={r.rate}
                  onChange={(e) => update(index, { rate: parseFloat(e.target.value) || 0 })}
                  className="w-full pl-9 pr-3 py-2 border border-input rounded-lg bg-background text-sm" />
              </div>
              <select data-ev-id="ev_38676ed451"
                value={r.unit}
                onChange={(e) => update(index, { unit: e.target.value === 'dienst' ? 'dienst' : 'tag' })}
                className="px-3 py-2 border border-input rounded-lg bg-background text-sm">
                <option data-ev-id="ev_322fb43693" value="tag">pro Tag</option>
                <option data-ev-id="ev_982c49bfe1" value="dienst">pro Dienst</option>
              </select>
              <input data-ev-id="ev_2b75bf066d"
                type="text"
                value={r.note}
                onChange={(e) => update(index, { note: e.target.value })}
                placeholder="Voraussetzung / Hinweis"
                className="flex-1 min-w-[200px] px-3 py-2 border border-input rounded-lg bg-background text-sm" />
            </div>
          </div>
        ))}
      </div>

      <div data-ev-id="ev_40fa4df389" className="flex items-center gap-3">
        <button data-ev-id="ev_d384a78c6a"
          onClick={save}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
          <Save className="w-4 h-4" />
          {saving ? 'Wird gespeichert...' : 'Speichern'}
        </button>
        {saved && <span data-ev-id="ev_afdbdd0596" className="text-sm text-green-600">Gespeichert</span>}
      </div>
    </div>
  );
}
