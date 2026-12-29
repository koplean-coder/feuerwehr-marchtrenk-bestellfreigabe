import { useMemo, useState } from 'react';
import {
  Calendar, Users, Download, Trash2, Send, CheckCircle, XCircle, Clock,
  ChevronDown, ChevronRight, MailCheck, MailX, Loader2 } from
'lucide-react';
import type { EventParticipation } from '@/hooks/useEventParticipations';

interface Props {
  entries: EventParticipation[];
  currentUserId?: string;
  isAdmin: boolean;
  canApprove: boolean;
  canDelete: boolean;
  canGeneratePdf: boolean;
  onOpen: (entry: EventParticipation) => void;
  onApprove: (entry: EventParticipation) => void;
  onReject: (entry: EventParticipation) => void;
  onDelete: (id: string) => void;
  onDownload: (entry: EventParticipation) => void;
  onSubmit: (id: string) => void;
  activeStatus?: string | null;
}

type Chip = 'all' | 'mine' | 'approval';

const fmtDate = (d: string) => new Date(d).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const fmtMoney = (v: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(v) || 0);

const ACCENTS: Record<string, string> = {
  draft: 'border-l-gray-400',
  submitted: 'border-l-orange-400',
  approved: 'border-l-green-500',
  rejected: 'border-l-red-500',
};

export function EventParticipationGroupedList({
  entries, currentUserId, isAdmin, canApprove, canDelete, canGeneratePdf,
  onOpen, onApprove, onReject, onDelete, onDownload, onSubmit, activeStatus,
}: Props) {
  const [chip, setChip] = useState<Chip>('all');
  const [open, setOpen] = useState<Record<string, boolean>>({ approved: false, rejected: false });
  const [onlyMineInGroups, setOnlyMineInGroups] = useState(false);

  const isMine = (e: EventParticipation) => !!currentUserId && e.created_by === currentUserId;

  const visible = useMemo(() => {
    if (chip === 'mine') return entries.filter(isMine);
    if (chip === 'approval') return entries.filter((e) => e.status === 'submitted' && !isMine(e));
    return entries;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, chip, currentUserId]);

  const myDrafts = visible.filter((e) => e.status === 'draft' && isMine(e));
  const mySubmitted = visible.filter((e) => e.status === 'submitted' && isMine(e));
  const toApprove = visible.filter((e) => e.status === 'submitted' && !isMine(e));
  const approvedAll = visible.filter((e) => e.status === 'approved');
  const rejectedAll = visible.filter((e) => e.status === 'rejected');
  const approved = onlyMineInGroups ? approvedAll.filter(isMine) : approvedAll;
  const rejected = onlyMineInGroups ? rejectedAll.filter(isMine) : rejectedAll;

  const renderRow = (entry: EventParticipation) => {
    const mine = isMine(entry);
    const canAct = canApprove && (entry.created_by !== currentUserId || isAdmin);
    return (
      <div data-ev-id="ev_febf330d5b"
        key={entry.id}
        onClick={() => onOpen(entry)}
        className={`flex items-center gap-3 px-4 py-3 bg-card hover:bg-muted/40 transition-colors cursor-pointer border-l-4 ${ACCENTS[entry.status] || 'border-l-border'}`}>

        <div data-ev-id="ev_06a532584f" className="flex-1 min-w-0">
          <div data-ev-id="ev_e10d9ef5ce" className="flex items-center gap-2 flex-wrap">
            <span data-ev-id="ev_aeb91f8be1" className="font-mono text-xs text-muted-foreground">{entry.reference_number}</span>
            <span data-ev-id="ev_2c28c69975" className="font-medium truncate">{entry.event_name}</span>
            {mine && <span data-ev-id="ev_bbefb9096b" className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[11px] font-medium">Mein Antrag</span>}
          </div>
          <div data-ev-id="ev_ac1d84470e" className="flex items-center gap-2 mt-1 text-sm text-muted-foreground flex-wrap">
            <span data-ev-id="ev_c947ff887b">{fmtDate(entry.event_date)}</span>
            <span data-ev-id="ev_2ea01c955d">·</span>
            <span data-ev-id="ev_96f07a9d61">{entry.max_participants} TN</span>
            <span data-ev-id="ev_a98025a688">·</span>
            <span data-ev-id="ev_79157f8d73">Kosten {fmtMoney(Number(entry.confirmed_amount ?? entry.estimated_costs))}</span>
            {entry.verpflegung_requested &&
            <>
                <span data-ev-id="ev_0aa92ac5c0">·</span>
                <span data-ev-id="ev_700381ceca">Verpflegung {fmtMoney(Number(entry.verpflegung_amount) || 0)}</span>
                <span data-ev-id="ev_00f03b5db7" className={`px-2 py-0.5 rounded-full text-xs font-medium ${
              entry.verpflegung_status === 'approved' ? 'bg-green-100 text-green-700' :
              entry.verpflegung_status === 'rejected' ? 'bg-red-100 text-red-700' :
              'bg-amber-100 text-amber-700'}`
              }>
                  {entry.verpflegung_status === 'approved' ? `Genehmigt – ${fmtMoney(Number(entry.verpflegung_amount) || 0)}` :
                entry.verpflegung_status === 'rejected' ? 'Abgelehnt' : 'Genehmigung ausständig'}
                </span>
              </>
            }
            {entry.email_status === 'sent' && <MailCheck className="w-3.5 h-3.5 text-green-600" />}
            {entry.email_status === 'failed' && <MailX className="w-3.5 h-3.5 text-red-500" />}
            {entry.email_status === 'pending' && <Loader2 className="w-3.5 h-3.5 text-amber-500 animate-spin" />}
          </div>
          {entry.status === 'rejected' && entry.rejection_reason &&
          <p data-ev-id="ev_cbfc265b77" className="text-sm text-red-600 mt-1">Grund: {entry.rejection_reason}</p>
          }
        </div>

        <div data-ev-id="ev_b35c85c785" className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          {entry.status === 'draft' && mine &&
          <button data-ev-id="ev_e0ee6a2e2a" onClick={() => onSubmit(entry.id)} className="p-2 hover:bg-orange-100 rounded-lg text-orange-600" title="Einreichen"><Send className="w-4 h-4" /></button>
          }
          {entry.status === 'submitted' && canAct &&
          <>
              <button data-ev-id="ev_f0b69a12ff" onClick={() => onApprove(entry)} className="p-2 hover:bg-green-100 rounded-lg text-green-600" title="Freigeben"><CheckCircle className="w-4 h-4" /></button>
              <button data-ev-id="ev_69f12cd7e5" onClick={() => onReject(entry)} className="p-2 hover:bg-red-100 rounded-lg text-red-600" title="Ablehnen"><XCircle className="w-4 h-4" /></button>
            </>
          }
          {entry.status === 'approved' && canGeneratePdf &&
          <button data-ev-id="ev_f1aac92c79" onClick={() => onDownload(entry)} className="p-2 hover:bg-muted rounded-lg" title="PDF herunterladen"><Download className="w-4 h-4" /></button>
          }
          {canDelete && entry.status !== 'draft' &&
          <button data-ev-id="ev_ccdf1f413c" onClick={() => onDelete(entry.id)} className="p-2 hover:bg-red-100 rounded-lg text-red-600" title="Löschen"><Trash2 className="w-4 h-4" /></button>
          }
          {canDelete && entry.status === 'draft' &&
          <button data-ev-id="ev_29c188479a" onClick={() => onDelete(entry.id)} className="p-2 hover:bg-red-100 rounded-lg text-red-600" title="Löschen"><Trash2 className="w-4 h-4" /></button>
          }
        </div>
      </div>);
  };

  const section = (
    key: string,
    title: string,
    items: EventParticipation[],
    opts: { collapsible?: boolean; dotClass: string; icon?: React.ReactNode } = { dotClass: 'bg-gray-400' },
  ) => {
    if (items.length === 0) return null;
    const isOpen = opts.collapsible ? (!!open[key] || activeStatus === key) : true;
    return (
      <div data-ev-id="ev_1f0f594efd" key={key} className="border border-border rounded-xl overflow-hidden bg-card">
        <button data-ev-id="ev_293d7e07fc"
          type="button"
          onClick={() => opts.collapsible && setOpen((p) => ({ ...p, [key]: !p[key] }))}
          className={`w-full px-4 py-3 flex items-center gap-2 bg-muted/30 text-left ${opts.collapsible ? 'hover:bg-muted/60 cursor-pointer' : 'cursor-default'}`}>

          {opts.collapsible ?
          isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" /> :
          <span data-ev-id="ev_bd926ea5af" className={`w-2.5 h-2.5 rounded-full ${opts.dotClass}`} />}
          <h3 data-ev-id="ev_6058f22ca2" className="font-semibold">{title}</h3>
          {opts.collapsible && canApprove &&
          <span data-ev-id="ev_05b80fda07"
            role="button"
            tabIndex={0}
            onClick={(e) => { e.stopPropagation(); setOnlyMineInGroups((v) => !v); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setOnlyMineInGroups((v) => !v); } }}
            title={onlyMineInGroups ? 'Klicken, um alle Anträge anzuzeigen' : 'Klicken, um nur meine eigenen Anträge anzuzeigen'}
            className={`ml-2 px-2 py-0.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
            onlyMineInGroups ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border text-muted-foreground hover:bg-muted'}`
            }>
              Nur meine
            </span>
          }
          <span data-ev-id="ev_c1a15a03e3" className="ml-auto text-sm text-muted-foreground">{items.length} {items.length === 1 ? 'Eintrag' : 'Einträge'}</span>
        </button>
        {isOpen && <div data-ev-id="ev_1f1d1c5773" className="divide-y divide-border">{items.map(renderRow)}</div>}
      </div>);
  };

  return (
    <div data-ev-id="ev_62ced0ca72" className="space-y-4">
      {/* Filter-Chips */}
      <div data-ev-id="ev_cd1f77dbf1" className="flex flex-wrap gap-2">
        {([
          { id: 'all', label: 'Alle' },
          { id: 'mine', label: 'Meine' },
          ...(canApprove ? [{ id: 'approval', label: 'Zur Freigabe' }] : []),
        ] as { id: Chip; label: string }[]).map((c) =>
        <button data-ev-id="ev_92e4ec3b3d"
          key={c.id}
          type="button"
          onClick={() => setChip(c.id)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
          chip === c.id ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border hover:bg-muted'}`
          }>
            {c.label}
          </button>
        )}
      </div>

      {section('myDrafts', 'Meine Entwürfe', myDrafts, { dotClass: 'bg-gray-400' })}
      {section('mySubmitted', 'Meine eingereichten Anträge', mySubmitted, { dotClass: 'bg-orange-400' })}
      {section('toApprove', 'Eingereicht zur Freigabe', toApprove, { dotClass: 'bg-orange-400' })}
      {section('approved', 'Genehmigt', approved, { collapsible: true, dotClass: 'bg-green-500' })}
      {section('rejected', 'Abgelehnt', rejected, { collapsible: true, dotClass: 'bg-red-500' })}

      {myDrafts.length + mySubmitted.length + toApprove.length + approved.length + rejected.length === 0 &&
      <div data-ev-id="ev_416685cc4f" className="text-center py-10 text-muted-foreground text-sm">Keine Anträge in dieser Auswahl</div>
      }
    </div>);
}
