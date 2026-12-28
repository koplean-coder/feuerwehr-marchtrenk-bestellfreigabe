export const PLAN_TAG_MIME = 'application/x-plan-tag';


/** Fügt einen Tag als neue Zeile in ein Übungsthema ein */
export function insertTagIntoTopic(topic: string, label: string): string {
  const lines = topic.split('\n');
  const last = lines[lines.length - 1] ?? '';
  if (topic.trim() === '') return `[${label}] `;
  if (last.trim() === '') {
    lines[lines.length - 1] = `[${label}] `;
    return lines.join('\n');
  }
  return `${topic}\n[${label}] `;
}

