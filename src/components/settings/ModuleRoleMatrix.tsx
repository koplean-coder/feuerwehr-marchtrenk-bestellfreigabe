import { useState } from 'react';
import { Check, Lock, Loader2, Info } from 'lucide-react';
import { useModulePermissions, MODULE_DEFINITIONS } from '@/hooks/useModulePermissions';

const FIXED_ROLES = [
{ id: 'admin', label: 'Admin' },
{ id: 'kommandant', label: 'Kommandant' },
{ id: 'bereichsleiter', label: 'Bereichsleiter' }];

const GROUPS = [
{ key: 'navigation' as const, label: 'Hauptmenü' },
{ key: 'formulare' as const, label: 'Formulare' }];

/** Module × Rollen. Nur die Rolle „Nutzer“ ist einstellbar – alle anderen Rollen steuern sich über Rolle/Funktion bzw. Zugriffsrechte. */
export function ModuleRoleMatrix() {
  const { permissions, loading, updatePermission } = useModulePermissions();
  const [draft, setDraft] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stored = (key: string) => permissions.find((p) => p.module_key === key)?.has_access ?? false;
  const value = (key: string) => key in draft ? draft[key] : stored(key);
  const changes = Object.entries(draft).filter(([k, v]) => v !== stored(k));

  const toggle = (key: string) => setDraft((d) => {
    const next = { ...d, [key]: !value(key) };
    if (next[key] === stored(key)) delete next[key];
    return next;
  });

  const save = async () => {
    setSaving(true);
    setError(null);
    for (const [k, v] of changes) {
      const { error: e } = await updatePermission(k, v);
      if (e) {setError(e.message);break;}
    }
    setSaving(false);
    setDraft({});
  };

  if (loading) return <div data-ev-id="ev_e846d10c70" className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div data-ev-id="ev_20e659fa08" className="flex flex-col gap-3">
      <div data-ev-id="ev_a1669089f1" className="flex items-start gap-2 text-xs text-muted-foreground">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p data-ev-id="ev_17bb2c8bc8">Die Spalte <strong data-ev-id="ev_deb617f1b4">Standard</strong> gilt für jede neue Anmeldung sowie alle Personen mit Rolle Mitglied oder Nutzer. Zusätzliche Module pro Funktion legst du unter Einstellungen → Funktionen fest. Admin, Kommandant und Bereichsleiter <Lock className="inline w-3 h-3" /> sehen automatisch alles.</p>
      </div>

      <div data-ev-id="ev_f22ed7e351" className="bg-card border border-border rounded-xl overflow-auto">
        <table data-ev-id="ev_5d701972a2" className="w-full text-sm border-separate border-spacing-0">
          <thead data-ev-id="ev_77140ff58a">
            <tr data-ev-id="ev_8ef1c7886b" className="bg-muted/40">
              <th data-ev-id="ev_1136a15057" className="text-left px-4 py-2.5 font-semibold border-b border-border min-w-[220px]">Modul</th>
              {FIXED_ROLES.map((r) => <th data-ev-id="ev_8a6cc0bde1" key={r.id} className="px-3 py-2.5 font-medium text-muted-foreground border-b border-border whitespace-nowrap">{r.label}</th>)}
              <th data-ev-id="ev_e0f5a62f35" className="px-3 py-2.5 font-semibold text-primary border-b border-border bg-primary/5">Standard<span data-ev-id="ev_3e2bbfb024" className="block text-[10px] font-normal text-muted-foreground">Mitglied & Nutzer</span></th>
            </tr>
          </thead>
          <tbody data-ev-id="ev_cb576b057a">
            {GROUPS.map((g) =>
            [
            <tr data-ev-id="ev_ae7d852bf3" key={g.key}>
                  <td data-ev-id="ev_1e95a38d94" colSpan={FIXED_ROLES.length + 2} className="px-4 pt-4 pb-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{g.label}</td>
                </tr>,
            ...MODULE_DEFINITIONS[g.key].map((m) => {
              const on = value(m.key);
              const changed = m.key in draft;
              return (
                <tr data-ev-id="ev_f5103c8249" key={m.key} className="hover:bg-muted/30">
                      <td data-ev-id="ev_bf62c40392" className="px-4 py-2 border-t border-border">
                        <p data-ev-id="ev_88192a1172" className="font-medium">{m.label}</p>
                        <p data-ev-id="ev_11e00e40fb" className="text-xs text-muted-foreground">{m.description}</p>
                      </td>
                      {FIXED_ROLES.map((r) =>
                  <td data-ev-id="ev_3f098d66e6" key={r.id} className="px-3 py-2 border-t border-border text-center" title="automatisch über Rolle/Funktion">
                          <span data-ev-id="ev_78758e3874" className="inline-flex w-6 h-6 items-center justify-center rounded bg-muted text-muted-foreground"><Lock className="w-3 h-3" /></span>
                        </td>
                  )}
                      <td data-ev-id="ev_53e4a8f3ad" className="px-3 py-2 border-t border-border text-center bg-primary/5">
                        <button data-ev-id="ev_f3a117774a"
                      onClick={() => toggle(m.key)}
                      aria-pressed={on}
                      aria-label={`${m.label} als Standard ${on ? 'entziehen' : 'erlauben'}`}
                      className={`inline-flex w-7 h-7 items-center justify-center rounded-md border transition-colors ${on ? 'bg-primary border-primary text-primary-foreground' : 'bg-background border-border hover:border-primary'} ${changed ? 'ring-2 ring-amber-400 ring-offset-1' : ''}`}>
                          {on && <Check className="w-4 h-4" />}
                        </button>
                      </td>
                    </tr>);
            })]
            )}
          </tbody>
        </table>
      </div>

      {error && <p data-ev-id="ev_0633f7349b" className="text-sm text-red-600">{error}</p>}
      {changes.length > 0 &&
      <div data-ev-id="ev_21783a3b97" className="sticky bottom-4 z-30 self-center flex items-center gap-3 bg-foreground text-background rounded-xl shadow-lg px-4 py-2.5">
          <span data-ev-id="ev_6a46659f75" className="text-sm">{changes.length} {changes.length === 1 ? 'Änderung' : 'Änderungen'} noch nicht gespeichert</span>
          <button data-ev-id="ev_0e9bcbc28e" onClick={() => setDraft({})} className="text-sm px-3 py-1.5 rounded-lg hover:bg-background/10">Verwerfen</button>
          <button data-ev-id="ev_2119a1cfd9" onClick={save} disabled={saving} className="text-sm px-3 py-1.5 rounded-lg bg-primary text-primary-foreground flex items-center gap-1.5 disabled:opacity-50">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Speichern
          </button>
        </div>
      }
    </div>);
}
