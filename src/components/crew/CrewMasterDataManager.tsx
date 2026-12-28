import { useState } from 'react';
import { ChevronDown, ChevronUp, Package, Plus, Trash2, Truck, X } from 'lucide-react';
import { toBlock, type CrewRocoRow, type CrewVehicleRow, type useCrewMasterData } from '@/hooks/useCrewMasterData';

type Master = ReturnType<typeof useCrewMasterData>;

/** Verwaltung der Fahrzeuge und Rollcontainer – nur für Admin / Kdt / Kdt-Stv eingeblendet */
export function CrewMasterDataManager({ master, onClose }: { master: Master; onClose: () => void }) {
  const [newVehicle, setNewVehicle] = useState('');
  const [newRoco, setNewRoco] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [newPos, setNewPos] = useState('');

  const updateVehicle = (v: CrewVehicleRow, patch: Partial<CrewVehicleRow>) => master.saveVehicle({ ...v, ...patch });

  return (
    <div data-ev-id="ev_e76737312f" className="bg-card border border-border rounded-xl p-4 flex flex-col gap-6">
      <div data-ev-id="ev_2578643abe" className="flex items-center justify-between">
        <div data-ev-id="ev_eb764a5d9a">
          <h2 data-ev-id="ev_c1664e6f11" className="font-semibold">Fahrzeuge & Rollcontainer verwalten</h2>
          <p data-ev-id="ev_cf73470738" className="text-sm text-muted-foreground">Änderungen gelten sofort für alle neuen Besatzungslisten. Namen werden in Blockbuchstaben gespeichert.</p>
        </div>
        <button data-ev-id="ev_e3c119afa4" onClick={onClose} className="p-2 hover:bg-muted rounded-lg" aria-label="Schließen">
          <X className="w-4 h-4" />
        </button>
      </div>
      {master.error && <p data-ev-id="ev_52cd86b491" className="text-sm text-red-600">{master.error}</p>}

      <div data-ev-id="ev_1a865190ea" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section data-ev-id="ev_307b143a16" className="flex flex-col gap-2">
          <h3 data-ev-id="ev_eb222ced4e" className="text-sm font-semibold flex items-center gap-2"><Truck className="w-4 h-4" /> Fahrzeuge</h3>
          {master.vehicles.map((v, i) => (
            <div data-ev-id="ev_ab4f98f1d3" key={v.id} className={`border rounded-lg ${v.active ? 'border-border' : 'border-dashed border-border opacity-60'}`}>
              <div data-ev-id="ev_c6cfb7e924" className="flex flex-wrap items-center gap-2 p-2">
                <input data-ev-id="ev_5aa607a2e3"
                  defaultValue={v.name}
                  onChange={(e) => (e.target.value = toBlock(e.target.value))}
                  onBlur={(e) => { if (e.target.value.trim() && toBlock(e.target.value.trim()) !== v.name) void updateVehicle(v, { name: e.target.value }); }}
                  className="w-28 px-2 py-1 text-sm font-semibold border border-border rounded bg-background"
                />
                <label data-ev-id="ev_963e3f2363" className="flex items-center gap-1 text-xs text-muted-foreground" title="Standard-Stellplätze für Rollcontainer">
                  <Package className="w-3.5 h-3.5" />
                  RoCo
                  <input data-ev-id="ev_9598b73884"
                    type="number"
                    min={0}
                    max={10}
                    value={v.roco_slots}
                    onChange={(e) => {
                      const n = Math.max(0, Math.min(10, Number(e.target.value) || 0));
                      void updateVehicle(v, { roco_slots: n, roco_max: Math.max(n, v.roco_max) });
                    }}
                    className="w-11 px-1 py-0.5 border border-border rounded bg-background"
                  />
                </label>
                <label data-ev-id="ev_d8ed8eaf82" className="flex items-center gap-1 text-xs text-muted-foreground" title="Maximal transportierbare Rollcontainer">
                  max.
                  <input data-ev-id="ev_77d9a1b00d"
                    type="number"
                    min={0}
                    max={10}
                    value={v.roco_max}
                    onChange={(e) => {
                      const n = Math.max(0, Math.min(10, Number(e.target.value) || 0));
                      void updateVehicle(v, { roco_max: n, roco_slots: Math.min(v.roco_slots, n) });
                    }}
                    className="w-11 px-1 py-0.5 border border-border rounded bg-background"
                  />
                </label>
                <label data-ev-id="ev_c436a1d484" className="flex items-center gap-1 text-xs text-muted-foreground">
                  <input data-ev-id="ev_31d305bc75" type="checkbox" checked={v.active} onChange={(e) => void updateVehicle(v, { active: e.target.checked })} className="accent-primary" />
                  aktiv
                </label>
                <span data-ev-id="ev_bd1ee61f1f" className="flex-1" />
                <button data-ev-id="ev_d6496f49e2" onClick={() => setOpenId(openId === v.id ? null : v.id)} className="text-xs px-2 py-1 rounded border border-border hover:bg-muted">
                  {v.positions.length} Pos.
                </button>
                <button data-ev-id="ev_7cf7543611" onClick={() => void master.moveVehicle(v.id, -1)} disabled={i === 0} className="p-1 rounded hover:bg-muted disabled:opacity-30" aria-label="Nach oben"><ChevronUp className="w-4 h-4" /></button>
                <button data-ev-id="ev_4d725d98d3" onClick={() => void master.moveVehicle(v.id, 1)} disabled={i === master.vehicles.length - 1} className="p-1 rounded hover:bg-muted disabled:opacity-30" aria-label="Nach unten"><ChevronDown className="w-4 h-4" /></button>
                <button data-ev-id="ev_0cb0f97e32"
                  onClick={() => { if (confirm(`Fahrzeug ${v.name} löschen?`)) void master.deleteVehicle(v.id); }}
                  className="p-1 rounded hover:bg-red-100 text-red-600"
                  aria-label="Löschen"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              {openId === v.id && (
                <div data-ev-id="ev_2ec25fa674" className="border-t border-border p-2 bg-muted/40 flex flex-col gap-1.5">
                  {v.positions.map((p, pi) => (
                    <div data-ev-id="ev_ba6c1211f6" key={`${p}-${pi}`} className="flex items-center gap-2 text-sm">
                      <span data-ev-id="ev_0af8f365cf" className="flex-1 px-2 py-1 bg-background border border-border rounded">{p}</span>
                      <button data-ev-id="ev_9793ca5799" onClick={() => void updateVehicle(v, { positions: v.positions.filter((_, x) => x !== pi) })} className="p-1 text-red-600 hover:bg-red-100 rounded" aria-label="Position entfernen">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <div data-ev-id="ev_72b308e81a" className="flex gap-2">
                    <input data-ev-id="ev_d84e401d77"
                      value={newPos}
                      onChange={(e) => setNewPos(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newPos.trim()) {
                          void updateVehicle(v, { positions: [...v.positions, newPos.trim()] });
                          setNewPos('');
                        }
                      }}
                      placeholder="Neue Position, z.B. AS-Träger 4"
                      className="flex-1 px-2 py-1 text-sm border border-border rounded bg-background"
                    />
                    <button data-ev-id="ev_2c2b64e198"
                      onClick={() => {
                        if (!newPos.trim()) return;
                        void updateVehicle(v, { positions: [...v.positions, newPos.trim()] });
                        setNewPos('');
                      }}
                      className="px-2 py-1 bg-primary text-primary-foreground rounded"
                      aria-label="Position hinzufügen"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          <div data-ev-id="ev_5da97818c7" className="flex gap-2">
            <input data-ev-id="ev_e2b458285b"
              value={newVehicle}
              onChange={(e) => setNewVehicle(toBlock(e.target.value))}
              placeholder="Neues Fahrzeug, z.B. MTF 1"
              className="flex-1 px-3 py-2 text-sm border border-border rounded-lg bg-background"
            />
            <button data-ev-id="ev_9c53618d6b"
              onClick={async () => {
                if (newVehicle.trim() && (await master.saveVehicle({ name: newVehicle }))) setNewVehicle('');
              }}
              className="px-3 py-2 bg-primary text-primary-foreground rounded-lg text-sm flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> Fahrzeug
            </button>
          </div>
        </section>

        <section data-ev-id="ev_2fdee01a16" className="flex flex-col gap-2">
          <h3 data-ev-id="ev_fd9a1be0ad" className="text-sm font-semibold flex items-center gap-2"><Package className="w-4 h-4" /> Rollcontainer (RoCo)</h3>
          {master.rocos.map((r: CrewRocoRow) => (
            <div data-ev-id="ev_713c60cad3" key={r.id} className={`flex items-center gap-2 border rounded-lg p-2 ${r.active ? 'border-border' : 'border-dashed border-border opacity-60'}`}>
              <input data-ev-id="ev_bced95c125"
                defaultValue={r.name}
                onChange={(e) => (e.target.value = toBlock(e.target.value))}
                onBlur={(e) => { if (e.target.value.trim() && toBlock(e.target.value.trim()) !== r.name) void master.saveRoco({ ...r, name: e.target.value }); }}
                className="w-28 px-2 py-1 text-sm font-semibold border border-border rounded bg-background"
              />
              <input data-ev-id="ev_040756d364"
                defaultValue={r.beschreibung ?? ''}
                onBlur={(e) => { if (e.target.value !== (r.beschreibung ?? '')) void master.saveRoco({ ...r, beschreibung: e.target.value || null }); }}
                placeholder="Inhalt, z.B. Ölbindemittel"
                className="flex-1 min-w-0 px-2 py-1 text-sm border border-border rounded bg-background"
              />
              <label data-ev-id="ev_01c43bcc4d" className="flex items-center gap-1 text-xs text-muted-foreground">
                <input data-ev-id="ev_e1cbdd59d3" type="checkbox" checked={r.active} onChange={(e) => void master.saveRoco({ ...r, active: e.target.checked })} className="accent-primary" />
                aktiv
              </label>
              <button data-ev-id="ev_8011a8293b" onClick={() => { if (confirm(`${r.name} löschen?`)) void master.deleteRoco(r.id); }} className="p-1 rounded hover:bg-red-100 text-red-600" aria-label="Löschen">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <div data-ev-id="ev_a64a1f4168" className="flex gap-2">
            <input data-ev-id="ev_23ee867a6e"
              value={newRoco}
              onChange={(e) => setNewRoco(toBlock(e.target.value))}
              placeholder="Neuer Rollcontainer, z.B. ROCO 7"
              className="flex-1 px-3 py-2 text-sm border border-border rounded-lg bg-background"
            />
            <button data-ev-id="ev_f1e3be087c"
              onClick={async () => {
                if (newRoco.trim() && (await master.saveRoco({ name: newRoco }))) setNewRoco('');
              }}
              className="px-3 py-2 bg-primary text-primary-foreground rounded-lg text-sm flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> RoCo
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
