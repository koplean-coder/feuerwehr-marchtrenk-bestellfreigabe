import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { BeschlussBlatt } from '@/components/beschluesse/BeschlussBlatt';
import type { BeschlussRegister } from '@/hooks/useBeschlussRegister';
import type { BeschlussKategorie } from '@/hooks/useBeschlussKategorien';
import { A4_WIDTH_PX } from '@/utils/beschlussDok';

interface VorschauProps {
  titel: string;
  /** Vollständiger Beschlusstext inkl. Formel */
  text: string;
  typ?: BeschlussRegister['typ'];
  betrag?: number | null;
  gueltigBis?: string | null;
  hebtAufId?: string | null;
  alleBeschluesse?: BeschlussRegister[];
  kategorien?: BeschlussKategorie[];
  kategorieIds?: string[];
}

/** Live-Vorschau eines Kommandobeschlusses im A4-Drucklayout (Entwurf) */
export function BeschlussVorschau({
  titel,
  text,
  typ = 'sitzung',
  betrag = null,
  gueltigBis = null,
  hebtAufId = null,
  alleBeschluesse = [],
  kategorien = [],
  kategorieIds = [],
}: VorschauProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [height, setHeight] = useState(1123);

  useLayoutEffect(() => {
    const update = () => {
      const w = boxRef.current?.clientWidth || 400;
      setScale(Math.min(1, w / A4_WIDTH_PX));
      if (sheetRef.current) setHeight(sheetRef.current.offsetHeight);
    };
    update();
    const ro = new ResizeObserver(update);
    if (boxRef.current) ro.observe(boxRef.current);
    if (sheetRef.current) ro.observe(sheetRef.current);
    return () => ro.disconnect();
  }, []);

  const entwurf = useMemo<BeschlussRegister>(() => {
    const now = new Date().toISOString();
    return {
      id: 'vorschau',
      beschluss_nummer: 'KB-____-____',
      jahr: new Date().getFullYear(),
      typ,
      titel: titel.trim() || 'Titel des Kommandobeschlusses',
      beschreibung: text.trim() || null,
      betrag,
      status: 'offen',
      abstimmung_ja: 0,
      abstimmung_nein: 0,
      abstimmung_enthaltung: 0,
      meeting_id: null,
      meeting_decision_id: null,
      command_decision_id: null,
      command_decision_item_id: null,
      order_id: null,
      erstellt_von: null,
      erstellt_am: now,
      genehmigt_von: null,
      genehmigt_am: null,
      bestaetigt_in_sitzung_am: null,
      pdf_url: null,
      pdf_generated_at: null,
      created_at: now,
      updated_at: now,
      gueltig_bis: gueltigBis || null,
      aufgehoben_durch_id: null,
      hebt_auf_id: hebtAufId || null,
      aufgehoben_am: null,
      aufhebung_notiz: null,
      nur_kommando: false,
      kategorie_ids: kategorieIds,
      beziehung_typ: hebtAufId ? 'ersetzt' : null,
      original_nummer: null,
      pruef_status: 'freigegeben',
      unterzeichner_name: null,
      unterzeichner_funktion: null,
      unterschrift_url: null,
      stempel_url: null,
    };
  }, [titel, text, typ, betrag, gueltigBis, hebtAufId, kategorieIds]);

  return (
    <div data-ev-id="ev_7fd14a831c" className="flex flex-col gap-2">
      <p data-ev-id="ev_6abce8ef17" className="text-xs font-medium text-muted-foreground">Live-Vorschau · so wird der Kommandobeschluss gedruckt</p>
      <div data-ev-id="ev_eb78094766" ref={boxRef} className="overflow-hidden rounded-lg border border-border bg-neutral-200" style={{ height: height * scale }}>
        <div data-ev-id="ev_aff948baea" className="pointer-events-none origin-top-left" style={{ transform: `scale(${scale})`, width: A4_WIDTH_PX }}>
          <BeschlussBlatt
            sheetRef={sheetRef}
            beschluss={entwurf}
            alleBeschluesse={alleBeschluesse}
            kategorien={kategorien}
            showVotes={false}
            entwurf
          />
        </div>
      </div>
    </div>
  );
}

/** Umschalter für die Live-Vorschau */
export function VorschauToggle({ an, onChange }: { an: boolean; onChange: (v: boolean) => void }) {
  return (
    <button data-ev-id="ev_d54a4552d2"
      type="button"
      onClick={() => onChange(!an)}
      aria-pressed={an}
      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
        an ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted'
      }`}
    >
      {an ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      Vorschau
    </button>
  );
}
