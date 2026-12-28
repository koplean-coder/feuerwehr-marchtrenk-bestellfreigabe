import { useMemo, useState } from 'react';
import { ModuleRoleMatrix } from '../ModuleRoleMatrix';
import {
  Shield,
  Eye,
  Receipt,
  MessageSquare,
  FileText,
  Layers,
  Lightbulb,
  Box,
  ClipboardList,
  CheckSquare,
  Calendar,
  Check,
  Lock,
  Search,
  Grid3X3,
  User,
  LayoutGrid,
  Copy,
  Save,
  Undo2,
  Loader2 } from
'lucide-react';
import { SectionHeader } from '../SettingsContent';
import { useModulePermissions, EXTRA_RIGHTS } from '@/hooks/useModulePermissions';
import { useSettings } from '@/hooks/useSettings';
import { istKdtOderAdmin } from '@/utils/beschlussRechte';
import { withFunctionAliases } from '@/utils/functionAliases';

interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: string;
  functions?: string[] | null;
}

type UpdateFn = (users: string[]) => Promise<{error: Error | null;}>;

interface ZugriffsrechteSectionProps {
  profiles: Profile[];
  onlineViewUsers: string[];
  updateOnlineViewUsers: UpdateFn;
  freigabenViewUsers: string[];
  updateFreigabenViewUsers: UpdateFn;
  messageCardUsers: string[];
  updateMessageCardUsers: UpdateFn;
  allOrdersViewUsers: string[];
  updateAllOrdersViewUsers: UpdateFn;
  readyToOrderViewUsers: string[];
  updateReadyToOrderViewUsers: UpdateFn;
  orderedViewUsers: string[];
  updateOrderedViewUsers: UpdateFn;
  sammelbestellungenUsers: string[];
  updateSammelbestellungenUsers: UpdateFn;
  antragsformulareViewUsers: string[];
  updateAntragsformulareViewUsers: UpdateFn;
  ideasPoolViewUsers: string[];
  updateIdeasPoolViewUsers: UpdateFn;
  rentalItemsAdminUsers: string[];
  updateRentalItemsAdminUsers: UpdateFn;
  todoAdminUsers?: string[];
  updateTodoAdminUsers?: UpdateFn;
  trainingPlanAdminUsers?: string[];
  updateTrainingPlanAdminUsers?: UpdateFn;
}

type Area = 'Dashboard' | 'Bestellungen' | 'Anträge' | 'Module' | 'Kommando';
const AREAS: Area[] = ['Dashboard', 'Bestellungen', 'Anträge', 'Module', 'Kommando'];

interface Permission {
  id: string;
  title: string;
  short: string;
  description: string;
  area: Area;
  icon: React.ComponentType<{className?: string;}>;
  selected: string[];
  updateFn: UpdateFn;
  /** Liefert einen Text, wenn die Person das Recht automatisch über Rolle/Funktion hat */
  implicit?: (p: Profile) => string | null;
  /** Nur über Rolle/Funktion steuerbar (Einstellungen → Modul-Berechtigungen), nicht pro Person */
  readOnly?: boolean;
}

const KEY_LABELS: Record<string, string> = {
  admin: 'Admin', kommandant: 'Kommandant', bereichsleiter: 'Bereichsleiter', mitglied: 'Mitglied', nutzer: 'Nutzer',
  schriftfuehrer: 'Schriftführer', kassier: 'Kassier', kommandomitglied: 'Kommandomitglied', erweitertes_kommando: 'Erweitertes Kommando'
};

/** Liefert „durch Rolle X“ bzw. „durch Funktion Y“, wenn Rolle oder eine Funktion in der Liste steht. */
function herkunft(p: Profile, keys: string[]): string | null {
  const k = keys.map((x) => x.toLowerCase());
  const role = (p.role || '').toLowerCase();
  if (k.includes(role)) return `durch Rolle ${KEY_LABELS[role] || p.role}`;
  const fn = withFunctionAliases(p.functions).find((f) => k.includes(f));
  return fn ? `durch Funktion ${KEY_LABELS[fn] || fn.replace(/_/g, ' ')}` : null;
}
const viaKommandoSpitze = (p: Profile) =>
  p.role === 'admin' ? 'durch Rolle Admin' : p.role === 'kommandant' ? 'durch Rolle Kommandant' :
  istKdtOderAdmin(p) ? 'durch Funktion Kdt-Stv' : null;
const noop: UpdateFn = async () => ({ error: null });

const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  kommandant: 'Kommandant',
  bereichsleiter: 'Bereichsleiter',
  mitglied: 'Mitglied',
  nutzer: 'Nutzer'
};

const fnList = (p: Profile) => (p.functions || []).map((f) => f.toLowerCase());
const isKassier = (p: Profile) => fnList(p).some((f) => f === 'kassier' || f === 'kassier_stv');
const viaAdminKdt = (p: Profile) =>
p.role === 'admin' ? 'durch Rolle Admin' : p.role === 'kommandant' ? 'durch Rolle Kommandant' : null;
const viaAdminKdtKassier = (p: Profile) => viaAdminKdt(p) ?? (isKassier(p) ? 'durch Funktion Kassier' : null);
const viaKassier = (p: Profile) => isKassier(p) ? 'durch Funktion Kassier' : null;

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

export function ZugriffsrechteSection(props: ZugriffsrechteSectionProps) {
  const { profiles } = props;

  const { rightOrigin } = useModulePermissions();
  const { beschlussRegisterViewRoles, sitzungenViewRoles } = useSettings();
  const kommandoPermissions: Permission[] = useMemo(() => [
  { id: 'register_sehen', title: 'Beschluss-Register sehen', short: 'Register', description: 'Freigegebene Kommandobeschlüsse einsehen', area: 'Kommando', icon: FileText, selected: [], updateFn: noop, readOnly: true,
    implicit: (p: Profile) => viaKommandoSpitze(p) ?? herkunft(p, beschlussRegisterViewRoles) },
  { id: 'register_kommando', title: 'Kommando-Einträge & Stimmen', short: 'Kdo-intern', description: 'Interne Einträge, Stimmen und Ergebnisse im Register', area: 'Kommando', icon: Eye, selected: [], updateFn: noop, readOnly: true,
    implicit: (p: Profile) => viaKommandoSpitze(p) ?? herkunft(p, ['schriftfuehrer', 'kassier', 'bereichsleiter', 'kommandomitglied', 'erweitertes_kommando']) },
  { id: 'register_verwalten', title: 'Register verwalten', short: 'Verwalten', description: 'Freigeben, bearbeiten, nachtragen, aufheben', area: 'Kommando', icon: Shield, selected: [], updateFn: noop, readOnly: true,
    implicit: (p: Profile) => viaKommandoSpitze(p) ?? herkunft(p, ['schriftfuehrer']) },
  { id: 'umlauf', title: 'Umlaufbeschlüsse', short: 'Umlauf', description: 'Umlaufanträge sehen und abstimmen', area: 'Kommando', icon: CheckSquare, selected: [], updateFn: noop, readOnly: true,
    implicit: (p: Profile) => viaKommandoSpitze(p) ?? herkunft(p, ['kommandomitglied']) },
  { id: 'sitzungen', title: 'Sitzungen', short: 'Sitzungen', description: 'Sitzungen sehen (zusätzlich: wer eingeladen ist)', area: 'Kommando', icon: Calendar, selected: [], updateFn: noop, readOnly: true,
    implicit: (p: Profile) => viaKommandoSpitze(p) ?? herkunft(p, sitzungenViewRoles) }],
  [beschlussRegisterViewRoles, sitzungenViewRoles]);
  const basePermissions: Permission[] = useMemo(() => [
  { id: 'online', title: 'Online-Benutzer sehen', short: 'Online', description: 'Sieht, wer gerade online ist', area: 'Dashboard', icon: Eye, selected: props.onlineViewUsers, updateFn: props.updateOnlineViewUsers },
  { id: 'messages', title: 'Nachrichten senden', short: 'Nachr.', description: 'Nachrichtenfunktion am Dashboard', area: 'Dashboard', icon: MessageSquare, selected: props.messageCardUsers, updateFn: props.updateMessageCardUsers },
  { id: 'allorders', title: 'Alle Bestellungen sehen', short: 'Alle', description: 'Sieht sämtliche Bestellungen', area: 'Bestellungen', icon: ClipboardList, selected: props.allOrdersViewUsers, updateFn: props.updateAllOrdersViewUsers, implicit: viaAdminKdtKassier },
  { id: 'freigaben', title: 'Übersicht Freigaben', short: 'Freig.', description: 'Freigabe-Übersicht (zusätzlich zum Kassier)', area: 'Bestellungen', icon: Receipt, selected: props.freigabenViewUsers, updateFn: props.updateFreigabenViewUsers, implicit: viaKassier },
  { id: 'readytoorder', title: 'Filter „Bereit zur Bestellung“', short: 'Bereit', description: 'Sieht bestellbare Aufträge', area: 'Bestellungen', icon: FileText, selected: props.readyToOrderViewUsers, updateFn: props.updateReadyToOrderViewUsers },
  { id: 'ordered', title: 'Filter „Bestellt“', short: 'Bestellt', description: 'Sieht bestellte Aufträge', area: 'Bestellungen', icon: FileText, selected: props.orderedViewUsers, updateFn: props.updateOrderedViewUsers },
  { id: 'sammel', title: 'Sammelbestellungen', short: 'Sammel', description: 'Bestellungen zusammenfassen', area: 'Bestellungen', icon: Layers, selected: props.sammelbestellungenUsers, updateFn: props.updateSammelbestellungenUsers },
  { id: 'antraege', title: 'Antragsformulare', short: 'Anträge', description: 'Auszahlungsanweisungen & Teilnahmen', area: 'Anträge', icon: FileText, selected: props.antragsformulareViewUsers, updateFn: props.updateAntragsformulareViewUsers },
  { id: 'ideen', title: 'Ideen-Pool', short: 'Ideen', description: 'Ideen-Pool einsehen', area: 'Module', icon: Lightbulb, selected: props.ideasPoolViewUsers, updateFn: props.updateIdeasPoolViewUsers, implicit: viaAdminKdt },
  { id: 'rental', title: 'Leihgeräte verwalten', short: 'Leihg.', description: 'Leihgeräte administrieren', area: 'Module', icon: Box, selected: props.rentalItemsAdminUsers, updateFn: props.updateRentalItemsAdminUsers, implicit: viaAdminKdt },
  ...(props.updateTodoAdminUsers ? [{ id: 'aufgaben', title: 'Aufgaben administrieren', short: 'Aufg.', description: 'Einstellungen des Aufgaben-Moduls', area: 'Module' as Area, icon: CheckSquare, selected: props.todoAdminUsers || [], updateFn: props.updateTodoAdminUsers, implicit: viaAdminKdt }] : []),
  ...(props.updateTrainingPlanAdminUsers ? [{ id: 'uebungsplan', title: 'Übungsplan-Generator', short: 'Übungspl.', description: 'Übungspläne erstellen & verwalten', area: 'Module' as Area, icon: Calendar, selected: props.trainingPlanAdminUsers || [], updateFn: props.updateTrainingPlanAdminUsers, implicit: viaAdminKdt }] : [])],
  [props]);

  // Standard- und Funktionsrechte (Einstellungen → Funktionen) gelten zusätzlich zu Rolle und Person
  const permissions: Permission[] = [...basePermissions.map((perm) => {
    const extra = EXTRA_RIGHTS.find((r) => r.id === perm.id);
    if (!extra) return perm;
    return { ...perm, implicit: (p: Profile) => perm.implicit?.(p) ?? rightOrigin(extra.key, p.functions) };
  }), ...kommandoPermissions];

  const [view, setView] = useState<'matrix' | 'person' | 'module'>('matrix');
  const [draft, setDraft] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [copyFrom, setCopyFrom] = useState('');

  const current = (perm: Permission) => draft[perm.id] ?? perm.selected;
  const dirtyPerms = permissions.filter((p) => draft[p.id] && !sameSet(draft[p.id], p.selected));
  const changeCount = dirtyPerms.reduce((n, p) => {
    const d = draft[p.id];
    return n + d.filter((x) => !p.selected.includes(x)).length + p.selected.filter((x) => !d.includes(x)).length;
  }, 0);

  const toggle = (perm: Permission, userId: string) => {
    if (perm.readOnly) return;
    const list = current(perm);
    const next = list.includes(userId) ? list.filter((id) => id !== userId) : [...list, userId];
    setDraft((d) => ({ ...d, [perm.id]: next }));
  };

  const isChanged = (perm: Permission, userId: string) =>
  current(perm).includes(userId) !== perm.selected.includes(userId);

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    const failed: string[] = [];
    for (const perm of dirtyPerms) {
      const { error } = await perm.updateFn(draft[perm.id]);
      if (error) failed.push(perm.title);
    }
    setSaving(false);
    if (failed.length) {
      setSaveError(`Nicht gespeichert: ${failed.join(', ')}`);
      setDraft((d) => Object.fromEntries(Object.entries(d).filter(([k]) => failed.some((t) => permissions.find((p) => p.id === k)?.title === t))));
    } else {
      setDraft({});
    }
  };

  const sortedProfiles = useMemo(
    () => [...profiles].sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '', 'de')),
    [profiles]
  );
  const filteredProfiles = sortedProfiles.filter((p) => {
    const q = query.trim().toLowerCase();
    if (roleFilter && p.role !== roleFilter) return false;
    if (!q) return true;
    return `${p.full_name} ${p.email}`.toLowerCase().includes(q);
  });

  const selectedPerson = profiles.find((p) => p.id === selectedPersonId) || null;

  const copyRights = (fromId: string, toId: string) => {
    setDraft((d) => {
      const next = { ...d };
      permissions.forEach((perm) => {
        const list = d[perm.id] ?? perm.selected;
        const has = list.includes(fromId);
        const without = list.filter((id) => id !== toId);
        next[perm.id] = has ? [...without, toId] : without;
      });
      return next;
    });
  };

  const individualCount = (p: Profile) => permissions.filter((perm) => !perm.readOnly && current(perm).includes(p.id)).length;
  const implicitCount = (p: Profile) => permissions.filter((perm) => perm.implicit?.(p)).length;

  return (
    <div data-ev-id="ev_72fdb85e9e" className="pb-24">
      <SectionHeader
        icon={Shield}
        title="Zugriffsrechte"
        description="Wer darf was sehen und bearbeiten. Änderungen werden erst mit „Speichern“ übernommen." />

      <div data-ev-id="ev_ff4cb96c5a" className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <div data-ev-id="ev_f63f96f46f" className="inline-flex rounded-lg border border-border bg-card p-1">
          <button data-ev-id="ev_500caae599"
            onClick={() => setView('matrix')}
            className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors ${view === 'matrix' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
            <Grid3X3 className="w-4 h-4" /> Übersicht
          </button>
          <button data-ev-id="ev_e6a2465e02"
            onClick={() => setView('person')}
            className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors ${view === 'person' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
            <User className="w-4 h-4" /> Nach Person
          </button>
          <button data-ev-id="ev_42ae1b9c6a"
            onClick={() => setView('module')}
            className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors ${view === 'module' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
            <LayoutGrid className="w-4 h-4" /> Module pro Rolle
          </button>
        </div>
        <div data-ev-id="ev_ee9e68a929" className={`relative flex-1 max-w-sm ${view === 'module' ? 'hidden' : ''}`}>
          <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input data-ev-id="ev_562ceea7d1"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Person suchen…"
            className="w-full pl-8 pr-2 py-2 text-sm rounded-md border border-border bg-card focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </div>
        <select data-ev-id="ev_8ff6ea589d"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className={`py-2 px-2 text-sm rounded-md border border-border bg-card ${view === 'module' ? 'hidden' : ''}`}>
          <option data-ev-id="ev_464ad4bf2c" value="">Alle Rollen</option>
          {Object.entries(ROLE_LABELS).map(([k, v]) => <option data-ev-id="ev_f77fc1bd74" key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {view !== 'module' &&
      <div data-ev-id="ev_zr_origin_hint" className="mb-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
          Reihenfolge der Vergabe: <strong data-ev-id="ev_zr_hint_strong">Standardrechte → Funktion → Person</strong>. Standard- und Funktionsrechte legst du unter Einstellungen → Funktionen fest. Hier vergibst du nur noch Ausnahmen für einzelne Personen. Die Spalten unter „Kommando“ zeigen, was jemand über Rolle/Funktion darf – geändert wird das unter Modul-Berechtigungen.
        </div>
      }
      {view !== 'module' && <Legend />}

      {view === 'module' ? <ModuleRoleMatrix /> : view === 'matrix' ?
      <div data-ev-id="ev_d35891af2a" className="bg-card border border-border rounded-xl overflow-auto max-h-[calc(100vh-320px)]">
          <table data-ev-id="ev_f8c1153997" className="text-sm border-separate border-spacing-0 min-w-full">
            <thead data-ev-id="ev_be34aac638" className="sticky top-0 z-20 bg-card">
              <tr data-ev-id="ev_6b1e8813f9">
                <th data-ev-id="ev_5ab1700127" rowSpan={2} className="sticky left-0 z-30 bg-card text-left px-4 py-2 border-b border-r border-border font-semibold min-w-[220px]">Person</th>
                {AREAS.map((area) => {
                const n = permissions.filter((p) => p.area === area).length;
                return n ?
                <th data-ev-id="ev_3f199d91be" key={area} colSpan={n} className="px-2 py-1.5 text-xs font-semibold text-muted-foreground border-b border-r border-border bg-muted/40">{area}</th> :
                null;
              })}
              </tr>
              <tr data-ev-id="ev_351ad53150">
                {AREAS.flatMap((area) => permissions.filter((p) => p.area === area)).map((perm) => {
                const Icon = perm.icon;
                return (
                  <th data-ev-id="ev_ecef70ff16" key={perm.id} title={`${perm.title} – ${perm.description}`} className="px-2 py-2 border-b border-border font-medium text-xs text-muted-foreground min-w-[76px]">
                      <div data-ev-id="ev_36f8dc183c" className="flex flex-col items-center gap-1">
                        <Icon className="w-4 h-4" />
                        <span data-ev-id="ev_385226502c">{perm.short}</span>
                      </div>
                    </th>);
              })}
              </tr>
            </thead>
            <tbody data-ev-id="ev_bf65727c9c">
              {filteredProfiles.map((p) =>
            <tr data-ev-id="ev_8a8945c072" key={p.id} className="group">
                  <td data-ev-id="ev_2ae29f8126" className="sticky left-0 z-10 bg-card group-hover:bg-muted/60 px-4 py-2 border-b border-r border-border">
                    <button data-ev-id="ev_942a09f7ef" onClick={() => {setSelectedPersonId(p.id);setView('person');}} className="text-left hover:text-primary">
                      <div data-ev-id="ev_e300ed77b6" className="font-medium truncate max-w-[200px]">{p.full_name || p.email}</div>
                      <div data-ev-id="ev_af59c54642" className="text-xs text-muted-foreground">{ROLE_LABELS[p.role] || p.role}{isKassier(p) ? ' · Kassier' : ''}</div>
                    </button>
                  </td>
                  {AREAS.flatMap((area) => permissions.filter((x) => x.area === area)).map((perm) =>
              <td data-ev-id="ev_9b10093bb6" key={perm.id} className="text-center border-b border-border group-hover:bg-muted/60 px-1 py-1.5">
                      <Cell
                  readOnly={perm.readOnly}
                  implicit={perm.implicit?.(p) ?? null}
                  checked={current(perm).includes(p.id)}
                  changed={isChanged(perm, p.id)}
                  label={`${perm.title} für ${p.full_name}`}
                  onToggle={() => toggle(perm, p.id)} />
                    </td>
              )}
                </tr>
            )}
              {filteredProfiles.length === 0 &&
            <tr data-ev-id="ev_5f52bcccc3"><td data-ev-id="ev_a9275bc0f9" colSpan={permissions.length + 1} className="px-4 py-8 text-center text-muted-foreground">Keine Personen gefunden.</td></tr>
            }
            </tbody>
          </table>
        </div> :

      <div data-ev-id="ev_6fe4a369f3" className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <div data-ev-id="ev_47adc16e0a" className="bg-card border border-border rounded-xl overflow-y-auto max-h-[calc(100vh-320px)]">
            {filteredProfiles.map((p) =>
          <button data-ev-id="ev_2f76d2294e"
            key={p.id}
            onClick={() => setSelectedPersonId(p.id)}
            className={`w-full text-left px-4 py-2.5 border-b border-border last:border-b-0 flex items-center justify-between gap-2 transition-colors ${selectedPersonId === p.id ? 'bg-primary/10' : 'hover:bg-muted'}`}>
                <div data-ev-id="ev_0562743980" className="min-w-0">
                  <div data-ev-id="ev_0072285354" className={`truncate text-sm ${selectedPersonId === p.id ? 'font-semibold text-primary' : 'font-medium'}`}>{p.full_name || p.email}</div>
                  <div data-ev-id="ev_93cece78c8" className="text-xs text-muted-foreground">{ROLE_LABELS[p.role] || p.role}</div>
                </div>
                <span data-ev-id="ev_ca76bc7860" className="text-xs text-muted-foreground tabular-nums">{individualCount(p) + implicitCount(p)}</span>
              </button>
          )}
          </div>

          {selectedPerson ?
        <div data-ev-id="ev_4d8d5ede3d" className="bg-card border border-border rounded-xl p-5 flex flex-col gap-5">
              <div data-ev-id="ev_3b2100daf6" className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div data-ev-id="ev_1ecaeef8a2" className="flex items-center gap-3">
                  <div data-ev-id="ev_6937aae91e" className="w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold">
                    {(selectedPerson.full_name || '?').split(' ').map((s) => s[0]).slice(0, 2).join('')}
                  </div>
                  <div data-ev-id="ev_c8e67c6da0">
                    <div data-ev-id="ev_1c6ee3bdfe" className="font-semibold text-lg">{selectedPerson.full_name}</div>
                    <div data-ev-id="ev_1bd4a092c1" className="flex flex-wrap gap-1.5 mt-0.5">
                      <span data-ev-id="ev_7f09474f27" className="text-xs px-2 py-0.5 rounded bg-muted text-foreground">Rolle: {ROLE_LABELS[selectedPerson.role] || selectedPerson.role}</span>
                      {(selectedPerson.functions || []).map((f) =>
                  <span data-ev-id="ev_231ea27135" key={f} className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700">{f.replace(/_/g, ' ')}</span>
                  )}
                    </div>
                  </div>
                </div>
                <div data-ev-id="ev_cbcbe3ff2d" className="flex items-center gap-2">
                  <select data-ev-id="ev_56354554bc" value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)} className="py-1.5 px-2 text-sm rounded-md border border-border bg-background max-w-[180px]">
                    <option data-ev-id="ev_8b95e11bc0" value="">Rechte kopieren von…</option>
                    {sortedProfiles.filter((p) => p.id !== selectedPerson.id).map((p) => <option data-ev-id="ev_89fc8b5c4c" key={p.id} value={p.id}>{p.full_name}</option>)}
                  </select>
                  <button data-ev-id="ev_01ad638cc8"
                disabled={!copyFrom}
                onClick={() => {copyRights(copyFrom, selectedPerson.id);setCopyFrom('');}}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md border border-border hover:bg-muted disabled:opacity-40">
                    <Copy className="w-4 h-4" /> Übernehmen
                  </button>
                </div>
              </div>

              {AREAS.map((area) => {
            const perms = permissions.filter((p) => p.area === area);
            if (!perms.length) return null;
            return (
              <div data-ev-id="ev_d7da3706da" key={area} className="flex flex-col gap-1">
                    <h4 data-ev-id="ev_9719edd396" className="text-xs font-semibold text-muted-foreground mb-1">{area}</h4>
                    {perms.map((perm) => {
                  const Icon = perm.icon;
                  const implicit = perm.implicit?.(selectedPerson) ?? null;
                  const checked = current(perm).includes(selectedPerson.id);
                  const changed = isChanged(perm, selectedPerson.id);
                  return (
                    <div data-ev-id="ev_c5eeb8252e" key={perm.id} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border ${changed ? 'border-amber-300 bg-amber-50/60' : 'border-border'}`}>
                          <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
                          <div data-ev-id="ev_c4be7f869c" className="flex-1 min-w-0">
                            <div data-ev-id="ev_af2db95855" className="text-sm font-medium">{perm.title}</div>
                            <div data-ev-id="ev_dad4f356e0" className="text-xs text-muted-foreground">{perm.description}</div>
                          </div>
                          <OriginBadge implicit={implicit} checked={checked} />
                          <Switch
                        checked={!!implicit || checked}
                        disabled={!!implicit || perm.readOnly}
                        onChange={() => toggle(perm, selectedPerson.id)}
                        label={perm.title} />
                        </div>);
                })}
                  </div>);
          })}
            </div> :

        <div data-ev-id="ev_3b7f0adaac" className="bg-card border border-dashed border-border rounded-xl p-10 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
              <User className="w-8 h-8" />
              Person links auswählen, um alle Rechte und deren Herkunft zu sehen.
            </div>
        }
        </div>
      }

      {(changeCount > 0 || saveError) &&
      <div data-ev-id="ev_b093ef3b7b" className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-xl bg-foreground text-background rounded-xl shadow-2xl px-4 py-3 flex items-center gap-3">
          <div data-ev-id="ev_577468e23d" className="flex-1 text-sm">
            {saveError ?
          <span data-ev-id="ev_5d900899b0" className="text-red-300">{saveError}</span> :
          <><span data-ev-id="ev_b0462cd6b6" className="font-semibold">{changeCount}</span> ungespeicherte {changeCount === 1 ? 'Änderung' : 'Änderungen'}</>
          }
          </div>
          <button data-ev-id="ev_b6d374367b"
          onClick={() => {setDraft({});setSaveError(null);}}
          disabled={saving}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md hover:bg-background/10">
            <Undo2 className="w-4 h-4" /> Verwerfen
          </button>
          <button data-ev-id="ev_1392a69396"
          onClick={handleSave}
          disabled={saving || changeCount === 0}
          className="flex items-center gap-1.5 px-4 py-1.5 text-sm rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Speichern
          </button>
        </div>
      }
    </div>);
}

function Cell({ implicit, checked, changed, label, onToggle, readOnly }: {implicit: string | null;checked: boolean;changed: boolean;label: string;onToggle: () => void;readOnly?: boolean;}) {
  if (!implicit && readOnly) {
    return <span data-ev-id="ev_cell_ro" title="Kein Zugriff – steuerbar über Rolle/Funktion unter Modul-Berechtigungen" className="inline-flex w-7 h-7 items-center justify-center text-muted-foreground/50">–</span>;
  }
  if (implicit) {
    return (
      <span data-ev-id="ev_6a8bb65598" title={`Automatisch ${implicit}`} className="inline-flex w-7 h-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <Lock className="w-3.5 h-3.5" />
      </span>);
  }
  return (
    <button data-ev-id="ev_692c94f3d6"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={checked}
      title={checked ? 'Individuell vergeben – klicken zum Entfernen' : 'Kein Zugriff – klicken zum Vergeben'}
      className={`inline-flex w-7 h-7 items-center justify-center rounded-md border transition-colors ${
      checked ? 'bg-primary border-primary text-primary-foreground' : 'border-border bg-background hover:border-primary/50'} ${
      changed ? 'ring-2 ring-amber-400 ring-offset-1' : ''}`}>
      {checked && <Check className="w-4 h-4" />}
    </button>);
}

function OriginBadge({ implicit, checked }: {implicit: string | null;checked: boolean;}) {
  if (implicit) return <span data-ev-id="ev_bcc7cf6f37" className="hidden sm:inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground"><Lock className="w-3 h-3" />{implicit}</span>;
  if (checked) return <span data-ev-id="ev_0285fa553f" className="hidden sm:inline text-xs px-2 py-0.5 rounded bg-primary/10 text-primary">individuell</span>;
  return <span data-ev-id="ev_c087f3c427" className="hidden sm:inline text-xs px-2 py-0.5 rounded text-muted-foreground">kein Zugriff</span>;
}

function Switch({ checked, disabled, onChange, label }: {checked: boolean;disabled?: boolean;onChange: () => void;label: string;}) {
  return (
    <button data-ev-id="ev_a50abe162e"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${checked ? 'bg-primary' : 'bg-muted-foreground/30'} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
      <span data-ev-id="ev_72c3947374" className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : ''}`} />
    </button>);
}

function Legend() {
  return (
    <div data-ev-id="ev_6f628cfb5e" className="flex flex-wrap items-center gap-4 mb-3 text-xs text-muted-foreground">
      <span data-ev-id="ev_8b9d8b922e" className="flex items-center gap-1.5"><span data-ev-id="ev_9fff6318d2" className="inline-flex w-5 h-5 items-center justify-center rounded bg-primary text-primary-foreground"><Check className="w-3 h-3" /></span> individuell vergeben</span>
      <span data-ev-id="ev_7d28d4055f" className="flex items-center gap-1.5"><span data-ev-id="ev_5145499214" className="inline-flex w-5 h-5 items-center justify-center rounded bg-muted"><Lock className="w-3 h-3" /></span> automatisch durch Rolle, Funktion oder Standardrechte</span>
      <span data-ev-id="ev_507d5e28f3" className="flex items-center gap-1.5"><span data-ev-id="ev_a5ec483c62" className="inline-flex w-5 h-5 rounded border border-border bg-background" /> kein Zugriff</span>
      <span data-ev-id="ev_002d440dc2" className="flex items-center gap-1.5"><span data-ev-id="ev_ed8330cd62" className="inline-flex w-5 h-5 rounded border border-border ring-2 ring-amber-400" /> noch nicht gespeichert</span>
    </div>);
}
