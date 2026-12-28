import { useState } from 'react';
import { GripVertical, Plus, Settings, Trash2, X } from 'lucide-react';
import type { TrainingPlanTag, useTrainingPlanTags } from '@/hooks/useTrainingPlanTags';
import { PLAN_TAG_MIME } from '@/utils/planTagDrop';

type TagApi = ReturnType<typeof useTrainingPlanTags>;

function TagChip({ tag, draggable }: { tag: Pick<TrainingPlanTag, 'label' | 'color' | 'text_color'>; draggable?: boolean }) {
  return (
    <span data-ev-id="ev_f039a92e32"
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData(PLAN_TAG_MIME, tag.label);
        e.dataTransfer.setData('text/plain', `[${tag.label}] `);
        e.dataTransfer.effectAllowed = 'copy';
      }}
      className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-extrabold tracking-wide uppercase select-none ${draggable ? 'cursor-grab active:cursor-grabbing shadow-sm hover:shadow' : ''}`}
      style={{ background: tag.color, color: tag.text_color }}
      title={draggable ? 'In ein Übungsthema ziehen' : undefined}
    >
      {draggable && <GripVertical className="w-3 h-3 opacity-70" />}
      {tag.label}
    </span>
  );
}

export function TrainingPlanTagBar({ api, canManage }: { api: TagApi; canManage: boolean }) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [color, setColor] = useState('#a72920');
  const [textColor, setTextColor] = useState('#ffffff');

  return (
    <div data-ev-id="ev_76a84f1026" className="bg-card border border-border rounded-xl p-4 flex flex-col gap-3">
      <div data-ev-id="ev_85439da33e" className="flex flex-wrap items-center gap-2">
        <span data-ev-id="ev_61fe63e92a" className="text-sm font-semibold mr-1">Gruppen-Tags:</span>
        {api.tags.map((t) => (
          <TagChip key={t.id} tag={t} draggable />
        ))}
        {api.tags.length === 0 && <span data-ev-id="ev_806a3ac4f3" className="text-sm text-muted-foreground">Noch keine Tags angelegt.</span>}
        <span data-ev-id="ev_55c27e9a70" className="text-xs text-muted-foreground">→ auf ein Übungsthema ziehen</span>
        {canManage && (
          <button data-ev-id="ev_060327c4ec"
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border border-border rounded-lg hover:bg-muted"
          >
            {open ? <X className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
            {open ? 'Schließen' : 'Tags verwalten'}
          </button>
        )}
      </div>

      {open && canManage && (
        <div data-ev-id="ev_44c28acb51" className="border-t border-border pt-3 flex flex-col gap-2">
          {api.tags.map((t) => (
            <div data-ev-id="ev_5f9ff09720" key={t.id} className="flex flex-wrap items-center gap-2">
              <input data-ev-id="ev_543f932dbf"
                defaultValue={t.label}
                onBlur={(e) => e.target.value.trim() && e.target.value !== t.label && void api.updateTag(t.id, { label: e.target.value })}
                className="px-2 py-1 border border-border rounded bg-background text-sm uppercase w-56"
              />
              <label data-ev-id="ev_a24a263619" className="flex items-center gap-1 text-xs text-muted-foreground">
                Hintergrund
                <input data-ev-id="ev_2ceeadbe21" type="color" value={t.color} onChange={(e) => void api.updateTag(t.id, { color: e.target.value })} className="h-8 w-10 rounded border border-border" />
              </label>
              <label data-ev-id="ev_af00cd0828" className="flex items-center gap-1 text-xs text-muted-foreground">
                Schrift
                <input data-ev-id="ev_7d9e0661f6" type="color" value={t.text_color} onChange={(e) => void api.updateTag(t.id, { text_color: e.target.value })} className="h-8 w-10 rounded border border-border" />
              </label>
              <TagChip tag={t} />
              <button data-ev-id="ev_90712978e0"
                type="button"
                onClick={() => window.confirm(`Tag „${t.label}“ löschen?`) && void api.deleteTag(t.id)}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                aria-label="Tag löschen"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <form data-ev-id="ev_03ed47f654"
            className="flex flex-wrap items-center gap-2 pt-2 border-t border-dashed border-border"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!label.trim()) return;
              if (await api.addTag(label, color, textColor)) setLabel('');
            }}
          >
            <input data-ev-id="ev_67c3d5eecc"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Neuer Tag, z. B. ATEMSCHUTZ"
              maxLength={40}
              className="px-2 py-1 border border-border rounded bg-background text-sm uppercase w-56"
            />
            <label data-ev-id="ev_5effe9e38a" className="flex items-center gap-1 text-xs text-muted-foreground">
              Hintergrund
              <input data-ev-id="ev_ae9f88ae2b" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-10 rounded border border-border" />
            </label>
            <label data-ev-id="ev_a140761802" className="flex items-center gap-1 text-xs text-muted-foreground">
              Schrift
              <input data-ev-id="ev_8411dec29e" type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="h-8 w-10 rounded border border-border" />
            </label>
            {label.trim() && <TagChip tag={{ label: label.toLocaleUpperCase('de-AT'), color, text_color: textColor }} />}
            <button data-ev-id="ev_99a28b6555" type="submit" className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-[#C8102E] text-white rounded-lg hover:opacity-90">
              <Plus className="w-4 h-4" /> Hinzufügen
            </button>
          </form>
          {api.error && <p data-ev-id="ev_66c0cfa924" className="text-sm text-red-600">{api.error}</p>}
        </div>
      )}
    </div>
  );
}
