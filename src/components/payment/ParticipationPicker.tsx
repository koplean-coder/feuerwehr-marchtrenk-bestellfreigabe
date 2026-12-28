import { useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Link2, Search, Unlink } from 'lucide-react';
import type { EventParticipation } from '@/hooks/useEventParticipations';
import { approvedAmountOf } from '@/utils/linkedPaymentOrder';

interface ParticipationPickerProps {
  participations: EventParticipation[];
  getName: (id: string | null) => string;
  selected: EventParticipation | null;
  onSelect: (p: EventParticipation) => void;
  onClear: () => void;
}

const fmt = (n: number) => n.toLocaleString('de-AT', { style: 'currency', currency: 'EUR' });

/** „Aus genehmigter Teilnahme übernehmen" – füllt das Auszahlungsformular vor. */
export function ParticipationPicker({ participations, getName, selected, onSelect, onClear }: ParticipationPickerProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return participations;
    return participations.filter((p) =>
      [p.reference_number, p.event_name, getName(p.created_by), p.organizer || ''].some((v) => v.toLowerCase().includes(q))
    );
  }, [participations, query, getName]);

  if (selected) {
    return (
      <div data-ev-id="ev_0ab0ffb4ec" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
        <div data-ev-id="ev_fe1be860b2" className="flex items-start gap-3">
          <Link2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
          <div data-ev-id="ev_fce3e31d9d" className="min-w-0 flex-1">
            <p data-ev-id="ev_c6a97286c7" className="text-sm font-semibold text-emerald-900">
              Verknüpft mit {selected.reference_number} · {selected.event_name}
            </p>
            <p data-ev-id="ev_fbec0d7989" className="mt-0.5 text-xs text-emerald-800 text-pretty">
              Genehmigt von {getName(selected.approved_by)} – Betrag, Empfänger, Zweck und Zahlungsart wurden übernommen.
              Die Auszahlung wird direkt als <strong data-ev-id="ev_887da6c1be">genehmigt</strong> an den Kassier übergeben (max. {fmt(approvedAmountOf(selected))}).
            </p>
          </div>
          <button data-ev-id="ev_fcfee7eea7"
            type="button"
            onClick={onClear}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
          >
            <Unlink className="h-3.5 w-3.5" />
            Lösen
          </button>
        </div>
      </div>
    );
  }

  return (
    <div data-ev-id="ev_7f3f36ded8" className="rounded-lg border border-primary/20 bg-primary/5 p-4">
      <div data-ev-id="ev_48641ccce4" className="flex items-start gap-3">
        <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div data-ev-id="ev_4a5c68589a" className="min-w-0 flex-1">
          <p data-ev-id="ev_c5bb2ecb15" className="text-sm font-semibold">Aus genehmigter Teilnahme übernehmen</p>
          <p data-ev-id="ev_43ad44266c" className="text-xs text-muted-foreground text-pretty">
            Optional: Wählen Sie eine genehmigte Veranstaltungsteilnahme mit Betrag – die Daten werden automatisch eingetragen.
          </p>
        </div>
      </div>

      {participations.length === 0 ? (
        <p data-ev-id="ev_ea06b55d5c" className="mt-3 text-xs text-muted-foreground">Keine genehmigten Teilnahmen ohne Auszahlung vorhanden.</p>
      ) : (
        <div data-ev-id="ev_5dd27cb8bc" className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input data-ev-id="ev_b1911d3970"
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            placeholder={`Teilnahme suchen … (${participations.length} offen)`}
            className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm"
          />
          {open && (
            <ul data-ev-id="ev_75203df486" className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-border bg-card shadow-lg">
              {filtered.length === 0 && <li data-ev-id="ev_a149cc0bc9" className="px-3 py-2 text-sm text-muted-foreground">Keine Treffer</li>}
              {filtered.map((p) => (
                <li data-ev-id="ev_ce00f01575" key={p.id}>
                  <button data-ev-id="ev_42e190d263"
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { onSelect(p); setQuery(''); setOpen(false); }}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-muted"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <div data-ev-id="ev_7b15ab0397" className="min-w-0 flex-1">
                      <p data-ev-id="ev_17682c8095" className="truncate text-sm font-medium">{p.reference_number} · {p.event_name}</p>
                      <p data-ev-id="ev_0e22283666" className="truncate text-xs text-muted-foreground">
                        {getName(p.created_by)}
                        {p.payment_method === 'direct_to_organizer' && p.organizer ? ` · an Veranstalter: ${p.organizer}` : ''}
                      </p>
                    </div>
                    <span data-ev-id="ev_71bb6b6202" className="shrink-0 text-sm font-semibold tabular-nums">{fmt(approvedAmountOf(p))}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function TakenChip() {
  return (
    <span data-ev-id="ev_fd4bafe3ae" className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800">übernommen</span>
  );
}
