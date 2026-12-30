import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Bestaetigung, Btn, Card, Fehler, inputClass } from '@/components/veranstaltungen/ui';
import type { ProfileLite, Rechte, TemplateRow } from '@/components/veranstaltungen/utils';
import { PersonenAuswahl } from '@/components/veranstaltungen/PersonenAuswahl';

export function Verwaltung({
  profiles, rechte, onFehler,
}: {
  profiles: ProfileLite[]; rechte: Rechte; onFehler: (m: string) => void;
}) {
  const [grants, setGrants] = useState<string[]>([]);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [fehler, setFehler] = useState<string | null>(null);
  const [neu, setNeu] = useState('');
  const [loeschen, setLoeschen] = useState<TemplateRow | null>(null);
  const [personOffen, setPersonOffen] = useState(false);
  const [modulSichtbar, setModulSichtbar] = useState<boolean | null>(null);
  const [versandAus, setVersandAus] = useState<boolean | null>(null);
  const [schalterFrage, setSchalterFrage] = useState<boolean | null>(null);

  const laden = useCallback(async () => {
    if (!supabase) return;
    const [g, t, m] = await Promise.all([
      supabase.from('event_creator_grants').select('user_id'),
      supabase.from('event_templates').select('*').order('name'),
      supabase.from('event_module_settings').select('module_visible, notifications_enabled').limit(1),
    ]);
    setGrants(((g.data ?? []) as { user_id: string }[]).map((x) => x.user_id));
    setTemplates((t.data ?? []) as TemplateRow[]);
    const ms = ((m.data ?? []) as { module_visible: boolean; notifications_enabled: boolean }[])[0];
    if (ms) { setModulSichtbar(ms.module_visible); setVersandAus(!ms.notifications_enabled); }
  }, []);

  useEffect(() => { laden(); }, [laden]);

  const lauf = async (fn: () => Promise<unknown>) => {
    try { await fn(); await laden(); }
    catch (e) {
      const m = e instanceof Error ? e.message : 'Aktion fehlgeschlagen.';
      setFehler(m); onFehler(m);
    }
  };

  const freischalten = () => {
    if (!neu || !supabase) return;
    lauf(async () => {
      const { error } = await supabase.from('event_creator_grants')
        .insert({ user_id: neu, granted_by: rechte.userId });
      if (error) throw new Error(error.message);
      setNeu('');
    });
  };

  return (
    <div data-ev-id="ev_7c7b982e7d" className="flex flex-col gap-4">
      <Fehler text={fehler} onClose={() => setFehler(null)} />

      {rechte.isAdmin ? (
        <Card className="p-3">
          <p data-ev-id="ev_vw_modul_t" className="mb-2 text-sm font-semibold">Modul-Einstellungen</p>
          <div data-ev-id="ev_vw_modul_zeile" className="flex items-center justify-between gap-3">
            <div data-ev-id="ev_vw_modul_txt" className="min-w-0">
              <p data-ev-id="ev_vw_modul_l" className="text-sm">Modul für Eingeladene geöffnet</p>
              <p data-ev-id="ev_vw_modul_sub" className="text-xs text-muted-foreground">
                {modulSichtbar == null ? 'Wird geladen …' : modulSichtbar ? 'Derzeit geöffnet' : 'Derzeit geschlossen'}
              </p>
            </div>
            <button data-ev-id="ev_vw_modul_btn" type="button" role="switch"
              aria-checked={!!modulSichtbar} aria-label="Modul für Eingeladene geöffnet"
              disabled={modulSichtbar == null}
              onClick={() => setSchalterFrage(!modulSichtbar)}
              className={`relative h-11 w-16 shrink-0 rounded-full border transition-colors disabled:opacity-50 ${
                modulSichtbar ? 'border-primary bg-primary' : 'border-border bg-muted'
              }`}>
              <span data-ev-id="ev_vw_modul_knopf"
                className={`absolute top-1/2 h-8 w-8 -translate-y-1/2 rounded-full bg-card shadow transition-all ${
                  modulSichtbar ? 'left-[calc(100%-2.25rem)]' : 'left-1'
                }`} />
            </button>
          </div>
          <div data-ev-id="ev_vw_versand" className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
            <p data-ev-id="ev_vw_versand_l" className="text-sm">Versand von Benachrichtigungen</p>
            <span data-ev-id="ev_vw_versand_s" className="text-sm text-muted-foreground">
              {versandAus == null ? '–' : versandAus ? 'aus' : 'ein'}
            </span>
          </div>
        </Card>
      ) : null}

      <Bestaetigung
        open={schalterFrage != null}
        title={schalterFrage ? 'Modul öffnen?' : 'Modul schließen?'}
        text={schalterFrage
          ? 'Eingeladene Mitglieder sehen das Modul „Veranstaltungen“ danach und können Veranstaltungen öffnen, zu denen sie eingeladen sind.'
          : 'Eingeladene Mitglieder sehen das Modul „Veranstaltungen“ danach nicht mehr. Bereits angelegte Daten bleiben erhalten.'}
        confirmLabel={schalterFrage ? 'Öffnen' : 'Schließen'}
        cancelLabel="Zurück"
        variant={schalterFrage ? 'primary' : 'danger'}
        onCancel={() => setSchalterFrage(null)}
        onConfirm={() => {
          const ziel = !!schalterFrage;
          setSchalterFrage(null);
          lauf(async () => {
            if (!supabase) return;
            const { data, error } = await supabase.from('event_module_settings')
              .update({ module_visible: ziel }).eq('id', true).select('module_visible');
            if (error) throw new Error(error.message);
            if (!data || data.length === 0) throw new Error('Nicht gespeichert – keine Berechtigung.');
            setModulSichtbar(ziel);
          });
        }}
      />

      <Card className="p-3">
        <p data-ev-id="ev_70a3e50863" className="mb-2 text-sm font-semibold">Personen für das Anlegen freischalten</p>
        <div data-ev-id="ev_3f32bb4044" className="flex flex-col gap-2">
          {grants.length === 0 ? (
            <p data-ev-id="ev_3e437185a4" className="text-sm text-muted-foreground">Niemand zusätzlich freigeschaltet.</p>
          ) : grants.map((id) => (
            <div data-ev-id="ev_349d52c1e5" key={id} className="flex items-center gap-2 text-sm">
              <span data-ev-id="ev_580330f7b0" className="flex-1">{profiles.find((p) => p.id === id)?.full_name ?? 'Unbekannte Person'}</span>
              <button data-ev-id="ev_ae074c0c9d" type="button" aria-label="Freischaltung entfernen"
                onClick={() => lauf(async () => {
                  if (!supabase) return;
                  const { error } = await supabase.from('event_creator_grants').delete().eq('user_id', id);
                  if (error) throw new Error(error.message);
                })}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <div data-ev-id="ev_00312f5a4d" className="mt-2 flex gap-2">
          <button data-ev-id="ev_vw_person" type="button" onClick={() => setPersonOffen(true)}
            className={`${inputClass} flex min-w-0 flex-1 items-center justify-between gap-2 text-left`}>
            <span data-ev-id="ev_vw_person_t" className="min-w-0 truncate">
              {neu ? (profiles.find((p) => p.id === neu)?.full_name ?? 'Unbekannte Person') : 'Person wählen …'}
            </span>
          </button>
          <Btn onClick={freischalten} disabled={!neu}>Freischalten</Btn>
        </div>
      </Card>

      <Card className="p-3">
        <p data-ev-id="ev_e402e57aa7" className="mb-2 text-sm font-semibold">Vorlagen</p>
        <div data-ev-id="ev_5de35762dc" className="flex flex-col gap-2">
          {templates.map((t) => (
            <div data-ev-id="ev_40e4c9a42c" key={t.id} className="flex items-center gap-2">
              <input data-ev-id="ev_a1092d7ef0"
                className={inputClass}
                defaultValue={t.name}
                onBlur={(e) => {
                  const name = e.target.value.trim();
                  if (!name || name === t.name) return;
                  lauf(async () => {
                    if (!supabase) return;
                    const { data, error } = await supabase.from('event_templates')
                      .update({ name }).eq('id', t.id).select('id');
                    if (error) throw new Error(error.message);
                    if (!data || data.length === 0) throw new Error('Nicht gespeichert – keine Berechtigung.');
                  });
                }}
              />
              <button data-ev-id="ev_be9bf46152" type="button" aria-label="Vorlage löschen"
                onClick={() => setLoeschen(t)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </Card>

      <Bestaetigung
        open={!!loeschen}
        title="Vorlage löschen?"
        text={loeschen ? `„${loeschen.name}“ wird gelöscht.` : ''}
        confirmLabel="Löschen"
        cancelLabel="Zurück"
        variant="danger"
        onCancel={() => setLoeschen(null)}
        onConfirm={() => {
          const t = loeschen;
          setLoeschen(null);
          if (!t) return;
          lauf(async () => {
            if (!supabase) return;
            const { data, error } = await supabase.from('event_templates')
              .delete().eq('id', t.id).select('id');
            if (error) throw new Error(error.message);
            if (!data || data.length === 0) throw new Error('Nicht gelöscht – keine Berechtigung.');
          });
        }}
      />

      <PersonenAuswahl
        open={personOffen}
        title="Person freischalten"
        mode="single"
        profiles={profiles}
        nurIds={profiles.filter((p) => !grants.includes(p.id)).map((p) => p.id)}
        value={neu ? [neu] : []}
        onClose={() => setPersonOffen(false)}
        onConfirm={(ids) => { setPersonOffen(false); setNeu(ids[0] ?? ''); }}
      />
    </div>
  );
}
