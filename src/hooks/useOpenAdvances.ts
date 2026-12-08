import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const ADVANCE_REMINDER_DAYS = 14;

export interface OpenAdvance {
  id: string;
  reference_number: string | null;
  amount: number;
  recipient_name: string;
  purpose: string;
  paid_at: string | null;
  created_by: string;
  creator_name: string;
  days_since_paid: number;
  advance_reminder_sent_at: string | null;
}

const daysSince = (iso: string | null) =>
  iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : 0;

/** Lädt ausbezahlte Vorschüsse, die noch keiner Ausgaben-Abrechnung zugeordnet sind. */
async function loadOpenAdvances(onlyUserId?: string): Promise<OpenAdvance[]> {
  if (!supabase) return [];

  let query = supabase
    .from('payment_orders')
    .select('id, reference_number, amount, recipient_name, purpose, paid_at, created_by, advance_reminder_sent_at')
    .eq('is_advance', true)
    .eq('status', 'paid');
  if (onlyUserId) query = query.eq('created_by', onlyUserId);

  const { data: orders, error } = await query;
  if (error) throw error;
  if (!orders || orders.length === 0) return [];

  const ids = orders.map((o) => o.id);
  const [{ data: links }, { data: legacy }] = await Promise.all([
    supabase.from('expense_report_payment_orders').select('payment_order_id').in('payment_order_id', ids),
    supabase.from('expense_reports').select('payment_order_id').in('payment_order_id', ids),
  ]);
  const settled = new Set<string>([
    ...(links ?? []).map((l) => l.payment_order_id),
    ...(legacy ?? []).map((l) => l.payment_order_id).filter((v): v is string => !!v),
  ]);

  const open = orders.filter((o) => !settled.has(o.id));
  const creatorIds = [...new Set(open.map((o) => o.created_by).filter(Boolean))] as string[];
  const { data: profiles } = creatorIds.length ?
    await supabase.from('profiles').select('id, full_name').in('id', creatorIds) :
    { data: [] as { id: string; full_name: string | null }[] };
  const names = new Map((profiles ?? []).map((p) => [p.id, p.full_name || 'Unbekannt']));

  return open
    .map((o) => ({
      id: o.id,
      reference_number: o.reference_number,
      amount: Number(o.amount),
      recipient_name: o.recipient_name,
      purpose: o.purpose,
      paid_at: o.paid_at,
      created_by: o.created_by as string,
      creator_name: names.get(o.created_by as string) || 'Unbekannt',
      days_since_paid: daysSince(o.paid_at),
      advance_reminder_sent_at: o.advance_reminder_sent_at,
    }))
    .sort((a, b) => b.days_since_paid - a.days_since_paid);
}

/** Erinnerung (In-App + Push) an den Empfänger des Vorschusses senden. */
export async function sendAdvanceReminder(advance: OpenAdvance, senderId?: string): Promise<boolean> {
  if (!supabase || !advance.created_by) return false;
  const amount = advance.amount.toLocaleString('de-AT', { style: 'currency', currency: 'EUR' });
  const message = `Erinnerung: Dein Vorschuss ${advance.reference_number ?? ''} über ${amount} („${advance.purpose}“) wurde vor ${advance.days_since_paid} Tagen ausbezahlt und ist noch nicht abgerechnet. Bitte erstelle die Ausgaben-Abrechnung unter Formulare.`;

  const { error } = await supabase.from('notifications').insert({
    user_id: advance.created_by,
    sender_id: senderId ?? null,
    subject: 'Vorschuss abrechnen',
    message,
    notification_type: 'advance_reminder',
    is_read: false,
  });
  if (error) {
    console.error('Error sending advance reminder:', error);
    return false;
  }
  try {
    await supabase.functions.invoke('send-push', {
      body: { userId: advance.created_by, title: 'Vorschuss abrechnen', body: message, data: { type: 'advance_reminder', url: '/antragsformulare' } },
    });
  } catch (pushErr) {
    console.warn('Push notification failed:', pushErr);
  }
  await supabase
    .from('payment_orders')
    .update({ advance_reminder_sent_at: new Date().toISOString() })
    .eq('id', advance.id);
  return true;
}

/** Kassier-Ansicht: alle offenen Vorschüsse. Fällige Erinnerungen werden automatisch verschickt. */
export function useOpenAdvances(enabled: boolean) {
  const { user } = useAuth();
  const [advances, setAdvances] = useState<OpenAdvance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!enabled || !user) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const list = await loadOpenAdvances();
      // Automatische Erinnerung nach 14 Tagen (einmalig)
      const due = list.filter((a) => a.days_since_paid >= ADVANCE_REMINDER_DAYS && !a.advance_reminder_sent_at);
      for (const a of due) {
        if (await sendAdvanceReminder(a)) a.advance_reminder_sent_at = new Date().toISOString();
      }
      setAdvances(list);
    } catch (err) {
      console.error('Error loading open advances:', err);
      setError('Offene Vorschüsse konnten nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  }, [enabled, user]);

  useEffect(() => { refetch(); }, [refetch]);

  const remind = async (advance: OpenAdvance) => {
    const ok = await sendAdvanceReminder(advance, user?.id);
    if (ok) await refetch();
    return ok;
  };

  return { advances, loading, error, refetch, remind };
}

/**
 * Läuft für jeden angemeldeten Benutzer (im Layout): prüft eigene Vorschüsse
 * und erzeugt nach 14 Tagen einmalig eine Erinnerung – auch ohne dass der Kassier die Liste öffnet.
 */
export function useAdvanceSelfReminder() {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return;
    const key = `advance-reminder-check-${user.id}`;
    const today = new Date().toISOString().slice(0, 10);
    if (sessionStorage.getItem(key) === today) return;
    sessionStorage.setItem(key, today);
    loadOpenAdvances(user.id)
      .then(async (list) => {
        for (const a of list) {
          if (a.days_since_paid >= ADVANCE_REMINDER_DAYS && !a.advance_reminder_sent_at) {
            await sendAdvanceReminder(a);
          }
        }
      })
      .catch((err) => console.warn('Advance reminder check failed:', err));
  }, [user]);
}
