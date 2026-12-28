import { useState } from 'react';
import { X, Loader2, Lock } from 'lucide-react';
import { MODULE_DEFINITIONS, EXTRA_RIGHTS, type ExtraRightArea } from '@/hooks/useModulePermissions';

interface ModuleRightsEditorProps {
  title: string;
  subtitle: string;
  initial: string[];
  fixedRights?: string[];
  onSave: (keys: string[]) => Promise<{error: unknown;}>;
  onClose: () => void;
}

const GROUPS = [
{ key: 'navigation' as const, label: 'Menüpunkte' },
{ key: 'formulare' as const, label: 'Formulare' }];

const EXTRA_AREAS: ExtraRightArea[] = ['Dashboard', 'Bestellungen', 'Anträge', 'Module'];

export function ModuleRightsEditor({ title, subtitle, initial, fixedRights, onSave, onClose }: ModuleRightsEditorProps) {
  const [keys, setKeys] = useState<string[]>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = keys.length !== initial.length || keys.some((k) => !initial.includes(k));

  const toggle = (k: string) => setKeys((prev) => prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]);

  const save = async () => {
    setSaving(true);
    setError(null);
    const { error: e } = await onSave(keys);
    setSaving(false);
    if (e) {setError(e instanceof Error ? e.message : 'Speichern fehlgeschlagen');return;}
    onClose();
  };

  return (
    <div data-ev-id="ev_013ea8a77d" className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div data-ev-id="ev_ec9df9fe17" onClick={(e) => e.stopPropagation()} className="bg-card w-full sm:max-w-lg max-h-[90vh] rounded-t-2xl sm:rounded-2xl shadow-xl flex flex-col">
        <div data-ev-id="ev_e91a7cc1f4" className="p-5 border-b border-border flex items-start gap-3">
          <div data-ev-id="ev_6c78085e58" className="flex-1">
            <h3 data-ev-id="ev_60b5cf1a57" className="font-semibold text-lg">{title}</h3>
            <p data-ev-id="ev_c0a5145193" className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
          <button data-ev-id="ev_5c720a7bd1" onClick={onClose} className="p-1.5 rounded hover:bg-muted" aria-label="Schließen"><X className="w-5 h-5" /></button>
        </div>
        <div data-ev-id="ev_7aa7ce8a9b" className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
          {GROUPS.map((g) =>
          <div data-ev-id="ev_04ca6c1829" key={g.key} className="flex flex-col gap-1">
              <p data-ev-id="ev_b7f625484f" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">{g.label}</p>
              {MODULE_DEFINITIONS[g.key].map((m) => {
              const on = keys.includes(m.key);
              const changed = on !== initial.includes(m.key);
              return (
                <label data-ev-id="ev_61de57526b" key={m.key} className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer ${on ? 'bg-primary/5' : 'hover:bg-muted'} ${changed ? 'ring-2 ring-amber-400' : ''}`}>
                    <input data-ev-id="ev_a176c5cf79" type="checkbox" checked={on} onChange={() => toggle(m.key)} className="w-4 h-4 accent-[var(--color-primary)]" />
                    <span data-ev-id="ev_df8023a49f" className="flex-1">
                      <span data-ev-id="ev_9c70957726" className="block text-sm font-medium">{m.label}</span>
                      <span data-ev-id="ev_24ba658b9b" className="block text-xs text-muted-foreground">{m.description}</span>
                    </span>
                  </label>);
            })}
            </div>
          )}
          <div data-ev-id="ev_extra_rights_group" className="flex flex-col gap-3 pt-2 border-t border-border">
            <div data-ev-id="ev_extra_rights_head">
              <p data-ev-id="ev_extra_rights_title" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Zusatzrechte in den Modulen</p>
              <p data-ev-id="ev_extra_rights_sub" className="text-xs text-muted-foreground">Einzelne Personen können zusätzlich unter Einstellungen → Zugriffsrechte freigeschaltet werden.</p>
            </div>
            {EXTRA_AREAS.map((area) =>
            <div data-ev-id="ev_extra_area" key={area} className="flex flex-col gap-1">
                <p data-ev-id="ev_extra_area_label" className="text-xs font-medium text-foreground/70">{area}</p>
                {EXTRA_RIGHTS.filter((r) => r.area === area).map((m) => {
                const on = keys.includes(m.key);
                const changed = on !== initial.includes(m.key);
                return (
                  <label data-ev-id="ev_extra_right_row" key={m.key} className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer ${on ? 'bg-primary/5' : 'hover:bg-muted'} ${changed ? 'ring-2 ring-amber-400' : ''}`}>
                      <input data-ev-id="ev_extra_right_cb" type="checkbox" checked={on} onChange={() => toggle(m.key)} className="w-4 h-4 accent-[var(--color-primary)]" />
                      <span data-ev-id="ev_extra_right_text" className="flex-1">
                        <span data-ev-id="ev_extra_right_label" className="block text-sm font-medium">{m.label}</span>
                        <span data-ev-id="ev_extra_right_desc" className="block text-xs text-muted-foreground">{m.description}</span>
                      </span>
                    </label>);
              })}
              </div>
            )}
          </div>
          {fixedRights && fixedRights.length > 0 &&
          <div data-ev-id="ev_5f57a076e6" className="rounded-lg bg-muted p-3 text-sm flex flex-col gap-1">
              <p data-ev-id="ev_ebad3d92cb" className="font-medium flex items-center gap-1.5"><Lock className="w-4 h-4" /> Fest im System hinterlegt</p>
              <ul data-ev-id="ev_abc9d7f471" className="list-disc pl-6 text-xs text-muted-foreground">{fixedRights.map((r) => <li data-ev-id="ev_c917c07495" key={r}>{r}</li>)}</ul>
            </div>
          }
        </div>
        {error && <p data-ev-id="ev_464de2ab36" className="px-5 text-sm text-red-600">{error}</p>}
        <div data-ev-id="ev_362c422b18" className="p-4 border-t border-border flex justify-end gap-2">
          <button data-ev-id="ev_dd23ff226a" onClick={onClose} className="px-4 py-2 rounded-lg border border-input hover:bg-muted text-sm">Abbrechen</button>
          <button data-ev-id="ev_7f7d8e0881" onClick={save} disabled={!dirty || saving} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 flex items-center gap-1.5">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Speichern
          </button>
        </div>
      </div>
    </div>);
}
