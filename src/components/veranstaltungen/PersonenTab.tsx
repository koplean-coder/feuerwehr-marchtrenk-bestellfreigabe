import { useCallback, useEffect, useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Badge, Btn, Card, Sheet } from '@/components/veranstaltungen/ui';
import { PersonenAuswahl } from '@/components/veranstaltungen/PersonenAuswahl';
import { deleteMember, insertMember, updateMember } from '@/hooks/use-veranstaltung';
import {
  MEMBER_STATUS_LABEL,
  type EventRow, type MemberRow, type ProfileLite, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

export function PersonenTab({
  event, members, tasks, profiles, rechte, profileName, onChanged, onFehler,
}: {
  event: EventRow; members: MemberRow[]; tasks: TaskRow[]; profiles: ProfileLite[];
  rechte: Rechte; profileName: (id: string | null | undefined) => string;
  onChanged: () => void; onFehler: (m: string) => void;
}) {
  const [einladen, setEinladen] = useState(false);
  const [entfernenId, setEntfernenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [fruehere, setFruehere] = useState<{ id: string; name: string }[]>([]);
  const entfernen = entfernenId ? members.find((m) => m.id === entfernenId) ?? null : null;

  const lauf = async (fn: () => Promise<unknown>) => {
    try { await fn(); onChanged(); }
    catch (e) { onFehler(e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'); }
  };

  const ladeFruehere = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from('events').select('id, name, starts_at')
      .neq('id', event.id).order('starts_at', { ascending: false }).limit(30);
    setFruehere(((data ?? []) as { id: string; name: string }[]).map((e) => ({ id: e.id, name: e.name })));
  }, [event.id]);

  useEffect(() => { if (einladen) ladeFruehere(); }, [einladen, ladeFruehere]);

  const darfVerwalten = rechte.darfVerwalten(event);
  const darfBearbeiten = rechte.darfBearbeiten(event);
  const kannEinladen = darfBearbeiten || members.some((m) => m.user_id === rechte.userId && m.status === 'freigegeben')
    || event.responsible_id === rechte.userId || event.deputy_id === rechte.userId;
  const offeneAufgaben = entfernen ? tasks.filter((t) => t.assignee_id === entfernen.user_id && t.status !== 'erledigt') : [];

  const gesperrt: Record<string, string> = {};
  for (const m of members) {
    gesperrt[m.user_id] = m.status === 'freigegeben' ? 'schon dabei'
      : m.status === 'eingeladen' ? 'eingeladen' : 'abgelehnt';
  }

  const einladenAktion = async (ids: string[]) => {
    if (ids.length === 0) return;
    setBusy(true);
    const fehlgeschlagen: string[] = [];
    let erfolg = 0;
    for (const id of ids) {
      try {
        await insertMember({
          event_id: event.id, user_id: id,
          status: darfVerwalten ? 'freigegeben' : 'eingeladen',
          invited_by: rechte.userId,
          decided_by: darfVerwalten ? rechte.userId : null,
          decided_at: darfVerwalten ? new Date().toISOString() : null,
        });
        erfolg += 1;
      } catch (e) {
        const name = profiles.find((p) => p.id === id)?.full_name ?? 'Unbekannte Person';
        const grund = e instanceof Error ? e.message : 'fehlgeschlagen';
        fehlgeschlagen.push(`${name} (${grund})`);
      }
    }
    setBusy(false);
    setEinladen(false);
    if (fehlgeschlagen.length === 0) {
      setMeldung(`${erfolg} ${erfolg === 1 ? 'Person' : 'Personen'} eingeladen.`);
    } else {
      setMeldung(`${erfolg} eingeladen, ${fehlgeschlagen.length} fehlgeschlagen: ${fehlgeschlagen.join('; ')}`);
    }
    onChanged();
  };

  return (
    <div data-ev-id="ev_10d5996192" className="flex flex-col gap-3">
      {meldung ? (
        <div data-ev-id="ev_pt_meldung" className="flex items-start gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-sm">
          <span data-ev-id="ev_pt_meldung_t" className="flex-1 text-pretty">{meldung}</span>
          <button data-ev-id="ev_pt_meldung_x" type="button" aria-label="Meldung schließen" onClick={() => setMeldung(null)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-background">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {members.length === 0 ? (
        <Card className="px-4 py-8 text-center text-sm text-muted-foreground">
          Noch keine Personen eingetragen.
        </Card>
      ) : (
        <div data-ev-id="ev_f1e8f73939" className="flex flex-col gap-2">
          {members.map((m) => {
            const rolle = m.user_id === event.responsible_id ? 'Verantwortlich'
              : m.user_id === event.deputy_id ? 'Vertreter' : '';
            return (
              <Card key={m.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                <div data-ev-id="ev_7f1f64e369" className="flex-1">
                  <p data-ev-id="ev_40674e75e3" className="text-sm font-medium">{profileName(m.user_id)}</p>
                  <div data-ev-id="ev_b1e21955ed" className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    {rolle ? <Badge tone="info">{rolle}</Badge> : null}
                    <Badge tone={m.status === 'freigegeben' ? 'ok' : m.status === 'abgelehnt' ? 'danger' : 'warn'}>
                      {MEMBER_STATUS_LABEL[m.status] ?? m.status}
                    </Badge>
                  </div>
                </div>
                {m.status === 'eingeladen' && darfBearbeiten ? (
                  <>
                    <Btn variant="success" onClick={() => lauf(() => updateMember(m.id, {
                      status: 'freigegeben', decided_by: rechte.userId, decided_at: new Date().toISOString(),
                    }))}>Freigeben</Btn>
                    <Btn variant="outline" onClick={() => lauf(() => updateMember(m.id, {
                      status: 'abgelehnt', decided_by: rechte.userId, decided_at: new Date().toISOString(),
                    }))}>Ablehnen</Btn>
                  </>
                ) : null}
                {darfBearbeiten && m.user_id !== event.responsible_id ? (
                  <button data-ev-id="ev_dfa8dac09a" type="button" aria-label="Person entfernen" onClick={() => setEntfernenId(m.id)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      {kannEinladen ? (
        <Btn variant="outline" onClick={() => setEinladen(true)}>
          <UserPlus className="h-4 w-4" /> Personen einladen
        </Btn>
      ) : null}

      <PersonenAuswahl
        open={einladen}
        title="Personen einladen"
        mode="multi"
        profiles={profiles}
        value={[]}
        gesperrt={gesperrt}
        schnellwahl
        fruehere={fruehere}
        busy={busy}
        confirmLabel={(n) => `${n} ${n === 1 ? 'Person' : 'Personen'} einladen`}
        onClose={() => setEinladen(false)}
        onConfirm={einladenAktion}
      />

      <Sheet open={!!entfernen} title="Person entfernen" onClose={() => setEntfernenId(null)}
        footer={
          <div data-ev-id="ev_9c9b3db4fc" className="flex justify-end gap-2">
            <Btn variant="ghost" onClick={() => setEntfernenId(null)}>Abbrechen</Btn>
            <Btn variant="danger" onClick={() => {
              if (!entfernen) return;
              const id = entfernen.id;
              lauf(async () => { await deleteMember(id); setEntfernenId(null); });
            }}>Trotzdem entfernen</Btn>
          </div>
        }>
        {entfernen ? (
          <div data-ev-id="ev_b0c956b203" className="flex flex-col gap-2 text-sm">
            <p data-ev-id="ev_7cfa9c9ae9" className="text-pretty">
              <span data-ev-id="ev_ecf271d7e5" className="font-medium">{profileName(entfernen.user_id)}</span> hat noch offene Aufgaben:
            </p>
            {offeneAufgaben.length === 0 ? (
              <p data-ev-id="ev_7a85d150c1" className="text-muted-foreground">Keine offenen Aufgaben.</p>
            ) : (
              <ul data-ev-id="ev_31b8d942d0" className="list-disc pl-5">
                {offeneAufgaben.map((t) => <li data-ev-id="ev_f09f0094eb" key={t.id}>{t.title}</li>)}
              </ul>
            )}
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
