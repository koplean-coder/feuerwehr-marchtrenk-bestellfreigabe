import { supabase } from '@/integrations/supabase/client';

/**
 * Auszahlungsanweisungen, die aus einer genehmigten Veranstaltungsteilnahme entstehen.
 * Die Kosten sind mit der Teilnahme bereits genehmigt -> die Auszahlung wird direkt
 * als „genehmigt" angelegt und geht ohne zweite Genehmigung an den Kassier.
 * Pro Teilnahme gibt es genau eine aktive Auszahlung (DB-Index schützt vor Doppelauszahlung).
 */

export interface ParticipationForPayment {
  id: string;
  reference_number: string;
  event_name: string;
  organizer: string | null;
  organizer_iban: string | null;
  payment_method: 'cash' | 'transfer' | 'direct_to_organizer' | null;
  estimated_costs: number;
  confirmed_amount: number | null;
  created_by: string;
  approved_by?: string | null;
  approved_at?: string | null;
}

export interface PaymentPrefill {
  amount: number;
  recipient_name: string;
  recipient_iban: string | null;
  purpose: string;
  payment_method: 'cash' | 'transfer' | 'direct_to_organizer';
  is_direct_to_organizer: boolean;
  linked_event_participation_id: string;
}

export interface LinkedPaymentOverrides {
  amount?: number;
  recipient_name?: string;
  recipient_iban?: string | null;
  purpose?: string;
  payment_method?: 'cash' | 'transfer' | 'direct_to_organizer';
  notes?: string | null;
  is_advance?: boolean;
  no_expense_report_required?: boolean;
}

export interface LinkedPaymentOrderResult {
  id: string;
  reference_number: string;
  status: string;
  existed: boolean;
}

/** Genehmigter Betrag einer Teilnahme (vom Kassier bestätigt, sonst geschätzt). */
export function approvedAmountOf(p: Pick<ParticipationForPayment, 'estimated_costs' | 'confirmed_amount'>): number {
  return Number(p.confirmed_amount ?? p.estimated_costs ?? 0);
}

/** Vorschlagswerte für eine Auszahlung aus einer Teilnahme. */
export function buildPaymentPrefill(p: ParticipationForPayment, creatorName: string): PaymentPrefill {
  const direct = p.payment_method === 'direct_to_organizer';
  return {
    amount: approvedAmountOf(p),
    recipient_name: direct && p.organizer ? p.organizer : creatorName || 'Antragsteller',
    recipient_iban: direct ? p.organizer_iban || null : null,
    purpose: `${p.event_name} (${p.reference_number})`,
    payment_method: p.payment_method || 'transfer',
    is_direct_to_organizer: direct,
    linked_event_participation_id: p.id,
  };
}

async function nextReferenceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const { data } = await supabase!
    .from('payment_orders')
    .select('reference_number')
    .like('reference_number', `AZ-${year}-%`);
  let max = 0;
  for (const o of data ?? []) {
    const m = o.reference_number.match(/AZ-\d{4}-(\d+)/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `AZ-${year}-${(max + 1).toString().padStart(4, '0')}`;
}

/** Aktive (nicht abgelehnte) Auszahlung zu einer Teilnahme, falls vorhanden. */
export async function findActiveLinkedPaymentOrder(participationId: string) {
  if (!supabase) return null;
  const { data } = await supabase
    .from('payment_orders')
    .select('id, reference_number, status')
    .eq('linked_event_participation_id', participationId)
    .eq('is_verpflegung', false)
    .neq('status', 'rejected')
    .order('created_at', { ascending: false })
    .limit(1);
  return data?.[0] ?? null;
}

function notifyKassierInBackground(order: { id: string; reference_number: string }, amount: number, recipientName: string, p: ParticipationForPayment) {
  void (async () => {
    try {
      if (!supabase) return;
      const purpose = `${p.event_name} (${p.reference_number})`;
      const [{ data: kassierSetting }, { data: kassierProfiles }] = await Promise.all([
        supabase.from('settings').select('value').eq('key', 'kassier_email').maybeSingle(),
        supabase.from('profiles').select('id, full_name, email').contains('functions', ['kassier']).eq('is_active', true),
      ]);
      const kassier = kassierProfiles?.[0];
      const kassierEmail = (kassierSetting?.value as string | undefined) || kassier?.email;
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${anonKey}`, apikey: anonKey };

      if (kassierEmail) {
        await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-notification`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            type: 'payment_order_created_for_kassier',
            recipientEmail: kassierEmail,
            recipientName: kassier?.full_name || 'Kassier',
            recipientId: kassier?.id,
            referenceNumber: order.reference_number,
            amount,
            purpose,
            creatorName: recipientName,
            eventParticipationRef: p.reference_number,
          }),
        });
      }
      if (kassier?.id) {
        await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-push`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            userIds: [kassier.id],
            payload: {
              title: 'Auszahlung genehmigt – bitte auszahlen',
              body: `${order.reference_number}: ${amount.toFixed(2)} € an ${recipientName}`,
              icon: '/icon-192.png',
              tag: `payment-order-${order.id}`,
            },
          }),
        });
        await supabase.from('notifications').insert({
          user_id: kassier.id,
          type: 'payment_order',
          title: 'Auszahlung genehmigt – bitte auszahlen',
          message: `${order.reference_number}: ${amount.toFixed(2)} € an ${recipientName} – ${p.event_name} (genehmigt mit ${p.reference_number})`,
          data: { referenceNumber: order.reference_number, paymentOrderId: order.id },
        });
      }
    } catch (err) {
      console.error('[LinkedPaymentOrder] Kassier-Benachrichtigung fehlgeschlagen:', err);
    }
  })();
}

/**
 * Legt die genehmigte Auszahlung zu einer genehmigten Teilnahme an.
 * Gibt es bereits eine aktive Auszahlung, wird keine zweite erstellt
 * (ein alter Entwurf wird auf „genehmigt" gesetzt).
 */
export async function createLinkedPaymentOrder(
  p: ParticipationForPayment,
  opts: { userId: string; approverId?: string | null; approvedAt?: string | null; note?: string; overrides?: LinkedPaymentOverrides }
): Promise<LinkedPaymentOrderResult> {
  if (!supabase) throw new Error('Datenbank nicht verfügbar');
  const approvedAmount = approvedAmountOf(p);
  if (approvedAmount <= 0) throw new Error('Diese Teilnahme hat keinen Betrag hinterlegt.');

  const approverId = opts.approverId ?? p.approved_by ?? opts.userId;
  const approvedAt = opts.approvedAt ?? p.approved_at ?? new Date().toISOString();

  const existing = await findActiveLinkedPaymentOrder(p.id);
  if (existing) {
    if (existing.status === 'draft' || existing.status === 'submitted') {
      const { error } = await supabase
        .from('payment_orders')
        .update({ status: 'approved', approved_by: approverId, approved_at: approvedAt, submitted_at: approvedAt })
        .eq('id', existing.id);
      if (error) throw error;
      return { ...existing, status: 'approved', existed: true };
    }
    return { ...existing, existed: true };
  }

  const { data: creator } = await supabase.from('profiles').select('full_name').eq('id', p.created_by).maybeSingle();
  const prefill = buildPaymentPrefill(p, creator?.full_name || 'Antragsteller');
  const o = opts.overrides ?? {};
  const amount = Math.min(o.amount ?? prefill.amount, approvedAmount);
  const paymentMethod = o.payment_method ?? prefill.payment_method;
  const recipientName = o.recipient_name ?? prefill.recipient_name;

  for (let attempt = 0; attempt < 3; attempt++) {
    const reference_number = await nextReferenceNumber();
    const { data, error } = await supabase
      .from('payment_orders')
      .insert({
        reference_number,
        amount,
        recipient_name: recipientName,
        recipient_iban: o.recipient_iban !== undefined ? o.recipient_iban : prefill.recipient_iban,
        purpose: o.purpose ?? prefill.purpose,
        payment_method: paymentMethod,
        is_direct_to_organizer: paymentMethod === 'direct_to_organizer',
        status: 'approved',
        created_by: opts.userId,
        submitted_at: approvedAt,
        approved_by: approverId,
        approved_at: approvedAt,
        notes: [opts.note ?? `Genehmigt mit Veranstaltungsteilnahme ${p.reference_number}`, o.notes].filter(Boolean).join('\n'),
        linked_event_participation_id: p.id,
        is_advance: o.is_advance ?? false,
        no_expense_report_required: o.no_expense_report_required ?? false,
        email_status: 'none',
      })
      .select('id, reference_number, status')
      .single();

    if (!error && data) {
      notifyKassierInBackground(data, amount, recipientName, p);
      return { ...data, existed: false };
    }
    if (error?.code === '23505') {
      // Parallel angelegt? Dann die bestehende verwenden statt doppelt auszuzahlen.
      const again = await findActiveLinkedPaymentOrder(p.id);
      if (again) return { ...again, existed: true };
      await new Promise((r) => setTimeout(r, 100 * (attempt + 1)));
      continue;
    }
    throw error ?? new Error('Auszahlung konnte nicht angelegt werden');
  }
  throw new Error('Auszahlung konnte nicht angelegt werden (Referenznummer belegt).');
}


/**
 * Legt den bearbeitbaren Entwurf für das genehmigte Verpflegungsgeld an.
 * Der Entwurf gehört dem Einreicher der Veranstaltungsteilnahme (nur er darf ihn bearbeiten).
 */
export async function createVerpflegungDraftOrder(
  p: { id: string; reference_number: string; event_name: string; created_by: string; verpflegung_amount: number | null },
  opts: { approverId: string }
): Promise<{ id: string; reference_number: string; existed: boolean }> {
  if (!supabase) throw new Error('Datenbank nicht verfügbar');
  const amount = Number(p.verpflegung_amount) || 0;
  if (amount <= 0) throw new Error('Kein Verpflegungsbetrag hinterlegt.');

  const { data: existing } = await supabase
    .from('payment_orders')
    .select('id, reference_number')
    .eq('linked_event_participation_id', p.id)
    .eq('is_verpflegung', true)
    .neq('status', 'rejected')
    .limit(1);
  if (existing && existing.length > 0) {
    return { id: existing[0].id, reference_number: existing[0].reference_number, existed: true };
  }

  const { data: creator } = await supabase.from('profiles').select('full_name').eq('id', p.created_by).maybeSingle();
  const recipientName = creator?.full_name || 'Antragsteller';

  for (let attempt = 0; attempt < 3; attempt++) {
    const reference_number = await nextReferenceNumber();
    const { data, error } = await supabase
      .from('payment_orders')
      .insert({
        reference_number,
        amount,
        recipient_name: recipientName,
        recipient_iban: null,
        purpose: `Verpflegungsgeld – ${p.event_name} (${p.reference_number})`,
        payment_method: 'transfer',
        is_direct_to_organizer: false,
        status: 'draft',
        created_by: p.created_by,
        linked_event_participation_id: p.id,
        is_verpflegung: true,
        notes: `Verpflegungsgeld zu Veranstaltungsteilnahme ${p.reference_number} – Betrag und Teilnehmerzahl bitte prüfen und anpassen.`,
        email_status: 'none',
      })
      .select('id, reference_number')
      .single();
    if (!error && data) return { id: data.id, reference_number: data.reference_number, existed: false };
    if (error?.code === '23505') {
      await new Promise((r) => setTimeout(r, 100 * (attempt + 1)));
      continue;
    }
    throw error ?? new Error('Verpflegungs-Entwurf konnte nicht angelegt werden');
  }
  throw new Error('Verpflegungs-Entwurf konnte nicht angelegt werden (Referenznummer belegt).');
}
