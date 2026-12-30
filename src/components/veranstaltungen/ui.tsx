import { ReactNode } from 'react';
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
  children, onClick, variant = 'primary', disabled, type = 'button', className = '', title,
}: {
  children: ReactNode; onClick?: () => void; variant?: BtnVariant; disabled?: boolean;
  type?: 'button' | 'submit'; className?: string; title?: string;
}) {
  const styles: Record<BtnVariant, string> = {
    primary: 'bg-primary text-primary-foreground hover:opacity-90',
    ghost: 'bg-transparent text-foreground hover:bg-muted',
    outline: 'border border-border bg-card text-foreground hover:bg-muted',
    danger: 'bg-destructive text-destructive-foreground hover:opacity-90',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700',
  };
  return (
    <button data-ev-id="ev_e3504280cf"
      type={type}
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Sheet({
  open, title, onClose, children, footer,
}: { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  if (!open) return null;
  return (
    <div data-ev-id="ev_fca865579b" className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center">
      <div data-ev-id="ev_373ce6856e" className="flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-card sm:max-w-2xl sm:rounded-2xl">
        <div data-ev-id="ev_3d3cf9baf4" className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 data-ev-id="ev_b77f1f0e01" className="text-base font-semibold text-balance">{title}</h2>
          <button data-ev-id="ev_93579f2af9"
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div data-ev-id="ev_9726f2fc97" className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer ? <div data-ev-id="ev_33967596ef" className="border-t border-border px-4 py-3">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Tabs({
  tabs, value, onChange,
}: { tabs: { key: string; label: string; count?: number }[]; value: string; onChange: (k: string) => void }) {
  return (
    <div data-ev-id="ev_66bd4d949c" className="flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((t) => (
        <button data-ev-id="ev_b17b6e6dc1"
          key={t.key}
          type="button"
          onClick={() => onChange(t.key)}
          className={`min-h-11 shrink-0 border-b-2 px-3 text-sm font-medium transition ${
            value === t.key
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          {t.label}
          {typeof t.count === 'number' ? <span data-ev-id="ev_5484088b55" className="ml-1 text-xs opacity-70">({t.count})</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Progress({ value, className = '' }: { value: number; className?: string }) {
  return (
    <div data-ev-id="ev_0032192afb" className={`h-2 w-full overflow-hidden rounded-full bg-muted ${className}`}>
      <div data-ev-id="ev_2565f5daed" className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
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
    <span data-ev-id="ev_e5f982d095" className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Fehler({ text, onClose }: { text: string | null; onClose?: () => void }) {
  if (!text) return null;
  return (
    <div data-ev-id="ev_4dcdc60507" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span data-ev-id="ev_f0e0cf54bb" className="flex-1 text-pretty">{text}</span>
      {onClose ? (
        <button data-ev-id="ev_0ea2f9324a" type="button" onClick={onClose} aria-label="Meldung schließen" className="text-red-700">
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
    <label data-ev-id="ev_a17a0c74b8" className="flex flex-col gap-1 text-sm">
      <span data-ev-id="ev_dc22726d77" className="font-medium text-foreground">{label}</span>
      {children}
      {hint ? <span data-ev-id="ev_563857290e" className="text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  'min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';
