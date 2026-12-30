import { ReactNode, useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div data-ev-id="ev_847c6ba40d" className={`rounded-xl border border-border bg-card text-card-foreground ${className}`}>
      {children}
    </div>
  );
}

type BtnVariant = 'primary' | 'ghost' | 'outline' | 'danger' | 'success';

export function Btn({
  children, onClick, variant = 'primary', disabled, type = 'button', className = '', title, size = 'md',
}: {
  children: ReactNode; onClick?: () => void; variant?: BtnVariant; disabled?: boolean;
  type?: 'button' | 'submit'; className?: string; title?: string; size?: 'md' | 'sm';
}) {
  const styles: Record<BtnVariant, string> = {
    primary: 'bg-primary text-primary-foreground hover:opacity-90',
    ghost: 'bg-transparent text-foreground hover:bg-muted',
    outline: 'border border-border bg-card text-foreground hover:bg-muted',
    danger: 'bg-destructive text-destructive-foreground hover:opacity-90',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700',
  };
  const sizeCls = size === 'sm' ? 'px-2 text-xs' : 'px-4 text-sm';
  return (
    <button data-ev-id="ev_1dc80424a8"
      type={type}
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${sizeCls} ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

/** Unauffälliger Textknopf für Löschen o. Ä. */
export function TextBtn({
  children, onClick, tone = 'muted', className = '',
}: { children: ReactNode; onClick?: () => void; tone?: 'muted' | 'danger'; className?: string }) {
  return (
    <button data-ev-id="ev_2f2b3b4ccf"
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-11 items-center gap-1 text-xs underline ${
        tone === 'danger' ? 'text-destructive' : 'text-muted-foreground'
      } ${className}`}
    >
      {children}
    </button>
  );
}

function useEscape(open: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onEscape(); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onEscape]);
}

/** Vollbild-Dialog am Handy, zentriert am Desktop, mit fester Knopfleiste. */
export function Sheet({
  open, title, onClose, children, footer, dirty,
}: {
  open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; dirty?: boolean;
}) {
  const [warn, setWarn] = useState(false);
  const versuch = () => { if (dirty) setWarn(true); else onClose(); };
  useEscape(open, versuch);
  useEffect(() => { if (!open) setWarn(false); }, [open]);
  if (!open) return null;
  return (
    <div data-ev-id="ev_c6afa2aa55"
      className="fixed inset-0 z-[60] flex flex-col bg-card sm:items-center sm:justify-center sm:bg-black/50"
      onClick={versuch}
    >
      <div data-ev-id="ev_53ad25f6e1"
        className="flex h-full w-full flex-col bg-card sm:h-auto sm:max-h-[90vh] sm:max-w-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div data-ev-id="ev_e918035c7b" className="flex flex-none items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 data-ev-id="ev_9a7658eefd" className="text-base font-semibold text-balance">{title}</h2>
          <button data-ev-id="ev_55f8281fc3"
            type="button"
            onClick={versuch}
            aria-label="Schließen"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div data-ev-id="ev_a1bca0610a" className="flex-1 overflow-y-auto px-4 py-4">
          {warn ? (
            <div data-ev-id="ev_2dc3fa6e50" className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <span data-ev-id="ev_6c1c6c8c52" className="flex-1">Eingaben sind noch nicht gespeichert.</span>
              <Btn variant="ghost" onClick={() => setWarn(false)}>Weiter bearbeiten</Btn>
              <Btn variant="danger" onClick={onClose}>Verwerfen</Btn>
            </div>
          ) : null}
          {children}
        </div>
        {footer ? <div data-ev-id="ev_33ba494f03" className="flex-none border-t border-border bg-card px-4 py-3">{footer}</div> : null}
      </div>
    </div>
  );
}

/** Rückfrage im Portaldesign (ersetzt window.confirm). */
export function Bestaetigung({
  open, title, text, children, confirmLabel = 'OK', cancelLabel = 'Zurück',
  variant = 'primary', onConfirm, onCancel,
}: {
  open: boolean; title: string; text?: string; children?: ReactNode;
  confirmLabel?: string; cancelLabel?: string; variant?: BtnVariant;
  onConfirm: () => void; onCancel: () => void;
}) {
  useEscape(open, onCancel);
  if (!open) return null;
  return (
    <div data-ev-id="ev_1beea23e99" className="fixed inset-0 z-[70] flex flex-col bg-card sm:items-center sm:justify-center sm:bg-black/50" onClick={onCancel}>
      <div data-ev-id="ev_7802b2b15a"
        className="flex h-full w-full flex-col bg-card sm:h-auto sm:max-h-[90vh] sm:max-w-md sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div data-ev-id="ev_253bb82168" className="flex-none border-b border-border px-4 py-3">
          <h2 data-ev-id="ev_0a37978d30" className="text-base font-semibold text-balance">{title}</h2>
        </div>
        <div data-ev-id="ev_92de238489" className="flex-1 overflow-y-auto px-4 py-4 text-sm">
          {text ? <p data-ev-id="ev_d35486cc2f" className="text-pretty">{text}</p> : null}
          {children}
        </div>
        <div data-ev-id="ev_f548bc0aa2" className="flex flex-none flex-col-reverse gap-2 border-t border-border px-4 py-3 sm:flex-row sm:justify-end">
          <Btn variant="ghost" onClick={onCancel}>{cancelLabel}</Btn>
          <Btn variant={variant} onClick={onConfirm}>{confirmLabel}</Btn>
        </div>
      </div>
    </div>
  );
}

/** Eingabedialog im Portaldesign (ersetzt window.prompt). */
export function EingabeDialog({
  open, title, label, wert, onChange, onConfirm, onCancel, confirmLabel = 'Speichern',
}: {
  open: boolean; title: string; label: string; wert: string; onChange: (v: string) => void;
  onConfirm: () => void; onCancel: () => void; confirmLabel?: string;
}) {
  useEscape(open, onCancel);
  if (!open) return null;
  return (
    <div data-ev-id="ev_e45ddb6a11" className="fixed inset-0 z-[70] flex flex-col bg-card sm:items-center sm:justify-center sm:bg-black/50" onClick={onCancel}>
      <div data-ev-id="ev_6115b5fb76"
        className="flex h-full w-full flex-col bg-card sm:h-auto sm:max-h-[90vh] sm:max-w-md sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div data-ev-id="ev_b071597645" className="flex-none border-b border-border px-4 py-3">
          <h2 data-ev-id="ev_2b3d1ff0dc" className="text-base font-semibold text-balance">{title}</h2>
        </div>
        <div data-ev-id="ev_c7c00438de" className="flex-1 overflow-y-auto px-4 py-4">
          <Feld label={label}>
            <input data-ev-id="ev_bedbced71b" autoFocus className={inputClass} value={wert} onChange={(e) => onChange(e.target.value)} />
          </Feld>
        </div>
        <div data-ev-id="ev_e619a02951" className="flex flex-none flex-col-reverse gap-2 border-t border-border px-4 py-3 sm:flex-row sm:justify-end">
          <Btn variant="ghost" onClick={onCancel}>Abbrechen</Btn>
          <Btn onClick={onConfirm} disabled={!wert.trim()}>{confirmLabel}</Btn>
        </div>
      </div>
    </div>
  );
}

export function Tabs({
  tabs, value, onChange,
}: { tabs: { key: string; label: string; count?: number }[]; value: string; onChange: (k: string) => void }) {
  return (
    <div data-ev-id="ev_92b6c0df65" className="-mx-4 flex gap-1 overflow-x-auto px-4 border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0">
      {tabs.map((t) => (
        <button data-ev-id="ev_9aadd2a257"
          key={t.key}
          type="button"
          onClick={() => onChange(t.key)}
          className={`min-h-11 shrink-0 whitespace-nowrap border-b-2 px-3 text-sm font-medium transition ${
            value === t.key
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          {t.label}
          {typeof t.count === 'number' ? <span data-ev-id="ev_0d8dd770d5" className="ml-1 text-xs opacity-70">({t.count})</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Progress({ value, className = '' }: { value: number; className?: string }) {
  return (
    <div data-ev-id="ev_ca2861a5c3" className={`h-2 w-full overflow-hidden rounded-full bg-muted ${className}`}>
      <div data-ev-id="ev_d52f8aebe0" className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'ok' | 'warn' | 'danger' | 'info' }) {
  const tones: Record<string, string> = {
    neutral: 'bg-muted text-muted-foreground',
    ok: 'bg-emerald-100 text-emerald-800',
    warn: 'bg-amber-100 text-amber-800',
    danger: 'bg-red-100 text-red-800',
    info: 'bg-blue-100 text-blue-800',
  };
  return (
    <span data-ev-id="ev_7e0a0ab989" className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Fehler({ text, onClose }: { text: string | null; onClose?: () => void }) {
  if (!text) return null;
  return (
    <div data-ev-id="ev_4495d3b03b" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span data-ev-id="ev_37716d56e0" className="flex-1 text-pretty">{text}</span>
      {onClose ? (
        <button data-ev-id="ev_c30b35784b" type="button" onClick={onClose} aria-label="Meldung schließen" className="text-red-700">
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}

export function Feld({
  label, children, hint,
}: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label data-ev-id="ev_d761ef568f" className="flex flex-col gap-1 text-sm">
      <span data-ev-id="ev_4023b74e0f" className="font-medium text-foreground">{label}</span>
      {children}
      {hint ? <span data-ev-id="ev_ffe7f7f893" className="text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  'min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';
