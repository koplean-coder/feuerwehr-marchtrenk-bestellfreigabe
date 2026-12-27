import { useState } from 'react';
import { Bell, CheckCircle, Loader2, RefreshCw, Wallet } from 'lucide-react';
import { useOpenAdvances, ADVANCE_REMINDER_DAYS, type OpenAdvance } from '@/hooks/useOpenAdvances';

const formatCurrency = (v: number) => v.toLocaleString('de-AT', { style: 'currency', currency: 'EUR' });

export function OpenAdvancesPanel({ enabled }: {enabled: boolean;}) {
  const { advances, loading, error, refetch, remind } = useOpenAdvances(enabled);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const total = advances.reduce((s, a) => s + a.amount, 0);
  const overdue = advances.filter((a) => a.days_since_paid >= ADVANCE_REMINDER_DAYS).length;

  const handleRemind = async (a: OpenAdvance) => {
    setSendingId(a.id);
    const ok = await remind(a);
    setSendingId(null);
    setFeedback(ok ? `Erinnerung an ${a.creator_name} gesendet.` : 'Erinnerung konnte nicht gesendet werden.');
  };

  return (
    <div data-ev-id="ev_2a501a9071" className="flex flex-col gap-4">
      <div data-ev-id="ev_8a3b12d147" className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div data-ev-id="ev_68d13910b4">
          <h2 data-ev-id="ev_8cce38c907" className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Wallet className="w-5 h-5 text-primary" />
            Offene Vorschüsse
          </h2>
          <p data-ev-id="ev_0e5896dcd6" className="text-sm text-muted-foreground text-pretty">
            Ausbezahlte Vorschüsse ohne Ausgaben-Abrechnung. Nach {ADVANCE_REMINDER_DAYS} Tagen wird der Empfänger automatisch erinnert.
          </p>
        </div>
        <button data-ev-id="ev_f8ead9bcd8"
        onClick={() => refetch()}
        className="flex items-center gap-2 px-3 py-2 text-sm border border-input rounded-lg hover:bg-muted transition-colors self-start">
          <RefreshCw className="w-4 h-4" />
          Aktualisieren
        </button>
      </div>

      <div data-ev-id="ev_c487ce4ed7" className="grid grid-cols-3 gap-3">
        <div data-ev-id="ev_e570da6146" className="p-3 rounded-lg border border-border bg-card">
          <div data-ev-id="ev_1da746f323" className="text-2xl font-bold">{advances.length}</div>
          <div data-ev-id="ev_fe18e349c5" className="text-xs text-muted-foreground">Offen</div>
        </div>
        <div data-ev-id="ev_395b816ad7" className="p-3 rounded-lg border border-border bg-card">
          <div data-ev-id="ev_b062451ef2" className="text-2xl font-bold">{formatCurrency(total)}</div>
          <div data-ev-id="ev_715173629b" className="text-xs text-muted-foreground">Summe</div>
        </div>
        <div data-ev-id="ev_9f7dc976c5" className="p-3 rounded-lg border border-red-200 bg-red-50">
          <div data-ev-id="ev_2b6e2805c2" className="text-2xl font-bold text-red-700">{overdue}</div>
          <div data-ev-id="ev_bf9a4ca8fb" className="text-xs text-red-600">Über {ADVANCE_REMINDER_DAYS} Tage</div>
        </div>
      </div>

      {feedback && <p data-ev-id="ev_2df6f90e6c" className="text-sm text-foreground bg-muted rounded-lg px-3 py-2">{feedback}</p>}
      {error && <p data-ev-id="ev_e33abea2a7" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

      {loading ?
      <div data-ev-id="ev_fa6df44e21" className="flex items-center justify-center py-10 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin mr-2" /> Lade Vorschüsse…
        </div> :
      advances.length === 0 ?
      <div data-ev-id="ev_a12684f33c" className="flex flex-col items-center py-10 text-muted-foreground border border-dashed border-border rounded-lg">
          <CheckCircle className="w-8 h-8 text-green-600 mb-2" />
          Alle Vorschüsse sind abgerechnet.
        </div> :

      <div data-ev-id="ev_6041a31d1e" className="border border-border rounded-lg overflow-hidden bg-card">
          <table data-ev-id="ev_fa954f9f5d" className="w-full text-sm">
            <thead data-ev-id="ev_47564b1c57" className="bg-muted/60 text-left text-xs text-muted-foreground">
              <tr data-ev-id="ev_411694b82d">
                <th data-ev-id="ev_9082f51aa0" className="px-3 py-2 font-medium">Name</th>
                <th data-ev-id="ev_71f802ee0d" className="px-3 py-2 font-medium hidden md:table-cell">Zweck</th>
                <th data-ev-id="ev_66e78fa686" className="px-3 py-2 font-medium text-right">Betrag</th>
                <th data-ev-id="ev_765b6c14da" className="px-3 py-2 font-medium text-right">Tage</th>
                <th data-ev-id="ev_fc95e085d4" className="px-3 py-2 font-medium text-right">Erinnerung</th>
              </tr>
            </thead>
            <tbody data-ev-id="ev_dfb2aca711">
              {advances.map((a) => {
              const isOverdue = a.days_since_paid >= ADVANCE_REMINDER_DAYS;
              return (
                <tr data-ev-id="ev_4037054abc" key={a.id} className="border-t border-border">
                    <td data-ev-id="ev_d1401f6942" className="px-3 py-2">
                      <div data-ev-id="ev_4a4e175ff7" className="font-medium">{a.creator_name}</div>
                      <div data-ev-id="ev_963b993883" className="text-xs text-muted-foreground">
                        {a.reference_number}{a.recipient_name && a.recipient_name !== a.creator_name ? ` · an ${a.recipient_name}` : ''}
                      </div>
                    </td>
                    <td data-ev-id="ev_403d4f597f" className="px-3 py-2 hidden md:table-cell text-muted-foreground">{a.purpose}</td>
                    <td data-ev-id="ev_984b6be606" className="px-3 py-2 text-right font-medium whitespace-nowrap">{formatCurrency(a.amount)}</td>
                    <td data-ev-id="ev_34b8fca9a5" className="px-3 py-2 text-right">
                      <span data-ev-id="ev_70af8d5fb6" className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${isOverdue ? 'bg-red-100 text-red-700' : 'bg-muted text-foreground'}`}>
                        {a.days_since_paid} {a.days_since_paid === 1 ? 'Tag' : 'Tage'}
                      </span>
                    </td>
                    <td data-ev-id="ev_2202e14422" className="px-3 py-2 text-right">
                      <div data-ev-id="ev_8a040ca75d" className="flex flex-col items-end gap-1">
                        {a.advance_reminder_sent_at &&
                      <span data-ev-id="ev_52e671bba7" className="text-xs text-muted-foreground whitespace-nowrap">
                            gesendet {new Date(a.advance_reminder_sent_at).toLocaleDateString('de-AT')}
                          </span>
                      }
                        <button data-ev-id="ev_f6d45e4fe9"
                      onClick={() => handleRemind(a)}
                      disabled={sendingId === a.id}
                      className="flex items-center gap-1 px-2 py-1 text-xs border border-input rounded-md hover:bg-muted disabled:opacity-50">
                          {sendingId === a.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Bell className="w-3 h-3" />}
                          {a.advance_reminder_sent_at ? 'Erneut' : 'Erinnern'}
                        </button>
                      </div>
                    </td>
                  </tr>);
            })}
            </tbody>
          </table>
        </div>
      }
    </div>);
}