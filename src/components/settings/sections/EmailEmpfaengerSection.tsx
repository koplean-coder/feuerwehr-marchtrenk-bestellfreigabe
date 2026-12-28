import { useState } from 'react';
import { Mail, Check, Loader2, Bell, PenLine, Wallet, Sparkles, type LucideIcon } from 'lucide-react';
import { SectionHeader } from '../SettingsContent';
import { initials } from '../functionRights';

interface MemberLite {
  id: string;
  full_name: string;
  email: string;
  functions?: string[] | null;
  is_active?: boolean;
}

interface EmailEmpfaengerSectionProps {
  notificationEmail: string;
  schriftfuehrerEmail: string;
  kassierEmail: string;
  profiles: MemberLite[];
  updateNotificationEmail: (email: string) => Promise<unknown>;
  updateSchriftfuehrerEmail: (email: string) => Promise<unknown>;
  updateKassierEmail: (email: string) => Promise<unknown>;
}

type Key = 'notification' | 'schriftfuehrer' | 'kassier';

const FIELDS: {key: Key;label: string;description: string;icon: LucideIcon;functions: string[];}[] = [
{ key: 'kassier', label: 'Kassier', description: 'Erhält Auszahlungen, Abrechnungen und Rechnungen.', icon: Wallet, functions: ['kassier', 'kassier_stv'] },
{ key: 'schriftfuehrer', label: 'Schriftführer', description: 'Erhält Protokolle und Sitzungsunterlagen.', icon: PenLine, functions: ['schriftfuehrer', 'schriftfuehrer_stv'] },
{ key: 'notification', label: 'Allgemeine Benachrichtigungen', description: 'Systemmeldungen ohne eigene Zuständigkeit.', icon: Bell, functions: ['kommandant'] }];

export function EmailEmpfaengerSection({
  notificationEmail,
  schriftfuehrerEmail,
  kassierEmail,
  profiles,
  updateNotificationEmail,
  updateSchriftfuehrerEmail,
  updateKassierEmail
}: EmailEmpfaengerSectionProps) {
  const stored: Record<Key, string> = { notification: notificationEmail, schriftfuehrer: schriftfuehrerEmail, kassier: kassierEmail };
  const [draft, setDraft] = useState<Record<Key, string>>(stored);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const changed = (Object.keys(stored) as Key[]).filter((k) => (draft[k] || '') !== (stored[k] || ''));

  const save = async () => {
    setSaving(true);
    const fns: Record<Key, (v: string) => Promise<unknown>> = {
      notification: updateNotificationEmail,
      schriftfuehrer: updateSchriftfuehrerEmail,
      kassier: updateKassierEmail
    };
    for (const k of changed) await fns[k](draft[k].trim());
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div data-ev-id="ev_b68ba4d0d0" className="flex flex-col gap-4 pb-20">
      <SectionHeader icon={Mail} title="E-Mail-Empfänger" description="Wer welche Benachrichtigungen erhält. Vorschläge kommen automatisch aus den Funktionen." />

      <div data-ev-id="ev_50c3834ae4" className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
        {FIELDS.map((f) => {
          const holders = profiles.filter((p) => p.is_active !== false && p.email && (p.functions || []).some((fn) => f.functions.includes(fn.toLowerCase())));
          const Icon = f.icon;
          const isChanged = changed.includes(f.key);
          const match = holders.find((h) => h.email.toLowerCase() === (draft[f.key] || '').trim().toLowerCase());
          return (
            <div data-ev-id="ev_f50730e4b5" key={f.key} className={`bg-card border rounded-xl p-4 flex flex-col gap-3 ${isChanged ? 'border-amber-400' : 'border-border'}`}>
              <div data-ev-id="ev_320a14ab02" className="flex items-start gap-3">
                <span data-ev-id="ev_9f4dbb5c32" className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0"><Icon className="w-5 h-5" /></span>
                <div data-ev-id="ev_d04344e4b9" className="min-w-0">
                  <p data-ev-id="ev_8c2771d614" className="font-semibold">{f.label}</p>
                  <p data-ev-id="ev_35f99cd6c2" className="text-xs text-muted-foreground">{f.description}</p>
                </div>
              </div>

              <input data-ev-id="ev_65eb722d93"
                type="email"
                value={draft[f.key] || ''}
                onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
                placeholder="email@beispiel.at"
                className="px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />

              {match &&
              <p data-ev-id="ev_225b280829" className="text-xs text-green-700 flex items-center gap-1.5"><Check className="w-3.5 h-3.5" /> gehört zu {match.full_name}</p>
              }

              {holders.filter((h) => h.id !== match?.id).length > 0 &&
              <div data-ev-id="ev_c82f41c94a" className="flex flex-col gap-1.5">
                  <p data-ev-id="ev_310d651e59" className="text-xs text-muted-foreground flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Laut Funktion zuständig:</p>
                  {holders.filter((h) => h.id !== match?.id).map((h) =>
                <button data-ev-id="ev_3e8ecedfc0"
                  key={h.id}
                  onClick={() => setDraft((d) => ({ ...d, [f.key]: h.email }))}
                  className="flex items-center gap-2 text-left text-sm px-2 py-1.5 rounded-lg border border-dashed border-border hover:border-primary hover:bg-primary/5">
                      <span data-ev-id="ev_f26fb82483" className="w-6 h-6 rounded-full bg-muted text-[10px] font-semibold flex items-center justify-center">{initials(h.full_name)}</span>
                      <span data-ev-id="ev_da560aa24f" className="flex-1 min-w-0 truncate">{h.full_name} <span data-ev-id="ev_2727c78013" className="text-muted-foreground">· {h.email}</span></span>
                      <span data-ev-id="ev_f74ef47798" className="text-xs text-primary font-medium">Übernehmen</span>
                    </button>
                )}
                </div>
              }
            </div>);
        })}
      </div>

      {(changed.length > 0 || saved) &&
      <div data-ev-id="ev_4af5338abc" className="sticky bottom-4 z-30 self-center flex items-center gap-3 bg-foreground text-background rounded-xl shadow-lg px-4 py-2.5">
          {saved && changed.length === 0 ?
        <span data-ev-id="ev_210196e5fc" className="text-sm flex items-center gap-1.5"><Check className="w-4 h-4" /> Gespeichert</span> :
        <>
              <span data-ev-id="ev_a7c745323b" className="text-sm">{changed.length} {changed.length === 1 ? 'Änderung' : 'Änderungen'} noch nicht gespeichert</span>
              <button data-ev-id="ev_49d446ede3" onClick={() => setDraft(stored)} className="text-sm px-3 py-1.5 rounded-lg hover:bg-background/10">Verwerfen</button>
              <button data-ev-id="ev_d6999e5134" onClick={save} disabled={saving} className="text-sm px-3 py-1.5 rounded-lg bg-primary text-primary-foreground flex items-center gap-1.5 disabled:opacity-50">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Speichern
              </button>
            </>
        }
        </div>
      }
    </div>);
}
