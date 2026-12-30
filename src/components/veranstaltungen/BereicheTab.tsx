import { useState } from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { Bestaetigung, Btn, Card, EingabeDialog, Progress, TextBtn, inputClass } from '@/components/veranstaltungen/ui';
import { deleteArea, insertArea, insertTask, updateArea } from '@/hooks/use-veranstaltung';
import {
  fortschritt, formatDatumKurz, istUeberfaellig, todayVienna,
  type AreaRow, type EventRow, type HelperRow, type ProfileLite, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

interface Props {
  event: EventRow; areas: AreaRow[]; tasks: TaskRow[]; helpers: HelperRow[];
  profiles: ProfileLite[]; rechte: Rechte; profileName: (id: string | null | undefined) => string;
  offen: Record<string, boolean>; setOffen: (fn: (s: Record<string, boolean>) => Record<string, boolean>) => void;
  onOpenTask: (id: string) => void; onStatus: (t: TaskRow, status: string) => void;
  onChanged: () => void; onFehler: (m: string) => void;
}

export function BereicheTab({
  event, areas, tasks, helpers, profiles, rechte, profileName, offen, setOffen,
  onOpenTask, onStatus, onChanged, onFehler,
}: Props) {
  const [neu, setNeu] = useState<Record<string, string>>({});
  const [neuBereich, setNeuBereich] = useState('');
  const [umbenennen, setUmbenennen] = useState<AreaRow | null>(null);
  const [neuerName, setNeuerName] = useState('');
  const [loeschen, setLoeschen] = useState<AreaRow | null>(null);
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

  const zeile = (t: TaskRow, tief = false) => {
    const subs = tasks.filter((x) => x.parent_task_id === t.id);
    const ueberfaellig = istUeberfaellig(t, heute);
    const darf = rechte.darfAufgabe(event, t, areas, helpers);
    const erledigt = t.status === 'erledigt';
    return (
      <div data-ev-id="ev_4180c4c7de" key={t.id} className={tief ? 'pl-4' : ''}>
        <div data-ev-id="ev_454e4854dc" className="flex min-h-11 items-center gap-1">
          {darf ? (
            <button data-ev-id="ev_d5f999c93c"
              type="button"
              aria-label={erledigt ? `„${t.title}“ wieder öffnen` : `„${t.title}“ erledigt`}
              onClick={() => onStatus(t, erledigt ? 'offen' : 'erledigt')}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center"
            >
              <span data-ev-id="ev_4ff3a74211" className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                erledigt ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-muted-foreground/40'
              }`}>
                {erledigt ? <Check className="h-4 w-4" /> : null}
              </span>
            </button>
          ) : (
            <span data-ev-id="ev_c34f94e12f" className="inline-flex h-11 w-11 shrink-0 items-center justify-center">
              <span data-ev-id="ev_6db5946dbc" className={`h-2.5 w-2.5 rounded-full ${erledigt ? 'bg-emerald-500' : 'bg-muted-foreground/40'}`} />
            </span>
          )}
          <button data-ev-id="ev_22817b5731" type="button" onClick={() => onOpenTask(t.id)}
            className="flex min-h-11 flex-1 items-center gap-2 rounded-lg px-1 text-left hover:bg-muted">
            <span data-ev-id="ev_55335de0f7" className="min-w-0 flex-1 text-sm text-pretty">
              <span data-ev-id="ev_e5d25c3ce0" className={erledigt ? 'line-through text-muted-foreground' : ''}>{t.title}</span>
              {t.assignee_id ? (
                <span data-ev-id="ev_3ceebb3563" className="ml-1 text-xs text-muted-foreground">· {profileName(t.assignee_id)}</span>
              ) : null}
              {t.due_date ? (
                <span data-ev-id="ev_272c0a6069" className={`ml-1 text-xs ${ueberfaellig ? 'font-medium text-red-700' : 'text-muted-foreground'}`}>
                  {ueberfaellig ? <AlertTriangle className="mr-0.5 inline h-3 w-3" /> : null}
                  {formatDatumKurz(t.due_date)}
                  {t.due_date_clamped ? ' · auf heute gesetzt' : ''}
                </span>
              ) : null}
              {subs.length > 0 ? (
                <span data-ev-id="ev_b7c4c786de" className="ml-1 text-xs text-muted-foreground">
                  · {subs.filter((s) => s.status === 'erledigt').length}/{subs.length}
                </span>
              ) : null}
            </span>
          </button>
          {darf && !tief ? (
            <button data-ev-id="ev_a03dd8ac67" type="button" aria-label="Aufgabe öffnen" onClick={() => onOpenTask(t.id)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
              <Plus className="h-4 w-4" />
            </button>
          ) : null}
        </div>
        {subs.map((s) => zeile(s, true))}
      </div>
    );
  };

  const ohneBereich = tasks.filter((t) => !t.area_id && !t.parent_task_id);
  const alleOffen = areas.length > 0 && areas.every((a) => offen[a.id] ?? true);
  const umschaltenAlle = () => {
    const ziel = !alleOffen;
    setOffen((s) => {
      const n = { ...s };
      areas.forEach((a) => { n[a.id] = ziel; });
      return n;
    });
  };

  return (
    <div data-ev-id="ev_8ca201e3ed" className="flex flex-col gap-3">
      {areas.length > 1 ? (
        <button data-ev-id="ev_8bed71560a" type="button" onClick={umschaltenAlle}
          className="self-start text-xs font-medium text-primary underline">
          {alleOffen ? 'Alle zuklappen' : 'Alle aufklappen'}
        </button>
      ) : null}

      {areas.map((a) => {
        const bereichTasks = tasks.filter((t) => t.area_id === a.id && !t.parent_task_id);
        const f = fortschritt(tasks.filter((t) => t.area_id === a.id));
        const istOffen = offen[a.id] ?? true;
        const darfBereich = rechte.darfBereich(event, a.id, areas);
        return (
          <Card key={a.id} className="px-2 py-1">
            <button data-ev-id="ev_a575d4c55c" type="button" onClick={() => setOffen((s) => ({ ...s, [a.id]: !istOffen }))}
              className="flex min-h-11 w-full items-center gap-2 text-left">
              {istOffen ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
              <span data-ev-id="ev_acfc5dbe8d" className="min-w-0 flex-1 truncate text-sm font-semibold">{a.name}</span>
              {a.responsible_id ? (
                <span data-ev-id="ev_43e6ad9eb4" className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
                  {profileName(a.responsible_id)}
                </span>
              ) : null}
              <span data-ev-id="ev_1d996da748" className="shrink-0 text-xs text-muted-foreground">{f.erledigt}/{f.gesamt}</span>
            </button>

            {istOffen ? (
              <div data-ev-id="ev_20d54897c8" className="flex flex-col gap-1 pb-2">
                <Progress value={f.prozent} className="mb-1" />
                <div data-ev-id="ev_b5b72bb8dc" className="flex flex-wrap items-center gap-2 px-1 text-xs text-muted-foreground">
                  <span data-ev-id="ev_2efc75e947">Bereichsverantwortlich:</span>
                  {rechte.darfBearbeiten(event) ? (
                    <select data-ev-id="ev_a4e5b14878"
                      className="min-h-11 min-w-0 max-w-full rounded-lg border border-input bg-card px-2 text-xs"
                      value={a.responsible_id ?? ''}
                      onChange={(e) => lauf(() => updateArea(a.id, { responsible_id: e.target.value || null }))}
                    >
                      <option data-ev-id="ev_6b1714768a" value="">– niemand –</option>
                      {profiles.filter((p) => p.is_active !== false).map((p) => (
                        <option data-ev-id="ev_cebb619553" key={p.id} value={p.id}>{p.full_name}</option>
                      ))}
                    </select>
                  ) : (
                    <span data-ev-id="ev_76525aa8f2">{a.responsible_id ? profileName(a.responsible_id) : '–'}</span>
                  )}
                </div>

                {bereichTasks.map((t) => zeile(t))}

                {darfBereich ? (
                  <input data-ev-id="ev_35b49df46d"
                    className={inputClass}
                    placeholder="Neue Aufgabe – Titel eingeben und Enter"
                    value={neu[a.id] ?? ''}
                    onChange={(e) => setNeu((s) => ({ ...s, [a.id]: e.target.value }))}
                    onKeyDown={(e) => { if (e.key === 'Enter') aufgabeAnlegen(a.id); }}
                  />
                ) : null}

                {rechte.darfBearbeiten(event) ? (
                  <div data-ev-id="ev_1e97f19290" className="flex flex-wrap items-center gap-3 px-1">
                    <TextBtn onClick={() => { setUmbenennen(a); setNeuerName(a.name); }}>Bereich umbenennen</TextBtn>
                    <TextBtn tone="danger" onClick={() => setLoeschen(a)}>Bereich löschen</TextBtn>
                  </div>
                ) : null}
              </div>
            ) : null}
          </Card>
        );
      })}

      {ohneBereich.length > 0 ? (
        <Card className="px-2 py-1">
          <p data-ev-id="ev_6de629a619" className="px-2 py-2 text-sm font-semibold">Ohne Bereich</p>
          <div data-ev-id="ev_2fca21d620" className="flex flex-col gap-1 pb-2">
            {ohneBereich.map((t) => zeile(t))}
            {rechte.darfBearbeiten(event) ? (
              <input data-ev-id="ev_26f5fd52c1"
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
        <div data-ev-id="ev_bb8d0a5f6e" className="flex gap-2">
          <input data-ev-id="ev_087dbdc603"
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

      <EingabeDialog
        open={!!umbenennen}
        title="Bereich umbenennen"
        label="Name des Bereichs"
        wert={neuerName}
        onChange={setNeuerName}
        onCancel={() => setUmbenennen(null)}
        onConfirm={() => {
          const a = umbenennen;
          const name = neuerName.trim();
          setUmbenennen(null);
          if (!a || !name || name === a.name) return;
          lauf(() => updateArea(a.id, { name }));
        }}
      />

      <Bestaetigung
        open={!!loeschen}
        title="Bereich löschen?"
        text={loeschen ? `„${loeschen.name}“ wird gelöscht. Die Aufgaben bleiben erhalten und erscheinen unter „Ohne Bereich“.` : ''}
        confirmLabel="Löschen"
        cancelLabel="Zurück"
        variant="danger"
        onCancel={() => setLoeschen(null)}
        onConfirm={() => {
          const a = loeschen;
          setLoeschen(null);
          if (a) lauf(() => deleteArea(a.id));
        }}
      />
    </div>
  );
}
