import { useState } from 'react';
import { Bell, CheckCircle, Loader2, RefreshCw, Wallet } from 'lucide-react';
import { useOpenAdvances, ADVANCE_REMINDER_DAYS, type OpenAdvance } from '@/hooks/useOpenAdvances';

const formatCurrency = (v: number) => v.toLocaleString('de-AT', { style: 'currency', currency: 'EUR' });

export function OpenAdvancesPanel({ enabled }: { enabled: boolean }) {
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
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Wallet className="w-5 h-5 text-primary" />
            Offene Vorschüsse
          </h2>
          <p className="text-sm text-muted-foreground text-pretty">
            Ausbezahlte Vorschüsse ohne Ausgaben-Abrechnung. Nach {ADVANCE_REMINDER_DAYS} Tagen wird der Empfänger automatisch erinnert.
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 px-3 py-2 text-sm border border-input rounded-lg hover:bg-muted transition-colors self-start">
          <RefreshCw className="w-4 h-4" />
          Aktualisieren
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-lg border border-border bg-card">
          <div className="text-2xl font-bold">{advances.length}</div>
          <div className="text-xs text-muted-foreground">Offen</div>
        </div>
        <div className="p-3 rounded-lg border border-border bg-card">
          <div className="text-2xl font-bold">{formatCurrency(total)}</div>
          <div className="text-xs text-muted-foreground">Summe</div>
        </div>
        <div className="p-3 rounded-lg border border-red-200 bg-red-50">
          <div className="text-2xl font-bold text-red-700">{overdue}</div>
          <div className="text-xs text-red-600">Über {ADVANCE_REMINDER_DAYS} Tage</div>
        </div>
      </div>

      {feedback && <p className="text-sm text-foreground bg-muted rounded-lg px-3 py-2">{feedback}</p>}
      {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

      {loading ?
      <div className="flex items-center justify-center py-10 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin mr-2" /> Lade Vorschüsse…
        </div> :
      advances.length === 0 ?
      <div className="flex flex-col items-center py-10 text-muted-foreground border border-dashed border-border rounded-lg">
          <CheckCircle className="w-8 h-8 text-green-600 mb-2" />
          Alle Vorschüsse sind abgerechnet.
        </div> :

      <div className="border border-border rounded-lg overflow-hidden bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium hidden md:table-cell">Zweck</th>
                <th className="px-3 py-2 font-medium text-right">Betrag</th>
                <th className="px-3 py-2 font-medium text-right">Tage</th>
                <th className="px-3 py-2 font-medium text-right">Erinnerung</th>
              </tr>
            </thead>
            <tbody>
              {advances.map((a) => {
              const isOverdue = a.days_since_paid >= ADVANCE_REMINDER_DAYS;
              return (
                <tr key={a.id} className="border-t border-border">
                    <td className="px-3 py-2">
                      <div className="font-medium">{a.creator_name}</div>
                      <div className="text-xs text-muted-foreground">
                        {a.reference_number}{a.recipient_name && a.recipient_name !== a.creator_name ? ` · an ${a.recipient_name}` : ''}
                      </div>
                    </td>
                    <td className="px-3 py-2 hidden md:table-cell text-muted-foreground">{a.purpose}</td>
                    <td className="px-3 py-2 text-right font-medium whitespace-nowrap">{formatCurrency(a.amount)}</td>
                    <td className="px-3 py-2 text-right">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${isOverdue ? 'bg-red-100 text-red-700' : 'bg-muted text-foreground'}`}>
                        {a.days_since_paid} {a.days_since_paid === 1 ? 'Tag' : 'Tage'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex flex-col items-end gap-1">
                        {a.advance_reminder_sent_at &&
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                            gesendet {new Date(a.advance_reminder_sent_at).toLocaleDateString('de-AT')}
                          </span>
                      }
                        <button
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
