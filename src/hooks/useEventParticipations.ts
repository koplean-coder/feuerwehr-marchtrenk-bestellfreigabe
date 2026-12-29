import { createLinkedPaymentOrder, createVerpflegungDraftOrder, type ParticipationForPayment } from '@/utils/linkedPaymentOrder';
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSimulation } from '@/contexts/SimulationContext';

interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: string;
}

export type PaymentMethod = 'cash' | 'transfer' | 'direct_to_organizer';

export interface EventParticipation {
  id: string;
  reference_number: string;
  event_name: string;
  event_location: string | null;
  organizer: string | null;
  event_date: string;
  max_participants: number;
  min_participants: number | null;
  cost_mode: 'total' | 'per_participant' | null;
  verpflegung_requested: boolean | null;
  verpflegung_category: string | null;
  verpflegung_days: number | null;
  verpflegung_amount: number | null;
  verpflegung_status: 'none' | 'pending' | 'approved' | 'rejected' | null;
  verpflegung_approved_by: string | null;
  verpflegung_approved_at: string | null;
  verpflegung_rejection_reason: string | null;
  verpflegung_payment_order_id: string | null;
  description: string | null;
  estimated_costs: number;
  transport_type: string | null;
  overnight_required: boolean | null;
  attachment_url: string | null;
  attachment_name: string | null;
  notes: string | null;
  payment_method: PaymentMethod | null;
  organizer_iban: string | null;
  payment_details_accepted: boolean | null;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  created_by: string;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  // Amount verification fields
  amount_confirmed: boolean | null;
  confirmed_amount: number | null;
  amount_confirmed_by: string | null;
  amount_confirmed_at: string | null;
  amount_change_reason: string | null;
  requires_reapproval: boolean | null;
  reapproved_by: string | null;
  reapproved_at: string | null;
  // Email status tracking
  email_status: 'none' | 'sent' | 'failed' | 'partial';
  // Auszahlung außerhalb des Portals erledigt
  payment_settled_externally: boolean;
  payment_settled_note: string | null;
  payment_settled_by: string | null;
  payment_settled_at: string | null;
}

export interface EventParticipationInsert {
  event_name: string;
  event_location?: string | null;
  organizer?: string | null;
  event_date: string;
  max_participants: number;
  min_participants?: number | null;
  cost_mode?: 'total' | 'per_participant' | null;
  verpflegung_requested?: boolean | null;
  verpflegung_category?: string | null;
  verpflegung_days?: number | null;
  verpflegung_amount?: number | null;
  verpflegung_status?: 'none' | 'pending' | 'approved' | 'rejected' | null;
  description?: string | null;
  estimated_costs: number;
  transport_type?: string | null;
  overnight_required?: boolean;
  attachment_url?: string | null;
  attachment_name?: string | null;
  notes?: string | null;
  payment_method?: PaymentMethod | null;
  organizer_iban?: string | null;
  payment_details_accepted?: boolean | null;
}

export interface AmountHistoryEntry {
  id: string;
  event_participation_id: string;
  original_amount: number;
  new_amount: number;
  change_reason: string | null;
  changed_by: string;
  changed_at: string;
  requires_approval: boolean | null;
  approved_by: string | null;
  approved_at: string | null;
  notification_sent: boolean | null;
  notification_sent_at: string | null;
}

export function useEventParticipations() {
  const [eventParticipations, setEventParticipations] = useState<EventParticipation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const { effectiveProfile, effectiveIsKommandant } = useSimulation();
  const profile = effectiveProfile;
  const isKommandant = effectiveIsKommandant;
  const canApproveParticipations = isKommandant || effectiveProfile?.role === 'admin' ||
    (effectiveProfile?.functions || []).some((f) => ['kdt_stellvertreter', 'kommandant_stv', 'kommandant_stellvertreter'].includes(String(f).toLowerCase()));

  const fetchEventParticipations = useCallback(async (): Promise<EventParticipation[]> => {
    if (!supabase || !user) return [];

    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('event_participations')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      const participations = (data as EventParticipation[]) || [];
      setEventParticipations(participations);
      setError(null);
      return participations;
    } catch (err) {
      console.error('Error fetching event participations:', err);
      setError('Fehler beim Laden der Veranstaltungsteilnahmen');
      return [];
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchEventParticipations();
  }, [fetchEventParticipations]);

  const generateReferenceNumber = async (attempt: number = 0): Promise<string> => {
    if (!supabase) return `TV-${Date.now()}`;

    const year = new Date().getFullYear();
    const { count } = await supabase
      .from('event_participations')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', `${year}-01-01`)
      .lt('created_at', `${year + 1}-01-01`);

    // Bei Retry: Offset hinzufügen um Konflikte zu vermeiden
    const nextNumber = (count || 0) + 1 + attempt;
    return `TV-${year}-${String(nextNumber).padStart(3, '0')}`;
  };

  const createEventParticipation = async (data: EventParticipationInsert): Promise<EventParticipation | null> => {
    if (!supabase || !user) return null;

    const maxRetries = 5;
    let lastError: unknown = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const reference_number = await generateReferenceNumber(attempt);

        const { data: newEntry, error: insertError } = await supabase
          .from('event_participations')
          .insert({
            ...data,
            reference_number,
            created_by: user.id,
            status: 'draft'
          })
          .select()
          .single();

        if (insertError) {
          // Prüfen ob es ein Unique-Constraint-Fehler ist (409 Conflict oder Code 23505)
          if (insertError.code === '23505' || insertError.message?.includes('duplicate') || insertError.message?.includes('unique')) {
            console.warn(`Reference number conflict, retrying (attempt ${attempt + 1}/${maxRetries})`);
            lastError = insertError;
            continue; // Nächster Versuch
          }
          throw insertError;
        }

        await fetchEventParticipations();
        return newEntry as EventParticipation;
      } catch (err) {
        lastError = err;
        // Bei anderen Fehlern nicht erneut versuchen
        if (!(err as { code?: string })?.code?.includes('23505')) {
          break;
        }
      }
    }

    console.error('Error creating event participation after retries:', lastError);
    throw lastError;
  };

  const updateEventParticipation = async (id: string, data: Partial<EventParticipationInsert>): Promise<void> => {
    if (!supabase) return;

    try {
      const { error: updateError } = await supabase
        .from('event_participations')
        .update(data)
        .eq('id', id);

      if (updateError) throw updateError;
      await fetchEventParticipations();
    } catch (err) {
      console.error('Error updating event participation:', err);
      throw err;
    }
  };

  const withdrawEventParticipation = async (id: string): Promise<void> => {
    if (!supabase) return;

    try {
      const { data, error: withdrawError } = await supabase
        .from('event_participations')
        .update({ status: 'draft', submitted_at: null })
        .eq('id', id)
        .select('id');

      if (withdrawError) throw withdrawError;
      if (!data || data.length === 0) {
        throw new Error('Zurückziehen nicht möglich: keine Berechtigung.');
      }
      await fetchEventParticipations();
    } catch (err) {
      console.error('Error withdrawing event participation:', err);
      throw err;
    }
  };

  const submitEventParticipation = async (id: string): Promise<void> => {
    if (!supabase || !user) return;

    try {
      // Get the entry details first
      const { data: entryData } = await supabase
        .from('event_participations')
        .select('*')
        .eq('id', id)
        .single();

      // Kommandant reicht für andere ein → direkt genehmigen; eigene Anträge brauchen Vier-Augen-Freigabe
      if (isKommandant && entryData?.created_by !== user.id) {
        const { error: approveError } = await supabase
          .from('event_participations')
          .update({
            status: 'approved',
            submitted_at: new Date().toISOString(),
            approved_by: user.id,
            approved_at: new Date().toISOString(),
            email_status: 'none'
          })
          .eq('id', id);

        if (approveError) throw approveError;
        
        console.log(`[EventParticipation ${entryData?.reference_number}] Auto-approved by Kommandant`);

        // === Genehmigte Auszahlung direkt an Kassier (Kosten sind mit der Teilnahme genehmigt) ===
        if (entryData && Number(entryData.confirmed_amount ?? entryData.estimated_costs) > 0) {
          try {
            const po = await createLinkedPaymentOrder(entryData as ParticipationForPayment, { userId: user.id, approverId: user.id });
            console.log(`[EventParticipation ${entryData.reference_number}] Auszahlung ${po.reference_number} (${po.existed ? 'bestehend' : 'neu, genehmigt'})`);
          } catch (paymentOrderErr) {
            console.error('Error in auto payment order creation (Kommandant):', paymentOrderErr);
          }
        }

        await fetchEventParticipations();
        return;
      }

      const { error: updateError } = await supabase
        .from('event_participations')
        .update({
          status: 'submitted',
          submitted_at: new Date().toISOString(),
          email_status: 'none'
        })
        .eq('id', id);

      if (updateError) throw updateError;

      // Send notification to Kommandant
      let emailStatus: 'sent' | 'failed' | 'none' = 'none';
      if (entryData) {
        try {
          // Get Kommandant profile
          const { data: kommandantData } = await supabase
            .from('profiles')
            .select('id, full_name, email')
            .eq('role', 'kommandant')
            .single();

          // Get creator name
          const { data: creatorData } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', entryData.created_by)
            .single();

          if (kommandantData?.email) {
            const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
            const response = await fetch(
              `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-notification`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${anonKey}`,
                  'apikey': anonKey,
                },
                body: JSON.stringify({
                  type: 'event_participation_submitted',
                  recipientEmail: kommandantData.email,
                  recipientName: kommandantData.full_name || 'Kommandant',
                  recipientId: kommandantData.id,
                  referenceNumber: entryData.reference_number,
                  eventName: entryData.event_name,
                  eventDate: entryData.event_date,
                  estimatedCosts: entryData.estimated_costs,
                  creatorName: creatorData?.full_name || 'Benutzer',
                }),
              }
            );
            emailStatus = response.ok ? 'sent' : 'failed';
            console.log(`[EventParticipation ${entryData.reference_number}] Email notification: ${emailStatus}`);
          }
        } catch (notifyErr) {
          console.error('Error sending notification:', notifyErr);
          emailStatus = 'failed';
        }
        
        // Update email status in database
        await supabase
          .from('event_participations')
          .update({ email_status: emailStatus })
          .eq('id', id);
      }

      await fetchEventParticipations();
    } catch (err) {
      console.error('Error submitting event participation:', err);
      throw err;
    }
  };

  const approveEventParticipation = async (id: string): Promise<void> => {
    if (!supabase || !user) return;

    try {
      // Get the entry details first
      const { data: entryData } = await supabase
        .from('event_participations')
        .select('*')
        .eq('id', id)
        .single();

      if (!canApproveParticipations) {
        alert('Keine Berechtigung: Nur Kommandant oder Kdt-Stellvertreter dürfen Teilnahmen genehmigen.');
        return;
      }
      if (entryData?.created_by === user.id) {
        alert('Eigene Anträge können nicht selbst genehmigt werden. Bitte von einer anderen berechtigten Person genehmigen lassen.');
        return;
      }

      const { error: updateError } = await supabase
        .from('event_participations')
        .update({
          status: 'approved',
          approved_by: user.id,
          approved_at: new Date().toISOString(),
          email_status: 'none'
        })
        .eq('id', id);

      if (updateError) throw updateError;

      // Send notification to creator
      let emailStatus: 'sent' | 'failed' | 'none' = 'none';
      if (entryData) {
        try {
          // Get creator profile
          const { data: creatorData } = await supabase
            .from('profiles')
            .select('id, full_name, email')
            .eq('id', entryData.created_by)
            .single();

          // Get approver name
          const { data: approverData } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', user.id)
            .single();

          if (creatorData?.email) {
            const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
            const response = await fetch(
              `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-notification`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${anonKey}`,
                  'apikey': anonKey,
                },
                body: JSON.stringify({
                  type: 'event_participation_approved',
                  recipientEmail: creatorData.email,
                  recipientName: creatorData.full_name || 'Benutzer',
                  recipientId: creatorData.id,
                  referenceNumber: entryData.reference_number,
                  eventName: entryData.event_name,
                  eventDate: entryData.event_date,
                  approverName: approverData?.full_name || 'Kommandant',
                }),
              }
            );
            emailStatus = response.ok ? 'sent' : 'failed';
            console.log(`[EventParticipation ${entryData.reference_number}] Approval email: ${emailStatus}`);
          }
        } catch (notifyErr) {
          console.error('Error sending notification:', notifyErr);
          emailStatus = 'failed';
        }
        
        // Update email status in database
        await supabase
          .from('event_participations')
          .update({ email_status: emailStatus })
          .eq('id', id);
      }

      // === Genehmigte Auszahlung direkt an Kassier (Kosten sind mit der Teilnahme genehmigt) ===
      if (entryData && Number(entryData.confirmed_amount ?? entryData.estimated_costs) > 0) {
        try {
          const po = await createLinkedPaymentOrder(entryData as ParticipationForPayment, { userId: user.id, approverId: user.id });
          console.log(`[EventParticipation ${entryData.reference_number}] Auszahlung ${po.reference_number} (${po.existed ? 'bestehend' : 'neu, genehmigt'})`);
        } catch (paymentOrderErr) {
          console.error('Error in auto payment order creation:', paymentOrderErr);
          // Genehmigung war erfolgreich – Auszahlung kann in der Teilnahme nachträglich angelegt werden
        }
      }

      // === Verpflegungsgeld: Entwurf für den Einreicher anlegen ===
      if (entryData && entryData.verpflegung_requested && entryData.verpflegung_status === 'pending') {
        try {
          await approveVerpflegungInternal(entryData);
        } catch (verpflegungErr) {
          console.error('Error approving verpflegung:', verpflegungErr);
        }
      }

      await fetchEventParticipations();
    } catch (err) {
      console.error('Error approving event participation:', err);
      throw err;
    }
  };

  const approveVerpflegungInternal = async (entry: {
    id: string; reference_number: string; event_name: string; created_by: string;
    verpflegung_amount: number | null;
  }, approvedAmount?: number) => {
    if (!supabase || !user) return;
    const now = new Date().toISOString();
    const finalAmount = approvedAmount !== undefined ? Math.round(approvedAmount * 100) / 100 : Number(entry.verpflegung_amount) || 0;
    const { error: updErr } = await supabase
      .from('event_participations')
      .update({
        verpflegung_status: 'approved',
        verpflegung_approved_by: user.id,
        verpflegung_approved_at: now,
        verpflegung_amount: finalAmount,
      })
      .eq('id', entry.id);
    if (updErr) throw updErr;

    const draft = await createVerpflegungDraftOrder({ ...entry, verpflegung_amount: finalAmount }, { approverId: user.id });
    await supabase
      .from('event_participations')
      .update({ verpflegung_payment_order_id: draft.id })
      .eq('id', entry.id);

    // Einreicher benachrichtigen
    await supabase.from('notifications').insert({
      user_id: entry.created_by,
      sender_id: user.id,
      notification_type: 'verpflegung_approved',
      title: 'Verpflegungsgeld genehmigt',
      message: `Dein Verpflegungsgeld für "${entry.event_name}" (${entry.reference_number}) wurde genehmigt. Bitte prüfe die Beträge und reiche die Auszahlungsanweisungen ein.`,
      is_read: false,
    });
  };

  const approveVerpflegung = async (id: string, approvedAmount?: number): Promise<void> => {
    if (!supabase || !user) return;
    const { data: entry, error } = await supabase.from('event_participations').select('*').eq('id', id).single();
    if (error || !entry) throw error ?? new Error('Eintrag nicht gefunden');
    await approveVerpflegungInternal(entry as { id: string; reference_number: string; event_name: string; created_by: string; verpflegung_amount: number | null }, approvedAmount);
    await fetchEventParticipations();
  };

  const rejectVerpflegung = async (id: string, reason: string): Promise<void> => {
    if (!supabase || !user) return;
    const { error } = await supabase
      .from('event_participations')
      .update({ verpflegung_status: 'rejected', verpflegung_rejection_reason: reason, verpflegung_approved_by: user.id, verpflegung_approved_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
    await fetchEventParticipations();
  };

  const rejectEventParticipation = async (id: string, rejectionReason: string): Promise<void> => {
    if (!supabase || !user) return;

    try {
      // Get the entry details first
      const { data: entryData } = await supabase
        .from('event_participations')
        .select('*')
        .eq('id', id)
        .single();

      const { error: updateError } = await supabase
        .from('event_participations')
        .update({
          status: 'rejected',
          rejected_by: user.id,
          rejected_at: new Date().toISOString(),
          rejection_reason: rejectionReason,
          email_status: 'none'
        })
        .eq('id', id);

      if (updateError) throw updateError;

      // Send notification to creator
      let emailStatus: 'sent' | 'failed' | 'none' = 'none';
      if (entryData) {
        try {
          const { data: creatorData } = await supabase
            .from('profiles')
            .select('id, full_name, email')
            .eq('id', entryData.created_by)
            .single();

          const { data: rejecterData } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', user.id)
            .single();

          if (creatorData?.email) {
            const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
            const response = await fetch(
              `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-notification`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${anonKey}`,
                  'apikey': anonKey,
                },
                body: JSON.stringify({
                  type: 'event_participation_rejected',
                  recipientEmail: creatorData.email,
                  recipientName: creatorData.full_name || 'Benutzer',
                  recipientId: creatorData.id,
                  referenceNumber: entryData.reference_number,
                  eventName: entryData.event_name,
                  rejectionReason: rejectionReason,
                  rejecterName: rejecterData?.full_name || 'Kommandant',
                }),
              }
            );
            emailStatus = response.ok ? 'sent' : 'failed';
            console.log(`[EventParticipation ${entryData.reference_number}] Rejection email: ${emailStatus}`);
          }
        } catch (notifyErr) {
          console.error('Error sending notification:', notifyErr);
          emailStatus = 'failed';
        }
        
        // Update email status in database
        await supabase
          .from('event_participations')
          .update({ email_status: emailStatus })
          .eq('id', id);
      }

      await fetchEventParticipations();
    } catch (err) {
      console.error('Error rejecting event participation:', err);
      throw err;
    }
  };

  const deleteEventParticipation = async (id: string): Promise<void> => {
    if (!supabase) return;

    try {
      const { error: deleteError } = await supabase
        .from('event_participations')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;
      await fetchEventParticipations();
    } catch (err) {
      console.error('Error deleting event participation:', err);
      throw err;
    }
  };

  // Kassier confirms the amount before PDF generation
  const confirmAmount = async (
    id: string, 
    confirmedAmount: number, 
    changeReason?: string
  ): Promise<{ requiresReapproval: boolean }> => {
    if (!supabase || !user) return { requiresReapproval: false };

    try {
      // Get the current entry
      const { data: entry, error: fetchError } = await supabase
        .from('event_participations')
        .select('*')
        .eq('id', id)
        .single();

      if (fetchError) throw fetchError;
      if (!entry) throw new Error('Eintrag nicht gefunden');

      // Use Number() to ensure proper comparison
      const originalAmount = Number(entry.estimated_costs);
      const newAmount = Number(confirmedAmount);
      const amountChanged = originalAmount !== newAmount;
      const amountIncreased = newAmount > originalAmount;

      // Log the amount history if changed
      if (amountChanged) {
        await supabase
          .from('event_participation_amount_history')
          .insert({
            event_participation_id: id,
            original_amount: originalAmount,
            new_amount: confirmedAmount,
            change_reason: changeReason || null,
            changed_by: user.id,
            requires_approval: amountIncreased
          });
      }

      // Update the participation with confirmed amount
      const updateData: Record<string, unknown> = {
        amount_confirmed: true,
        confirmed_amount: confirmedAmount,
        amount_confirmed_by: user.id,
        amount_confirmed_at: new Date().toISOString(),
        amount_change_reason: amountChanged ? changeReason : null,
        requires_reapproval: amountIncreased
      };

      // If amount increased, require re-approval from Kommandant
      if (amountIncreased) {
        updateData.status = 'submitted'; // Reset to submitted for re-approval
        updateData.approved_by = null;
        updateData.approved_at = null;
      }

      const { error: updateError } = await supabase
        .from('event_participations')
        .update(updateData)
        .eq('id', id);

      if (updateError) throw updateError;

      // Send notification
      try {
        const { data: creatorData } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .eq('id', entry.created_by)
          .single();

        const { data: kassierData } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', user.id)
          .single();

        if (amountIncreased) {
          // Notify Kommandant about required re-approval
          const { data: kommandantData } = await supabase
            .from('profiles')
            .select('id, full_name, email')
            .eq('role', 'kommandant')
            .single();

          if (kommandantData?.email) {
            const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
            await fetch(
              `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-notification`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${anonKey}`,
                  'apikey': anonKey,
                },
                body: JSON.stringify({
                  type: 'event_participation_reapproval_required',
                  recipientEmail: kommandantData.email,
                  recipientName: kommandantData.full_name || 'Kommandant',
                  recipientId: kommandantData.id,
                  referenceNumber: entry.reference_number,
                  eventName: entry.event_name,
                  originalAmount,
                  newAmount: confirmedAmount,
                  changeReason: changeReason || 'Nicht angegeben',
                  kassierName: kassierData?.full_name || 'Kassier',
                }),
              }
            );
          }
        } else if (amountChanged && creatorData?.email) {
          // Notify creator about amount change (reduction)
          const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
          await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-notification`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${anonKey}`,
                'apikey': anonKey,
              },
              body: JSON.stringify({
                type: 'event_participation_amount_changed',
                recipientEmail: creatorData.email,
                recipientName: creatorData.full_name || 'Benutzer',
                recipientId: creatorData.id,
                referenceNumber: entry.reference_number,
                eventName: entry.event_name,
                originalAmount,
                newAmount: confirmedAmount,
                changeReason: changeReason || 'Nicht angegeben',
                kassierName: kassierData?.full_name || 'Kassier',
              }),
            }
          );
        }
      } catch (notifyErr) {
        console.error('Error sending notification:', notifyErr);
      }

      await fetchEventParticipations();
      return { requiresReapproval: amountIncreased };
    } catch (err) {
      console.error('Error confirming amount:', err);
      throw err;
    }
  };

  // Nachträgliche Erstellung einer Auszahlungsanweisung für bereits genehmigte Veranstaltungsteilnahme
  const createPaymentOrderForApprovedParticipation = async (referenceNumber: string): Promise<{ success: boolean; paymentOrderRef?: string; error?: string }> => {
    if (!supabase || !user) return { success: false, error: 'Nicht angemeldet' };

    try {
      // Get the event participation
      const { data: entryData, error: fetchError } = await supabase
        .from('event_participations')
        .select('*')
        .eq('reference_number', referenceNumber)
        .single();

      if (fetchError || !entryData) {
        return { success: false, error: 'Veranstaltungsteilnahme nicht gefunden' };
      }

      if (entryData.status !== 'approved') {
        return { success: false, error: 'Veranstaltungsteilnahme ist nicht genehmigt' };
      }

      const po = await createLinkedPaymentOrder(entryData as ParticipationForPayment, {
        userId: user.id,
        note: `Nachträglich angelegt – genehmigt mit Veranstaltungsteilnahme ${entryData.reference_number}`,
      });
      if (po.existed && po.status !== 'approved') {
        return { success: false, error: `Auszahlungsanweisung existiert bereits: ${po.reference_number}` };
      }
      return { success: true, paymentOrderRef: po.reference_number };
    } catch (err) {
      console.error('Error creating payment order for approved participation:', err);
      return { success: false, error: String(err) };
    }
  };

  const setPaymentSettledExternally = async (id: string, settled: boolean, note?: string) => {
    if (!supabase || !user) return false;
    const { error: updError } = await supabase
      .from('event_participations')
      .update({
        payment_settled_externally: settled,
        payment_settled_note: settled ? (note?.trim() || 'Bereits außerhalb des Portals erledigt') : null,
        payment_settled_by: settled ? user.id : null,
        payment_settled_at: settled ? new Date().toISOString() : null,
      })
      .eq('id', id);
    if (updError) {
      console.error('Error updating settled flag:', updError);
      alert('Fehler beim Speichern: ' + updError.message);
      return false;
    }
    await fetchEventParticipations();
    return true;
  };

  return {
    setPaymentSettledExternally,
    eventParticipations,
    loading,
    error,
    refetch: fetchEventParticipations,
    createEventParticipation,
    updateEventParticipation,
    submitEventParticipation,
    withdrawEventParticipation,
    approveVerpflegung,
    rejectVerpflegung,
    approveEventParticipation,
    rejectEventParticipation,
    deleteEventParticipation,
    confirmAmount,
    createPaymentOrderForApprovedParticipation
  };
}