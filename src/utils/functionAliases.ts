/**
 * Stellvertreter-Funktionen, die dieselben Rechte wie die Hauptfunktion haben.
 * Beispiel: Schriftführer-Stellvertreter hat alle Rechte des Schriftführers.
 */
export const FUNCTION_ALIASES: Record<string, string> = {
  schriftfuehrer_stv: 'schriftfuehrer',
  kassier_stv: 'kassier',
};

/** Funktionen klein schreiben und Rechte von Stellvertreter-Funktionen ergänzen. */
export function withFunctionAliases(functions: string[] | null | undefined): string[] {
  const lower = (functions || []).map((f) => String(f).toLowerCase());
  const extra = lower.map((f) => FUNCTION_ALIASES[f]).filter((f): f is string => !!f && !lower.includes(f));
  return extra.length ? [...lower, ...Array.from(new Set(extra))] : lower;
}
