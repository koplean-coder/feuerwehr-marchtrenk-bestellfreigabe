import { useMemo } from 'react';
import { Link2, Sparkles } from 'lucide-react';
import type { BeschlussRegister } from '@/hooks/useBeschlussRegister';
import { detectBeziehung, findAehnlicheBeschluesse } from '@/utils/beschlussMatching';

export interface VerknuepfungAuswahl {
  id: string;
  typ: 'ersetzt' | 'aendert';
}

interface Props {
  text: string;
  kandidaten: BeschlussRegister[];
  excludeId?: string;
  value: VerknuepfungAuswahl | null;
  onChange: (v: VerknuepfungAuswahl | null) => void;
  compact?: boolean;
}

/** Zeigt ähnliche gültige Beschlüsse und lässt wählen, ob der neue sie ersetzt oder ändert. Entscheidung bleibt beim Menschen. */
export function AehnlicheBeschluesse({ text, kandidaten, excludeId, value, onChange, compact }: Props) {
  const treffer = useMemo(
    () => findAehnlicheBeschluesse(text, kandidaten, { excludeId, limit: compact ? 3 : 5 }),
    [text, kandidaten, excludeId, compact],
  );
  const erkannterTyp = detectBeziehung(text);

  if (treffer.length === 0) return null;

  return (
    <div data-ev-id="ev_38de7c1669" className="rounded-lg border border-amber-200 bg-amber-50 p-3">
      <p data-ev-id="ev_2c3f8b7701" className="mb-2 flex items-center gap-1.5 text-sm font-medium text-amber-800">
        <Sparkles className="h-4 w-4" />
        Ähnliche gültige Beschlüsse gefunden
        {erkannterTyp && (
          <span data-ev-id="ev_5f4b7cd928" className="ml-1 rounded bg-amber-200 px-1.5 py-0.5 text-xs">
            Text deutet auf „{erkannterTyp === 'ersetzt' ? 'ersetzt' : 'ändert'}“ hin
          </span>
        )}
      </p>
      <ul data-ev-id="ev_3265b8769e" className="flex flex-col gap-2">
        {treffer.map(({ beschluss: k, score }) => {
          const selected = value?.id === k.id;
          return (
            <li data-ev-id="ev_464462ce7e" key={k.id} className={`rounded-md border bg-white p-2 ${selected ? 'border-amber-500' : 'border-amber-100'}`}>
              <div data-ev-id="ev_86b7680cbb" className="flex items-start justify-between gap-2">
                <div data-ev-id="ev_a67b2b30b7" className="min-w-0">
                  <p data-ev-id="ev_818adde671" className="text-sm font-medium text-foreground">
                    <span data-ev-id="ev_ab81376c32" className="font-mono text-xs text-muted-foreground">{k.beschluss_nummer}</span> {k.titel}
                  </p>
                  <p data-ev-id="ev_0944d85915" className="text-xs text-muted-foreground">Übereinstimmung {Math.round(score * 100)} %</p>
                </div>
                <div data-ev-id="ev_bb6b59958c" className="flex shrink-0 gap-1">
                  {(['ersetzt', 'aendert'] as const).map((typ) => {
                    const active = selected && value?.typ === typ;
                    return (
                      <button data-ev-id="ev_fae3a45e7e"
                        key={typ}
                        type="button"
                        onClick={() => onChange(active ? null : { id: k.id, typ })}
                        className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                          active ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                        }`}
                      >
                        {typ === 'ersetzt' ? 'ersetzt' : 'ändert'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {value ? (
        <p data-ev-id="ev_e107b4464c" className="mt-2 flex items-center gap-1 text-xs text-amber-800">
          <Link2 className="h-3.5 w-3.5" />
          {value.typ === 'ersetzt' ? 'Der alte Beschluss wird als „aufgehoben“ markiert.' : 'Der alte Beschluss bleibt gültig, mit Hinweis „geändert durch“.'}
        </p>
      ) : (
        <p data-ev-id="ev_431149d7a0" className="mt-2 text-xs text-amber-700">Keine Auswahl = kein Bezug.</p>
      )}
    </div>
  );
}
