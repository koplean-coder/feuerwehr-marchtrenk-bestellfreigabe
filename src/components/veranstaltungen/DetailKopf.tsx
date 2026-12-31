import { Link } from 'react-router';
import { ArrowLeft, MoreVertical, Users } from 'lucide-react';
import {
  EVENT_STATUS_LABEL, eventStatus, formatTermin, istBeendet, tageBis,
  type EventRow,
} from '@/components/veranstaltungen/utils';

function Ring({ prozent }: { prozent: number }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const p = Math.min(100, Math.max(0, prozent));
  return (
    <div data-ev-id="ev_8589007555" className="relative flex h-14 w-14 shrink-0 items-center justify-center" aria-label={`${p}% erledigt`}>
      <svg data-ev-id="ev_f938cc4637" viewBox="0 0 44 44" className="h-14 w-14 -rotate-90" aria-hidden="true">
        <circle data-ev-id="ev_0566fd04a2" cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
        <circle data-ev-id="ev_5f14779625" cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeWidth="4"
          strokeDasharray={c} strokeDashoffset={c - (c * p) / 100} strokeLinecap="round" />
      </svg>
      <span data-ev-id="ev_a21ec43c41" className="absolute text-xs font-semibold">{p}%</span>
    </div>
  );
}

export function DetailKopf({
  event, prozent, onWerMachtWas, onMehr, zeigeMehr,
}: {
  event: EventRow; prozent: number; onWerMachtWas: () => void; onMehr: () => void; zeigeMehr: boolean;
}) {
  const st = eventStatus(event);
  const beendet = istBeendet(event);
  const d = tageBis(event.starts_at);
  const tageText = beendet ? 'vorbei' : d === 0 ? 'Heute' : d > 0 ? `noch ${d} ${d === 1 ? 'Tag' : 'Tage'}` : 'vorbei';

  return (
    <div data-ev-id="ev_769c28aeb8" className="rounded-xl bg-primary px-3 py-3 text-primary-foreground sm:px-4">
      <div data-ev-id="ev_88718165cd" className="flex items-start gap-2">
        <Link data-ev-id="ev_cccf4c43f6" to="/veranstaltungen" aria-label="Zurück zur Übersicht"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-white/15">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div data-ev-id="ev_6866c388d9" className="min-w-0 flex-1">
          <h1 data-ev-id="ev_19833e4bb9" className="text-lg font-semibold text-balance sm:text-xl">{event.name}</h1>
          <div data-ev-id="ev_bde8cdcf39" className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span data-ev-id="ev_7fd6b96565" className="rounded-full bg-white/20 px-2 py-0.5 font-medium">{EVENT_STATUS_LABEL[st]}</span>
            <span data-ev-id="ev_f229bb3e4a">{formatTermin(event.starts_at)}</span>
            {event.location ? <span data-ev-id="ev_f967d16fdc">· {event.location}</span> : null}
            <span data-ev-id="ev_57f03d3be2" className="font-semibold">{tageText}</span>
          </div>
        </div>
        <div data-ev-id="ev_1c46d5c297" className="flex shrink-0 items-center gap-2">
          <Ring prozent={prozent} />
          <div data-ev-id="ev_b2f4288099" className="hidden items-center gap-2 sm:flex">
            <button data-ev-id="ev_4baa0aa6f6" type="button" onClick={onWerMachtWas}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-sm font-medium hover:bg-white/25">
              <Users className="h-4 w-4" /> Wer macht was?
            </button>
            {zeigeMehr ? (
<button data-ev-id="ev_9fc6d3514c" type="button" onClick={onMehr} aria-label="Mehr"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-sm font-medium hover:bg-white/25">
              <MoreVertical className="h-4 w-4" /> Mehr
            </button>

            ) : null}
          </div>
        </div>
      </div>
      <div data-ev-id="ev_8ff7bddd39" className="mt-2 flex flex-wrap gap-2 pl-1 sm:hidden">
        <button data-ev-id="ev_7276659b0a" type="button" onClick={onWerMachtWas}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-sm font-medium hover:bg-white/25">
          <Users className="h-4 w-4" /> Wer macht was?
        </button>
        {zeigeMehr ? (
<button data-ev-id="ev_560e71de0c" type="button" onClick={onMehr} aria-label="Mehr"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-sm font-medium hover:bg-white/25">
          <MoreVertical className="h-4 w-4" /> Mehr
        </button>

        ) : null}
      </div>
    </div>
  );
}
