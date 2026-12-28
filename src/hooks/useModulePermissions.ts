import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSimulation } from '@/contexts/SimulationContext';
import { withFunctionAliases } from '@/utils/functionAliases';

export interface ModulePermission {
  id: string;
  role: string;
  module_key: string;
  module_label: string;
  has_access: boolean;
}

// Define all available modules with their categories
export const MODULE_DEFINITIONS = {
  navigation: [
    { key: 'bestellungen', label: 'Bestellungen', description: 'Bestellverwaltung' },
    { key: 'lieferanten', label: 'Lieferanten', description: 'Lieferantenverwaltung' },
    { key: 'formulare', label: 'Formulare', description: 'Zugang zur Formulare-Seite' },
    { key: 'freigaben', label: 'Übersicht Freigaben', description: 'Freigabenübersicht' },
    { key: 'aufgaben', label: 'Aufgaben', description: 'Aufgabenverwaltung' },
    { key: 'beschluesse', label: 'Beschlüsse', description: 'Kommandobeschlüsse' },
    { key: 'benutzer', label: 'Benutzer', description: 'Benutzerverwaltung' },
    { key: 'einstellungen', label: 'Einstellungen', description: 'Systemeinstellungen' },
    { key: 'ideen_pool', label: 'Ideen-Pool', description: 'Ideensammlung' },
  ],
  formulare: [
    { key: 'teilnahme_veranstaltung', label: 'Teilnahme Veranstaltung', description: 'Veranstaltungsteilnahme erfassen' },
    { key: 'formulargenerator', label: 'Formulargenerator', description: 'Dynamische Formulare erstellen' },
    { key: 'leihvertraege', label: 'Leihverträge', description: 'Leihverträge erstellen' },
    { key: 'ausgabenabrechnung', label: 'Ausgaben-Abrechnung', description: 'Ausgaben abrechnen' },
    // Auszahlungsanweisungen & Kommandoabstimmung haben eigene Rollen-Anforderungen (Kassier/Kommandomitglied)
  ]
};

/** Rollen, deren Menü über Standardrechte + Funktionsrechte gesteuert wird. */
export function isStandardGatedRole(role: string | null | undefined) {
  return role === 'nutzer' || role === 'mitglied';
}

export const ALL_MODULES = [...MODULE_DEFINITIONS.navigation, ...MODULE_DEFINITIONS.formulare];

export type ExtraRightArea = 'Dashboard' | 'Bestellungen' | 'Anträge' | 'Module';

/**
 * Zusatzrechte innerhalb der Module. Vergabe wie bei Modulen: Standard → Funktion → Person (Zugriffsrechte).
 * Key-Schema: extra_<id>, id entspricht der Spalte in „Zugriffsrechte“.
 */
export const EXTRA_RIGHTS: {key: string;id: string;label: string;description: string;area: ExtraRightArea;}[] = [
{ key: 'extra_online', id: 'online', label: 'Online-Benutzer sehen', description: 'Sieht, wer gerade online ist', area: 'Dashboard' },
{ key: 'extra_messages', id: 'messages', label: 'Nachrichten senden', description: 'Nachrichtenfunktion am Dashboard', area: 'Dashboard' },
{ key: 'extra_allorders', id: 'allorders', label: 'Alle Bestellungen sehen', description: 'Sieht sämtliche Bestellungen, nicht nur eigene', area: 'Bestellungen' },
{ key: 'extra_freigaben', id: 'freigaben', label: 'Alle Freigaben sehen', description: 'Freigabe-Übersicht aller Bestellungen', area: 'Bestellungen' },
{ key: 'extra_readytoorder', id: 'readytoorder', label: 'Filter „Bereit zur Bestellung“', description: 'Sieht bestellbare Aufträge', area: 'Bestellungen' },
{ key: 'extra_ordered', id: 'ordered', label: 'Filter „Bestellt“', description: 'Sieht bestellte Aufträge', area: 'Bestellungen' },
{ key: 'extra_sammel', id: 'sammel', label: 'Sammelbestellungen', description: 'Bestellungen zusammenfassen', area: 'Bestellungen' },
{ key: 'extra_antraege', id: 'antraege', label: 'Anträge einsehen', description: 'Auszahlungsanweisungen & Teilnahmen aller Personen', area: 'Anträge' },
{ key: 'extra_ideen', id: 'ideen', label: 'Ideen-Pool einsehen', description: 'Alle eingereichten Ideen sehen', area: 'Module' },
{ key: 'extra_rental', id: 'rental', label: 'Leihgeräte verwalten', description: 'Leihgeräte administrieren', area: 'Module' },
{ key: 'extra_aufgaben', id: 'aufgaben', label: 'Aufgaben administrieren', description: 'Einstellungen des Aufgaben-Moduls', area: 'Module' }];

export const ALL_RIGHTS = [...ALL_MODULES, ...EXTRA_RIGHTS];

export function useModulePermissions() {
  const [permissions, setPermissions] = useState<ModulePermission[]>([]);
  const [functionGrants, setFunctionGrants] = useState<{function_name: string;module_key: string;}[]>([]);
  const [loading, setLoading] = useState(true);
  const { effectiveProfile } = useSimulation();

  const fetchPermissions = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const [{ data, error }, { data: fData }] = await Promise.all([
    supabase.from('module_permissions').select('*').eq('role', 'nutzer').order('module_key'),
    supabase.from('function_module_permissions').select('function_name, module_key')]
    );
    if (!error && data) setPermissions(data as ModulePermission[]);
    setFunctionGrants(fData ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  /** Standardrecht (gilt für neue Anmeldungen und Mitglieder) setzen. */
  const updatePermission = async (moduleKey: string, hasAccess: boolean) => {
    if (!supabase) return { error: new Error('Supabase not initialized') };
    const label = ALL_RIGHTS.find((m) => m.key === moduleKey)?.label || moduleKey;
    const exists = permissions.some((p) => p.module_key === moduleKey);
    const { error } = exists ?
    await supabase.from('module_permissions').update({ has_access: hasAccess, updated_at: new Date().toISOString() }).eq('role', 'nutzer').eq('module_key', moduleKey) :
    await supabase.from('module_permissions').insert({ role: 'nutzer', module_key: moduleKey, module_label: label, has_access: hasAccess });
    if (!error) await fetchPermissions();
    return { error };
  };

  const standardKeys = permissions.filter((p) => p.has_access).map((p) => p.module_key);
  const modulesOfFunction = (fn: string) => functionGrants.filter((g) => g.function_name === fn).map((g) => g.module_key);

  /** Module einer Funktion komplett ersetzen. */
  const setFunctionModules = async (fn: string, keys: string[]) => {
    if (!supabase) return { error: new Error('Supabase not initialized') };
    const current = modulesOfFunction(fn);
    const toAdd = keys.filter((k) => !current.includes(k));
    const toRemove = current.filter((k) => !keys.includes(k));
    if (toRemove.length) {
      const { error } = await supabase.from('function_module_permissions').delete().eq('function_name', fn).in('module_key', toRemove);
      if (error) return { error };
    }
    if (toAdd.length) {
      const { error } = await supabase.from('function_module_permissions').insert(toAdd.map((k) => ({ function_name: fn, module_key: k })));
      if (error) return { error };
    }
    await fetchPermissions();
    return { error: null };
  };

  /** Module, die eine Person mit diesen Funktionen über Standard + Funktionen erhält. */
  const modulesFor = (functions: string[] | null | undefined) => {
    const fns = withFunctionAliases(functions);
    return Array.from(new Set([...standardKeys, ...functionGrants.filter((g) => fns.includes(g.function_name.toLowerCase())).map((g) => g.module_key)]));
  };

  /** Zugriff der aktuell (ggf. simulierten) Person: Standardrechte oder Rechte einer ihrer Funktionen. */
  const hasModuleAccess = (moduleKey: string): boolean => modulesFor(effectiveProfile?.functions).includes(moduleKey);

  /** Herkunft eines Rechts für eine Person: Standardrechte oder konkrete Funktion. */
  const rightOrigin = (key: string, functions: string[] | null | undefined): string | null => {
    if (standardKeys.includes(key)) return 'durch Standardrechte';
    const fn = (functions || []).find((f) => modulesFor([f]).includes(key));
    return fn ? `durch Funktion ${fn.replace(/_/g, ' ')}` : null;
  };

  return {
    permissions,
    loading,
    updatePermission,
    hasModuleAccess,
    standardKeys,
    modulesOfFunction,
    setFunctionModules,
    modulesFor,
    rightOrigin,
    refetch: fetchPermissions
  };
}
