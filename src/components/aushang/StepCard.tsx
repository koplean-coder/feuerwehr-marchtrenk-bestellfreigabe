import type { ReactNode } from 'react';

export function StepCard({ n, title, text, children }: {n: number;title: string;text: ReactNode;children: ReactNode;}) {
  return (
    <div data-ev-id="ev_a6c46b5531" className="flex flex-col gap-2 break-inside-avoid">
      {children}
      <div data-ev-id="ev_837c61da0b" className="flex gap-2 items-start">
        <span data-ev-id="ev_46cf48a8ee" className="shrink-0 w-6 h-6 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center">{n}</span>
        <div data-ev-id="ev_d9a4470483" className="flex flex-col">
          <span data-ev-id="ev_102a1ede7f" className="font-semibold text-sm text-balance">{title}</span>
          <span data-ev-id="ev_012384aa2a" className="text-xs text-neutral-600 text-pretty">{text}</span>
        </div>
      </div>
    </div>);
}
