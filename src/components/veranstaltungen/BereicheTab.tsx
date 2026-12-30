import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, AlertTriangle } from 'lucide-react';
import { Badge, Btn, Card, Progress, inputClass } from '@/components/veranstaltungen/ui';
import { deleteArea, insertArea, insertTask, updateArea } from '@/hooks/use-veranstaltung';
import {
  TASK_STATUS_LABEL, fortschritt, formatDatumKurz, istUeberfaellig, todayVienna,
  type AreaRow, type EventRow, type HelperRow, type MemberRow, type ProfileLite, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

interface Props {
  event: EventRow; areas: AreaRow[]; tasks: TaskRow[]; helpers: HelperRow[];
  profiles: ProfileLite[]; rechte: Rechte; profileName: (id: string | null | undefined) => string;
  onOpenTask: (t: TaskRow) => void; onChanged: () => void; onFehler: (m: string) => void;
}

export function BereicheTab({
  event, areas, tasks, helpers, profiles, rechte, profileName, onOpenTask, onChanged, onFehler,
}: Props) {
  const [offen, setOffen] = useState<Record<string, boolean>>({});
  const [neu, setNeu] = useState<Record<string, string>>({});
  const [neuBereich, setNeuBereich] = useState('');
  const [subFuer, setSubFuer] = useState<string | null>(null);
  const [subText, setSubText] = useState('');
  const heute = todayVienna();

  const lauf = async (fn: () => Promise<unknown>) => {
    try { await fn(); onChanged(); }
    catch (e) { onFehler(e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'); }
  };

  const aufgabeAnlegen = (areaId: string | null) => {
    const titel = (neu[areaId ?? 'ohne'] ?? '').trim();
    if (!titel) return;
    lauf(async () => {
      await insertTask({
        event_id: event.id, area_id: areaId, title: titel, created_by: rechte.userId,
        assignee_id: areaId ? (areas.find((a) => a.id === areaId)?.responsible_id ?? null) : null,
      });
      setNeu((s) => ({ ...s, [areaId ?? 'ohne']: '' }));
    });
  };

  const unteraufgabeAnlegen = (eltern: TaskRow) => {
    const titel = subText.trim();
    if (!titel) return;
    lauf(async () => {
      await insertTask({
        event_id: event.id, parent_task_id: eltern.id, title: titel,
        assignee_id: rechte.userId, created_by: rechte.userId,
      });
      setSubText('');
      setSubFuer(null);
    });
  };

  const zeile = (t: TaskRow, tief = false) => {
    const subs = tasks.filter((x) => x.parent_task_id === t.id);
    const ueberfaellig = istUeberfaellig(t, heute);
    const offeneSubs = subs.filter((s) => s.status !== 'erledigt').length;
    return (
      <div data-ev-id="ev_09efa50582" key={t.id} className={tief ? 'pl-5' : ''}>
        <button data-ev-id="ev_9832d89ce4"
          type="button"
          onClick={() => onOpenTask(t)}
          className="flex min-h-12 w-full items-center gap-2 rounded-lg px-2 text-left hover:bg-muted"
        >
          <span data-ev-id="ev_fd411d2ede" className={`h-2.5 w-2.5 shrink-0 rounded-full ${
            t.status === 'erledigt' ? 'bg-emerald-500' : t.status === 'abgelehnt' ? 'bg-red-500' : 'bg-muted-foreground/40'
          }`} />
          <span data-ev-id="ev_d8fadf3df4" className="flex-1 text-sm text-pretty">
            <span data-ev-id="ev_a70689e6fe" className={t.status === 'erledigt' ? 'line-through text-muted-foreground' : ''}>{t.title}</span>
            {t.assignee_id ? <span data-ev-id="ev_6911f8add0" className="ml-1 text-xs text-muted-foreground">· {profileName(t.assignee_id)}</span> : null}
          </span>
          {t.due_date ? (
            <span data-ev-id="ev_92df3a501e" className={`text-xs ${ueberfaellig ? 'font-medium text-red-700' : 'text-muted-foreground'}`}>
              {ueberfaellig ? <AlertTriangle className="mr-0.5 inline h-3 w-3" /> : null}
              {formatDatumKurz(t.due_date)}
            </span>
          ) : null}
          {subs.length > 0 ? (
            <span data-ev-id="ev_41cf530020" className="text-xs text-muted-foreground">{subs.length - offeneSubs}/{subs.length}</span>
          ) : null}
          <Badge tone={t.status === 'erledigt' ? 'ok' : t.status === 'abgelehnt' ? 'danger' : 'neutral'}>
            {TASK_STATUS_LABEL[t.status] ?? t.status}
          </Badge>
        </button>
        {subs.map((s) => zeile(s, true))}
        {!tief && rechte.darfAufgabe(event, t, areas, helpers) ? (
          subFuer === t.id ? (
            <div data-ev-id="ev_d650bc007e" className="flex gap-2 py-1 pl-5">
              <input data-ev-id="ev_4db205e0d4"
                autoFocus
                className={inputClass}
                placeholder="Unteraufgabe …"
                value={subText}
                onChange={(e) => setSubText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') unteraufgabeAnlegen(t); }}
              />
              <Btn variant="ghost" onClick={() => { setSubFuer(null); setSubText(''); }}>Abbrechen</Btn>
            </div>
          ) : (
            <button data-ev-id="ev_7567846a61" type="button" onClick={() => { setSubFuer(t.id); setSubText(''); }}
              className="ml-5 flex min-h-9 items-center gap-1 text-xs font-medium text-primary">
              <Plus className="h-3.5 w-3.5" /> Unteraufgabe
            </button>
          )
        ) : null}
      </div>
    );
  };

  const ohneBereich = tasks.filter((t) => !t.area_id && !t.parent_task_id);

  return (
    <div data-ev-id="ev_2c1ebffe5a" className="flex flex-col gap-3">
      {areas.map((a) => {
        const bereichTasks = tasks.filter((t) => t.area_id === a.id && !t.parent_task_id);
        const f = fortschritt(tasks.filter((t) => t.area_id === a.id));
        const istOffen = offen[a.id] ?? true;
        const darfBereich = rechte.darfBereich(event, a.id, areas);
        return (
          <Card key={a.id} className="p-3">
            <button data-ev-id="ev_efb89ebff4" type="button" onClick={() => setOffen((s) => ({ ...s, [a.id]: !istOffen }))}
              className="flex min-h-11 w-full items-center gap-2 text-left">
              {istOffen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              <span data-ev-id="ev_979479173b" className="flex-1 text-sm font-semibold">{a.name}</span>
              <span data-ev-id="ev_4e067d54a3" className="text-xs text-muted-foreground">{f.erledigt}/{f.gesamt}</span>
            </button>
            <Progress value={f.prozent} className="mb-2" />
            <div data-ev-id="ev_d8f1ac7907" className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
              <span data-ev-id="ev_894e74d8b8">Bereichsverantwortlich:</span>
              {rechte.darfBearbeiten(event) ? (
                <select data-ev-id="ev_e306d74832"
                  className="min-h-9 rounded-lg border border-input bg-card px-2 text-xs"
                  value={a.responsible_id ?? ''}
                  onChange={(e) => lauf(() => updateArea(a.id, { responsible_id: e.target.value || null }))}
                >
                  <option data-ev-id="ev_d95b7b9386" value="">– niemand –</option>
                  {profiles.filter((p) => p.is_active !== false).map((p) => (
                    <option data-ev-id="ev_008b6f0e77" key={p.id} value={p.id}>{p.full_name}</option>
                  ))}
                </select>
              ) : (
                <span data-ev-id="ev_77aad557c8">{a.responsible_id ? profileName(a.responsible_id) : '–'}</span>
              )}
            </div>

            {istOffen ? (
              <div data-ev-id="ev_aed359ec75" className="flex flex-col gap-1">
                {bereichTasks.map((t) => zeile(t))}
                {darfBereich ? (
                  <input data-ev-id="ev_5357abaddc"
                    className={inputClass}
                    placeholder="Neue Aufgabe – Titel eingeben und Enter"
                    value={neu[a.id] ?? ''}
                    onChange={(e) => setNeu((s) => ({ ...s, [a.id]: e.target.value }))}
                    onKeyDown={(e) => { if (e.key === 'Enter') aufgabeAnlegen(a.id); }}
                  />
                ) : null}
                {rechte.darfBearbeiten(event) ? (
                  <button data-ev-id="ev_26a1231f5f" type="button"
                    onClick={() => { if (window.confirm(`Bereich „${a.name}“ löschen? Aufgaben bleiben erhalten.`)) lauf(() => deleteArea(a.id)); }}
                    className="mt-1 self-start text-xs text-muted-foreground underline">
                    Bereich löschen
                  </button>
                ) : null}
              </div>
            ) : null}
          </Card>
        );
      })}

      {ohneBereich.length > 0 ? (
        <Card className="p-3">
          <p data-ev-id="ev_8c501034f5" className="mb-1 text-sm font-semibold">Ohne Bereich</p>
          <div data-ev-id="ev_a3b57f9eb0" className="flex flex-col gap-1">
            {ohneBereich.map((t) => zeile(t))}
            {rechte.darfBearbeiten(event) ? (
              <input data-ev-id="ev_a8d0688c17"
                className={inputClass}
                placeholder="Neue Aufgabe – Titel eingeben und Enter"
                value={neu['ohne'] ?? ''}
                onChange={(e) => setNeu((s) => ({ ...s, ohne: e.target.value }))}
                onKeyDown={(e) => { if (e.key === 'Enter') aufgabeAnlegen(null); }}
              />
            ) : null}
          </div>
        </Card>
      ) : null}

      {rechte.darfBearbeiten(event) ? (
        <div data-ev-id="ev_d98f1efd70" className="flex gap-2">
          <input data-ev-id="ev_961ae51c59"
            className={inputClass}
            placeholder="Neuer Bereich …"
            value={neuBereich}
            onChange={(e) => setNeuBereich(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !neuBereich.trim()) return;
              lauf(async () => {
                await insertArea({ event_id: event.id, name: neuBereich.trim(), created_by: rechte.userId });
                setNeuBereich('');
              });
            }}
          />
          <Btn variant="outline" onClick={() => {
            if (!neuBereich.trim()) return;
            lauf(async () => {
              await insertArea({ event_id: event.id, name: neuBereich.trim(), created_by: rechte.userId });
              setNeuBereich('');
            });
          }}>Hinzufügen</Btn>
        </div>
      ) : null}

    </div>
  );
}
