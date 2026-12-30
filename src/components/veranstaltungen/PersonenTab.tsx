import { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { Badge, Btn, Card, Sheet, inputClass } from '@/components/veranstaltungen/ui';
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
  const [person, setPerson] = useState('');
  const [entfernenId, setEntfernenId] = useState<string | null>(null);
  const entfernen = entfernenId ? members.find((m) => m.id === entfernenId) ?? null : null;

  const lauf = async (fn: () => Promise<unknown>) => {
    try { await fn(); onChanged(); }
    catch (e) { onFehler(e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'); }
  };

  const darfVerwalten = rechte.darfVerwalten(event);
  const darfBearbeiten = rechte.darfBearbeiten(event);
  const kannEinladen = darfBearbeiten || members.some((m) => m.user_id === rechte.userId && m.status === 'freigegeben')
    || event.responsible_id === rechte.userId || event.deputy_id === rechte.userId;
  const offeneAufgaben = entfernen ? tasks.filter((t) => t.assignee_id === entfernen.user_id && t.status !== 'erledigt') : [];

  const einladenAktion = () => {
    if (!person) return;
    lauf(async () => {
      await insertMember({
        event_id: event.id, user_id: person,
        status: darfVerwalten ? 'freigegeben' : 'eingeladen',
        invited_by: rechte.userId,
        decided_by: darfVerwalten ? rechte.userId : null,
        decided_at: darfVerwalten ? new Date().toISOString() : null,
      });
      setPerson('');
      setEinladen(false);
    });
  };

  return (
    <div data-ev-id="ev_10d5996192" className="flex flex-col gap-3">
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
          <UserPlus className="h-4 w-4" /> Weitere Person einladen
        </Btn>
      ) : null}

      <Sheet open={einladen} title="Person einladen" onClose={() => setEinladen(false)}
        footer={<Btn onClick={einladenAktion} disabled={!person}>Einladen</Btn>}>
        <div data-ev-id="ev_b914ad148e" className="flex flex-col gap-3">
          <select data-ev-id="ev_3b2420997e" className={inputClass} value={person} onChange={(e) => setPerson(e.target.value)}>
            <option data-ev-id="ev_7e24e96f3a" value="">Person wählen …</option>
            {profiles.filter((p) => p.is_active !== false && !members.some((m) => m.user_id === p.id)).map((p) => (
              <option data-ev-id="ev_eab151515b" key={p.id} value={p.id}>{p.full_name}</option>
            ))}
          </select>
          <p data-ev-id="ev_698bf20da5" className="text-xs text-muted-foreground text-pretty">
            {darfVerwalten
              ? 'Du verwaltest die Veranstaltung – die Person ist sofort freigegeben.'
              : 'Die Person wartet auf Freigabe durch die Verantwortlichen.'}
          </p>
        </div>
      </Sheet>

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
