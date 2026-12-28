import type { BeschlussKategorie } from '@/hooks/useBeschlussKategorien';

interface Props {
  kategorien: BeschlussKategorie[];
  selected: string[];
  onChange?: (ids: string[]) => void;
  vorschlaege?: string[];
  size?: 'sm' | 'xs';
}

/** Kategorie-Auswahl als Chips (Mehrfachauswahl). Ohne onChange nur Anzeige. */
export function KategorieChips({ kategorien, selected, onChange, vorschlaege = [], size = 'sm' }: Props) {
  const list = onChange ? kategorien : kategorien.filter((k) => selected.includes(k.id));
  if (list.length === 0) return null;
  const cls = size === 'xs' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';
  return (
    <div data-ev-id="ev_5959db8e88" className="flex flex-wrap gap-1.5">
      {list.map((k) => {
        const active = selected.includes(k.id);
        const suggested = !active && vorschlaege.includes(k.id);
        const style = active
          ? { backgroundColor: k.farbe, borderColor: k.farbe, color: '#fff' }
          : { borderColor: suggested ? k.farbe : '#e5e7eb', color: k.farbe };
        const content = (
          <>
            {k.name}
            {suggested && <span data-ev-id="ev_f82a10b78a" className="ml-1 opacity-70">· Vorschlag</span>}
          </>
        );
        return onChange ? (
          <button data-ev-id="ev_4f523157ed"
            key={k.id}
            type="button"
            onClick={() => onChange(active ? selected.filter((id) => id !== k.id) : [...selected, k.id])}
            className={`rounded-md border font-medium transition-colors ${cls} ${suggested ? 'border-dashed' : ''}`}
            style={style}
          >
            {content}
          </button>
        ) : (
          <span data-ev-id="ev_94e65a6a5d" key={k.id} className={`rounded-md border font-medium ${cls}`} style={style}>
            {content}
          </span>
        );
      })}
    </div>
  );
}
