import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useSimulation } from '@/contexts/SimulationContext';

interface PendingItem {
  participationId: string;
  reference: string;
  eventName: string;
  draftCount: number;
}

/**
 * Erinnerung für den Einreicher: Verpflegungsgeld wurde genehmigt,
 * aber die Auszahlungsanweisungen sind noch nicht eingereicht.
 */
export function VerpflegungReminderCard() {
  const { effectiveUserId } = useSimulation();
  const [items, setItems] = useState<PendingItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!supabase || !effectiveUserId) {
        setItems([]);
        return;
      }
      const { data: parts } = await supabase
        .from('event_participations')
        .select('id, reference_number, event_name')
        .eq('created_by', effectiveUserId)
        .eq('verpflegung_status', 'approved');
      if (!parts || parts.length === 0) {
        if (!cancelled) setItems([]);
        return;
      }
      const ids = parts.map((p) => p.id);
      const { data: orders } = await supabase
        .from('payment_orders')
        .select('id, linked_event_participation_id, status')
        .in('linked_event_participation_id', ids)
        .eq('status', 'draft');
      const counts = new Map<string, number>();
      (orders ?? []).forEach((o) => {
        const key = o.linked_event_participation_id as string;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      });
      const pending = parts
        .filter((p) => (counts.get(p.id) ?? 0) > 0)
        .map((p) => ({
          participationId: p.id,
          reference: p.reference_number,
          eventName: p.event_name,
          draftCount: counts.get(p.id) ?? 0,
        }));
      if (!cancelled) setItems(pending);
    };
    void load();
    return () => { cancelled = true; };
  }, [effectiveUserId]);

  if (items.length === 0) return null;

  return (
    <div data-ev-id="ev_48b3b27fb2" className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
      <div data-ev-id="ev_ea35205db8" className="flex items-center gap-2 text-amber-800 font-semibold">
        <AlertCircle className="w-5 h-5" />
        Verpflegungsgeld genehmigt – bitte Auszahlungsanweisungen fertigstellen
      </div>
      <div data-ev-id="ev_9bc6207d0e" className="space-y-2">
        {items.map((item) => (
          <div data-ev-id="ev_8c97393b46" key={item.participationId} className="flex items-center justify-between gap-3 bg-white/70 rounded-lg px-3 py-2">
            <div data-ev-id="ev_a828d434b2" className="text-sm">
              <span data-ev-id="ev_983ffafc3f" className="font-medium">{item.eventName}</span>
              <span data-ev-id="ev_bfe101fb50" className="text-muted-foreground"> ({item.reference})</span>
              <span data-ev-id="ev_51039a5e19" className="block text-xs text-amber-700">
                {item.draftCount === 1 ? '1 Entwurf' : `${item.draftCount} Entwürfe`} noch nicht eingereicht – Beträge prüfen und anpassen
              </span>
            </div>
            <Link data-ev-id="ev_b3bfe0a2b4"
              to="/antragsformulare"
              className="flex items-center gap-1 text-sm font-medium text-amber-800 hover:underline whitespace-nowrap">
              Öffnen <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
