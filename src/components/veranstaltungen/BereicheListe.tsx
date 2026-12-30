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
  onDropTask: (areaId: string, taskId: string) => void;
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
        onDragOver={(e) => { if (dragTaskId) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setZiel(a.id); } }}
        onDragLeave={() => setZiel((z) => (z === a.id ? null : z))}
        onDrop={(e) => {
          e.preventDefault();
          setZiel(null);
          const id = e.dataTransfer.getData('text/plain');
          onDropTask(a.id, id || dragTaskId || '');
        }}
        className={`flex min-h-11 w-full flex-col gap-1 rounded-lg border p-2 text-left transition md:flex-row md:items-center md:gap-2 md:px-2 md:py-1.5 ${
          istZiel
            ? 'border-primary bg-primary/10'
            : aktiv
              ? 'border-border bg-card md:border-primary md:bg-primary md:text-primary-foreground'
              : 'border-border bg-card hover:bg-muted md:border-transparent'
        }`}
      >
        <span data-ev-id="ev_2da0e6d54e" className="flex min-w-0 items-center gap-2 md:flex-1">
          <span data-ev-id="ev_7184cca2cc" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            aktiv
              ? 'bg-muted text-muted-foreground md:bg-white/20 md:text-primary-foreground'
              : fertig ? 'bg-emerald-100 text-emerald-700' : 'bg-muted text-muted-foreground'
          }`}>
            {fertig && !aktiv ? <Check className="h-4 w-4" /> : <BereichSymbol name={a.name} />}
          </span>
          <span data-ev-id="ev_1c9b76dbfa" className="min-w-0 flex-1 text-sm font-medium text-pretty md:truncate">{a.name}</span>
        </span>
        <span data-ev-id="ev_b69903050a" className={`shrink-0 text-xs ${
          aktiv ? 'text-muted-foreground md:text-primary-foreground/80' : 'text-muted-foreground'
        }`}>
          {f.erledigt}/{f.gesamt}
        </span>
      </button>
    );
  };

  const meine = gruppieren ? areas.filter((a) => meineIds.has(a.id)) : areas;
  const weitere = gruppieren ? areas.filter((a) => !meineIds.has(a.id)) : [];

  const liste = (items: AreaRow[]) => (
    <div data-ev-id="ev_95db42d938" className="grid grid-cols-2 gap-2 md:flex md:flex-col md:gap-1">
      {items.map(eintrag)}
    </div>
  );

  return (
    <div data-ev-id="ev_9df64e04a0" className="flex flex-col gap-3">
      {gruppieren ? (
        <>
          {meine.length > 0 ? (
            <div data-ev-id="ev_e24e1b7791" className="flex flex-col gap-1">
              <p data-ev-id="ev_38b2deb0f3" className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Meine Bereiche</p>
              {liste(meine)}
            </div>
          ) : null}
          {weitere.length > 0 ? (
            <div data-ev-id="ev_7194a3fd82" className="flex flex-col gap-1">
              <p data-ev-id="ev_b5e4e9847f" className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Weitere Bereiche</p>
              {liste(weitere)}
            </div>
          ) : null}
        </>
      ) : liste(meine)}

      {darfAnlegen ? (
        <div data-ev-id="ev_3d566b5334" className="flex gap-2">
          <input data-ev-id="ev_bc18b6c0cb"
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
