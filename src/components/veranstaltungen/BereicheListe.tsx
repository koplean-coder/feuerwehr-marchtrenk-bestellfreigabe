import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { Btn, inputClass } from '@/components/veranstaltungen/ui';
import { BereichSymbol } from '@/components/veranstaltungen/BereichSymbol';
import { fortschritt, type AreaRow, type TaskRow } from '@/components/veranstaltungen/utils';

export function BereicheListe({
  areas, tasks, selectedId, onSelect, onAdd, onDropTask, dragTaskId, meineIds, gruppieren, darfAnlegen,
}: {
  areas: AreaRow[]; tasks: TaskRow[];
  selectedId: string | null; onSelect: (id: string) => void;
  onAdd: (name: string) => void;
  onDropTask: (areaId: string) => void;
  dragTaskId: string | null;
  meineIds: Set<string>;
  gruppieren: boolean;
  darfAnlegen: boolean;
}) {
  const [neu, setNeu] = useState('');
  const [ziel, setZiel] = useState<string | null>(null);

  const eintrag = (a: AreaRow) => {
    const f = fortschritt(tasks.filter((t) => t.area_id === a.id));
    const fertig = f.gesamt > 0 && f.erledigt === f.gesamt;
    const aktiv = selectedId === a.id;
    const istZiel = ziel === a.id && !!dragTaskId;
    return (
      <button data-ev-id="ev_990ecddcb8"
        key={a.id}
        type="button"
        onClick={() => onSelect(a.id)}
        onDragOver={(e) => { if (dragTaskId) { e.preventDefault(); setZiel(a.id); } }}
        onDragLeave={() => setZiel((z) => (z === a.id ? null : z))}
        onDrop={(e) => { e.preventDefault(); setZiel(null); onDropTask(a.id); }}
        className={`flex min-h-11 w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition ${
          aktiv
            ? 'border-primary bg-primary text-primary-foreground'
            : istZiel
              ? 'border-primary bg-primary/10'
              : 'border-border bg-card hover:bg-muted md:border-transparent'
        }`}
      >
        <span data-ev-id="ev_2184e1aaf1" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          aktiv ? 'bg-white/20' : fertig ? 'bg-emerald-100 text-emerald-700' : 'bg-muted text-muted-foreground'
        }`}>
          {fertig && !aktiv ? <Check className="h-4 w-4" /> : <BereichSymbol name={a.name} />}
        </span>
        <span data-ev-id="ev_2da0e6d54e" className="min-w-0 flex-1 truncate text-sm font-medium">{a.name}</span>
        <span data-ev-id="ev_b3952867c9" className={`shrink-0 text-xs ${aktiv ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
          {f.erledigt}/{f.gesamt}
        </span>
      </button>
    );
  };

  const meine = gruppieren ? areas.filter((a) => meineIds.has(a.id)) : areas;
  const weitere = gruppieren ? areas.filter((a) => !meineIds.has(a.id)) : [];

  const liste = (items: AreaRow[]) => (
    <div data-ev-id="ev_b96e34f9f2" className="grid grid-cols-2 gap-2 md:flex md:flex-col md:gap-1">
      {items.map(eintrag)}
    </div>
  );

  return (
    <div data-ev-id="ev_042b711939" className="flex flex-col gap-3">
      {gruppieren ? (
        <>
          {meine.length > 0 ? (
            <div data-ev-id="ev_748eb24762" className="flex flex-col gap-1">
              <p data-ev-id="ev_e6c0ed7b5b" className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Meine Bereiche</p>
              {liste(meine)}
            </div>
          ) : null}
          {weitere.length > 0 ? (
            <div data-ev-id="ev_60c09df9cb" className="flex flex-col gap-1">
              <p data-ev-id="ev_e986f7bfe5" className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Weitere Bereiche</p>
              {liste(weitere)}
            </div>
          ) : null}
        </>
      ) : liste(meine)}

      {darfAnlegen ? (
        <div data-ev-id="ev_4d75c8ea2b" className="flex gap-2">
          <input data-ev-id="ev_94235589fe"
            className={inputClass}
            placeholder="Neuer Bereich …"
            value={neu}
            onChange={(e) => setNeu(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !neu.trim()) return;
              onAdd(neu.trim());
              setNeu('');
            }}
          />
          <Btn variant="outline" aria-label="Bereich anlegen" onClick={() => { if (!neu.trim()) return; onAdd(neu.trim()); setNeu(''); }}>
            <Plus className="h-4 w-4" />
          </Btn>
        </div>
      ) : null}
    </div>
  );
}
