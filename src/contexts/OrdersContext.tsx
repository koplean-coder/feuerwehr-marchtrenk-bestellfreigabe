/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export type OrderStatus = 
  | 'entwurf'
  | 'eingereicht' 
  | 'ausstehend_bereichsleitung' 
  | 'ausstehend_kommandant' 
  | 'ausstehend_kommandomitglieder' 
  | 'freigegeben_bereichsleitung'
  | 'freigegeben_kommandant'
  | 'genehmigt' 
  | 'abgelehnt'
  | 'abgeschlossen';

export type EmailStatus = 'none' | 'sent' | 'failed' | 'partial';

export type InvoiceTo = 'gemeinde' | 'feuerwehr';

export interface Order {
  id: string;
  title: string;
  description: string | null;
  amount: number;
  supplier_id: string | null;
  status: OrderStatus;
  created_by: string;
  bereichsleiter_id: string | null;
  kommandant_id: string | null;
  bereichsleiter_approved_at: string | null;
  kommandant_approved_at: string | null;
  rejected_at: string | null;
  rejected_by: string | null;
  rejection_reason: string | null;
  reset_at: string | null;
  reset_by: string | null;
  reset_reason: string | null;
  requires_kommandant_approval: boolean;
  requires_kommandomitglied_approval: boolean;
  kommandomitglied_approved_at: string | null;
  kommandomitglied_override_by: string | null;
  kommandomitglied_override_reason: string | null;
  kommandomitglied_override_at: string | null;
  invoice_to: InvoiceTo | null;
  kassier_bestellt: boolean;
  kassier_bestellt_at: string | null;
  kassier_bestellt_by: string | null;
  order_executed: boolean;
  order_executed_at: string | null;
  order_executed_by: string | null;
  order_received: boolean;
  order_received_at: string | null;
  order_received_by: string | null;
  is_archived: boolean;
  archived_at: string | null;
  archived_by: string | null;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  // Eskalationsfrist-Verlängerung
  escalation_extended_until: string | null;
  escalation_extension_reason: string | null;
  escalation_extended_by: string | null;
  escalation_extended_at: string | null;
  // Kommandoabstimmung
  voting_status: 'open' | 'closed' | null;
  voting_opened_at: string | null;
  voting_closed_at: string | null;
  voting_closed_by: string | null;
  voting_result: 'approved' | 'rejected' | 'overridden' | null;
  voting_last_reminder_at: string | null;
  voting_reminder_count: number | null;
  creator?: { full_name: string; email: string };
  supplier?: { name: string; minimum_order_value: number | null; order_days: string[] | null };
}

export interface OrderHistory {
  id: string;
  order_id: string;
  action: string;
  old_status: OrderStatus | null;
  new_status: OrderStatus;
  performed_by: string;
  comment: string | null;
  email_status: EmailStatus | null;
  created_at: string;
  performer?: { full_name: string; email: string };
}

/** Sichtbarkeitskreis für serverseitige Abfragen (entspricht der Filterung in der Oberfläche) */
export type OrderVisibility =
  | { kind: 'all' }
  | { kind: 'kommandomitglied'; userId: string }
  | { kind: 'bereichsleiter'; userId: string }
  | { kind: 'bereichsleiter_kommandomitglied'; userId: string }
  | { kind: 'own'; userId: string };

export type OrderScope = 'active' | 'archive' | 'all';

export interface OrderQueryParams {
  scope: OrderScope;
  search?: string;
  status?: OrderStatus | 'all';
  statuses?: OrderStatus[];
  orderExecuted?: boolean;
  orderReceived?: boolean;
  visibility: OrderVisibility;
  from?: number;
  to?: number;
}

interface OrdersContextType {
  /** Aktive Bestellungen (nicht archiviert, nicht abgeschlossen) – immer vollständig geladen */
  orders: Order[];
  loading: boolean;
  fetchOrders: (force?: boolean) => Promise<void>;
  activeCount: number;
  archivedCount: number;
  queryOrders: (params: OrderQueryParams) => Promise<{ rows: Order[]; count: number }>;
  countOrders: (params: Omit<OrderQueryParams, 'from' | 'to'>) => Promise<number>;
}

const OrdersContext = createContext<OrdersContextType | undefined>(undefined);

// Minimum Zeit zwischen Refetches (in ms)
const REFETCH_THROTTLE_MS = 30000;
// Supabase liefert pro Abfrage höchstens 1000 Zeilen – aktive Bestellungen werden in Blöcken geladen
const FETCH_CHUNK = 1000;
// Seitengröße für Archiv und serverseitige Suche
export const ORDERS_PAGE_SIZE = 50;

const ORDER_SELECT = `
  *,
  creator:profiles!orders_created_by_fkey(full_name, email),
  supplier:suppliers(name, minimum_order_value, order_days)
`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyScope(q: any, scope: OrderScope) {
  if (scope === 'active') return q.eq('is_archived', false).neq('status', 'abgeschlossen');
  if (scope === 'archive') return q.or('is_archived.eq.true,status.eq.abgeschlossen');
  return q;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyVisibility(q: any, visibility: OrderVisibility) {
  if (visibility.kind === 'kommandomitglied') {
    return q.or(
      `created_by.eq.${visibility.userId},and(requires_kommandomitglied_approval.eq.true,kommandomitglied_approved_at.is.null,status.neq.entwurf,status.neq.abgeschlossen)`
    );
  }
  if (visibility.kind === 'bereichsleiter') {
    return q.or(`created_by.eq.${visibility.userId},bereichsleiter_id.eq.${visibility.userId}`);
  }
  if (visibility.kind === 'bereichsleiter_kommandomitglied') {
    return q.or(
      `created_by.eq.${visibility.userId},bereichsleiter_id.eq.${visibility.userId},and(requires_kommandomitglied_approval.eq.true,kommandomitglied_approved_at.is.null,status.neq.entwurf,status.neq.abgeschlossen)`
    );
  }
  if (visibility.kind === 'own') return q.eq('created_by', visibility.userId);
  return q;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applySearchAndStatus(q: any, search?: string, status?: OrderStatus | 'all') {
  const term = (search || '').trim().replace(/[,()]/g, ' ');
  if (term) q = q.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  if (status && status !== 'all') q = q.eq('status', status);
  return q;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyExtraFilters(q: any, params: OrderQueryParams) {
  if (params.statuses && params.statuses.length > 0) q = q.in('status', params.statuses);
  if (params.orderExecuted !== undefined) q = q.eq('order_executed', params.orderExecuted);
  if (params.orderReceived !== undefined) q = q.eq('order_received', params.orderReceived);
  return q;
}

export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastFetchTime, setLastFetchTime] = useState<number>(0);
  const [activeCount, setActiveCount] = useState(0);
  const [archivedCount, setArchivedCount] = useState(0);
  const { user, profile, loading: authLoading } = useAuth();

  // Check for orders that need escalation - nur für Admins/Kommandant/Bereichsleiter
  const checkEscalation = useCallback(async () => {
    if (!supabase) return;
    
    // Nur Admins, Kommandanten und Bereichsleiter dürfen Escalation prüfen
    if (!profile || !['admin', 'kommandant', 'bereichsleiter'].includes(profile.role)) {
      return;
    }
    
    try {
      const { data, error } = await supabase.rpc('check_and_escalate_orders');
      if (error) {
        console.error('Escalation check error:', error);
        return;
      }
      if (data && data.length > 0 && data[0].escalated_count > 0) {
        console.log(`Escalated ${data[0].escalated_count} orders`);
      }
    } catch (err) {
      console.error('Escalation check failed:', err);
    }
  }, [profile]);

  const fetchOrders = useCallback(async (force = false) => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    
    // Throttle: Skip wenn letzter Fetch zu kürzlich war (außer force=true)
    const now = Date.now();
    if (!force && lastFetchTime > 0 && (now - lastFetchTime) < REFETCH_THROTTLE_MS) {
      return;
    }
    
    setLastFetchTime(now);
    
    // Check for escalations nur beim ersten Laden oder wenn force
    if (force || orders.length === 0) {
      await checkEscalation();
    }
    
    // Aktive Bestellungen vollständig laden (in 1000er-Blöcken wegen Supabase-Zeilenlimit)
    const all: Order[] = [];
    let from = 0;
    let failed = false;
    for (;;) {
      const { data, error } = await supabase
        .from('orders')
        .select(ORDER_SELECT)
        .eq('is_archived', false)
        .neq('status', 'abgeschlossen')
        .order('created_at', { ascending: false })
        .range(from, from + FETCH_CHUNK - 1);
      if (error) {
        console.error('[OrdersContext] Error fetching orders:', error);
        failed = true;
        break;
      }
      const chunk = (data as Order[]) ?? [];
      all.push(...chunk);
      if (chunk.length < FETCH_CHUNK) break;
      from += FETCH_CHUNK;
    }
    if (!failed) setOrders(all);

    // Zähler direkt aus der Datenbank
    const [activeRes, archivedRes] = await Promise.all([
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('is_archived', false).neq('status', 'abgeschlossen'),
      supabase.from('orders').select('id', { count: 'exact', head: true }).or('is_archived.eq.true,status.eq.abgeschlossen'),
    ]);
    if (!activeRes.error) setActiveCount(activeRes.count ?? 0);
    if (!archivedRes.error) setArchivedCount(archivedRes.count ?? 0);

    setLoading(false);
  }, [checkEscalation, user, lastFetchTime, orders.length]);

  const queryOrders = useCallback(async (params: OrderQueryParams) => {
    if (!supabase) return { rows: [], count: 0 };
    const from = params.from ?? 0;
    const to = params.to ?? from + ORDERS_PAGE_SIZE - 1;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q: any = supabase.from('orders').select(ORDER_SELECT, { count: 'exact' });
    q = applyScope(q, params.scope);
    q = applyVisibility(q, params.visibility);
    q = applySearchAndStatus(q, params.search, params.status);
    q = applyExtraFilters(q, params);
    const { data, error, count } = await q.order('created_at', { ascending: false }).range(from, to);
    if (error) {
      console.error('[OrdersContext] Error querying orders:', error);
      return { rows: [], count: 0 };
    }
    return { rows: (data as Order[]) ?? [], count: count ?? 0 };
  }, []);

  const countOrders = useCallback(async (params: Omit<OrderQueryParams, 'from' | 'to'>) => {
    if (!supabase) return 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q: any = supabase.from('orders').select('id', { count: 'exact', head: true });
    q = applyScope(q, params.scope);
    q = applyVisibility(q, params.visibility);
    q = applySearchAndStatus(q, params.search, params.status);
    q = applyExtraFilters(q, params as OrderQueryParams);
    const { count, error } = await q;
    if (error) {
      console.error('[OrdersContext] Error counting orders:', error);
      return 0;
    }
    return count ?? 0;
  }, []);

  useEffect(() => {
    // Warte auf Authentifizierung bevor Bestellungen geladen werden
    if (!authLoading && user) {
      fetchOrders();
    } else if (!authLoading && !user) {
      setOrders([]);
      setActiveCount(0);
      setArchivedCount(0);
      setLoading(false);
    }
  }, [fetchOrders, authLoading, user]);

  // Automatisch Daten neu laden wenn Tab/Fenster wieder fokussiert wird (mit Throttle)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && user) {
        fetchOrders();
      }
    };
    
    // Nur visibilitychange, nicht focus (zu viele Events)
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchOrders, user]);

  // Loading ist true wenn Auth noch lädt ODER Bestellungen noch laden
  const isLoading = authLoading || loading;

  return (
    <OrdersContext.Provider value={{ orders, loading: isLoading, fetchOrders, activeCount, archivedCount, queryOrders, countOrders }}>
      {children}
    </OrdersContext.Provider>
  );
}

export function useOrdersContext() {
  const context = useContext(OrdersContext);
  if (context === undefined) {
    throw new Error('useOrdersContext must be used within an OrdersProvider');
  }
  return context;
}
