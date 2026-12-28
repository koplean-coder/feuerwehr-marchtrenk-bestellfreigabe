import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Info, Plus, Trash2, Upload } from 'lucide-react';
import type { PlanVehicleRow, useTrainingPlanVehicles } from '@/hooks/useTrainingPlanVehicles';
import { resolveVehicleImage } from '@/utils/trainingPlanPrint';

type VehicleApi = ReturnType<typeof useTrainingPlanVehicles>;

interface ImageCheck {
  width: number;
  height: number;
  transparent: boolean;
}

/** Prüft Größe und Transparenz eines Bildes vor dem Hochladen */
async function checkImage(file: File): Promise<ImageCheck> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const el = new Image();
      el.onload = () => res(el);
      el.onerror = () => rej(new Error('Bild konnte nicht gelesen werden'));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(img.naturalWidth, 64);
    canvas.height = Math.min(img.naturalHeight, 64);
    const ctx = canvas.getContext('2d');
    let transparent = false;
    if (ctx) {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 3; i < d.length; i += 4) {
        if (d[i] < 250) {
          transparent = true;
          break;
        }
      }
    }
    return { width: img.naturalWidth, height: img.naturalHeight, transparent };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function VehicleRow({ v, api, first, last }: { v: PlanVehicleRow; api: VehicleApi; first: boolean; last: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const src = resolveVehicleImage(v);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const info = await checkImage(file);
      const warn: string[] = [];
      if (!info.transparent) warn.push('Das Bild hat keinen transparenten Hintergrund.');
      if (info.width < 1200) warn.push(`Das Bild ist nur ${info.width} px breit (empfohlen: mindestens 1200 px).`);
      if (warn.length && !window.confirm(`${warn.join('\n')}\n\nTrotzdem hochladen?`)) return;
      await api.uploadImage(v.id, file);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Upload fehlgeschlagen');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div data-ev-id="ev_b1664056d8" className={`flex flex-wrap items-center gap-3 p-3 rounded-lg border ${v.active ? 'border-border bg-muted/40' : 'border-dashed border-border bg-muted/10 opacity-70'}`}>
      <div data-ev-id="ev_a97aa8779e" className="w-40 h-20 rounded-md bg-white border border-border flex items-center justify-center overflow-hidden shrink-0">
        {src ? <img data-ev-id="ev_a28c9b351f" src={src} alt={v.name} className="max-w-full max-h-full object-contain" /> : <span data-ev-id="ev_165597bf04" className="text-xs text-muted-foreground">Kein Bild</span>}
      </div>
      <input data-ev-id="ev_e9da2c6337"
        defaultValue={v.name}
        onBlur={(e) => e.target.value.trim() && e.target.value !== v.name && void api.updateVehicle(v.id, { name: e.target.value.trim() })}
        className="px-2 py-1 border border-border rounded bg-background text-sm w-40"
        aria-label="Fahrzeugname"
      />
      <button data-ev-id="ev_72b0fad889"
        type="button"
        onClick={() => void api.updateVehicle(v.id, { active: !v.active })}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border ${v.active ? 'border-green-600 text-green-700 bg-green-50' : 'border-border text-muted-foreground'}`}
      >
        {v.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
        {v.active ? 'Wird angezeigt' : 'Nicht anzeigen'}
      </button>
      <input data-ev-id="ev_d8aad90292" ref={fileRef} type="file" accept="image/png,image/webp,image/jpeg" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
      <button data-ev-id="ev_7142fd064a"
        type="button"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border border-border rounded-lg hover:bg-muted disabled:opacity-50"
      >
        <Upload className="w-4 h-4" /> {busy ? 'Lädt …' : src ? 'Bild ersetzen' : 'Bild hochladen'}
      </button>
      <div data-ev-id="ev_7a2ad02349" className="ml-auto flex items-center gap-1">
        <button data-ev-id="ev_c8edf5f67b" type="button" disabled={first} onClick={() => void api.moveVehicle(v.id, -1)} className="p-1.5 rounded hover:bg-muted disabled:opacity-30" aria-label="Nach oben">
          <ArrowUp className="w-4 h-4" />
        </button>
        <button data-ev-id="ev_1af973909b" type="button" disabled={last} onClick={() => void api.moveVehicle(v.id, 1)} className="p-1.5 rounded hover:bg-muted disabled:opacity-30" aria-label="Nach unten">
          <ArrowDown className="w-4 h-4" />
        </button>
        <button data-ev-id="ev_58569ee007"
          type="button"
          onClick={() => window.confirm(`Fahrzeug „${v.name}“ löschen?`) && void api.deleteVehicle(v.id)}
          className="p-1.5 rounded text-red-600 hover:bg-red-50"
          aria-label="Fahrzeug löschen"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function TrainingPlanVehicleManager({ api }: { api: VehicleApi }) {
  const [newName, setNewName] = useState('');

  return (
    <div data-ev-id="ev_aed4aea88a" className="bg-card border border-border rounded-xl p-6 flex flex-col gap-4">
      <div data-ev-id="ev_48031c9857">
        <h3 data-ev-id="ev_d6b985a9ef" className="text-lg font-semibold">Fahrzeugbilder im Übungsplan</h3>
        <p data-ev-id="ev_560c924a83" className="text-sm text-muted-foreground">Diese Fahrzeuge erscheinen in freien Zeilen des Übungsplans. Ausgeblendete Fahrzeuge bleiben gespeichert.</p>
      </div>

      <div data-ev-id="ev_f0d3d23b9e" className="flex gap-3 p-3 rounded-lg border border-blue-200 bg-blue-50 text-sm text-blue-900">
        <Info className="w-5 h-5 shrink-0 mt-0.5" />
        <div data-ev-id="ev_0bc1ecb7aa" className="flex flex-col gap-1">
          <strong data-ev-id="ev_f45be95433">Hinweis vor dem Hochladen</strong>
          <span data-ev-id="ev_4306bb6548">PNG mit transparentem Hintergrund, Fahrzeug freigestellt, mindestens 1200 px breit, keine Schatten oder Hintergründe. Die Vorschau zeigt das Bild auf hellem Hintergrund.</span>
        </div>
      </div>

      <div data-ev-id="ev_cd2ab82510" className="flex flex-col gap-2 p-3 rounded-lg border border-border bg-muted/30">
        <label data-ev-id="ev_5fdbd68bfa" className="flex items-center gap-2 text-sm cursor-pointer">
          <input data-ev-id="ev_2cf9e513f5" type="checkbox" checked={api.randomImages} onChange={(e) => void api.setRandomImages(e.target.checked)} className="w-4 h-4 accent-[#C8102E]" />
          <span data-ev-id="ev_16e99b94de"><strong data-ev-id="ev_91f86b39b6">Zufällige Auswahl</strong> – Bilder werden je Zeitraum zufällig aus den sichtbaren Fahrzeugen gewählt (bleibt beim erneuten Öffnen und im PDF gleich).</span>
        </label>
        <label data-ev-id="ev_a1d47af889" className="flex items-center gap-2 text-sm cursor-pointer">
          <input data-ev-id="ev_2bb079e847" type="checkbox" checked={api.noDuplicates} onChange={(e) => void api.setNoDuplicates(e.target.checked)} className="w-4 h-4 accent-[#C8102E]" />
          <span data-ev-id="ev_94f61332a6"><strong data-ev-id="ev_c5438ef412">Kein Fahrzeug doppelt</strong> auf derselben Seite.</span>
        </label>
        <label data-ev-id="ev_d8df502195" className="flex items-center gap-2 text-sm cursor-pointer">
          <input data-ev-id="ev_9b89c7301a" type="checkbox" checked={api.showQr} onChange={(e) => void api.setShowQr(e.target.checked)} className="w-4 h-4 accent-[#C8102E]" />
          <span data-ev-id="ev_a590e4cf95"><strong data-ev-id="ev_3d0afc32f9">QR-Codes anzeigen</strong> – je Monat ein QR-Code (ganz unten in der Monatsspalte) zum Scannen der Termine in den Kalender.</span>
        </label>
      </div>

      <label data-ev-id="ev_271e249d4e" className="flex items-center gap-2 text-sm">
        Bilder pro Monat:
        <select data-ev-id="ev_fe225e0e26"
          value={api.maxImagesPerMonth}
          onChange={(e) => void api.setMaxImagesPerMonth(Number(e.target.value))}
          className="px-2 py-1 border border-border rounded bg-background"
        >
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <option data-ev-id="ev_caf069fa57" key={n} value={n}>{n === 0 ? 'keine' : n}</option>
          ))}
        </select>
        <span data-ev-id="ev_08f1ba4606" className="text-muted-foreground">(nur in wirklich freien Zeilen)</span>
      </label>

      <div data-ev-id="ev_14dc2d4190" className="flex flex-col gap-2">
        {api.vehicles.map((v, i) => (
          <VehicleRow key={v.id} v={v} api={api} first={i === 0} last={i === api.vehicles.length - 1} />
        ))}
        {api.vehicles.length === 0 && !api.loading && <p data-ev-id="ev_43167a8471" className="text-sm text-muted-foreground">Noch keine Fahrzeuge angelegt.</p>}
      </div>

      <form data-ev-id="ev_38bf46e1eb"
        className="flex flex-wrap items-center gap-2 pt-3 border-t border-dashed border-border"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!newName.trim()) return;
          if (await api.addVehicle(newName)) setNewName('');
        }}
      >
        <input data-ev-id="ev_e68a42b563"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Neues Fahrzeug, z. B. KRF"
          maxLength={60}
          className="px-2 py-1 border border-border rounded bg-background text-sm w-56"
        />
        <button data-ev-id="ev_391134605b" type="submit" className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-[#C8102E] text-white rounded-lg hover:opacity-90">
          <Plus className="w-4 h-4" /> Fahrzeug anlegen
        </button>
        <span data-ev-id="ev_2dc434f2d9" className="inline-flex items-center gap-1 text-xs text-muted-foreground"><ImagePlus className="w-4 h-4" /> Bild danach in der Liste hochladen</span>
      </form>

      {api.error && <p data-ev-id="ev_8392d206f8" className="text-sm text-red-600">{api.error}</p>}
    </div>
  );
}
