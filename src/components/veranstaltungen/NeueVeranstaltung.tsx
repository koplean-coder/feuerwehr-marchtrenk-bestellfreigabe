import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Btn, Card, Fehler, Feld, Sheet, inputClass } from '@/components/veranstaltungen/ui';
import { PersonenAuswahl } from '@/components/veranstaltungen/PersonenAuswahl';
import { bereichFuerBedarf } from '@/components/veranstaltungen/bedarfBereich';
import {
  addDaysStr, todayVienna, viennaToIso,
  type ProfileLite, type Rechte, type TemplateAreaRow, type TemplateNeedRow,
  type TemplateRow, type TemplateTaskRow,
} from '@/components/veranstaltungen/utils';

const LEER_VORSCHLAEGE = ['Organisation', 'Aufbau', 'Küche', 'Getränke', 'Technik', 'Kassa', 'Werbung', 'Nachbereitung'];

async function ins<T>(
  p: PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error('Nicht gespeichert – keine Berechtigung.');
  return data;
}

export function NeueVeranstaltung({
  rechte, profiles, profileName, onClose, onFertig, onGeaendert,
}: {
  rechte: Rechte; profiles: ProfileLite[]; profileName: (id: string | null | undefined) => string;
  onClose: () => void; onFertig: (eventId: string) => void; onGeaendert: () => void;
}) {
  const heute = todayVienna();
  const [schritt, setSchritt] = useState<'basis' | 'vorlage'>('basis');
  const [name, setName] = useState('');
  const [datum, setDatum] = useState(heute);
  const [ort, setOrt] = useState('');
  const [mehr, setMehr] = useState(false);
  const [art, setArt] = useState('');
  const [beschreibung, setBeschreibung] = useState('');
  const [uhrzeit, setUhrzeit] = useState("");
  const [uhrzeitEnde, setUhrzeitEnde] = useState("");
  const [besucher, setBesucher] = useState('');
  const [vertreter, setVertreter] = useState('');
  const [personOffen, setPersonOffen] = useState(false);

  const [orte, setOrte] = useState<string[]>([]);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [tAreas, setTAreas] = useState<TemplateAreaRow[]>([]);
  const [tTasks, setTTasks] = useState<TemplateTaskRow[]>([]);
  const [tNeeds, setTNeeds] = useState<TemplateNeedRow[]>([]);
  const [vorlage, setVorlage] = useState<string>('leer');
  const [selAreas, setSelAreas] = useState<string[]>([]);
  const [selTasks, setSelTasks] = useState<string[]>([]);
  const [selNeeds, setSelNeeds] = useState<string[]>([]);
  const [leerBereiche, setLeerBereiche] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [eventId, setEventId] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    (async () => {
      const [ev, t, a, tk, n] = await Promise.all([
        supabase.from('events').select('location'),
        supabase.from('event_templates').select('*').order('name'),
        supabase.from('event_template_areas').select('*').order('sort_order'),
        supabase.from('event_template_tasks').select('*').order('sort_order'),
        supabase.from('event_template_need_items').select('*').order('sort_order'),
      ]);
      const orteListe = Array.from(new Set(((ev.data ?? []) as { location: string }[]).map((x) => x.location).filter(Boolean)));
      setOrte(Array.from(new Set(['Feuerwehrhaus', ...orteListe])));
      setTemplates((t.data ?? []) as TemplateRow[]);
      setTAreas((a.data ?? []) as TemplateAreaRow[]);
      setTTasks((tk.data ?? []) as TemplateTaskRow[]);
      setTNeeds((n.data ?? []) as TemplateNeedRow[]);
    })();
  }, []);

  const waehleVorlage = useCallback((id: string) => {
    setVorlage(id);
    if (id === 'leer') { setSelAreas([]); setSelTasks([]); setSelNeeds([]); return; }
    setSelAreas(tAreas.filter((a) => a.template_id === id).map((a) => a.id));
    setSelTasks(tTasks.filter((t) => t.template_id === id).map((t) => t.id));
    setSelNeeds(tNeeds.filter((n) => n.template_id === id).map((n) => n.id));
  }, [tAreas, tTasks, tNeeds]);

  const toggle = (list: string[], set: (v: string[]) => void, id: string) => {
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const basisOk = name.trim().length > 0 && !!datum && ort.trim().length > 0 && !!rechte.userId;

  const templateBereiche = useMemo(
    () => tAreas.filter((a) => a.template_id === vorlage),
    [tAreas, vorlage],
  );

  const anlegen = async (bestehendeId?: string) => {
    if (!supabase) return;
    setSaving(true);
    setFehler(null);
    try {
      let id = bestehendeId ?? null;
      if (!id) {
        const rows = await ins<{ id: string }>(supabase.from('events').insert({
          name: name.trim(),
          starts_at: viennaToIso(datum, uhrzeit || "00:00"),
          ends_at: viennaToIso(datum, uhrzeitEnde || '23:59'),
          location: ort.trim(),
          kind: art.trim() || null,
          description: beschreibung.trim() || null,
          expected_visitors: besucher ? Number(besucher) : null,
          responsible_id: rechte.userId,
          deputy_id: vertreter || null,
          created_by: rechte.userId,
        }).select('id'));
        id = rows[0].id;
        setEventId(id);
      }

      // Bereits vorhandene Einträge ermitteln (für „Erneut versuchen“ ohne Doppelungen)
      const [exAreas, exTasks, exNeeds] = await Promise.all([
        supabase.from('event_areas').select('id, name').eq('event_id', id),
        supabase.from('event_tasks').select('id, title, area_id').eq('event_id', id),
        supabase.from('event_need_items').select('id, what').eq('event_id', id),
      ]);
      const vorhandeneBereiche = new Map(((exAreas.data ?? []) as { id: string; name: string }[]).map((a) => [a.name, a.id]));
      const vorhandeneAufgaben = new Set(((exTasks.data ?? []) as { title: string }[]).map((t) => t.title));
      const vorhandeneBedarfe = new Set(((exNeeds.data ?? []) as { what: string }[]).map((n) => n.what));

      const bereichMap = new Map<string, string>();
      if (vorlage === 'leer') {
        for (const bez of leerBereiche) {
          if (vorhandeneBereiche.has(bez)) { bereichMap.set(bez, vorhandeneBereiche.get(bez)!); continue; }
          const rows = await ins<{ id: string }>(supabase.from('event_areas')
            .insert({ event_id: id, name: bez, created_by: rechte.userId }).select('id'));
          bereichMap.set(bez, rows[0].id);
        }
      } else {
        for (const a of templateBereiche) {
          if (!selAreas.includes(a.id)) continue;
          if (vorhandeneBereiche.has(a.name)) { bereichMap.set(a.id, vorhandeneBereiche.get(a.name)!); continue; }
          const rows = await ins<{ id: string }>(supabase.from('event_areas')
            .insert({ event_id: id, name: a.name, sort_order: a.sort_order, confidential: a.confidential, created_by: rechte.userId }).select('id'));
          bereichMap.set(a.id, rows[0].id);
        }
      }

      const heuteStr = todayVienna();
      const aufgaben = vorlage === 'leer' ? [] : tTasks.filter((t) => t.template_id === vorlage && selTasks.includes(t.id));
      for (const t of aufgaben) {
        if (vorhandeneAufgaben.has(t.title)) continue;
        const areaId = t.area_id ? bereichMap.get(t.area_id) ?? null : null;
        if (t.area_id && !areaId) continue;
        const roh = addDaysStr(datum, -(t.days_before ?? 0));
        const clamped = roh < heuteStr;
        await ins(supabase.from('event_tasks').insert({
          event_id: id, area_id: areaId, title: t.title, days_before: t.days_before,
          due_date: clamped ? heuteStr : roh, due_date_clamped: clamped,
          sort_order: t.sort_order, created_by: rechte.userId,
        }).select('id'));
      }

      const bedarfe = vorlage === 'leer' ? [] : tNeeds.filter((n) => n.template_id === vorlage && selNeeds.includes(n.id));
      const neueBereiche = templateBereiche
        .filter((a) => bereichMap.has(a.id))
        .map((a) => ({ id: bereichMap.get(a.id)!, name: a.name }));
      for (const n of bedarfe) {
        if (vorhandeneBedarfe.has(n.what)) continue;
        await ins(supabase.from('event_need_items').insert({
          event_id: id, area_id: bereichFuerBedarf(n.what, neueBereiche),
          what: n.what, quantity: n.quantity, unit: n.unit, source: n.source,
          notes: n.notes, sort_order: n.sort_order, created_by: rechte.userId,
        }).select('id'));
      }

      onGeaendert();
      onFertig(id);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Anlegen fehlgeschlagen.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open
      title={schritt === "basis" ? "Neue Veranstaltung" : "Vorlage wählen"}
      dirty={name.trim().length > 0 || ort.trim().length > 0 || !!uhrzeit || !!art || !!beschreibung || !!besucher || !!vertreter || !!uhrzeitEnde || leerBereiche.length > 0}
      onClose={onClose}
      footer={
        schritt === 'basis' ? (
          <div data-ev-id="ev_dece58345f" className="flex justify-end gap-2">
            <Btn variant="ghost" onClick={onClose}>Abbrechen</Btn>
            <Btn disabled={!basisOk} onClick={() => setSchritt('vorlage')}>Weiter</Btn>
          </div>
        ) : (
          <div data-ev-id="ev_51de284902" className="flex flex-wrap justify-end gap-2">
            <Btn variant="ghost" onClick={() => setSchritt('basis')} disabled={saving}>Zurück</Btn>
            <Btn onClick={() => anlegen(eventId ?? undefined)} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {eventId ? 'Erneut versuchen' : 'Veranstaltung anlegen'}
            </Btn>
          </div>
        )
      }
    >
      <div data-ev-id="ev_582d07fda8" className="flex flex-col gap-4">
        <Fehler text={fehler} onClose={() => setFehler(null)} />

        {schritt === 'basis' ? (
          <>
            <Feld label="Name *">
              <input data-ev-id="ev_14e5ea39e4" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Neujahrspunsch" />
            </Feld>
            <div data-ev-id="ev_99ec302dbe" className="grid gap-3 sm:grid-cols-3">
              <Feld label="Datum *">
                <input data-ev-id="ev_84466b71ff" type="date" className={inputClass} value={datum} onChange={(e) => setDatum(e.target.value)} />
              </Feld>
              <Feld label="Beginn (Uhrzeit)" hint="Freiwillig.">
                <input data-ev-id="ev_a2366fcbbc" type="time" className={inputClass} value={uhrzeit} onChange={(e) => setUhrzeit(e.target.value)} />
              </Feld>
              <Feld label="Ort *">
                <input data-ev-id="ev_6a40721a35" className={inputClass} list="event-orte" value={ort} onChange={(e) => setOrt(e.target.value)} placeholder="Feuerwehrhaus" />
                <datalist data-ev-id="ev_d94532e496" id="event-orte">
                  {orte.map((o) => <option data-ev-id="ev_697c3aaf34" key={o} value={o} />)}
                </datalist>
              </Feld>
            </div>
            <p data-ev-id="ev_3db9a5b649" className="text-sm text-muted-foreground">Verantwortlich: du</p>

            <button data-ev-id="ev_51b709c150"
              type="button"
              onClick={() => setMehr((m) => !m)}
              className="flex min-h-11 items-center gap-2 self-start text-sm font-medium text-primary"
            >
              {mehr ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />} Mehr
            </button>

            {mehr ? (
              <div data-ev-id="ev_b069f12321" className="flex flex-col gap-3">
                <Feld label="Art">
                  <input data-ev-id="ev_cfdd08d890" className={inputClass} value={art} onChange={(e) => setArt(e.target.value)} placeholder="z. B. Fest, Sitzung" />
                </Feld>
                <Feld label="Beschreibung">
                  <textarea data-ev-id="ev_4ab854aad1" className={`${inputClass} min-h-20 py-2`} value={beschreibung} onChange={(e) => setBeschreibung(e.target.value)} />
                </Feld>
                <div data-ev-id="ev_106e8f0893" className="grid gap-3 sm:grid-cols-2">
                  <Feld label="Uhrzeit Ende" hint="Ohne Angabe endet die Veranstaltung um 23:59.">
                    <input data-ev-id="ev_3006a98405" type="time" className={inputClass} value={uhrzeitEnde} onChange={(e) => setUhrzeitEnde(e.target.value)} />
                  </Feld>
                  <Feld label="Besucherzahl (erwartet)">
                    <input data-ev-id="ev_c8d949acc8" type="number" min={0} className={inputClass} value={besucher} onChange={(e) => setBesucher(e.target.value)} />
                  </Feld>
                </div>
                <Feld label="Vertreter">
                  <button data-ev-id="ev_nv_dep" type="button" onClick={() => setPersonOffen(true)}
                    className={`${inputClass} flex items-center justify-between gap-2 text-left`}>
                    <span data-ev-id="ev_nv_dep_t" className="min-w-0 truncate">
                      {vertreter ? profileName(vertreter) : '– keiner –'}
                    </span>
                  </button>
                </Feld>
              </div>
            ) : null}
          </>
        ) : (
          <>
            <div data-ev-id="ev_25a4c1083a" className="flex flex-col gap-2">
              {[{ id: 'leer', name: 'Leer beginnen' }, ...templates.map((t) => ({ id: t.id, name: t.name }))].map((opt) => (
                <button data-ev-id="ev_a892ffb66f"
                  key={opt.id}
                  type="button"
                  onClick={() => waehleVorlage(opt.id)}
                  className={`min-h-11 rounded-lg border px-3 text-left text-sm font-medium transition ${
                    vorlage === opt.id ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-card'
                  }`}
                >
                  {opt.name}
                </button>
              ))}
            </div>

            {vorlage === 'leer' ? (
              <Card className="p-3">
                <p data-ev-id="ev_8ff2cc451c" className="mb-2 text-sm font-medium">Passende Bereiche antippen</p>
                <div data-ev-id="ev_d3e93045a0" className="flex flex-wrap gap-2">
                  {LEER_VORSCHLAEGE.map((b) => (
                    <button data-ev-id="ev_ff28736c03"
                      key={b}
                      type="button"
                      onClick={() => toggle(leerBereiche, setLeerBereiche, b)}
                      className={`min-h-11 rounded-full border px-4 text-sm ${
                        leerBereiche.includes(b) ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </Card>
            ) : (
              <div data-ev-id="ev_1493ecb27d" className="flex flex-col gap-3">
                {templateBereiche.map((a) => {
                  const aufgaben = tTasks.filter((t) => t.area_id === a.id);
                  return (
                    <Card key={a.id} className="p-3">
                      <label data-ev-id="ev_ada90befe0" className="flex min-h-11 items-center gap-2 text-sm font-medium">
                        <input data-ev-id="ev_a75a20753c"
                          type="checkbox"
                          className="h-5 w-5"
                          checked={selAreas.includes(a.id)}
                          onChange={() => toggle(selAreas, setSelAreas, a.id)}
                        />
                        {a.name}
                        <span data-ev-id="ev_6c95d355b0" className="ml-auto text-xs font-normal text-muted-foreground">
                          {aufgaben.filter((t) => selTasks.includes(t.id)).length} Aufgaben
                        </span>
                      </label>
                      <div data-ev-id="ev_b69e53eed8" className="mt-1 flex flex-col gap-1 pl-7">
                        {aufgaben.map((t) => (
                          <label data-ev-id="ev_2b5e2f9738" key={t.id} className="flex min-h-9 items-center gap-2 text-sm text-muted-foreground">
                            <input data-ev-id="ev_b599925f2d"
                              type="checkbox"
                              className="h-4 w-4"
                              checked={selTasks.includes(t.id)}
                              onChange={() => toggle(selTasks, setSelTasks, t.id)}
                            />
                            {t.title}
                          </label>
                        ))}
                      </div>
                    </Card>
                  );
                })}
                {tNeeds.filter((n) => n.template_id === vorlage).length > 0 ? (
                  <Card className="p-3">
                    <p data-ev-id="ev_922033cba4" className="mb-1 text-sm font-medium">Bedarfe</p>
                    <div data-ev-id="ev_6922ae532f" className="flex flex-col gap-1">
                      {tNeeds.filter((n) => n.template_id === vorlage).map((n) => (
                        <label data-ev-id="ev_aa403de225" key={n.id} className="flex min-h-9 items-center gap-2 text-sm text-muted-foreground">
                          <input data-ev-id="ev_59c7ba6110"
                            type="checkbox"
                            className="h-4 w-4"
                            checked={selNeeds.includes(n.id)}
                            onChange={() => toggle(selNeeds, setSelNeeds, n.id)}
                          />
                          {n.what}{n.quantity ? ` – ${n.quantity} ${n.unit ?? ''}` : ''}
                        </label>
                      ))}
                    </div>
                  </Card>
                ) : null}
              </div>
            )}

            <p data-ev-id="ev_ac145f0caa" className="text-xs text-muted-foreground text-pretty">
              Termine werden aus dem Veranstaltungstag berechnet. Liegt ein Termin in der Vergangenheit,
              wird er auf heute gesetzt und als „auf heute gesetzt“ markiert.
            </p>
          </>
        )}
      </div>
      <PersonenAuswahl
        open={personOffen}
        title="Vertreter"
        mode="single"
        profiles={profiles}
        nurIds={profiles.filter((p) => p.id !== rechte.userId).map((p) => p.id)}
        value={vertreter ? [vertreter] : []}
        allowNone
        noneLabel="– keiner –"
        onClose={() => setPersonOffen(false)}
        onConfirm={(ids) => { setPersonOffen(false); setVertreter(ids[0] ?? ''); }}
      />
    </Sheet>
  );
}
