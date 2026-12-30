import { useEffect, useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Btn, Sheet, inputClass } from '@/components/veranstaltungen/ui';
import { useFunktionLabels } from '@/components/veranstaltungen/funktionen';
import {
  funktionText, initialen, istErweitertesKommando, istKommandoPerson, normalisiere,
  type ProfileLite,
} from '@/components/veranstaltungen/utils';

export interface PersonenAuswahlProps {
  open: boolean;
  title: string;
  mode: 'single' | 'multi';
  profiles: ProfileLite[];
  value: string[];
  onConfirm: (ids: string[]) => void;
  onClose: () => void;
  /** Nicht wählbare Personen mit Hinweistext (z. B. „schon dabei“). */
  gesperrt?: Record<string, string>;
  /** Nur diese Personen anbieten (z. B. freigegebene Personen der Veranstaltung). */
  nurIds?: string[];
  allowNone?: boolean;
  noneLabel?: string;
  schnellwahl?: boolean;
  fruehere?: { id: string; name: string }[];
  confirmLabel?: (n: number) => string;
  busy?: boolean;
}

export function PersonenAuswahl({
  open, title, mode, profiles, value, onConfirm, onClose, gesperrt, nurIds,
  allowNone, noneLabel = '– niemand –', schnellwahl, fruehere, confirmLabel, busy,
}: PersonenAuswahlProps) {
  const [suche, setSuche] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  const [inaktive, setInaktive] = useState(false);
  const [frueherId, setFrueherId] = useState('');
  const [laedtFrueher, setLaedtFrueher] = useState(false);
  const funktionLabels = useFunktionLabels();

  useEffect(() => {
    if (!open) return;
    setSel(value);
    setSuche('');
    setFrueherId('');
  }, [open, value]);

  const basis = useMemo(
    () => profiles.filter((p) => !nurIds || nurIds.includes(p.id)),
    [profiles, nurIds],
  );
  const hatInaktive = useMemo(() => basis.some((p) => p.is_active === false), [basis]);

  const q = normalisiere(suche.trim());
  const sichtbar = useMemo(() => {
    const gefiltert = basis.filter((p) => {
      const locked = !!gesperrt?.[p.id];
      if (!locked && !inaktive && p.is_active === false) return false;
      return !q || normalisiere(p.full_name).includes(q);
    });
    return [...gefiltert].sort((a, b) => {
      const la = gesperrt?.[a.id] ? 1 : 0;
      const lb = gesperrt?.[b.id] ? 1 : 0;
      if (la !== lb) return la - lb;
      return a.full_name.localeCompare(b.full_name, 'de');
    });
  }, [basis, gesperrt, inaktive, q]);

  const waehlbar = useMemo(
    () => basis.filter((p) => !gesperrt?.[p.id] && (inaktive || p.is_active !== false)),
    [basis, gesperrt, inaktive],
  );

  const toggle = (id: string) => {
    if (gesperrt?.[id]) return;
    if (mode === 'single') { onConfirm([id]); return; }
    setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  const gruppe = (pruefen: (p: ProfileLite) => boolean) => {
    const ids = waehlbar.filter(pruefen).map((p) => p.id);
    if (ids.length === 0) return;
    const alle = ids.every((id) => sel.includes(id));
    setSel((s) => (alle ? s.filter((x) => !ids.includes(x)) : Array.from(new Set([...s, ...ids]))));
  };

  const ausFrueher = async (eventId: string) => {
    setFrueherId(eventId);
    if (!eventId || !supabase) return;
    setLaedtFrueher(true);
    try {
      const { data } = await supabase.from('event_members')
        .select('user_id').eq('event_id', eventId).eq('status', 'freigegeben');
      const ids = ((data ?? []) as { user_id: string }[])
        .map((r) => r.user_id)
        .filter((id) => waehlbar.some((p) => p.id === id));
      setSel((s) => Array.from(new Set([...s, ...ids])));
    } finally {
      setLaedtFrueher(false);
    }
  };

  return (
    <Sheet
      open={open}
      title={title}
      onClose={onClose}
      footer={
        mode === 'multi' ? (
          <div data-ev-id="ev_pa_footer" className="flex flex-col gap-2">
            {sel.length > 0 ? (
              <div data-ev-id="ev_pa_chips" className="flex flex-wrap gap-1.5">
                {sel.map((id) => {
                  const p = profiles.find((x) => x.id === id);
                  return (
                    <span data-ev-id="ev_pa_chip" key={id} className="inline-flex items-center gap-1 rounded-full bg-muted py-1 pl-2.5 pr-1 text-xs">
                      {p ? p.full_name : 'Unbekannt'}
                      <button data-ev-id="ev_pa_chipx" type="button" aria-label="Entfernen"
                        onClick={() => setSel((s) => s.filter((x) => x !== id))}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-background">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  );
                })}
              </div>
            ) : null}
            <Btn onClick={() => onConfirm(sel)} disabled={sel.length === 0 || busy} className="w-full">
              {confirmLabel ? confirmLabel(sel.length) : `${sel.length} auswählen`}
            </Btn>
          </div>
        ) : (
          <div data-ev-id="ev_pa_footer_single" className="flex justify-end">
            <Btn variant="ghost" onClick={onClose}>Abbrechen</Btn>
          </div>
        )
      }
    >
      <div data-ev-id="ev_pa_body" className="flex flex-col gap-3">
        <div data-ev-id="ev_pa_search" className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input data-ev-id="ev_pa_input"
            className={`${inputClass} pl-9`}
            placeholder="Name suchen …"
            value={suche}
            onChange={(e) => setSuche(e.target.value)}
            autoFocus
          />
        </div>

        {mode === 'multi' && schnellwahl ? (
          <div data-ev-id="ev_pa_schnell" className="flex flex-col gap-2 rounded-lg border border-border p-2">
            <div data-ev-id="ev_pa_schnell_btns" className="flex flex-wrap gap-2">
              <Btn size="sm" variant="outline" onClick={() => gruppe(istKommandoPerson)}>Kommando</Btn>
              <Btn size="sm" variant="outline" onClick={() => gruppe(istErweitertesKommando)}>Erweitertes Kommando</Btn>
              <Btn size="sm" variant="outline" onClick={() => gruppe(() => true)}>Alle</Btn>
            </div>
            {fruehere && fruehere.length > 0 ? (
              <label data-ev-id="ev_pa_frueher" className="flex flex-col gap-1 text-xs text-muted-foreground">
                Wie bei früherer Veranstaltung
                <select data-ev-id="ev_pa_frueher_sel" className={inputClass} value={frueherId}
                  onChange={(e) => ausFrueher(e.target.value)} disabled={laedtFrueher}>
                  <option data-ev-id="ev_pa_frueher_opt" value="">Veranstaltung wählen …</option>
                  {fruehere.map((e) => (
                    <option data-ev-id="ev_pa_frueher_opt2" key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>
        ) : null}

        {hatInaktive ? (
          <label data-ev-id="ev_pa_inaktiv" className="flex min-h-11 items-center gap-2 text-xs text-muted-foreground">
            <input data-ev-id="ev_pa_inaktiv_cb" type="checkbox" className="h-4 w-4"
              checked={inaktive} onChange={(e) => setInaktive(e.target.checked)} />
            Inaktive/Testkonten anzeigen
          </label>
        ) : null}

        {mode === 'single' && allowNone ? (
          <button data-ev-id="ev_pa_none" type="button" onClick={() => onConfirm([])}
            className="flex min-h-11 w-full items-center gap-3 rounded-lg border border-border px-3 text-left text-sm hover:bg-muted">
            <span data-ev-id="ev_pa_none_c" className="flex h-5 w-5 items-center justify-center rounded-full border border-muted-foreground/40" />
            {noneLabel}
          </button>
        ) : null}

        <div data-ev-id="ev_pa_list" role="listbox" aria-multiselectable={mode === 'multi'} className="flex flex-col gap-0.5">
          {sichtbar.length === 0 ? (
            <p data-ev-id="ev_pa_empty" className="py-6 text-center text-sm text-muted-foreground">Keine Person gefunden.</p>
          ) : sichtbar.map((p) => {
            const locked = !!gesperrt?.[p.id];
            const aktiv = sel.includes(p.id);
            return (
              <button data-ev-id="ev_pa_row" key={p.id} type="button" role="option" aria-selected={aktiv}
                disabled={locked} onClick={() => toggle(p.id)}
                className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition ${
                  locked ? 'cursor-not-allowed opacity-50' : 'hover:bg-muted'
                }`}>
                <span data-ev-id="ev_pa_check" className={`flex h-5 w-5 shrink-0 items-center justify-center border ${
                  mode === 'multi' ? 'rounded' : 'rounded-full'
                } ${aktiv ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40'}`}>
                  {aktiv ? <Check className="h-3.5 w-3.5" /> : null}
                </span>
                <span data-ev-id="ev_pa_av" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {initialen(p.full_name)}
                </span>
                <span data-ev-id="ev_pa_txt" className="min-w-0 flex-1">
                  <span data-ev-id="ev_pa_name" className="block truncate text-sm font-medium">{p.full_name}</span>
                  <span data-ev-id="ev_pa_fn" className="block truncate text-xs text-muted-foreground">
                    {funktionText(p, funktionLabels) || 'Mitglied'}
                  </span>
                </span>
                {locked ? (
                  <span data-ev-id="ev_pa_locked" className="shrink-0 text-xs text-muted-foreground">{gesperrt?.[p.id]}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}
