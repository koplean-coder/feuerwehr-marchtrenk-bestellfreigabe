import { useMemo, useState } from 'react';
import { Briefcase, Plus, Pencil, Trash2, Check, X, AlertTriangle, Lock, Search, Loader2, UserPlus, SlidersHorizontal } from 'lucide-react';
import { useModulePermissions, ALL_RIGHTS } from '@/hooks/useModulePermissions';
import { ModuleRightsEditor } from '../ModuleRightsEditor';
import { SectionHeader } from '../SettingsContent';
import { FUNCTION_RIGHTS, initials } from '../functionRights';

interface FunctionDef {
  id: string;
  name: string;
  label: string;
}

interface MemberLite {
  id: string;
  full_name: string;
  functions?: string[] | null;
}

interface FunktionenSectionProps {
  functions: FunctionDef[];
  profiles: MemberLite[];
  addFunction: (name: string, label: string) => Promise<{error: Error | null;}>;
  updateFunction: (id: string, label: string) => Promise<{error: Error | null;}>;
  deleteFunction: (id: string) => Promise<{error: Error | null;}>;
  updateProfile: (userId: string, data: {functions?: string[];}) => Promise<{error: unknown;}>;
  refetchProfiles: () => Promise<void>;
  loading: boolean;
}

export function FunktionenSection({
  functions,
  profiles,
  addFunction,
  updateFunction,
  deleteFunction,
  updateProfile,
  refetchProfiles,
  loading
}: FunktionenSectionProps) {
  const [newLabel, setNewLabel] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [query, setQuery] = useState('');
  const [mergeLabel, setMergeLabel] = useState<string | null>(null);
  const [mergeTarget, setMergeTarget] = useState('');
  const [merging, setMerging] = useState(false);
  const [editRights, setEditRights] = useState<'__standard' | FunctionDef | null>(null);
  const { standardKeys, modulesOfFunction, setFunctionModules, updatePermission } = useModulePermissions();
  const moduleLabel = (k: string) => ALL_RIGHTS.find((m) => m.key === k)?.label || k;

  const saveStandard = async (keys: string[]) => {
    for (const m of ALL_RIGHTS) {
      const want = keys.includes(m.key);
      if (want !== standardKeys.includes(m.key)) {
        const { error } = await updatePermission(m.key, want);
        if (error) return { error };
      }
    }
    return { error: null };
  };

  const holdersOf = (key: string) => profiles.filter((p) => (p.functions || []).includes(key));

  const duplicates = useMemo(() => {
    const byLabel = new Map<string, FunctionDef[]>();
    functions.forEach((f) => {
      const k = f.label.trim().toLowerCase();
      byLabel.set(k, [...(byLabel.get(k) || []), f]);
    });
    return [...byLabel.values()].filter((list) => list.length > 1);
  }, [functions]);

  const filtered = functions.filter((f) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${f.label} ${f.name} ${holdersOf(f.name).map((h) => h.full_name).join(' ')}`.toLowerCase().includes(q);
  });

  const handleAdd = async () => {
    const label = newLabel.trim();
    if (!label) return;
    setAddError(null);
    setIsAdding(true);
    const result = await addFunction(label, label);
    setIsAdding(false);
    if (result?.error) setAddError(result.error.message || 'Fehler beim Anlegen');else
    setNewLabel('');
  };

  const handleSaveEdit = async (id: string) => {
    if (!editLabel.trim()) return;
    await updateFunction(id, editLabel.trim());
    setEditingId(null);
  };

  const handleDelete = async (func: FunctionDef) => {
    const n = holdersOf(func.name).length;
    const msg = n > 0 ?
    `„${func.label}“ ist ${n} ${n === 1 ? 'Person' : 'Personen'} zugewiesen. Trotzdem löschen? Die Zuweisung geht verloren.` :
    `„${func.label}“ wirklich löschen?`;
    if (confirm(msg)) await deleteFunction(func.id);
  };

  const handleMerge = async (group: FunctionDef[]) => {
    const target = group.find((f) => f.id === mergeTarget);
    if (!target) return;
    setMerging(true);
    for (const src of group.filter((f) => f.id !== target.id)) {
      for (const p of holdersOf(src.name)) {
        const next = Array.from(new Set([...(p.functions || []).filter((f) => f !== src.name), target.name]));
        await updateProfile(p.id, { functions: next });
      }
      await deleteFunction(src.id);
    }
    await refetchProfiles();
    setMerging(false);
    setMergeLabel(null);
    setMergeTarget('');
  };

  return (
    <div data-ev-id="ev_386fde1a41" className="flex flex-col gap-5">
      <SectionHeader
        icon={Briefcase}
        title="Funktionen"
        description="Funktionen anlegen und sehen, wer sie innehat. Zuweisen erfolgt unter Mitglieder." />

      {duplicates.map((group) => {
        const label = group[0].label;
        const open = mergeLabel === label;
        return (
          <div data-ev-id="ev_72b9116cb1" key={label} className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col gap-3">
            <div data-ev-id="ev_b34c3b913d" className="flex flex-col sm:flex-row sm:items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <p data-ev-id="ev_045e0455f7" className="flex-1 text-sm text-amber-900">
                <span data-ev-id="ev_4fbdbc8950" className="font-semibold">Doppelter Eintrag:</span> „{label}“ existiert {group.length}×
                ({group.map((f) => `${f.name} · ${holdersOf(f.name).length} Pers.`).join(', ')})
              </p>
              {!open &&
              <button data-ev-id="ev_b92120a43b" onClick={() => {setMergeLabel(label);setMergeTarget(group[0].id);}} className="px-3 py-1.5 text-sm rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100">
                  Zusammenführen
                </button>
              }
            </div>
            {open &&
            <div data-ev-id="ev_69e686a5ed" className="flex flex-col sm:flex-row sm:items-center gap-2 pl-8">
                <span data-ev-id="ev_774be0bcb4" className="text-sm text-amber-900">Behalten:</span>
                <select data-ev-id="ev_883fe475ec" value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)} className="px-2 py-1.5 text-sm rounded-md border border-amber-300 bg-white">
                  {group.map((f) => <option data-ev-id="ev_dde5dc3b93" key={f.id} value={f.id}>{f.name} ({holdersOf(f.name).map((h) => h.full_name).join(', ') || 'niemand'})</option>)}
                </select>
                <span data-ev-id="ev_f761af3ca0" className="text-xs text-amber-800">Alle Personen werden auf diesen Eintrag übertragen, die übrigen gelöscht.</span>
                <div data-ev-id="ev_f7cb4389e8" className="flex gap-2 sm:ml-auto">
                  <button data-ev-id="ev_0beb1a8810" onClick={() => setMergeLabel(null)} className="px-3 py-1.5 text-sm rounded-lg hover:bg-amber-100">Abbrechen</button>
                  <button data-ev-id="ev_2fc5c2ec01" onClick={() => handleMerge(group)} disabled={merging} className="px-3 py-1.5 text-sm rounded-lg bg-amber-600 text-white hover:bg-amber-700 flex items-center gap-1.5 disabled:opacity-50">
                    {merging && <Loader2 className="w-4 h-4 animate-spin" />} Jetzt zusammenführen
                  </button>
                </div>
              </div>
            }
          </div>);
      })}

      <div data-ev-id="ev_1e784ba1cf" className="flex flex-col sm:flex-row gap-3">
        <div data-ev-id="ev_14a352d217" className="flex-1 flex gap-2">
          <input data-ev-id="ev_130a0933b4"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            placeholder="Neue Funktion, z. B. Gerätewart"
            className="flex-1 px-3 py-2 border border-input rounded-lg bg-card focus:outline-none focus:ring-2 focus:ring-primary/30" />
          <button data-ev-id="ev_875bbb9f70"
            onClick={handleAdd}
            disabled={!newLabel.trim() || isAdding}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2">
            {isAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Anlegen
          </button>
        </div>
        <div data-ev-id="ev_92c430ec97" className="relative sm:w-64">
          <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input data-ev-id="ev_e7a8c69877" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Funktion oder Person…" className="w-full pl-8 pr-2 py-2 text-sm rounded-lg border border-input bg-card" />
        </div>
      </div>
      {addError && <p data-ev-id="ev_e8647ce00b" className="text-sm text-red-600 -mt-2">{addError}</p>}

      {loading ?
      <div data-ev-id="ev_c22c3d73f2" className="p-8 text-center text-muted-foreground">Laden…</div> :

      <div data-ev-id="ev_a597d0b0e2" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          <div data-ev-id="ev_916544908f" className="bg-primary/5 border-2 border-primary/30 rounded-xl p-4 flex flex-col gap-3">
            <div data-ev-id="ev_935d5f669c" className="flex items-start gap-3">
              <span data-ev-id="ev_795cc1a0b2" className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0"><UserPlus className="w-5 h-5" /></span>
              <div data-ev-id="ev_b71959d05f" className="flex-1 min-w-0">
                <p data-ev-id="ev_c583f270c8" className="font-semibold">Neue Mitglieder · Standardrechte</p>
                <p data-ev-id="ev_eb4ad081a8" className="text-xs text-muted-foreground">Gilt für jede neue Anmeldung und alle Personen mit Rolle Mitglied oder Nutzer</p>
              </div>
            </div>
            <div data-ev-id="ev_6400a8c95f" className="flex flex-wrap gap-1">
              {standardKeys.length === 0 ? <span data-ev-id="ev_5276f067da" className="text-sm text-muted-foreground italic">Nur Dashboard & Anleitung</span> :
              standardKeys.map((k) => <span data-ev-id="ev_29fd243f7b" key={k} className="text-xs px-2 py-0.5 rounded bg-card border border-primary/20 text-primary">{moduleLabel(k)}</span>)}
            </div>
            <button data-ev-id="ev_f6fc1c9d26" onClick={() => setEditRights('__standard')} className="mt-auto self-start px-3 py-1.5 text-sm rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4" /> Standardrechte festlegen
            </button>
          </div>
          {filtered.map((func) => {
          const holders = holdersOf(func.name);
          const rights = FUNCTION_RIGHTS[func.name.toLowerCase()];
          const editing = editingId === func.id;
          return (
            <div data-ev-id="ev_dd4c632463" key={func.id} className="bg-card border border-border rounded-xl p-4 flex flex-col gap-3 hover:shadow-sm transition-shadow">
                <div data-ev-id="ev_fb5a4a500b" className="flex items-start gap-2">
                  {editing ?
                <div data-ev-id="ev_8d5d8b16c7" className="flex-1 flex gap-1">
                      <input data-ev-id="ev_bb3c82c862" autoFocus value={editLabel} onChange={(e) => setEditLabel(e.target.value)} onKeyDown={(e) => {if (e.key === 'Enter') handleSaveEdit(func.id);if (e.key === 'Escape') setEditingId(null);}} className="flex-1 min-w-0 px-2 py-1 border border-input rounded text-sm" />
                      <button data-ev-id="ev_1e5edd758d" onClick={() => handleSaveEdit(func.id)} className="p-1.5 text-green-600 hover:bg-green-50 rounded" aria-label="Speichern"><Check className="w-4 h-4" /></button>
                      <button data-ev-id="ev_7b9a5ab6e9" onClick={() => setEditingId(null)} className="p-1.5 text-muted-foreground hover:bg-muted rounded" aria-label="Abbrechen"><X className="w-4 h-4" /></button>
                    </div> :

                <>
                      <div data-ev-id="ev_aa31fde646" className="flex-1 min-w-0">
                        <p data-ev-id="ev_8cfcd1ea9c" className="font-semibold text-foreground truncate">{func.label}</p>
                        <p data-ev-id="ev_872260ba33" className="text-xs text-muted-foreground">{holders.length} {holders.length === 1 ? 'Person' : 'Personen'}</p>
                      </div>
                      <button data-ev-id="ev_3255ad6aa3" onClick={() => {setEditingId(func.id);setEditLabel(func.label);}} className="p-1.5 text-muted-foreground hover:bg-muted rounded" aria-label="Umbenennen" title="Umbenennen"><Pencil className="w-4 h-4" /></button>
                      <button data-ev-id="ev_4d7155881c" onClick={() => handleDelete(func)} className="p-1.5 text-red-600 hover:bg-red-50 rounded" aria-label="Löschen" title="Löschen"><Trash2 className="w-4 h-4" /></button>
                    </>
                }
                </div>

                <div data-ev-id="ev_3249cf8748" className="flex flex-col gap-1.5">
                  {holders.length === 0 ?
                <p data-ev-id="ev_07538a2dbc" className="text-sm text-muted-foreground italic">Niemand zugewiesen</p> :
                holders.slice(0, 4).map((h) =>
                <div data-ev-id="ev_9d5198f179" key={h.id} className="flex items-center gap-2 text-sm">
                        <span data-ev-id="ev_f41a650f7f" className="w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center">{initials(h.full_name)}</span>
                        <span data-ev-id="ev_0d7152a493" className="truncate">{h.full_name}</span>
                      </div>
                )}
                  {holders.length > 4 && <p data-ev-id="ev_dab1089895" className="text-xs text-muted-foreground">+ {holders.length - 4} weitere</p>}
                </div>
                <div data-ev-id="ev_5334b811f7" className="flex flex-col gap-1.5 mt-auto">
                  <div data-ev-id="ev_e2a5d290e6" className="flex flex-wrap gap-1">
                    {modulesOfFunction(func.name).filter((k) => !standardKeys.includes(k)).map((k) => <span data-ev-id="ev_32c0472429" key={k} className="text-xs px-1.5 py-0.5 rounded bg-muted text-foreground/80">+ {moduleLabel(k)}</span>)}
                  </div>
                  <button data-ev-id="ev_f4e829a9e6" onClick={() => setEditRights(func)} className="self-start text-sm text-primary hover:underline flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Rechte festlegen
                  </button>
                </div>


                {rights &&
              <div data-ev-id="ev_12af743dbb" className="rounded-lg bg-primary/5 px-3 py-2 text-xs text-primary flex gap-2">
                    <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span data-ev-id="ev_087f6b6e45"><span data-ev-id="ev_4aceccf085" className="font-medium">gibt Rechte:</span> {rights.join(', ')}</span>
                  </div>
              }
              </div>);
        })}
          {filtered.length === 0 && <p data-ev-id="ev_b3b4683f2b" className="text-muted-foreground">Keine Funktion gefunden.</p>}
        </div>
      }

      {editRights === '__standard' &&
      <ModuleRightsEditor
        title="Standardrechte für neue Mitglieder"
        subtitle="Was jede neu angemeldete Person sowie alle Mitglieder und Nutzer ohne weitere Funktion sehen."
        initial={standardKeys}
        onSave={saveStandard}
        onClose={() => setEditRights(null)} />
      }
      {editRights && editRights !== '__standard' &&
      <ModuleRightsEditor
        title={`Rechte der Funktion „${editRights.label}“`}
        subtitle="Kommt zu den Standardrechten dazu. Module wirken für Mitglied/Nutzer (Bereichsleiter, Kommandant, Admin sehen alle Module), Zusatzrechte für jede Person mit dieser Funktion."
        initial={Array.from(new Set([...modulesOfFunction(editRights.name), ...standardKeys]))}
        fixedRights={FUNCTION_RIGHTS[editRights.name.toLowerCase()]}
        onSave={(keys) => setFunctionModules(editRights.name, keys.filter((k) => !standardKeys.includes(k)))}
        onClose={() => setEditRights(null)} />
      }
    </div>);
}
