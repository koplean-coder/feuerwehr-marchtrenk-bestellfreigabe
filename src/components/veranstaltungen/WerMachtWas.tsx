import { useEffect, useState } from 'react';
import { Phone, Printer, Trash2 } from 'lucide-react';
import { Badge, Btn, inputClass } from '@/components/veranstaltungen/ui';
import { BereichSymbol } from '@/components/veranstaltungen/BereichSymbol';
import { deleteContact, insertContact, updateContact } from '@/hooks/use-veranstaltung';
import {
  teamText, type AreaRow, type ContactRow, type EventRow, type HelperRow, type MemberRow,
  type ProfileLite, type Rechte, type TaskRow,
} from '@/components/veranstaltungen/utils';

export const OEFFENTLICHE_ADRESSE = 'https://portal.feuerwehr-marchtrenk.at';

export interface DruckOptionen {
  mode: 'aushang' | 'intern' | 'abhakliste' | 'einkauf';
  areaIds: string[] | null;
  eigeneSeite: boolean;
  gruppe?: 'besorger' | 'lieferant' | 'bereich';
}

export function WerMachtWas({
  event, areas, tasks, helpers, contacts, members, rechte, profileName, onChanged, onFehler, onDruck,
}: {
  event: EventRow; areas: AreaRow[]; tasks: TaskRow[]; helpers: HelperRow[];
  contacts: ContactRow[]; members: MemberRow[];
  rechte: Rechte;
  profileName: (id: string | null | undefined) => string;
  onChanged: () => void; onFehler: (m: string) => void;
  onDruck: (o: DruckOptionen) => void;
}) {
  const [ansicht, setAnsicht] = useState<'aushang' | 'intern'>('aushang');
  const [abhakOffen, setAbhakOffen] = useState(false);
  const [abhakIds, setAbhakIds] = useState<string[]>([]);
  const [eigeneSeite, setEigeneSeite] = useState(false);
  const [telefon, setTelefon] = useState('');
  const [zustimmung, setZustimmung] = useState(false);
  const [busy, setBusy] = useState(false);
  const [meldung, setMeldung] = useState<string | null>(null);

  const meineId = rechte.userId;
  const abgeschlossen = event.status === 'abgeschlossen';
  const meinKontakt = contacts.find((c) => c.user_id === meineId) ?? null;

  useEffect(() => {
    setTelefon(meinKontakt?.phone ?? '');
    setZustimmung(!!meinKontakt?.consent_at);
  }, [meinKontakt?.id, meinKontakt?.phone, meinKontakt?.consent_at]);

  const darfVerwalten = rechte.darfBearbeiten(event);
  const istBereichsleitung = areas.some((a) => a.responsible_id === meineId || a.deputy_id === meineId);
  const darfIntern = rechte.istFuehrung || darfVerwalten || event.responsible_id === meineId
    || event.deputy_id === meineId || istBereichsleitung;

  const zeigeTeam = rechte.istFuehrung || rechte.darfBearbeiten(event)
    || event.responsible_id === meineId || event.deputy_id === meineId;

  const teamGroesse = (a: AreaRow) => {
    const ids = new Set<string>();
    for (const t of tasks.filter((x) => x.area_id === a.id)) {
      if (t.assignee_id) ids.add(t.assignee_id);
      for (const h of helpers.filter((x) => x.task_id === t.id)) ids.add(h.user_id);
    }
    return ids.size;
  };

  const telefonVon = (userId: string | null | undefined) => {
    if (!userId) return null;
    const c = contacts.find((x) => x.user_id === userId && x.consent_at);
    return c?.phone ?? null;
  };

  const person = (id: string | null | undefined) => {
    if (!id) return <span data-ev-id="ev_wmw_offen" className="italic text-muted-foreground">noch offen</span>;
    return <span data-ev-id="ev_66d50a935b" className="font-medium">{profileName(id)}</span>;
  };

  const personMitTelefon = (id: string | null | undefined) => {
    if (!id) return <span data-ev-id="ev_wmw_offen" className="italic text-muted-foreground">noch offen</span>;
    const nr = telefonVon(id);
    return (
      <span data-ev-id="ev_wmw_person_tel" className="flex flex-col">
        <span data-ev-id="ev_66d50a935b" className="font-medium">{profileName(id)}</span>
        {nr ? (
          <a data-ev-id="ev_wmw_tel_link" href={`tel:${nr.replace(/[^\d+]/g, '')}`}
            className="inline-flex min-h-11 items-center gap-1 text-sm text-primary underline">
            <Phone className="h-3.5 w-3.5" /> {nr}
          </a>
        ) : (
          <span data-ev-id="ev_wmw_tel_leer" className="text-xs text-muted-foreground">–</span>
        )}
      </span>
    );
  };

  const aushangBereiche = areas.filter((a) => a.show_on_posting && !a.confidential);

  const speichern = async () => {
    if (!meineId) return;
    const nr = telefon.trim();
    if (!nr) { setMeldung('Bitte eine Telefonnummer eingeben.'); return; }
    setBusy(true);
    try {
      const consent_at = zustimmung ? new Date().toISOString() : null;
      if (meinKontakt) await updateContact(meinKontakt.id, { phone: nr, consent_at });
      else await insertContact({ event_id: event.id, user_id: meineId, phone: nr, consent_at });
      setMeldung(zustimmung ? 'Telefonnummer gespeichert und freigegeben.' : 'Telefonnummer gespeichert (nicht freigegeben).');
      onChanged();
    } catch (e) {
      setMeldung(e instanceof Error ? e.message : 'Nicht gespeichert.');
    } finally { setBusy(false); }
  };

  const loeschen = async () => {
    if (!meinKontakt) return;
    setBusy(true);
    try {
      await deleteContact(meinKontakt.id);
      setTelefon('');
      setZustimmung(false);
      setMeldung('Telefonnummer gelöscht.');
      onChanged();
    } catch (e) {
      setMeldung(e instanceof Error ? e.message : 'Nicht gelöscht.');
    } finally { setBusy(false); }
  };

  const abhakStart = () => {
    const ids = abhakIds.length > 0 ? abhakIds : areas.map((a) => a.id);
    setAbhakOffen(false);
    onDruck({ mode: 'abhakliste', areaIds: ids, eigeneSeite });
  };

  return (
    <div data-ev-id="ev_03ca2415b7" className="flex flex-col gap-4">
      <div data-ev-id="ev_8cd9d2dab8" className="grid gap-2 sm:grid-cols-2">
        <div data-ev-id="ev_836f6393d6" className="rounded-lg border border-border p-3">
          <p data-ev-id="ev_5ea3efe1a1" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Gesamtverantwortung</p>
          <p data-ev-id="ev_bb4aefe279" className="mt-1 text-sm">{person(event.responsible_id)}</p>
        </div>
        <div data-ev-id="ev_7d9ec85f2c" className="rounded-lg border border-border p-3">
          <p data-ev-id="ev_6c5260328b" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Vertretung</p>
          <p data-ev-id="ev_8fe9040756" className="mt-1 text-sm">{person(event.deputy_id)}</p>
        </div>
      </div>

      <div data-ev-id="ev_wmw_umschalter" className="inline-flex self-start rounded-lg border border-border p-0.5" role="group" aria-label="Ansicht">
        {([{ k: 'aushang', l: 'Aushang' }, { k: 'intern', l: 'Intern' }] as const).map((o) => (
          <button data-ev-id="ev_wmw_umschalter_btn" key={o.k} type="button"
            onClick={() => setAnsicht(o.k)} aria-pressed={ansicht === o.k}
            disabled={o.k === 'intern' && !darfIntern}
            className={`min-h-11 rounded-md px-3 text-sm font-medium disabled:opacity-40 ${
              ansicht === o.k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
            }`}>
            {o.l}
          </button>
        ))}
      </div>

      {ansicht === 'aushang' ? (
        <div data-ev-id="ev_wmw_aushang" className="flex flex-col gap-2">
          <p data-ev-id="ev_wmw_aushang_hinweis" className="text-xs text-muted-foreground text-pretty">
            Öffentlicher Aushang: nur Namen, keine Telefonnummern. Es erscheinen nur Bereiche mit „Am Aushang zeigen“.
          </p>
          {aushangBereiche.length === 0 ? (
            <p data-ev-id="ev_wmw_aushang_leer" className="rounded-lg border border-border p-3 text-sm text-muted-foreground">
              Kein Bereich ist für den Aushang freigegeben.
            </p>
          ) : (
            <div data-ev-id="ev_366d249684" className="overflow-x-auto">
              <table data-ev-id="ev_fbf6d7636e" className="w-full text-sm">
                <thead data-ev-id="ev_16def3cec0">
                  <tr data-ev-id="ev_b10e724ae4" className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th data-ev-id="ev_024f63eade" className="py-2 pr-2 font-semibold">Bereich</th>
                    <th data-ev-id="ev_c12fc981ae" className="py-2 pr-2 font-semibold">Hauptverantwortlich</th>
                    <th data-ev-id="ev_wmw_th_stv" className="py-2 pr-2 font-semibold">Stellvertretung</th>
                    {zeigeTeam ? <th data-ev-id="ev_e6761f1443" className="py-2 font-semibold">Team</th> : null}
                  </tr>
                </thead>
                <tbody data-ev-id="ev_46f440fc08">
                  {aushangBereiche.map((a) => (
                    <tr data-ev-id="ev_6881ce704e" key={a.id} className="border-b border-border/60">
                      <td data-ev-id="ev_2e549df2bb" className="py-2 pr-2">
                        <span data-ev-id="ev_5edf13cbe1" className="flex items-center gap-2">
                          <BereichSymbol name={a.name} />
                          <span data-ev-id="ev_71be2021ca" className="min-w-0 truncate">{a.name}</span>
                        </span>
                      </td>
                      <td data-ev-id="ev_ef625d4c8a" className="py-2 pr-2">{person(a.responsible_id)}</td>
                      <td data-ev-id="ev_wmw_td_stv" className="py-2 pr-2">{person(a.deputy_id)}</td>
                      {zeigeTeam ? <td data-ev-id="ev_65923be57b" className="py-2">{teamText(teamGroesse(a))}</td> : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div data-ev-id="ev_wmw_intern" className="flex flex-col gap-2">
          <p data-ev-id="ev_wmw_intern_hinweis" className="text-xs text-muted-foreground text-pretty">
            Interne Liste mit Telefonnummern – nur für Führung, Verantwortliche, Vertretung und Bereichsleitungen.
            Nummern erscheinen nur mit Zustimmung der Person, sonst „–“.
          </p>
          <div data-ev-id="ev_366d249684" className="overflow-x-auto">
            <table data-ev-id="ev_fbf6d7636e" className="w-full text-sm">
              <thead data-ev-id="ev_16def3cec0">
                <tr data-ev-id="ev_b10e724ae4" className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th data-ev-id="ev_024f63eade" className="py-2 pr-2 font-semibold">Bereich</th>
                  <th data-ev-id="ev_c12fc981ae" className="py-2 pr-2 font-semibold">Hauptverantwortlich</th>
                  <th data-ev-id="ev_wmw_th_stv" className="py-2 pr-2 font-semibold">Stellvertretung</th>
                  <th data-ev-id="ev_e6761f1443" className="py-2 font-semibold">Team</th>
                </tr>
              </thead>
              <tbody data-ev-id="ev_46f440fc08">
                {areas.map((a) => (
                  <tr data-ev-id="ev_6881ce704e" key={a.id} className="border-b border-border/60">
                    <td data-ev-id="ev_2e549df2bb" className="py-2 pr-2">
                      <span data-ev-id="ev_5edf13cbe1" className="flex items-center gap-2">
                        <BereichSymbol name={a.name} />
                        <span data-ev-id="ev_71be2021ca" className="min-w-0 truncate">{a.name}</span>
                        {a.confidential ? <Badge tone="warn">Vertraulich</Badge> : null}
                      </span>
                    </td>
                    <td data-ev-id="ev_ef625d4c8a" className="py-2 pr-2">{personMitTelefon(a.responsible_id)}</td>
                    <td data-ev-id="ev_wmw_td_stv" className="py-2 pr-2">{personMitTelefon(a.deputy_id)}</td>
                    {zeigeTeam ? <td data-ev-id="ev_65923be57b" className="py-2">{teamText(teamGroesse(a))}</td> : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div data-ev-id="ev_wmw_meine_nr" className="flex flex-col gap-2 rounded-lg border border-border p-3">
        <p data-ev-id="ev_wmw_meine_t" className="text-sm font-semibold">Meine Telefonnummer</p>
        <p data-ev-id="ev_wmw_meine_satz" className="text-xs text-muted-foreground text-pretty">
          Freiwillig für diese Veranstaltung. Wenn du zustimmst, sehen deine Nummer: die Führung, die
          Veranstaltungsverantwortlichen mit Vertretung und die Leitungen der Bereiche, in denen du eingetragen bist.
          Ohne Zustimmung bleibt die Nummer für alle anderen „–“. Du kannst sie jederzeit ändern oder löschen.
        </p>
        {abgeschlossen ? (
          <p data-ev-id="ev_wmw_meine_zu" className="text-xs text-muted-foreground">Die Veranstaltung ist abgeschlossen – die Nummer kann nicht mehr geändert werden.</p>
        ) : (
          <>
            <input data-ev-id="ev_wmw_meine_input" type="tel" inputMode="tel" className={inputClass}
              placeholder="z. B. 0664 1234567" value={telefon} onChange={(e) => setTelefon(e.target.value)} />
            <label data-ev-id="ev_wmw_meine_label" className="flex min-h-11 items-start gap-2 text-sm">
              <input data-ev-id="ev_wmw_meine_check" type="checkbox" className="mt-1 h-5 w-5 shrink-0"
                checked={zustimmung} onChange={(e) => setZustimmung(e.target.checked)} />
              <span data-ev-id="ev_wmw_meine_check_t" className="text-pretty">
                Ich bin einverstanden, dass meine Telefonnummer den oben genannten Personen für diese Veranstaltung angezeigt wird.
              </span>
            </label>
            <div data-ev-id="ev_wmw_meine_btns" className="flex flex-wrap gap-2">
              <Btn variant="outline" disabled={busy || !telefon.trim()} onClick={speichern}>Speichern</Btn>
              {meinKontakt ? (
                <Btn variant="ghost" disabled={busy} onClick={loeschen}>
                  <Trash2 className="h-4 w-4" /> Löschen
                </Btn>
              ) : null}
            </div>
          </>
        )}
        {meldung ? <p data-ev-id="ev_wmw_meine_meldung" className="text-xs text-muted-foreground">{meldung}</p> : null}
      </div>

      <div data-ev-id="ev_9e44a2337e" className="flex flex-wrap gap-2">
        <Btn variant="outline" onClick={() => onDruck({ mode: 'aushang', areaIds: null, eigeneSeite: false })}>
          <Printer className="h-4 w-4" /> Aushang drucken
        </Btn>
        {darfIntern ? (
          <Btn variant="outline" onClick={() => onDruck({ mode: 'intern', areaIds: null, eigeneSeite: false })}>
            <Printer className="h-4 w-4" /> Intern drucken
          </Btn>
        ) : null}
        <Btn variant="outline" onClick={() => { setAbhakIds(areas.map((a) => a.id)); setAbhakOffen((v) => !v); }}>
          <Printer className="h-4 w-4" /> Abhakliste drucken
        </Btn>
      </div>

      {abhakOffen ? (
        <div data-ev-id="ev_0983764300" className="flex flex-col gap-2 rounded-lg border border-border p-3">
          <p data-ev-id="ev_6b22718cdb" className="text-sm font-medium">Bereiche für die Abhakliste</p>
          <div data-ev-id="ev_wmw_abhak_liste" className="flex flex-col gap-1">
            {areas.map((a) => {
              const an = abhakIds.includes(a.id);
              return (
                <label data-ev-id="ev_wmw_abhak_row" key={a.id} className="flex min-h-11 items-center gap-2 text-sm">
                  <input data-ev-id="ev_wmw_abhak_check" type="checkbox" className="h-5 w-5 shrink-0" checked={an}
                    onChange={(e) => setAbhakIds((ids) => (e.target.checked ? [...ids, a.id] : ids.filter((x) => x !== a.id)))} />
                  <span data-ev-id="ev_wmw_abhak_name" className="min-w-0 flex-1 truncate">{a.name}</span>
                </label>
              );
            })}
          </div>
          <label data-ev-id="ev_wmw_abhak_eigen" className="flex min-h-11 items-center gap-2 text-sm">
            <input data-ev-id="ev_wmw_abhak_eigen_check" type="checkbox" className="h-5 w-5 shrink-0" checked={eigeneSeite}
              onChange={(e) => setEigeneSeite(e.target.checked)} />
            Jeder Bereich auf eigener Seite (Kopf auf jeder Seite)
          </label>
          <div data-ev-id="ev_wmw_abhak_btns" className="flex flex-wrap gap-2">
            <Btn variant="outline" disabled={abhakIds.length === 0} onClick={abhakStart}>
              <Printer className="h-4 w-4" /> Abhakliste drucken
            </Btn>
            <Btn variant="ghost" onClick={() => setAbhakOffen(false)}>Abbrechen</Btn>
          </div>
        </div>
      ) : null}
    </div>
  );
}
