import { useEffect, useState } from 'react';
import { Banknote, Check, CircleSlash, Loader2, Undo2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { EventParticipation } from '@/hooks/useEventParticipations';
import type { PaymentOrder } from '@/hooks/usePaymentOrders';
import { approvedAmountOf } from '@/utils/linkedPaymentOrder';

interface ParticipationProgressProps {
  entry: EventParticipation;
  linkedOrder: PaymentOrder | undefined;
  getName: (id: string | null) => string;
  canCreate: boolean;
  creating: boolean;
  onCreate: () => void;
  onSetSettled?: (settled: boolean) => void;
}

type StepState = 'done' | 'active' | 'pending' | 'skipped';

const fmtDate = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString('de-AT') : '');
const fmtEur = (n: number) => n.toLocaleString('de-AT', { style: 'currency', currency: 'EUR' });

const ORDER_LABEL: Record<PaymentOrder['status'], string> = {
  draft: 'Entwurf',
  submitted: 'eingereicht',
  approved: 'genehmigt – beim Kassier',
  paid: 'ausbezahlt',
  rejected: 'abgelehnt',
};

/** Fortschritt einer Teilnahme: Antrag → Genehmigt → Auszahlung → Abrechnung */
export function ParticipationProgress({ entry, linkedOrder, getName, canCreate, creating, onCreate, onSetSettled }: ParticipationProgressProps) {
  const [report, setReport] = useState<{ reference_number: string; created_at: string } | null>(null);
  const orderId = linkedOrder?.id;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!supabase || !orderId) { setReport(null); return; }
      const [{ data: direct }, { data: links }] = await Promise.all([
        supabase.from('expense_reports').select('reference_number, created_at').eq('payment_order_id', orderId).limit(1),
        supabase.from('expense_report_payment_orders').select('expense_report_id').eq('payment_order_id', orderId).limit(1),
      ]);
      let found = direct?.[0] ?? null;
      if (!found && links?.[0]) {
        const { data } = await supabase.from('expense_reports').select('reference_number, created_at').eq('id', links[0].expense_report_id).maybeSingle();
        found = data ?? null;
      }
      if (!cancelled) setReport(found);
    })();
    return () => { cancelled = true; };
  }, [orderId]);

  const amount = approvedAmountOf(entry);
  const isApproved = entry.status === 'approved';
  const hasCosts = amount > 0;
  const settled = !!entry.payment_settled_externally && !linkedOrder;

  const steps: { label: string; state: StepState; lines: string[] }[] = [
    {
      label: 'Antrag',
      state: entry.submitted_at || isApproved ? 'done' : 'active',
      lines: [fmtDate(entry.submitted_at || entry.created_at), `von ${getName(entry.created_by)}`],
    },
    {
      label: entry.status === 'rejected' ? 'Abgelehnt' : 'Genehmigt',
      state: isApproved ? 'done' : entry.status === 'submitted' ? 'active' : 'pending',
      lines: isApproved ? [fmtDate(entry.approved_at), `durch ${getName(entry.approved_by)}`] : [entry.status === 'submitted' ? 'wartet auf Freigabe' : ''],
    },
    {
      label: 'Auszahlung',
      state: settled ? 'done' : !hasCosts ? 'skipped' : linkedOrder?.status === 'paid' ? 'done' : linkedOrder ? 'active' : isApproved ? 'active' : 'pending',
      lines: settled
        ? ['außerhalb erledigt', fmtDate(entry.payment_settled_at), entry.payment_settled_by ? `durch ${getName(entry.payment_settled_by)}` : '']
        : !hasCosts
        ? ['kein Betrag']
        : linkedOrder
          ? [linkedOrder.reference_number, ORDER_LABEL[linkedOrder.status]]
          : [fmtEur(amount), isApproved ? 'noch nicht angelegt' : ''],
    },
    {
      label: 'Abrechnung',
      state: settled || !hasCosts || linkedOrder?.no_expense_report_required ? 'skipped' : report ? 'done' : linkedOrder?.status === 'paid' ? 'active' : 'pending',
      lines: settled || !hasCosts || linkedOrder?.no_expense_report_required
        ? ['nicht erforderlich']
        : report
          ? [report.reference_number, fmtDate(report.created_at)]
          : ['offen'],
    },
  ];

  const dot = (s: StepState) =>
    s === 'done'
      ? 'bg-primary border-primary text-primary-foreground'
      : s === 'active'
        ? 'bg-background border-amber-500'
        : 'bg-background border-border';

  return (
    <div data-ev-id="ev_d0a59b85f9" className="rounded-lg border border-border p-4">
      <p data-ev-id="ev_cfd64e9d9f" className="mb-4 text-sm font-semibold">Fortschritt</p>
      <ol data-ev-id="ev_bbc62ac24b" className="grid grid-cols-4 gap-1">
        {steps.map((s, i) => (
          <li data-ev-id="ev_a2a73b1aea" key={s.label} className="relative flex flex-col items-center text-center">
            {i > 0 && (
              <span data-ev-id="ev_27412ecf9e"
                className={`absolute right-1/2 top-3 h-0.5 w-full -translate-y-1/2 ${steps[i - 1].state === 'done' && s.state !== 'pending' ? 'bg-primary' : 'bg-border'}`}
              />
            )}
            <span data-ev-id="ev_67fbf4a47b" className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 ${dot(s.state)}`}>
              {s.state === 'done' && <Check className="h-3.5 w-3.5" />}
              {s.state === 'active' && <span data-ev-id="ev_5b3b22918f" className="h-2.5 w-2.5 rounded-full bg-amber-500" />}
            </span>
            <span data-ev-id="ev_30b773e147" className={`mt-2 text-xs font-semibold ${s.state === 'skipped' ? 'text-muted-foreground' : ''}`}>{s.label}</span>
            {s.lines.filter(Boolean).map((l) => (
              <span data-ev-id="ev_46402f9f6b" key={l} className="text-[11px] leading-tight text-muted-foreground">{l}</span>
            ))}
          </li>
        ))}
      </ol>

      {isApproved && hasCosts && !linkedOrder && !settled && (
        <div data-ev-id="ev_415bf708c5" className="mt-4 flex flex-col gap-3 rounded-lg bg-muted/60 p-3 sm:flex-row sm:items-center">
          <p data-ev-id="ev_3e1c9b8c55" className="flex-1 text-xs text-muted-foreground text-pretty">
            Die Kosten sind mit dieser Teilnahme bereits genehmigt. Betrag, Empfänger und Zweck werden übernommen und die Auszahlung geht direkt an den Kassier.
          </p>
          {canCreate && (
            <button data-ev-id="ev_573fc98171"
              type="button"
              onClick={onCreate}
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Banknote className="h-4 w-4" />}
              Auszahlung anlegen
            </button>
          )}
          {canCreate && onSetSettled && (
            <button data-ev-id="ev_811dc6e6d1"
              type="button"
              onClick={() => onSetSettled(true)}
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
            >
              <CircleSlash className="h-4 w-4" />
              Bereits erledigt
            </button>
          )}
        </div>
      )}

      {isApproved && settled && (
        <div data-ev-id="ev_42b223fb6e" className="mt-4 flex flex-col gap-3 rounded-lg bg-muted/60 p-3 sm:flex-row sm:items-center">
          <p data-ev-id="ev_0d03ae34cb" className="flex-1 text-xs text-muted-foreground text-pretty">
            {entry.payment_settled_note || 'Bereits außerhalb des Portals erledigt'} – es wird keine Auszahlung angelegt.
          </p>
          {canCreate && onSetSettled && (
            <button data-ev-id="ev_19aab52e83"
              type="button"
              onClick={() => onSetSettled(false)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium hover:bg-muted"
            >
              <Undo2 className="h-4 w-4" />
              Rückgängig
            </button>
          )}
        </div>
      )}
    </div>
  );
}
