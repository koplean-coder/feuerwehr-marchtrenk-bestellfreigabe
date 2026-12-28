import { useMemo, useState } from 'react';
import { Users, UserPlus, Search, Check, X, Key, Lock, Loader2, ChevronRight } from 'lucide-react';
import { SectionHeader } from '../SettingsContent';
import type { UserRole } from '@/hooks/useProfiles';
import { ROLE_RIGHTS, rightsForFunctions, initials } from '../functionRights';

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  functions?: string[];
  default_bereichsleiter_id?: string | null;
  is_active?: boolean;
  is_absent?: boolean;
  absent_until?: string | null;
}

interface FunctionDef {
  id: string;
  name: string;
  label: string;
}

interface MitgliederSectionProps {
  profiles: Profile[];
  currentProfile: {id: string;} | null;
  updateRole: (userId: string, role: UserRole) => Promise<{error: unknown;}>;
  updateProfile: (userId: string, data: {full_name?: string;functions?: string[];}) => Promise<{error: unknown;}>;
  updateDefaultBereichsleiter: (userId: string, bereichsleiterId: string | null) => Promise<{error: unknown;}>;
  createUser: (email: string, password: string, fullName: string) => Promise<{error: unknown;}>;
  resetPassword: (userId: string) => Promise<{error: Error | null;emailSent?: boolean;}>;
  refetchProfiles: () => Promise<void>;
  functions: FunctionDef[];
  isAdmin: boolean;
  isKommandant: boolean;
}

const roleOptions: {value: UserRole;label: string;color: string;}[] = [
{ value: 'admin', label: 'Admin', color: 'bg-purple-100 text-purple-700' },
{ value: 'kommandant', label: 'Kommandant', color: 'bg-red-100 text-red-700' },
{ value: 'bereichsleiter', label: 'Bereichsleiter', color: 'bg-blue-100 text-blue-700' },
{ value: 'mitglied', label: 'Mitglied', color: 'bg-gray-100 text-gray-700' },
{ value: 'nutzer', label: 'Nutzer', color: 'bg-green-100 text-green-700' }];

const roleInfo = (r: string) => roleOptions.find((o) => o.value === r) || roleOptions[3];

type Tab = 'stammdaten' | 'rolle' | 'rechte' | 'sicherheit';

interface Draft {
  full_name: string;
  role: UserRole;
  functions: string[];
  default_bereichsleiter_id: string | null;
}

export function MitgliederSection({
  profiles,
  currentProfile,
  updateRole,
  updateProfile,
  updateDefaultBereichsleiter,
  createUser,
  resetPassword,
  refetchProfiles,
  functions,
  isAdmin,
  isKommandant
}: MitgliederSectionProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [functionFilter, setFunctionFilter] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('rolle');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [fnQuery, setFnQuery] = useState('');
  const [showNewUserForm, setShowNewUserForm] = useState(false);
  const [newUser, setNewUser] = useState({ email: '', password: '', fullName: '' });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const canManage = isAdmin || isKommandant;
  const fnLabel = (key: string) => functions.find((f) => f.name === key)?.label || key.replace(/_/g, ' ');
  const bereichsleiter = profiles.filter((p) => p.role === 'bereichsleiter');

  const filtered = useMemo(() => profiles.filter((p) => {
    if (roleFilter && p.role !== roleFilter) return false;
    if (functionFilter && !(p.functions || []).includes(functionFilter)) return false;
    const q = search.trim().toLowerCase();
    return !q || `${p.full_name} ${p.email}`.toLowerCase().includes(q);
  }), [profiles, roleFilter, functionFilter, search]);

  const selected = profiles.find((p) => p.id === selectedId) || null;

  const openPerson = (p: Profile) => {
    setSelectedId(p.id);
    setDraft({
      full_name: p.full_name,
      role: p.role,
      functions: [...(p.functions || [])],
      default_bereichsleiter_id: p.default_bereichsleiter_id ?? null
    });
    setResetDone(false);
    setFnQuery('');
  };

  const closePanel = () => {setSelectedId(null);setDraft(null);};

  const isDirty = !!(selected && draft && (
  draft.full_name !== selected.full_name ||
  draft.role !== selected.role ||
  (draft.default_bereichsleiter_id ?? null) !== (selected.default_bereichsleiter_id ?? null) ||
  draft.functions.length !== (selected.functions || []).length ||
  draft.functions.some((f) => !(selected.functions || []).includes(f))));

  const handleSave = async () => {
    if (!selected || !draft) return;
    setSaving(true);
    const fnChanged = draft.functions.length !== (selected.functions || []).length || draft.functions.some((f) => !(selected.functions || []).includes(f));
    if (draft.full_name !== selected.full_name || fnChanged) {
      await updateProfile(selected.id, { full_name: draft.full_name, functions: draft.functions });
    }
    if (draft.role !== selected.role) await updateRole(selected.id, draft.role);
    if ((draft.default_bereichsleiter_id ?? null) !== (selected.default_bereichsleiter_id ?? null)) {
      await updateDefaultBereichsleiter(selected.id, draft.default_bereichsleiter_id);
    }
    await refetchProfiles();
    setSaving(false);
  };

  const handleCreateUser = async () => {
    if (!newUser.email || !newUser.password || !newUser.fullName) return;
    setCreating(true);
    setCreateError(null);
    const { error } = await createUser(newUser.email, newUser.password, newUser.fullName);
    setCreating(false);
    if (error) {
      setCreateError(error instanceof Error ? error.message : 'Fehler beim Anlegen');
      return;
    }
    setNewUser({ email: '', password: '', fullName: '' });
    setShowNewUserForm(false);
    await refetchProfiles();
  };

  const handleResetPassword = async () => {
    if (!selected || !confirm(`Passwort von ${selected.full_name} wirklich zurücksetzen?`)) return;
    setResetting(true);
    const { error } = await resetPassword(selected.id);
    setResetting(false);
    if (!error) setResetDone(true);else
    alert(error.message);
  };

  const toggleFn = (key: string) => setDraft((d) => d && ({
    ...d,
    functions: d.functions.includes(key) ? d.functions.filter((f) => f !== key) : [...d.functions, key]
  }));

  const isSelf = selected?.id === currentProfile?.id;

  return (
    <div data-ev-id="ev_ed13ccb821" className="flex flex-col gap-4">
      <div data-ev-id="ev_b246c10388" className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <SectionHeader icon={Users} title="Mitglieder" description="Personen, Rollen und Funktionen verwalten." />
        {canManage &&
        <button data-ev-id="ev_c271a085c2" onClick={() => setShowNewUserForm((v) => !v)} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 flex items-center gap-2 self-start">
            <UserPlus className="w-4 h-4" /> Mitglied hinzufügen
          </button>
        }
      </div>

      {showNewUserForm &&
      <div data-ev-id="ev_6edf36c445" className="bg-card border border-border rounded-xl p-4 flex flex-col gap-3">
          <h3 data-ev-id="ev_4c30a4cdc3" className="font-semibold">Neues Mitglied anlegen</h3>
          <div data-ev-id="ev_372184024c" className="grid gap-3 sm:grid-cols-3">
            <input data-ev-id="ev_d5b3bb527b" value={newUser.fullName} onChange={(e) => setNewUser((p) => ({ ...p, fullName: e.target.value }))} placeholder="Vor- und Nachname" className="px-3 py-2 border border-input rounded-lg" />
            <input data-ev-id="ev_a497de17a2" type="email" value={newUser.email} onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))} placeholder="E-Mail" className="px-3 py-2 border border-input rounded-lg" />
            <input data-ev-id="ev_3439bbecdc" type="password" value={newUser.password} onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))} placeholder="Start-Passwort" className="px-3 py-2 border border-input rounded-lg" />
          </div>
          {createError && <p data-ev-id="ev_c27ce3a22c" className="text-sm text-red-600">{createError}</p>}
          <div data-ev-id="ev_73cbdf3293" className="flex gap-2">
            <button data-ev-id="ev_b80916a59d" onClick={handleCreateUser} disabled={creating || !newUser.email || !newUser.password || !newUser.fullName} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg disabled:opacity-50 flex items-center gap-2">
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Anlegen
            </button>
            <button data-ev-id="ev_76c1f57d6f" onClick={() => setShowNewUserForm(false)} className="px-4 py-2 border border-input rounded-lg hover:bg-muted">Abbrechen</button>
          </div>
        </div>
      }

      <div data-ev-id="ev_bba9e64858" className="flex flex-col sm:flex-row gap-2">
        <div data-ev-id="ev_f5f8e9ed4e" className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input data-ev-id="ev_1aad3fcf69" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Mitglied suchen…" className="w-full pl-9 pr-3 py-2 border border-input rounded-lg bg-card focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </div>
        <select data-ev-id="ev_783a2dd83e" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 border border-input rounded-lg bg-card text-sm">
          <option data-ev-id="ev_a07257f291" value="">Alle Rollen</option>
          {roleOptions.map((r) => <option data-ev-id="ev_fe226a223d" key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <select data-ev-id="ev_cbb7e0a1d1" value={functionFilter} onChange={(e) => setFunctionFilter(e.target.value)} className="px-3 py-2 border border-input rounded-lg bg-card text-sm">
          <option data-ev-id="ev_b21f11e335" value="">Alle Funktionen</option>
          {functions.map((f) => <option data-ev-id="ev_12f601e1bf" key={f.id} value={f.name}>{f.label}</option>)}
        </select>
      </div>

      <div data-ev-id="ev_abfef78cd8" className={`grid gap-4 ${selected ? 'lg:grid-cols-[1fr_440px]' : ''}`}>
        {/* Liste */}
        <div data-ev-id="ev_2b103cee73" className="bg-card border border-border rounded-xl overflow-hidden">
          <div data-ev-id="ev_774ca0c5dd" className="hidden md:grid grid-cols-[minmax(0,1.4fr)_130px_minmax(0,1.6fr)_90px_20px] gap-3 px-4 py-2.5 text-xs font-semibold text-muted-foreground border-b border-border bg-muted/40">
            <span data-ev-id="ev_90e495b566">Name</span><span data-ev-id="ev_cf0661290d">Rolle</span><span data-ev-id="ev_78f4a0f1b0">Funktionen</span><span data-ev-id="ev_1ecdd5db7e">Status</span><span data-ev-id="ev_83f27f90fa" />
          </div>
          <div data-ev-id="ev_ae06ed402b" className="divide-y divide-border max-h-[calc(100vh-340px)] overflow-y-auto">
            {filtered.map((p) => {
              const ri = roleInfo(p.role);
              const active = p.is_active !== false;
              return (
                <button data-ev-id="ev_863855bb76"
                  key={p.id}
                  onClick={() => openPerson(p)}
                  className={`w-full text-left grid grid-cols-[1fr_20px] md:grid-cols-[minmax(0,1.4fr)_130px_minmax(0,1.6fr)_90px_20px] gap-3 items-center px-4 py-2.5 transition-colors ${selectedId === p.id ? 'bg-primary/5' : 'hover:bg-muted/50'}`}>
                  <div data-ev-id="ev_925eaf1029" className="flex items-center gap-3 min-w-0">
                    <span data-ev-id="ev_3ef279bbf0" className="w-8 h-8 shrink-0 rounded-full bg-muted text-foreground text-xs font-semibold flex items-center justify-center">{initials(p.full_name)}</span>
                    <div data-ev-id="ev_4c1450f90b" className="min-w-0">
                      <p data-ev-id="ev_f8c286b77c" className="font-medium truncate">{p.full_name}</p>
                      <p data-ev-id="ev_9e1b222df3" className="text-xs text-muted-foreground truncate md:hidden">{ri.label}{(p.functions || []).length ? ` · ${(p.functions || []).map(fnLabel).join(', ')}` : ''}</p>
                      <p data-ev-id="ev_a6af11167a" className="text-xs text-muted-foreground truncate hidden md:block">{p.email}</p>
                    </div>
                  </div>
                  <span data-ev-id="ev_049894568c" className={`hidden md:inline-flex justify-self-start text-xs font-medium px-2 py-0.5 rounded ${ri.color}`}>{ri.label}</span>
                  <div data-ev-id="ev_396eb82452" className="hidden md:flex flex-wrap gap-1 min-w-0">
                    {(p.functions || []).slice(0, 3).map((f) => <span data-ev-id="ev_09501f544e" key={f} className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground truncate max-w-[140px]">{fnLabel(f)}</span>)}
                    {(p.functions || []).length > 3 && <span data-ev-id="ev_4cff0bed4b" className="text-xs text-muted-foreground">+{(p.functions || []).length - 3}</span>}
                    {!(p.functions || []).length && <span data-ev-id="ev_32078f9ac4" className="text-xs text-muted-foreground">–</span>}
                  </div>
                  <span data-ev-id="ev_7bfc3bb75d" className="hidden md:flex items-center gap-1.5 text-xs">
                    <span data-ev-id="ev_cfc4d1542b" className={`w-2 h-2 rounded-full ${!active ? 'bg-gray-400' : p.is_absent ? 'bg-amber-500' : 'bg-green-500'}`} />
                    {!active ? 'Inaktiv' : p.is_absent ? 'Abwesend' : 'Aktiv'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </button>);
            })}
            {filtered.length === 0 && <p data-ev-id="ev_8c0bac2ec9" className="p-6 text-center text-muted-foreground">Keine Mitglieder gefunden.</p>}
          </div>
          <p data-ev-id="ev_ccd9b53a2c" className="px-4 py-2 text-xs text-muted-foreground border-t border-border">{filtered.length} von {profiles.length} Mitgliedern</p>
        </div>

        {/* Seitenpanel */}
        {selected && draft &&
        <div data-ev-id="ev_1f27c89989" className="fixed inset-0 z-40 bg-black/30 lg:static lg:bg-transparent lg:z-auto" onClick={closePanel}>
            <div data-ev-id="ev_4aceb59900" onClick={(e) => e.stopPropagation()} className="absolute right-0 top-0 h-full w-full max-w-md bg-card lg:static lg:max-w-none lg:h-auto lg:max-h-[calc(100vh-260px)] border-l lg:border border-border lg:rounded-xl flex flex-col lg:sticky lg:top-0">
              <div data-ev-id="ev_b795c7d9df" className="p-5 border-b border-border flex items-start gap-3">
                <span data-ev-id="ev_c07d5056d9" className="w-12 h-12 rounded-full bg-primary/10 text-primary font-semibold flex items-center justify-center">{initials(selected.full_name)}</span>
                <div data-ev-id="ev_fa14fa0887" className="flex-1 min-w-0">
                  <p data-ev-id="ev_1570f7c442" className="font-semibold text-lg truncate">{selected.full_name}</p>
                  <p data-ev-id="ev_888768934e" className="text-sm text-muted-foreground truncate">{selected.email}</p>
                </div>
                <button data-ev-id="ev_b863a86d2f" onClick={closePanel} className="p-1.5 rounded hover:bg-muted" aria-label="Schließen"><X className="w-5 h-5" /></button>
              </div>

              <div data-ev-id="ev_fcb09a0d2b" className="flex border-b border-border px-3 overflow-x-auto">
                {([['stammdaten', 'Stammdaten'], ['rolle', 'Rolle & Funktionen'], ['rechte', 'Rechte'], ['sicherheit', 'Sicherheit']] as [Tab, string][]).map(([id, label]) =>
              <button data-ev-id="ev_0ccab338a1" key={id} onClick={() => setTab(id)} className={`px-3 py-2.5 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${tab === id ? 'border-primary text-primary font-medium' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>{label}</button>
              )}
              </div>

              <div data-ev-id="ev_85ad780807" className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
                {tab === 'stammdaten' &&
              <>
                    <label data-ev-id="ev_386289d471" className="flex flex-col gap-1.5 text-sm">
                      <span data-ev-id="ev_8871c587cc" className="font-medium">Name</span>
                      <input data-ev-id="ev_043650b549" value={draft.full_name} onChange={(e) => setDraft({ ...draft, full_name: e.target.value })} disabled={!canManage} className="px-3 py-2 border border-input rounded-lg" />
                    </label>
                    <div data-ev-id="ev_2fa6c475a7" className="flex flex-col gap-1.5 text-sm">
                      <span data-ev-id="ev_fb928d7721" className="font-medium">E-Mail</span>
                      <p data-ev-id="ev_38daede5dc" className="px-3 py-2 rounded-lg bg-muted text-muted-foreground">{selected.email}</p>
                    </div>
                    {draft.role === 'mitglied' &&
                <label data-ev-id="ev_5861263042" className="flex flex-col gap-1.5 text-sm">
                        <span data-ev-id="ev_79a7f1ceef" className="font-medium">Standard-Bereichsleiter</span>
                        <select data-ev-id="ev_87a76dca7f" value={draft.default_bereichsleiter_id || ''} onChange={(e) => setDraft({ ...draft, default_bereichsleiter_id: e.target.value || null })} className="px-3 py-2 border border-input rounded-lg">
                          <option data-ev-id="ev_afa76f11fa" value="">Keiner</option>
                          {bereichsleiter.map((bl) => <option data-ev-id="ev_1abd793aac" key={bl.id} value={bl.id}>{bl.full_name}</option>)}
                        </select>
                      </label>
                }
                  </>
              }

                {tab === 'rolle' &&
              <>
                    <label data-ev-id="ev_9dbdac0891" className="flex flex-col gap-1.5 text-sm">
                      <span data-ev-id="ev_ea69d567d1" className="font-medium">Rolle</span>
                      <select data-ev-id="ev_e9f2bd5aa7" value={draft.role} disabled={isSelf || !canManage} onChange={(e) => setDraft({ ...draft, role: e.target.value as UserRole })} className="px-3 py-2 border border-input rounded-lg disabled:opacity-60">
                        {roleOptions.map((r) => <option data-ev-id="ev_11e78a4fad" key={r.value} value={r.value}>{r.label}</option>)}
                      </select>
                      {isSelf && <span data-ev-id="ev_68169077cf" className="text-xs text-muted-foreground">Die eigene Rolle kann nicht geändert werden.</span>}
                      <span data-ev-id="ev_02db61a2d4" className="text-xs text-muted-foreground">{(ROLE_RIGHTS[draft.role] || []).join(' · ')}</span>
                    </label>

                    <div data-ev-id="ev_4b8ab48b89" className="flex flex-col gap-2 text-sm">
                      <span data-ev-id="ev_5cc300a1d3" className="font-medium">Funktionen</span>
                      <div data-ev-id="ev_6bb5da5a41" className="flex flex-wrap gap-1.5">
                        {draft.functions.map((f) =>
                    <span data-ev-id="ev_5c3e964714" key={f} className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded bg-primary/10 text-primary text-xs font-medium">
                            {fnLabel(f)}
                            <button data-ev-id="ev_cb9ef751ce" onClick={() => toggleFn(f)} className="p-0.5 rounded hover:bg-primary/20" aria-label={`${fnLabel(f)} entfernen`}><X className="w-3 h-3" /></button>
                          </span>
                    )}
                        {draft.functions.length === 0 && <span data-ev-id="ev_d6fa47acc7" className="text-xs text-muted-foreground">Keine Funktion</span>}
                      </div>
                      <div data-ev-id="ev_8e7ee5da34" className="border border-input rounded-lg overflow-hidden">
                        <div data-ev-id="ev_4efd13e894" className="relative border-b border-border">
                          <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                          <input data-ev-id="ev_cfbb053369" value={fnQuery} onChange={(e) => setFnQuery(e.target.value)} placeholder="Funktion suchen…" className="w-full pl-8 pr-2 py-2 text-sm focus:outline-none" />
                        </div>
                        <div data-ev-id="ev_c37f774820" className="max-h-56 overflow-y-auto">
                          {functions.filter((f) => f.label.toLowerCase().includes(fnQuery.toLowerCase())).map((f) => {
                        const on = draft.functions.includes(f.name);
                        return (
                          <label data-ev-id="ev_24e597a627" key={f.id} className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer text-sm ${on ? 'bg-primary/5' : 'hover:bg-muted'}`}>
                                <input data-ev-id="ev_6c064b3f53" type="checkbox" checked={on} onChange={() => toggleFn(f.name)} disabled={!canManage} className="accent-[var(--color-primary)] w-4 h-4" />
                                {f.label}
                              </label>);
                      })}
                        </div>
                      </div>
                    </div>

                    {rightsForFunctions(draft.functions).length > 0 &&
                <div data-ev-id="ev_52cfe237e5" className="rounded-lg bg-primary/5 border border-primary/20 p-3 text-sm flex flex-col gap-1">
                        <p data-ev-id="ev_da383a4ee4" className="font-medium text-primary flex items-center gap-1.5"><Lock className="w-4 h-4" /> Durch Funktion erhält {draft.full_name.split(' ')[0]} automatisch:</p>
                        <ul data-ev-id="ev_30115cf16a" className="list-disc pl-6 text-foreground/80 text-xs">
                          {Array.from(new Set(rightsForFunctions(draft.functions).flatMap((x) => x.rights))).map((r) => <li data-ev-id="ev_e3144d2f8e" key={r}>{r}</li>)}
                        </ul>
                      </div>
                }
                  </>
              }

                {tab === 'rechte' &&
              <div data-ev-id="ev_045b4f3a27" className="flex flex-col gap-3 text-sm">
                    <div data-ev-id="ev_7771f3625e" className="rounded-lg border border-border p-3">
                      <p data-ev-id="ev_c296331ade" className="text-xs text-muted-foreground mb-1">Durch Rolle {roleInfo(draft.role).label}</p>
                      <ul data-ev-id="ev_fe51a771b6" className="list-disc pl-5">{(ROLE_RIGHTS[draft.role] || []).map((r) => <li data-ev-id="ev_a60b6b01f4" key={r}>{r}</li>)}</ul>
                    </div>
                    {rightsForFunctions(draft.functions).map(({ fn, rights }) =>
                <div data-ev-id="ev_b27d10191c" key={fn} className="rounded-lg border border-border p-3">
                        <p data-ev-id="ev_155da088b0" className="text-xs text-muted-foreground mb-1">Durch Funktion {fnLabel(fn)}</p>
                        <ul data-ev-id="ev_8453e83dee" className="list-disc pl-5">{rights.map((r) => <li data-ev-id="ev_eacd9fa1a7" key={r}>{r}</li>)}</ul>
                      </div>
                )}
                    <p data-ev-id="ev_9fb9c7e289" className="text-xs text-muted-foreground">Individuell vergebene Rechte siehst und änderst du unter Einstellungen → Zugriffsrechte → Nach Person.</p>
                  </div>
              }

                {tab === 'sicherheit' &&
              <div data-ev-id="ev_0b8978e241" className="flex flex-col gap-3 text-sm">
                    {canManage && !isSelf ?
                <div data-ev-id="ev_3911b263fb" className="rounded-lg border border-border p-4 flex items-center justify-between gap-3">
                        <div data-ev-id="ev_4fb9b16d62">
                          <p data-ev-id="ev_ad5b8112f5" className="font-medium">Passwort zurücksetzen</p>
                          <p data-ev-id="ev_c27a580818" className="text-xs text-muted-foreground">Setzt ein neues Start-Passwort für diese Person.</p>
                        </div>
                        {resetDone ?
                  <span data-ev-id="ev_9168c0aa5a" className="px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-sm flex items-center gap-1.5"><Check className="w-4 h-4" /> Erledigt</span> :
                  <button data-ev-id="ev_b31b230cdc" onClick={handleResetPassword} disabled={resetting} className="px-3 py-1.5 bg-amber-100 text-amber-800 hover:bg-amber-200 rounded-lg text-sm flex items-center gap-1.5 disabled:opacity-50">
                            {resetting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />} Zurücksetzen
                          </button>
                  }
                      </div> :
                <p data-ev-id="ev_e4f2bce9bc" className="text-muted-foreground">Für dieses Konto sind hier keine Aktionen verfügbar.</p>
                }
                  </div>
              }
              </div>

              <div data-ev-id="ev_d437c82f6f" className="p-4 border-t border-border flex justify-end gap-2">
                <button data-ev-id="ev_649162842f" onClick={closePanel} className="px-4 py-2 rounded-lg border border-input hover:bg-muted text-sm">{isDirty ? 'Abbrechen' : 'Schließen'}</button>
                <button data-ev-id="ev_9b828d6087" onClick={handleSave} disabled={!isDirty || saving || !canManage} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 flex items-center gap-1.5">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />} Speichern
                </button>
              </div>
            </div>
          </div>
        }
      </div>
    </div>);
}
