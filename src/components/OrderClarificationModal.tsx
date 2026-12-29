import { useState } from 'react';
import { X, MessageSquareWarning, Send } from 'lucide-react';
import { useOrderClarifications } from '@/hooks/useOrderClarifications';

interface OrderClarificationModalProps {
  orderId: string;
  orderTitle: string;
  onClose: () => void;
  onChanged?: () => void;
}

const fmt = (d: string) =>
  new Date(d).toLocaleString('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function OrderClarificationModal({ orderId, orderTitle, onClose, onChanged }: OrderClarificationModalProps) {
  const { entries, addEntry } = useOrderClarifications(orderId);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!note.trim()) { setError('Bitte beschreiben, was zu klären ist.'); return; }
    setSaving(true);
    setError('');
    const res = await addEntry(note);
    setSaving(false);
    if (res.error) { setError(`Speichern fehlgeschlagen: ${res.error.message}`); return; }
    setNote('');
    onChanged?.();
  };

  return (
    <div data-ev-id="ev_klaerung_modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={(e) => e.stopPropagation()}>
      <div data-ev-id="ev_klaerung_box" className="bg-card rounded-xl border border-border p-6 w-full max-w-lg max-h-[85vh] flex flex-col">
        <div data-ev-id="ev_klaerung_head" className="flex items-start justify-between gap-3 mb-4">
          <div data-ev-id="ev_klaerung_head_text" className="flex items-center gap-3">
            <div data-ev-id="ev_klaerung_icon" className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
              <MessageSquareWarning className="w-5 h-5 text-amber-600" />
            </div>
            <div data-ev-id="ev_klaerung_titles">
              <h3 data-ev-id="ev_klaerung_title" className="text-lg font-semibold text-foreground">Klärung ausständig</h3>
              <p data-ev-id="ev_klaerung_sub" className="text-sm text-muted-foreground line-clamp-1">{orderTitle}</p>
            </div>
          </div>
          <button data-ev-id="ev_klaerung_close" onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted" title="Schließen">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p data-ev-id="ev_klaerung_hint" className="text-xs text-muted-foreground mb-3">
          Nur für Kommandant, Kdt-Stellvertreter und Admin sichtbar. Die Bestellung bleibt offen.
        </p>

        <div data-ev-id="ev_klaerung_list" className="flex-1 overflow-y-auto flex flex-col gap-2 mb-4">
          {entries.length === 0 ?
            <p data-ev-id="ev_klaerung_empty" className="text-sm text-muted-foreground py-4 text-center">Noch keine Einträge.</p> :
            entries.map((e) =>
              <div data-ev-id={`ev_klaerung_entry_${e.id}`} key={e.id} className="rounded-lg border border-border bg-muted/40 p-3">
                <div data-ev-id="ev_klaerung_entry_meta" className="flex items-center justify-between gap-2 text-xs text-muted-foreground mb-1">
                  <span data-ev-id="ev_klaerung_entry_author" className="font-medium text-foreground">{e.author_name || 'Unbekannt'}</span>
                  <span data-ev-id="ev_klaerung_entry_date">{fmt(e.created_at)}</span>
                </div>
                <p data-ev-id="ev_klaerung_entry_note" className="text-sm text-foreground whitespace-pre-wrap">{e.note}</p>
              </div>
            )}
        </div>

        <textarea data-ev-id="ev_klaerung_input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder="Was ist zu klären?"
          className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground mb-2" />
        {error && <p data-ev-id="ev_klaerung_error" className="text-sm text-red-600 mb-2">{error}</p>}
        <div data-ev-id="ev_klaerung_actions" className="flex justify-end gap-2">
          <button data-ev-id="ev_klaerung_cancel" onClick={onClose} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground">Schließen</button>
          <button data-ev-id="ev_klaerung_save" onClick={handleSubmit} disabled={saving || !note.trim()} className="flex items-center gap-2 px-4 py-2 text-sm bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-700 disabled:opacity-50">
            <Send className="w-4 h-4" />
            {saving ? 'Speichert …' : 'Eintrag hinzufügen'}
          </button>
        </div>
      </div>
    </div>
  );
}
