import {
  ClipboardList, Megaphone, Handshake, CupSoda, UtensilsCrossed, Hammer, Wallet, ClipboardCheck, Folder,
} from 'lucide-react';
import { bereichSymbol, type BereichSymbolKey } from '@/components/veranstaltungen/utils';

const MAP: Record<BereichSymbolKey, typeof Folder> = {
  organisation: ClipboardList,
  werbung: Megaphone,
  sponsoring: Handshake,
  getraenke: CupSoda,
  speisen: UtensilsCrossed,
  aufbau: Hammer,
  kassa: Wallet,
  nachbereitung: ClipboardCheck,
  neutral: Folder,
};

export function BereichSymbol({ name, className = 'h-4 w-4' }: { name: string; className?: string }) {
  const Icon = MAP[bereichSymbol(name)];
  return <Icon className={className} aria-hidden="true" />;
}
