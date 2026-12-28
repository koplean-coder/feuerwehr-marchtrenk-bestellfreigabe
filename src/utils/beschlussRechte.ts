import { withFunctionAliases } from '@/utils/functionAliases';

/** Profil-Ausschnitt, der für die Rechteprüfung reicht (echtes oder simuliertes Profil). */
export interface RechteProfil {
  role?: string | null;
  functions?: string[] | null;
}

export const KDT_STV_FUNKTIONEN = ['kdt_stellvertreter', 'kommandant_stv', 'kommandant_stellvertreter', 'kommandant_od_kommandant_stv'];

/** Rolle + Funktionen (inkl. Stellvertreter-Aliase) als kleingeschriebene Schlüssel. */
export function rechteSchluessel(p: RechteProfil | null | undefined): string[] {
  if (!p) return [];
  const keys = withFunctionAliases(p.functions);
  if (p.role) keys.push(String(p.role).toLowerCase());
  return keys;
}

export function istKdtOderAdmin(p: RechteProfil | null | undefined): boolean {
  const k = rechteSchluessel(p);
  return k.includes('admin') || k.includes('kommandant') || KDT_STV_FUNKTIONEN.some((f) => k.includes(f));
}

/** Darf Register-Einträge bearbeiten, freigeben, nachtragen (entspricht DB-Helfer ist_beschluss_verwalter). */
export function istBeschlussVerwalter(p: RechteProfil | null | undefined): boolean {
  return istKdtOderAdmin(p) || rechteSchluessel(p).includes('schriftfuehrer');
}

/** Sieht Kommando-interne Einträge und Stimmen (entspricht DB-Helfer ist_beschluss_kommando). */
export function istBeschlussKommando(p: RechteProfil | null | undefined): boolean {
  const k = rechteSchluessel(p);
  return istBeschlussVerwalter(p) || ['kassier', 'bereichsleiter', 'kommandomitglied', 'erweitertes_kommando'].some((x) => k.includes(x));
}

/** Darf das Beschluss-Register öffnen – Rolle ODER Funktion ist in den Einstellungen freigeschaltet. */
export function darfRegisterSehen(p: RechteProfil | null | undefined, viewRoles: string[]): boolean {
  if (!p) return false;
  if (istKdtOderAdmin(p)) return true;
  const erlaubt = viewRoles.map((r) => r.toLowerCase());
  return rechteSchluessel(p).some((k) => erlaubt.includes(k));
}

/** Sichtbare Statistik-Cards: Vereinigung aus Rolle und allen Funktionen. */
export function registerCardsFuer(p: RechteProfil | null | undefined, cardsByRole: Record<string, string[]>): string[] {
  const set = new Set<string>();
  for (const k of rechteSchluessel(p)) (cardsByRole[k] || []).forEach((c) => set.add(c));
  if (istKdtOderAdmin(p)) (cardsByRole.admin || cardsByRole.kommandant || []).forEach((c) => set.add(c));
  return Array.from(set);
}
