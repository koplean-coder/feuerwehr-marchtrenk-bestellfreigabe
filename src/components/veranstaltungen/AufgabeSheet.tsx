import { Sheet } from '@/components/veranstaltungen/ui';
import { AufgabeInhalt } from '@/components/veranstaltungen/AufgabeInhalt';
import type {
  AreaRow, EventRow, HelperRow, MemberRow, PhotoRow, ProfileLite, Rechte, TaskRow,
} from '@/components/veranstaltungen/utils';

export function AufgabeSheet(props: {
  event: EventRow; task: TaskRow; areas: AreaRow[]; tasks: TaskRow[]; helpers: HelperRow[];
  photos: PhotoRow[]; members: MemberRow[]; profiles: ProfileLite[]; rechte: Rechte;
  profileName: (id: string | null | undefined) => string;
  onClose: () => void; onChanged: () => void; onFehler: (m: string) => void;
}) {
  return (
    <Sheet open title="Aufgabe" onClose={props.onClose}>
      <AufgabeInhalt {...props} />
    </Sheet>
  );
}
