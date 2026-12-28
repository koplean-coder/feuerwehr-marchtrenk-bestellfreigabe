/**
 * Beschluss-Texte: Formel ("Das Kommando möge beschließen,") und Inhalt sauber trennen,
 * damit die Formel nie doppelt erscheint.
 */
export const DEFAULT_DECISION_FORMULA = 'Das Kommando möge beschließen,';

// Erkennt eine Beschlussformel am Textanfang, z. B. "Das Kommando möge dem Antrag zustimmen,"
const FORMULA_RE = /^\s*das\s+kommando\s+(?:m(?:ö|oe)ge|nimmt|lehnt)\b[^,:\n]{0,60}?(?:beschlie(?:ß|ss)en|genehmigen|zustimmen|kenntnis|ab)\b\s*[,:]?\s*/i;

const norm = (s: string) => s.toLowerCase().replace(/[\s,.:;]+/g, ' ').trim();

/** Formel immer mit Großbuchstaben beginnen und mit Komma enden lassen. */
export function cleanFormula(formula: string): string {
  const f = formula.trim().replace(/[\s,.:;]+$/, '');
  if (!f) return '';
  return `${f.charAt(0).toUpperCase()}${f.slice(1)},`;
}

/** Löst alle führenden Formeln aus einem Text. Die letzte gefundene Formel gilt. */
export function splitDecisionText(text: string, templates: string[] = []): { formula: string | null; body: string } {
  let rest = text ?? '';
  let formula: string | null = null;
  for (let guard = 0; guard < 5; guard++) {
    const tpl = templates.find((t) => t.trim() && norm(rest).startsWith(norm(t)) && norm(t).length > 0);
    if (tpl) {
      // Template-Länge im Originaltext abschneiden (inkl. Satzzeichen)
      const words = norm(tpl).split(' ').length;
      const m = rest.match(new RegExp(`^\\s*(?:\\S+[\\s,.:;]*){${words}}`));
      if (m) { formula = cleanFormula(tpl); rest = rest.slice(m[0].length); continue; }
    }
    const m = rest.match(FORMULA_RE);
    if (!m) break;
    formula = cleanFormula(m[0]);
    rest = rest.slice(m[0].length);
  }
  return { formula, body: rest.trim() };
}

/** Speichertext: genau eine Formel + Inhalt. Eine im Inhalt getippte Formel hat Vorrang vor der Auswahl. */
export function composeDecisionText(selectedFormula: string | null | undefined, body: string, templates: string[] = []): string {
  const parsed = splitDecisionText(body, templates);
  const formula = parsed.formula || (selectedFormula ? cleanFormula(selectedFormula) : '') || DEFAULT_DECISION_FORMULA;
  return parsed.body ? `${formula} ${parsed.body}` : formula;
}

/** Für die Anzeige: alte Einträge ohne Formel bekommen die Standardformel. */
export function decisionDisplayParts(text: string): { formula: string; body: string } {
  const { formula, body } = splitDecisionText(text);
  return { formula: formula || DEFAULT_DECISION_FORMULA, body };
}

/** Doppelte Vorlagen (gleicher Text, andere Satzzeichen/Schreibweise) entfernen. */
export function dedupeTemplates(templates: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of templates) {
    const k = norm(t);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(t.trim());
  }
  return out;
}

export function isDuplicateTemplate(templates: string[], candidate: string, ignoreIndex?: number): boolean {
  const k = norm(candidate);
  return templates.some((t, i) => i !== ignoreIndex && norm(t) === k);
}

/** Kurzen Titel aus einem Beschlusstext vorschlagen (Formel und „dass“ entfernen, erster Satz, max. 80 Zeichen). */
export function suggestTitel(text: string, templates: string[] = []): string {
  let body = splitDecisionText(text || '', templates).body;
  body = body.replace(/^\s*[A-Z]{2,}-\d{4}-\d+\s*(?:Pkt\.?|Punkt)\s*\d+\s*:\s*/, '');
  body = body.replace(/^\s*(?:dass|daß)\s+/i, '').trim();
  const first = body.split(/(?<=[.!?])\s|\n/)[0]?.trim() || body;
  let t = first.replace(/[\s.,;:]+$/, '');
  if (t.length > 80) t = `${t.slice(0, 77).replace(/\s+\S*$/, '')}…`;
  return t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}` : '';
}
