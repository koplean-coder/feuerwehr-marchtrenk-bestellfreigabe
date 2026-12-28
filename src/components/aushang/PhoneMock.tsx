import type { ReactNode } from 'react';

/** Stilisierter Handy-Bildschirm für die Schritt-Bilder im Aushang. */
export function PhoneMock({ children, url = true }: {children: ReactNode;url?: boolean;}) {
  return (
    <div data-ev-id="ev_acfa9585b5" className="mx-auto w-[132px] h-[230px] rounded-[22px] border-[5px] border-neutral-800 bg-white shadow-md overflow-hidden flex flex-col print:shadow-none">
      <div data-ev-id="ev_577982b2b8" className="h-3 bg-neutral-800 mx-auto w-12 rounded-b-lg shrink-0" />
      {url &&
      <div data-ev-id="ev_9c8a9aa82a" className="mx-1.5 mt-1 mb-1 rounded bg-neutral-100 px-1.5 py-0.5 text-[6.5px] text-neutral-600 truncate shrink-0">
          🔒 portal.feuerwehr-marchtrenk.at
        </div>
      }
      <div data-ev-id="ev_9e71656cb1" className="relative flex-1 flex flex-col px-2 pb-2 text-[7.5px] leading-tight text-neutral-800">{children}</div>
    </div>);
}

/** Markierung (roter Ring) für das, was angetippt werden soll. */
export function Tap({ children, className = '' }: {children: ReactNode;className?: string;}) {
  return <span data-ev-id="ev_413ace040c" className={`relative inline-flex items-center justify-center rounded-md ring-2 ring-primary ring-offset-1 ${className}`}>{children}</span>;
}

export function MockButton({ children, tap = false }: {children: ReactNode;tap?: boolean;}) {
  const btn = <span data-ev-id="ev_8100e61bab" className="block w-full rounded bg-primary text-white text-center py-1 font-semibold">{children}</span>;
  return tap ? <Tap className="w-full">{btn}</Tap> : btn;
}

export function MockField({ label, value }: {label: string;value: string;}) {
  return (
    <div data-ev-id="ev_02cc4fc8e3" className="flex flex-col gap-0.5">
      <span data-ev-id="ev_107ba50881" className="text-[6px] uppercase tracking-wide text-neutral-500">{label}</span>
      <span data-ev-id="ev_8623b833c4" className="rounded border border-neutral-300 px-1 py-0.5 text-[7px] truncate">{value}</span>
    </div>);
}
