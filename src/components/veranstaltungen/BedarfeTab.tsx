import { useMemo, useState } from 'react';
import writeXlsxFile from 'write-excel-file/browser';
import { Badge, Btn, Card, Sheet, TextBtn, inputClass } from '@/components/veranstaltungen/ui';
import { insertNeed, updateNeed } from '@/hooks/use-veranstaltung';
import { PersonenAuswahl } from '@/components/veranstaltungen/PersonenAuswahl';
import { BedarfImport } from '@/components/veranstaltungen/BedarfImport';
import { BedarfSheet } from '@/components/veranstaltungen/BedarfSheet';
import { EXPORT_SPALTEN, exportZeilen, rueckgaengigMachen, type RueckgaengigInfo } from '@/components/veranstaltungen/bedarfImport';
import type { DruckOptionen } from '@/components/veranstaltungen/WerMachtWas';
import {
  BEDARF_STATUS_LABEL, HERKUNFT_LABEL, druckName, formatDatumKurz, formatZahl, initialen, naechsterBedarfStatus,
  type AreaRow, type EventRow, type MemberRow, type NeedRow, type ProfileLite, type Rechte,
} from '@/components/veranstaltungen/utils';

const STATUS_KEYS = ['offen', 'organisiert', 'vor_ort', 'zurueckgegeben'];
const HERKUNFT_KEYS = ['kaufen', 'auf_lager', 'spende', 'kommission', 'leihe'];

const istRichtwert = (n: NeedRow) => (n.notes ?? '').toLowerCase().includes('richtwert');

export function BedarfeTab({
  event, needs, areas, members, profiles, rechte, profileName, onChanged, onFehler, onDruck,
}: {
  event: EventRow; needs: NeedRow[]; areas: AreaRow[]; members: MemberRow[]; profiles: ProfileLite[];
  rechte: Rechte; profileName: (id: string | null | undefined) => string;
  onChanged: () => void; onFehler: (m: string) => void;
  onDruck: (o: DruckOptionen) => void;
}) {
  const [importOffen, setImportOffen] = useState(false);
  const [undo, setUndo] = useState<RueckgaengigInfo | null>(null);
  const [druckWahl, setDruckWahl] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterHerkunft, setFilterHerkunft] = useState('');
  const [filterPerson, setFilterPerson] = useState<'' | 'ohne' | 'meine'>('');
  const [gruppierung, setGruppierung] = useState<'bereich' | 'herkunft'>('bereich');
  const [filterOffen, setFilterOffen] = useState(false);
  const [bearbeitenId, setBearbeitenId] = useState<string | null>(null);
  const [was, setWas] = useState('');
  const [auswahl, setAuswahl] = useState<Set<string>>(new Set());
  const [personZiel, setPersonZiel] = useState<string[] | null>(null);
  const [zuweisungUndo, setZuweisungUndo] = useState<{ ids: string[]; vorher: Record<string, string | null>; text: string } | null>(null);

  const abgeschlossen = event.status === 'abgeschlossen';
  const darfAlles = rechte.darfBearbeiten(event);
  const istBereichsleitung = areas.some((a) => a.responsible_id === rechte.userId || a.deputy_id === rechte.userId);
  const darfImportieren = !abgeschlossen && (darfAlles || istBereichsleitung);
  const darfExportieren = rechte.darfSehen(event, members) || darfAlles || istBereichsleitung;

  const darfZuweisen = (n: NeedRow) => rechte.darfBereich(event, n.area_id, areas);
  const darfStatus = (n: NeedRow) => !abgeschlossen && (darfZuweisen(n) || n.buyer_id === rechte.userId);
  const darfSelbstUebernehmen = (n: NeedRow) => !abgeschlossen && !n.buyer_id && !darfZuweisen(n)
    && rechte.darfSehen(event, members);

  const excelSchreiben = async (zeilen: (string | number)[][], name: string) => {
    setExportBusy(true);
    try {
      await writeXlsxFile(zeilen, {
        columns: EXPORT_SPALTEN.map((c) => ({ width: c === 'Was' ? 32 : 18 })),
      }).toFile(name);
    } catch (e) {
      onFehler(e instanceof Error ? e.message : 'Excel-Datei konnte nicht erstellt werden.');
    } finally { setExportBusy(false); }
  };

  const exportDaten = () => exportZeilen(
    needs,
    (id) => (id ? areas.find((a) => a.id === id)?.name ?? '' : ''),
    (id) => (id ? druckName(profileName(id)) : ''),
    (s) => (s ? HERKUNFT_LABEL[s] ?? s : ''),
    (s) => BEDARF_STATUS_LABEL[s] ?? s,
  );

  const alsExcel = () => {
    const kopf = [...EXPORT_SPALTEN];
    void excelSchreiben([kopf, ...exportDaten()], `Bedarfe_${event.name.replace(/[^A-Za-zÄÖÜäöüß0-9]+/g, '_')}.xlsx`);
  };

  const leereVorlage = () => {
    void excelSchreiben([[...EXPORT_SPALTEN]], 'Bedarfe_Vorlage.xlsx');
  };

  const rueckgaengig = async () => {
    if (!undo) return;
    try {
      const r = await rueckgaengigMachen(undo);
      setUndo(null);
      onChanged();
      if (r.uebersprungen.length > 0) {
        onFehler(`${r.entfernt} Einträge entfernt, ${r.zurueckgesetzt} Mengen zurückgesetzt. Zwischenzeitlich geändert und daher nicht angefasst: ${r.uebersprungen.join(', ')}.`);
      }
    } catch (e) {
      onFehler(e instanceof Error ? e.message : 'Rückgängig fehlgeschlagen.');
    }
  };

  const bearbeiten = bearbeitenId ? needs.find((n) => n.id === bearbeitenId) ?? null : null;

  const freigegeben = useMemo(
    () => profiles.filter((p) => members.some((m) => m.user_id === p.id && m.status === 'freigegeben')
      || p.id === event.responsible_id || p.id === event.deputy_id),
    [profiles, members, event.responsible_id, event.deputy_id],
  );

  const lauf = async (fn: () => Promise<unknown>) => {
    try { await fn(); onChanged(); }
    catch (e) { onFehler(e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'); }
  };

  const schnellAnlegen = () => {
    if (!was.trim()) return;
    lauf(async () => {
      await insertNeed({ event_id: event.id, what: was.trim(), created_by: rechte.userId });
      setWas('');
    });
  };

  const ohnePerson = needs.filter((n) => !n.buyer_id).length;
  const meine = needs.filter((n) => n.buyer_id === rechte.userId).length;

  const sichtbar = needs.filter((n) =>
    (!filterStatus || n.status === filterStatus)
    && (!filterHerkunft || n.source === filterHerkunft)
    && (filterPerson === '' || (filterPerson === 'ohne' ? !n.buyer_id : n.buyer_id === rechte.userId)));

  const gruppen = useMemo(() => {
    const map = new Map<string, { key: string; titel: string; rows: NeedRow[] }>();
    for (const n of sichtbar) {
      const key = gruppierung === 'bereich' ? (n.area_id ?? '__ohne') : (n.source ?? '__ohne');
      const titel = gruppierung === 'bereich'
        ? (areas.find((a) => a.id === n.area_id)?.name ?? 'Ohne Bereich')
        : (n.source ? HERKUNFT_LABEL[n.source] ?? n.source : 'Ohne Herkunft');
      if (!map.has(key)) map.set(key, { key, titel, rows: [] });
      map.get(key)!.rows.push(n);
    }
    return [...map.values()].sort((a, b) =>
      (a.key === '__ohne' ? 1 : 0) - (b.key === '__ohne' ? 1 : 0) || a.titel.localeCompare(b.titel));
  }, [sichtbar, gruppierung, areas]);

  const organisiert = needs.filter((n) => n.status !== 'offen').length;
  const filterAktiv = (filterStatus ? 1 : 0) + (filterHerkunft ? 1 : 0) + (gruppierung !== 'bereich' ? 1 : 0);

  const toggle = (id: string) => setAuswahl((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const toggleGruppe = (rows: NeedRow[]) => setAuswahl((prev) => {
    const ids = rows.filter(darfZuweisen).map((r) => r.id);
    const alle = ids.length > 0 && ids.every((id) => prev.has(id));
    const next = new Set(prev);
    ids.forEach((id) => { if (alle) next.delete(id); else next.add(id); });
    return next;
  });

  const zuweisen = async (buyerId: string | null, ids: string[]) => {
    const vorher: Record<string, string | null> = {};
    ids.forEach((id) => { vorher[id] = needs.find((n) => n.id === id)?.buyer_id ?? null; });
    try {
      for (const id of ids) await updateNeed(id, { buyer_id: buyerId });
      setZuweisungUndo({ ids, vorher, text: `${ids.length} ${ids.length === 1 ? 'Eintrag' : 'Einträge'} zugewiesen.` });
      setAuswahl(new Set());
      onChanged();
    } catch (e) {
      onChanged();
      onFehler(e instanceof Error ? e.message : 'Zuweisung nicht gespeichert.');
    }
  };

  const selbstUebernehmen = async (n: NeedRow) => {
    try {
      await updateNeed(n.id, { buyer_id: rechte.userId });
      setZuweisungUndo({ ids: [n.id], vorher: { [n.id]: null }, text: `„${n.what}“ übernommen.` });
      onChanged();
    } catch {
      onChanged();
      onFehler('Der Eintrag wurde inzwischen von jemand anderem übernommen oder ist nicht mehr verfügbar. Die Liste wurde neu geladen.');
    }
  };

  const selbstFreigeben = async (n: NeedRow) => {
    try {
      await updateNeed(n.id, { buyer_id: null });
      setZuweisungUndo({ ids: [n.id], vorher: { [n.id]: rechte.userId }, text: `„${n.what}“ freigegeben.` });
      onChanged();
    } catch {
      onChanged();
      onFehler('Der Eintrag konnte nicht freigegeben werden. Die Liste wurde neu geladen.');
    }
  };

  const zuweisungRueckgaengig = async () => {
    if (!zuweisungUndo) return;
    try {
      for (const id of zuweisungUndo.ids) await updateNeed(id, { buyer_id: zuweisungUndo.vorher[id] ?? null });
      setZuweisungUndo(null);
      onChanged();
    } catch (e) {
      onChanged();
      onFehler(e instanceof Error ? e.message : 'Rückgängig nicht gespeichert.');
    }
  };

  return (
    <div data-ev-id="ev_23beb2a628" className="flex flex-col gap-3">
      {rechte.darfBearbeiten(event) ? (
        <div data-ev-id="ev_712f7f2a75" className="flex gap-2">
          <input data-ev-id="ev_f83f1aca23"
            className={inputClass}
            placeholder="Was wird benötigt?"
            value={was}
            onChange={(e) => setWas(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') schnellAnlegen(); }}
          />
          <Btn onClick={schnellAnlegen} disabled={!was.trim()} className="whitespace-nowrap">Anlegen</Btn>
          {darfImportieren ? <Btn variant="ghost" onClick={() => setImportOffen(true)} className="whitespace-nowrap">Importieren</Btn> : null}
        </div>
      ) : darfImportieren ? (
        <div data-ev-id="ev_b528d0406f" className="flex justify-end">
          <Btn variant="ghost" onClick={() => setImportOffen(true)}>Importieren</Btn>
        </div>
      ) : null}

      {undo ? (
        <div data-ev-id="ev_5abed71537" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted px-3 py-2 text-sm">
          <span data-ev-id="ev_c5f7bf51d2">
            {undo.insertedIds.length} Einträge angelegt{undo.updates.length > 0 ? `, ${undo.updates.length} Mengen geändert` : ''}.
          </span>
          <TextBtn onClick={() => void rueckgaengig()}>Rückgängig</TextBtn>
        </div>
      ) : null}

      {zuweisungUndo ? (
        <div data-ev-id="ev_5b2fa0872a" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted px-3 py-2 text-sm">
          <span data-ev-id="ev_b712e6e113">{zuweisungUndo.text}</span>
          <TextBtn onClick={() => void zuweisungRueckgaengig()}>Rückgängig</TextBtn>
        </div>
      ) : null}

      {darfExportieren ? (
        <div data-ev-id="ev_afe3c569a8" className="flex flex-wrap gap-2">
          <TextBtn onClick={alsExcel}>Als Excel</TextBtn>
          <TextBtn onClick={() => setDruckWahl(true)}>Einkaufsliste drucken</TextBtn>
          <TextBtn onClick={leereVorlage}>Leere Vorlage</TextBtn>
          {exportBusy ? <span data-ev-id="ev_b0da41e757" className="text-xs text-muted-foreground">Erstelle Datei…</span> : null}
        </div>
      ) : null}

      <p data-ev-id="ev_9fc3458a8b" className="text-sm text-muted-foreground">{organisiert} von {needs.length} organisiert</p>

      <div data-ev-id="ev_c660c1dfb4" className="flex flex-wrap items-center gap-2">
        <button data-ev-id="ev_filter_knopf" type="button" onClick={() => setFilterOffen((v) => !v)} aria-expanded={filterOffen}
          className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-card px-3 text-sm font-medium md:hidden">
          Filter{filterAktiv > 0 ? ` (${filterAktiv})` : ''}
        </button>
        <div data-ev-id="ev_filter_felder" className={`${filterOffen ? 'flex' : 'hidden'} w-full flex-wrap gap-2 md:flex md:w-auto md:flex-nowrap`}>
        <select data-ev-id="ev_065d8c101a" className={`${inputClass} max-w-44 md:w-auto`} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option data-ev-id="ev_506840c235" value="">Alle Status</option>
          {STATUS_KEYS.map((s) => <option data-ev-id="ev_d402b56ce5" key={s} value={s}>{BEDARF_STATUS_LABEL[s]}</option>)}
        </select>
        <select data-ev-id="ev_df8d8276a3" className={`${inputClass} max-w-44 md:w-auto`} value={filterHerkunft} onChange={(e) => setFilterHerkunft(e.target.value)}>
          <option data-ev-id="ev_66b2413a01" value="">Alle Herkünfte</option>
          {HERKUNFT_KEYS.map((s) => <option data-ev-id="ev_3f5ca247f4" key={s} value={s}>{HERKUNFT_LABEL[s]}</option>)}
        </select>
        <select data-ev-id="ev_839441643b" className={`${inputClass} max-w-44 md:w-auto`} value={gruppierung} onChange={(e) => setGruppierung(e.target.value as 'bereich' | 'herkunft')}>
          <option data-ev-id="ev_e4cd88cef1" value="bereich">Gruppieren: Bereich</option>
          <option data-ev-id="ev_6398ba7792" value="herkunft">Gruppieren: Herkunft</option>
        </select>
        </div>
      </div>

      <div data-ev-id="ev_6315fc2b73" className="flex flex-wrap gap-2">
        <button data-ev-id="ev_7d4a4d1c1d" type="button" onClick={() => setFilterPerson(filterPerson === 'ohne' ? '' : 'ohne')} aria-pressed={filterPerson === 'ohne'}
          className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-lg border px-3 text-sm font-medium transition ${
            filterPerson === 'ohne' ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-card hover:bg-muted'
          }`}>
          Ohne Person ({ohnePerson})
        </button>
        <button data-ev-id="ev_b99800e278" type="button" onClick={() => setFilterPerson(filterPerson === 'meine' ? '' : 'meine')} aria-pressed={filterPerson === 'meine'}
          className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-lg border px-3 text-sm font-medium transition ${
            filterPerson === 'meine' ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-card hover:bg-muted'
          }`}>
          Meine ({meine})
        </button>
      </div>

      {sichtbar.length === 0 ? (
        <Card className="px-4 py-8 text-center text-sm text-muted-foreground">
          Keine Bedarfe in dieser Auswahl.
        </Card>
      ) : (
        <div data-ev-id="ev_1ead5d465a" className={`flex flex-col gap-4 ${auswahl.size > 0 ? 'pb-24' : ''}`}>
          {gruppen.map((g) => {
            const waehlbar = g.rows.filter(darfZuweisen);
            const alleGewaehlt = waehlbar.length > 0 && waehlbar.every((r) => auswahl.has(r.id));
            return (
              <div data-ev-id="ev_f21ee140e9" key={g.key} className="flex flex-col gap-2">
                <div data-ev-id="ev_1454e15a04" className="flex items-center justify-between gap-2">
                  <h3 data-ev-id="ev_47bd38f2c7" className="text-sm font-semibold text-balance">{g.titel} <span data-ev-id="ev_7378d07b6f" className="font-normal text-muted-foreground">({g.rows.length})</span></h3>
                  {waehlbar.length > 0 ? (
                    <label data-ev-id="ev_16f19d2bb4" className="flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap text-xs text-muted-foreground">
                      <input data-ev-id="ev_703896b3e8" type="checkbox" className="h-5 w-5 accent-primary" checked={alleGewaehlt} onChange={() => toggleGruppe(g.rows)} />
                      Alle in dieser Gruppe
                    </label>
                  ) : null}
                </div>
                {g.rows.map((n) => {
                  const name = n.buyer_id ? druckName(profileName(n.buyer_id)) : '';
                  const zuweisenDarf = darfZuweisen(n);
                  return (
                    <div data-ev-id="ev_1ebe8287e1" key={n.id} className="flex items-stretch gap-1 rounded-xl border border-border bg-card px-2 py-1">
                      {zuweisenDarf ? (
                        <label data-ev-id="ev_c199583341" className="flex min-h-11 min-w-9 shrink-0 cursor-pointer items-center justify-center">
                          <input data-ev-id="ev_c0406496b8" type="checkbox" className="h-5 w-5 accent-primary" checked={auswahl.has(n.id)}
                            onChange={() => toggle(n.id)} aria-label={`${n.what} auswählen`} />
                        </label>
                      ) : null}
                      <button data-ev-id="ev_8448973a9f" type="button" onClick={() => setBearbeitenId(n.id)}
                        className="flex min-h-11 min-w-0 flex-1 flex-col gap-1 rounded-lg px-1 py-1 text-left hover:bg-muted">
                        <span data-ev-id="ev_2709d2628a" className="text-sm font-medium text-pretty">{n.what}</span>
                        <span data-ev-id="ev_71fdbd4e5e" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          {n.quantity != null ? (
                            <span data-ev-id="ev_5218ba60df">{istRichtwert(n) ? 'ca. ' : ''}{formatZahl(n.quantity)} {n.unit ?? ''}</span>
                          ) : null}
                          {n.source ? <span data-ev-id="ev_f96a201e29">{HERKUNFT_LABEL[n.source]}</span> : null}
                          {n.due_date ? <span data-ev-id="ev_09ee860f8d">bis {formatDatumKurz(n.due_date)}</span> : null}
                        </span>
                      </button>
                      {n.buyer_id ? (
                        zuweisenDarf ? (
                          <button data-ev-id="ev_30a9d2c37c" type="button" onClick={() => setPersonZiel([n.id])}
                            className="flex min-h-11 max-w-36 shrink-0 items-center gap-1.5 rounded-lg px-1.5 hover:bg-muted">
                            <span data-ev-id="ev_9208f2225f" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">{initialen(name)}</span>
                            <span data-ev-id="ev_232b18141a" className="min-w-0 truncate text-xs">{name}</span>
                          </button>
                        ) : (
                          <span data-ev-id="ev_ba84a5ac41" className="flex min-h-11 max-w-36 shrink-0 items-center gap-1.5 px-1.5">
                            <span data-ev-id="ev_be3067cafb" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">{initialen(name)}</span>
                            <span data-ev-id="ev_06e8079135" className="min-w-0 truncate text-xs">{name}</span>
                          </span>
                        )
                      ) : zuweisenDarf ? (
                        <button data-ev-id="ev_476860f3ea" type="button" onClick={() => setPersonZiel([n.id])}
                          className="flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-lg border border-border px-2 text-xs font-medium hover:bg-muted">
                          Wer besorgt es?
                        </button>
                      ) : darfSelbstUebernehmen(n) ? (
                        <button data-ev-id="ev_besorge_ich" type="button" onClick={() => void selbstUebernehmen(n)}
                          className="flex min-h-11 shrink-0 items-center self-center whitespace-nowrap rounded-lg border border-destructive bg-card px-3 text-xs font-medium text-destructive hover:bg-destructive/5">
                          Besorge ich
                        </button>
                      ) : null}
                      {!zuweisenDarf && n.buyer_id === rechte.userId && !abgeschlossen ? (
                        <button data-ev-id="ev_doch_nicht" type="button" onClick={() => void selbstFreigeben(n)}
                          className="flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-lg border border-border px-2 text-xs font-medium hover:bg-muted">
                          Doch nicht
                        </button>
                      ) : null}
                      {darfStatus(n) ? (
                        <button data-ev-id="ev_be2e0a7fc3" type="button"
                          aria-label={`Status ändern, aktuell ${BEDARF_STATUS_LABEL[n.status] ?? n.status}`}
                          onClick={() => lauf(() => updateNeed(n.id, { status: naechsterBedarfStatus(n.source, n.status) }))}
                          className="flex min-h-11 shrink-0 items-center justify-center rounded-lg px-2 hover:bg-muted">
                          <Badge tone={n.status === 'offen' ? 'neutral' : n.status === 'zurueckgegeben' ? 'ok' : 'info'}>
                            {BEDARF_STATUS_LABEL[n.status] ?? n.status}
                          </Badge>
                        </button>
                      ) : (
                        <span data-ev-id="ev_f80475f2f0" className="flex min-h-11 shrink-0 items-center justify-center px-2">
                          <Badge tone={n.status === 'offen' ? 'neutral' : n.status === 'zurueckgegeben' ? 'ok' : 'info'}>
                            {BEDARF_STATUS_LABEL[n.status] ?? n.status}
                          </Badge>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {auswahl.size > 0 ? (
        <div data-ev-id="ev_44dde3ef1a" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-lg">
          <div data-ev-id="ev_040dea0bde" className="mx-auto flex w-full max-w-3xl items-center gap-2 px-14 sm:px-0">
            <Btn className="flex-1 whitespace-nowrap" onClick={() => setPersonZiel([...auswahl])}>
              {auswahl.size} {auswahl.size === 1 ? 'Eintrag' : 'Einträge'} zuweisen
            </Btn>
            <Btn variant="ghost" className="whitespace-nowrap" onClick={() => setAuswahl(new Set())}>Abbrechen</Btn>
          </div>
        </div>
      ) : null}

      {importOffen ? (
        <BedarfImport
          open event={event} needs={needs} areas={areas} rechte={rechte}
          onClose={() => setImportOffen(false)}
          onSaved={(info) => { setUndo(info); onChanged(); }}
          onFehler={onFehler}
        />
      ) : null}

      {druckWahl ? (
        <Sheet open title="Einkaufsliste drucken" onClose={() => setDruckWahl(false)}>
          <div data-ev-id="ev_d94b94e692" className="flex flex-col gap-2">
            <p data-ev-id="ev_641b747ad0" className="text-sm text-muted-foreground">Gruppieren nach:</p>
            {([['bereich', 'Bereich'], ['besorger', 'Besorger'], ['lieferant', 'Lieferant']] as const).map(([k, l]) => (
              <Btn key={k} variant="ghost" onClick={() => {
                setDruckWahl(false);
                onDruck({ mode: 'einkauf', areaIds: null, eigeneSeite: false, gruppe: k });
              }}>{l}</Btn>
            ))}
          </div>
        </Sheet>
      ) : null}

      {bearbeiten ? (
        <BedarfSheet
          key={bearbeiten.id}
          need={bearbeiten} event={event} areas={areas} profiles={freigegeben} rechte={rechte}
          onClose={() => setBearbeitenId(null)} onChanged={onChanged} onFehler={onFehler}
        />
      ) : null}

      <PersonenAuswahl
        open={personZiel !== null}
        title="Wer besorgt es?"
        mode="single"
        profiles={freigegeben}
        value={personZiel && personZiel.length === 1 ? [needs.find((n) => n.id === personZiel[0])?.buyer_id ?? ''] : []}
        allowNone
        onClose={() => setPersonZiel(null)}
        onConfirm={(ids) => {
          const ziel = personZiel ?? [];
          setPersonZiel(null);
          if (ziel.length > 0) void zuweisen(ids[0] ?? null, ziel);
        }}
      />
    </div>
  );
}
