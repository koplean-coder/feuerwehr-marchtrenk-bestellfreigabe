/** Welche Rechte eine Funktion bzw. Rolle im Portal automatisch mitbringt (Anzeige-Hinweis). */
export const FUNCTION_RIGHTS: Record<string, string[]> = {
  kassier: ['Übersicht Freigaben', 'Alle Bestellungen sehen', 'Auszahlungen bearbeiten', 'Beträge bestätigen'],
  kassier_stv: ['Übersicht Freigaben', 'Alle Bestellungen sehen', 'Auszahlungen bearbeiten', 'Beträge bestätigen'],
  kdt_stellvertreter: ['Anträge & Teilnahmen genehmigen', 'Übersicht Freigaben'],
  schriftfuehrer: ['Sitzungen & Protokolle führen'],
  schriftfuehrer_stv: ['Sitzungen & Protokolle führen'],
  kommandomitglied: ['Antragsformulare einsehen', 'Kommandoabstimmungen'],
  lieferanten_erfassen: ['Lieferanten anlegen']
};

export const ROLE_RIGHTS: Record<string, string[]> = {
  admin: ['Vollzugriff auf alle Bereiche und Einstellungen'],
  kommandant: ['Vollzugriff auf alle Bereiche und Einstellungen', 'Anträge & Teilnahmen genehmigen'],
  bereichsleiter: ['Alle Module im Menü', 'Bestellungen des Bereichs freigeben'],
  mitglied: ['Standardrechte + Module der eigenen Funktionen'],
  nutzer: ['Standardrechte + Module der eigenen Funktionen']
};

export function rightsForFunctions(functions: string[] | null | undefined): {fn: string;rights: string[];}[] {
  return (functions || []).
  map((f) => ({ fn: f, rights: FUNCTION_RIGHTS[f.toLowerCase()] || [] })).
  filter((x) => x.rights.length > 0);
}

export function initials(name: string | null | undefined) {
  return (name || '?').split(/\s+/).filter(Boolean).map((s) => s[0]).slice(0, 2).join('').toUpperCase();
}
