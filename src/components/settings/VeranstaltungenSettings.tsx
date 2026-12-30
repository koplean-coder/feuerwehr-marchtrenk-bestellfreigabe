import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import { Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useVeranstaltungenRechte } from '@/hooks/use-veranstaltungen';
import type { TemplateRow } from '@/components/veranstaltungen/utils';

type Reiter = 'vorlagen' | 'rechte';

export function VeranstaltungenSettings() {
  const { rechte, profiles } = useVeranstaltungenRechte();
  const [reiter, setReiter] = useState<Reiter>('vorlagen');
  const [grants, setGrants] = useState<string[]>([]);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [neu, setNeu] = useState('');
  const [fehler, setFehler] = useState<string | null>(null);
  const [loeschen, setLoeschen] = useState<TemplateRow | null>(null);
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

  useEffect(() => { void laden(); }, [laden]);

  const lauf = async (fn: () => Promise<unknown>) => {
    try { setFehler(null); await fn(); await laden(); }
    catch (e) { setFehler(e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'); }
  };

  if (!rechte.isAdminOderKdt) return <Navigate to="/" replace />;

  const freischalten = () => {
    if (!neu || !supabase) return;
    lauf(async () => {
      const { error } = await supabase.from('event_creator_grants').insert({ user_id: neu, granted_by: rechte.userId });
      if (error) throw new Error(error.message);
      setNeu('');
    });
  };

  const reiterListe: { id: Reiter; label: string }[] = [
    { id: 'vorlagen', label: 'Vorlagen' },
    { id: 'rechte', label: 'Rechte' },
  ];

  return (
    <div data-ev-id="ev_vs_wrap" className="flex flex-col gap-4">
      <div data-ev-id="ev_vs_kopf">
        <h2 data-ev-id="ev_vs_titel" className="text-lg font-semibold">Veranstaltungen</h2>
        <p data-ev-id="ev_vs_sub" className="text-sm text-muted-foreground">
          Vorlagen, Freischaltungen und Sichtbarkeit des Moduls „Veranstaltungen“.
        </p>
      </div>

      <div data-ev-id="ev_vs_reiter" className="flex gap-1 border-b border-border">
        {reiterListe.map((r) => (
          <button data-ev-id={`ev_vs_reiter_${r.id}`} key={r.id} type="button" onClick={() => setReiter(r.id)}
            className={`px-4 py-2 text-sm -mb-px border-b-2 transition-colors ${
              reiter === r.id ? 'border-primary text-primary font-medium' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}>
            {r.label}
          </button>
        ))}
      </div>

      {fehler ? (
        <div data-ev-id="ev_vs_fehler" className="flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <span data-ev-id="ev_vs_fehler_t">{fehler}</span>
          <button data-ev-id="ev_vs_fehler_x" type="button" onClick={() => setFehler(null)} className="text-xs underline">Schließen</button>
        </div>
      ) : null}

      {reiter === 'vorlagen' ? (
        <div data-ev-id="ev_vs_vorlagen" className="flex flex-col gap-3">
          {templates.length === 0 ? (
            <p data-ev-id="ev_vs_vorlagen_leer" className="text-sm text-muted-foreground">Noch keine Vorlagen.</p>
          ) : templates.map((t) => (
            <div data-ev-id="ev_vs_vorlage" key={t.id} className="flex items-center gap-2 rounded-lg border border-border bg-card p-2">
              <input data-ev-id="ev_vs_vorlage_name"
                className="flex-1 px-3 py-2 border border-input rounded-lg bg-background text-sm"
                defaultValue={t.name}
                onBlur={(e) => {
                  const name = e.target.value.trim();
                  if (!name || name === t.name) return;
                  lauf(async () => {
                    if (!supabase) return;
                    const { data, error } = await supabase.from('event_templates').update({ name }).eq('id', t.id).select('id');
                    if (error) throw new Error(error.message);
                    if (!data || data.length === 0) throw new Error('Nicht gespeichert – keine Berechtigung.');
                  });
                }}
              />
              <button data-ev-id="ev_vs_vorlage_del" type="button" aria-label="Vorlage löschen" onClick={() => setLoeschen(t)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {loeschen ? (
            <div data-ev-id="ev_vs_loeschen" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <span data-ev-id="ev_vs_loeschen_t">„{loeschen.name}“ wirklich löschen?</span>
              <div data-ev-id="ev_vs_loeschen_b" className="flex gap-2">
                <button data-ev-id="ev_vs_loeschen_nein" type="button" onClick={() => setLoeschen(null)}
                  className="px-3 py-1.5 rounded-lg border border-input bg-card text-foreground">Zurück</button>
                <button data-ev-id="ev_vs_loeschen_ja" type="button"
                  onClick={() => {
                    const t = loeschen;
                    setLoeschen(null);
                    if (!t) return;
                    lauf(async () => {
                      if (!supabase) return;
                      const { data, error } = await supabase.from('event_templates').delete().eq('id', t.id).select('id');
                      if (error) throw new Error(error.message);
                      if (!data || data.length === 0) throw new Error('Nicht gelöscht – keine Berechtigung.');
                    });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-600 text-white">Löschen</button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {reiter === 'rechte' ? (
        <div data-ev-id="ev_vs_rechte" className="flex flex-col gap-4">
          <div data-ev-id="ev_vs_freischalten" className="rounded-lg border border-border bg-card p-3">
            <p data-ev-id="ev_vs_freischalten_t" className="mb-2 text-sm font-semibold">Personen für das Anlegen freischalten</p>
            <div data-ev-id="ev_vs_grants" className="flex flex-col gap-1">
              {grants.length === 0 ? (
                <p data-ev-id="ev_vs_grants_leer" className="text-sm text-muted-foreground">Niemand zusätzlich freigeschaltet.</p>
              ) : grants.map((id) => (
                <div data-ev-id="ev_vs_grant" key={id} className="flex items-center gap-2 text-sm">
                  <span data-ev-id="ev_vs_grant_name" className="flex-1">{profiles.find((p) => p.id === id)?.full_name ?? 'Unbekannte Person'}</span>
                  <button data-ev-id="ev_vs_grant_del" type="button" aria-label="Freischaltung entfernen"
                    onClick={() => lauf(async () => {
                      if (!supabase) return;
                      const { error } = await supabase.from('event_creator_grants').delete().eq('user_id', id);
                      if (error) throw new Error(error.message);
                    })}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <div data-ev-id="ev_vs_grant_add" className="mt-2 flex gap-2">
              <select data-ev-id="ev_vs_grant_sel" className="flex-1 px-3 py-2 border border-input rounded-lg bg-background text-sm"
                value={neu} onChange={(e) => setNeu(e.target.value)}>
                <option data-ev-id="ev_vs_grant_sel0" value="">Person wählen …</option>
                {profiles.filter((p) => !grants.includes(p.id)).map((p) => (
                  <option data-ev-id="ev_vs_grant_opt" key={p.id} value={p.id}>{p.full_name}</option>
                ))}
              </select>
              <button data-ev-id="ev_vs_grant_btn" type="button" onClick={freischalten} disabled={!neu}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm disabled:opacity-50">
                <Plus className="w-4 h-4" /> Freischalten
              </button>
            </div>
          </div>

          {rechte.isAdmin ? (
            <div data-ev-id="ev_vs_modul" className="rounded-lg border border-border bg-card p-3">
              <div data-ev-id="ev_vs_modul_zeile" className="flex items-center justify-between gap-3">
                <div data-ev-id="ev_vs_modul_txt" className="min-w-0">
                  <p data-ev-id="ev_vs_modul_l" className="text-sm font-medium">Modul für Eingeladene geöffnet</p>
                  <p data-ev-id="ev_vs_modul_sub" className="text-xs text-muted-foreground">
                    {modulSichtbar == null ? 'Wird geladen …' : modulSichtbar ? 'Derzeit geöffnet' : 'Derzeit geschlossen'}
                  </p>
                </div>
                <button data-ev-id="ev_vs_modul_btn" type="button" role="switch"
                  aria-checked={!!modulSichtbar} aria-label="Modul für Eingeladene geöffnet"
                  disabled={modulSichtbar == null}
                  onClick={() => setSchalterFrage(!modulSichtbar)}
                  className={`relative h-11 w-16 shrink-0 rounded-full border transition-colors disabled:opacity-50 ${
                    modulSichtbar ? 'border-primary bg-primary' : 'border-border bg-muted'
                  }`}>
                  <span data-ev-id="ev_vs_modul_knopf"
                    className={`absolute top-1/2 h-8 w-8 -translate-y-1/2 rounded-full bg-card shadow transition-all ${
                      modulSichtbar ? 'left-[calc(100%-2.25rem)]' : 'left-1'
                    }`} />
                </button>
              </div>
              {schalterFrage != null ? (
                <div data-ev-id="ev_vs_modul_frage" className="mt-3 flex flex-col gap-2 rounded-lg border border-border bg-muted/50 p-3 text-sm">
                  <p data-ev-id="ev_vs_modul_frage_t" className="text-pretty">
                    {schalterFrage
                      ? 'Eingeladene Mitglieder sehen das Modul „Veranstaltungen“ danach und können Veranstaltungen öffnen, zu denen sie eingeladen sind.'
                      : 'Eingeladene Mitglieder sehen das Modul „Veranstaltungen“ danach nicht mehr. Bereits angelegte Daten bleiben erhalten.'}
                  </p>
                  <div data-ev-id="ev_vs_modul_frage_b" className="flex justify-end gap-2">
                    <button data-ev-id="ev_vs_modul_nein" type="button" onClick={() => setSchalterFrage(null)}
                      className="px-3 py-1.5 rounded-lg border border-input bg-card">Zurück</button>
                    <button data-ev-id="ev_vs_modul_ja" type="button"
                      onClick={() => {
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
                      className={`px-3 py-1.5 rounded-lg text-white ${schalterFrage ? 'bg-primary' : 'bg-red-600'}`}>
                      {schalterFrage ? 'Öffnen' : 'Schließen'}
                    </button>
                  </div>
                </div>
              ) : null}
              <div data-ev-id="ev_vs_versand" className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
                <p data-ev-id="ev_vs_versand_l" className="text-sm">Versand von Benachrichtigungen</p>
                <span data-ev-id="ev_vs_versand_s" className="text-sm text-muted-foreground">
                  {versandAus == null ? '–' : versandAus ? 'aus' : 'ein'}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
