import { useEffect, useState } from 'react';
import { ArrowLeft, FileText, Plus, X, GripVertical, ChevronUp, ChevronDown, Trash2, AlertTriangle, Settings2 } from 'lucide-react';
import { useSettings } from '@/hooks/useSettings';
import { generateCrewListPdfTwoColumn } from '@/utils/generateCrewListPdfPreview';
import { useCrewMasterData, toBlock, type CrewVehicleRow } from '@/hooks/useCrewMasterData';
import { useSimulation } from '@/contexts/SimulationContext';
import { istKdtOderAdmin } from '@/utils/beschlussRechte';
import { CrewMasterDataManager } from '@/components/crew/CrewMasterDataManager';

interface Position {
  id: string;
  label: string;
  prefillName?: string;
}

interface Vehicle {
  id: string;
  name: string;
  positions: Position[];
  selected: boolean;
  isStandby: boolean; // NEU: Bereitschaftsfahrzeug
  rocoSlots?: number; // Standard-Stellplätze aus der Verwaltung
  rocoMax?: number; // maximal transportierbare Rollcontainer
  loads?: { id: string; name: string }[]; // Rollcontainer-Beladung
}

interface CrewListSectionProps {
  onBack: () => void;
}

const mapVehicle = (v: CrewVehicleRow): Vehicle => ({
  id: v.id,
  name: v.name,
  positions: v.positions.map((label, i) => ({ id: `${v.id}-${i}`, label })),
  selected: false,
  isStandby: false,
  rocoSlots: v.roco_slots,
  rocoMax: v.roco_max,
  loads: Array.from({ length: v.roco_slots }, (_, i) => ({ id: `${v.id}-roco-${i}`, name: '' }))
});

export function CrewListSection({ onBack }: CrewListSectionProps) {
  const { pdfBackgroundUrl } = useSettings();

  // Event-Daten
  const [eventName, setEventName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [eventEndTime, setEventEndTime] = useState('');
  const [responsibleName, setResponsibleName] = useState('');
  const [responsiblePhone, setResponsiblePhone] = useState('');
  const [eventDescription, setEventDescription] = useState(''); // NEU: Beschreibung

  // Fahrzeuge
  const master = useCrewMasterData();
  const { effectiveProfile } = useSimulation();
  const canManageMaster = istKdtOderAdmin(effectiveProfile);
  const [showManager, setShowManager] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const activeRocos = master.rocos.filter((r) => r.active);

  // Stammdaten übernehmen – Auswahl, Namen und Beladung der aktuellen Liste bleiben erhalten
  useEffect(() => {
    setVehicles((prev) => {
      const fromDb = master.vehicles.filter((v) => v.active).map((row) => {
        const fresh = mapVehicle(row);
        const old = prev.find((p) => p.id === row.id);
        if (!old) return fresh;
        const positions = fresh.positions.map((p) => ({ ...p, prefillName: old.positions.find((o) => o.label === p.label)?.prefillName }));
        const oldLoads = old.loads || [];
        const freshLoads = fresh.loads || [];
        const loads = (oldLoads.length >= freshLoads.length ? oldLoads : [...oldLoads, ...freshLoads.slice(oldLoads.length)]).slice(0, Math.max(row.roco_max, row.roco_slots));
        return { ...fresh, positions, loads, selected: old.selected, isStandby: old.isStandby };
      });
      const custom = prev.filter((p) => p.id.startsWith('custom-'));
      return [...fromDb, ...custom];
    });
  }, [master.vehicles]);

  // Neues Fahrzeug
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newVehicleName, setNewVehicleName] = useState('');

  // Position bearbeiten
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  const [newPositionLabel, setNewPositionLabel] = useState('');

  // Drag & Drop
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // PDF generieren
  const [generating, setGenerating] = useState(false);

  const toggleVehicle = (id: string) => {
    setVehicles((prev) => prev.map((v) =>
    v.id === id ? { ...v, selected: !v.selected } : v
    ));
  };

  // NEU: Bereitschaftsstatus umschalten
  const toggleStandby = (id: string) => {
    setVehicles((prev) => prev.map((v) =>
    v.id === id ? { ...v, isStandby: !v.isStandby } : v
    ));
  };

  const moveVehicle = (id: string, direction: 'up' | 'down') => {
    const index = vehicles.findIndex((v) => v.id === id);
    if (index === -1) return;

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= vehicles.length) return;

    const newVehicles = [...vehicles];
    [newVehicles[index], newVehicles[newIndex]] = [newVehicles[newIndex], newVehicles[index]];
    setVehicles(newVehicles);
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return;

    const draggedIndex = vehicles.findIndex((v) => v.id === draggedId);
    const targetIndex = vehicles.findIndex((v) => v.id === targetId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    const newVehicles = [...vehicles];
    const [draggedVehicle] = newVehicles.splice(draggedIndex, 1);
    newVehicles.splice(targetIndex, 0, draggedVehicle);
    setVehicles(newVehicles);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
  };

  const addVehicle = () => {
    if (!newVehicleName.trim()) return;

    const id = `custom-${Date.now()}`;
    setVehicles((prev) => [...prev, {
      id,
      name: toBlock(newVehicleName.trim()),
      positions: [
      { id: `${id}-ma`, label: 'Maschinist (MA)' },
      { id: `${id}-fk`, label: 'Fahrzeugkommandant (FK)' }],
      selected: true,
      isStandby: false
    }]);
    setNewVehicleName('');
    setShowAddVehicle(false);
  };

  const deleteVehicle = (id: string) => {
    setVehicles((prev) => prev.filter((v) => v.id !== id));
  };

  const addPosition = (vehicleId: string) => {
    if (!newPositionLabel.trim()) return;

    setVehicles((prev) => prev.map((v) => {
      if (v.id !== vehicleId) return v;
      return {
        ...v,
        positions: [...v.positions, {
          id: `${vehicleId}-${Date.now()}`,
          label: newPositionLabel.trim()
        }]
      };
    }));
    setNewPositionLabel('');
  };

  const removePosition = (vehicleId: string, positionId: string) => {
    setVehicles((prev) => prev.map((v) => {
      if (v.id !== vehicleId) return v;
      return {
        ...v,
        positions: v.positions.filter((p) => p.id !== positionId)
      };
    }));
  };

  const updatePositionName = (vehicleId: string, positionId: string, name: string) => {
    setVehicles((prev) => prev.map((v) => {
      if (v.id !== vehicleId) return v;
      return {
        ...v,
        positions: v.positions.map((p) =>
        p.id === positionId ? { ...p, prefillName: name } : p
        )
      };
    }));
  };

  const addLoad = (vehicleId: string) => {
    setVehicles((prev) => prev.map((v) => v.id !== vehicleId ? v : {
      ...v,
      loads: [...(v.loads || []), { id: `${vehicleId}-roco-${Date.now()}`, name: '' }]
    }));
  };

  const removeLoad = (vehicleId: string, loadId: string) => {
    setVehicles((prev) => prev.map((v) => v.id !== vehicleId ? v : {
      ...v,
      loads: (v.loads || []).filter((l) => l.id !== loadId)
    }));
  };

  const updateLoad = (vehicleId: string, loadId: string, name: string) => {
    setVehicles((prev) => prev.map((v) => v.id !== vehicleId ? v : {
      ...v,
      loads: (v.loads || []).map((l) => l.id === loadId ? { ...l, name: toBlock(name) } : l)
    }));
  };

  const handleGeneratePdf = async () => {
    // Validierung: Veranstaltungsname und Datum sind Pflichtfelder
    if (!eventName.trim()) {
      alert('Bitte geben Sie den Veranstaltungsnamen ein.');
      return;
    }
    if (!eventDate.trim()) {
      alert('Bitte geben Sie das Datum ein.');
      return;
    }

    const selectedVehicles = vehicles.filter((v) => v.selected);
    if (selectedVehicles.length === 0) {
      alert('Bitte wählen Sie mindestens ein Fahrzeug aus.');
      return;
    }

    setGenerating(true);
    try {
      const vehiclesForPdf = selectedVehicles.map((v) => ({
        name: v.name,
        positions: v.positions.map((p) => ({ label: p.label, prefillName: p.prefillName })),
        isStandby: v.isStandby, // NEU: Bereitschaftsstatus übergeben
        loads: v.loads?.map((l) => l.name)
      }));

      await generateCrewListPdfTwoColumn({
        eventName: eventName,
        eventDate: eventDate,
        eventTime: eventTime,
        eventEndTime,
        responsibleName,
        responsiblePhone,
        description: eventDescription, // NEU
        vehicles: vehiclesForPdf,
        pdfBackgroundUrl
      });
    } finally {
      setGenerating(false);
    }
  };

  const selectedCount = vehicles.filter((v) => v.selected).length;
  const standbyCount = vehicles.filter((v) => v.selected && v.isStandby).length;

  return (
    <div data-ev-id="ev_b34f1d9893" className="flex flex-col gap-6">
      {/* Header */}
      <div data-ev-id="ev_eae1db6485" className="flex items-center justify-between">
        <div data-ev-id="ev_811d03afb5" className="flex items-center gap-4">
          <button data-ev-id="ev_13b14d4552"
          onClick={onBack}
          className="p-2 hover:bg-muted rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div data-ev-id="ev_25ea700664">
            <h1 data-ev-id="ev_d4bd1494e9" className="text-2xl font-bold text-foreground">Besatzungsliste</h1>
            <p data-ev-id="ev_52dda01ef8" className="text-muted-foreground">Fahrzeugbesetzung für Übungen und Einsätze</p>
          </div>
        </div>
        <button data-ev-id="ev_e865756c03"
        onClick={handleGeneratePdf}
        disabled={generating || selectedCount === 0 || !eventName.trim() || !eventDate.trim()}
        className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50">
          <FileText className="w-4 h-4" />
          {generating ? 'Wird erstellt...' : 'PDF erstellen'}
        </button>
      </div>

      {showManager && canManageMaster && <CrewMasterDataManager master={master} onClose={() => setShowManager(false)} />}

      <div data-ev-id="ev_66958321f4" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Linke Spalte: Event-Daten */}
        <div data-ev-id="ev_1a55315f41" className="lg:col-span-1 space-y-4">
          <div data-ev-id="ev_996292c45b" className="bg-card border border-border rounded-xl p-4">
            <h2 data-ev-id="ev_e4b910a180" className="font-semibold mb-4">Veranstaltung</h2>
            
            <div data-ev-id="ev_91dc06a04c" className="flex flex-col gap-3">
              <div data-ev-id="ev_8409274745">
                <label data-ev-id="ev_311d183a40" className="block text-sm text-muted-foreground mb-1">Name <span data-ev-id="ev_3fe1149e9f" className="text-red-500">*</span></label>
                <input data-ev-id="ev_ff8abbf3a2"
                type="text"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="z.B. Übung Waldbrand 2026"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                required />
              </div>
              
              <div data-ev-id="ev_0c146983df">
                <label data-ev-id="ev_370fa73f7c" className="block text-sm text-muted-foreground mb-1">Datum <span data-ev-id="ev_609f0d19d0" className="text-red-500">*</span></label>
                <input data-ev-id="ev_ffd08ff32b"
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                required />
              </div>
              
              <div data-ev-id="ev_924800fc54" className="grid grid-cols-2 gap-3">
                <div data-ev-id="ev_11306b2877">
                  <label data-ev-id="ev_945fbb2d0f" className="block text-sm text-muted-foreground mb-1">Beginn</label>
                  <input data-ev-id="ev_5b0a85e659"
                  type="time"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background" />
                </div>
                <div data-ev-id="ev_c6296c5899">
                  <label data-ev-id="ev_90a6e539d7" className="block text-sm text-muted-foreground mb-1">Ende</label>
                  <input data-ev-id="ev_b73f36fa6c"
                  type="time"
                  value={eventEndTime}
                  min={eventTime || undefined}
                  onChange={(e) => setEventEndTime(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background" />
                </div>
              </div>

              <div data-ev-id="ev_eab624126d">
                <label data-ev-id="ev_1f5d09dd35" className="block text-sm text-muted-foreground mb-1">Übungsverantwortlicher</label>
                <input data-ev-id="ev_7414f4e777"
                type="text"
                value={responsibleName}
                onChange={(e) => setResponsibleName(e.target.value)}
                placeholder="z.B. OBI Max Mustermann"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background" />
                <input data-ev-id="ev_1548692acc"
                type="tel"
                value={responsiblePhone}
                onChange={(e) => setResponsiblePhone(e.target.value)}
                placeholder="Telefon für Rückfragen (optional)"
                className="w-full mt-2 px-3 py-2 border border-border rounded-lg bg-background" />
                <p data-ev-id="ev_4fa673a997" className="text-xs text-muted-foreground mt-1">Wird auf der Liste als Ansprechperson für Rückfragen der Mannschaft gedruckt.</p>
              </div>

              {/* NEU: Beschreibung/Treffpunkt */}
              <div data-ev-id="ev_desc_field">
                <label data-ev-id="ev_desc_label" className="block text-sm text-muted-foreground mb-1">Beschreibung / Treffpunkt</label>
                <textarea data-ev-id="ev_desc_input"
                value={eventDescription}
                onChange={(e) => setEventDescription(e.target.value)}
                placeholder="z.B. Treffpunkt Feuerwehrhaus, Ausrüstung: Einsatzuniform"
                rows={3}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background resize-none" />
              </div>
            </div>
          </div>

          {/* Info */}
          <div data-ev-id="ev_b1fe2288ad" className="bg-muted/50 border border-border rounded-xl p-4">
            <p data-ev-id="ev_9b05bb4745" className="text-sm text-muted-foreground">
              <strong data-ev-id="ev_cc22994396">{selectedCount}</strong> von {vehicles.length} Fahrzeugen ausgewählt
              {standbyCount > 0 &&
              <span data-ev-id="ev_04d14751de" className="ml-2 text-orange-600 dark:text-orange-400">
                  ({standbyCount} Bereitschaft)
                </span>
              }
            </p>
          </div>
        </div>

        {/* Rechte Spalte: Fahrzeuge */}
        <div data-ev-id="ev_2b8b158a26" className="lg:col-span-2">
          <div data-ev-id="ev_3d823af71e" className="bg-card border border-border rounded-xl p-4">
            <div data-ev-id="ev_1abbc153da" className="flex items-center justify-between mb-4">
              <h2 data-ev-id="ev_cb306cf27b" className="font-semibold">Fahrzeuge</h2>
              <div data-ev-id="ev_121667444f" className="flex items-center gap-2">
              {canManageMaster &&
              <button data-ev-id="ev_24c170a5c0" onClick={() => setShowManager((v) => !v)} className="text-sm px-3 py-1.5 border border-border rounded-lg hover:bg-muted flex items-center gap-1">
                  <Settings2 className="w-4 h-4" /> Verwalten
                </button>
              }
              <button data-ev-id="ev_c6b8ba74a3"
              onClick={() => setShowAddVehicle(true)}
              className="text-sm px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 flex items-center gap-1">
                <Plus className="w-4 h-4" />
                Fahrzeug
              </button>
              </div>
            </div>

            {/* Neues Fahrzeug hinzufügen */}
            {showAddVehicle &&
            <div data-ev-id="ev_abcc5b8cb7" className="mb-4 p-3 bg-muted rounded-lg flex gap-2">
                <input data-ev-id="ev_a7c60416f2"
              type="text"
              value={newVehicleName}
              onChange={(e) => setNewVehicleName(toBlock(e.target.value))}
              placeholder="z.B. MTF 1"
              className="flex-1 px-3 py-2 border border-border rounded-lg bg-background text-sm"
              onKeyDown={(e) => e.key === 'Enter' && addVehicle()} />
                <button data-ev-id="ev_85d31104a2"
              onClick={addVehicle}
              className="px-3 py-2 bg-primary text-primary-foreground rounded-lg text-sm">
                  Hinzufügen
                </button>
                <button data-ev-id="ev_af3af8feb7"
              onClick={() => {setShowAddVehicle(false);setNewVehicleName('');}
              }
              className="px-3 py-2 bg-muted-foreground/20 rounded-lg text-sm">
                  <X className="w-4 h-4" />
                </button>
              </div>
            }
            {master.loading && <p data-ev-id="ev_c8f3de39f1" className="text-sm text-muted-foreground mb-2">Fahrzeuge werden geladen…</p>}

            {/* Fahrzeugliste */}
            <div data-ev-id="ev_c1d480d0d0" className="flex flex-col gap-2">
              {vehicles.map((vehicle, index) =>
              <div data-ev-id="ev_edc56068a7"
              key={vehicle.id}
              draggable
              onDragStart={(e) => handleDragStart(e, vehicle.id)}
              onDragOver={(e) => handleDragOver(e, vehicle.id)}
              onDragEnd={handleDragEnd}
              className={`border rounded-lg transition-all ${
              draggedId === vehicle.id ? 'opacity-50' : ''} ${
              vehicle.selected ?
              vehicle.isStandby ?
              'border-orange-400 bg-orange-50 dark:bg-orange-950/30' :
              'border-primary/50 bg-primary/5' :
              'border-border bg-background'}`
              }>
                  <div data-ev-id="ev_966367c29d" className="flex items-center gap-2 p-3">
                    {/* Drag Handle */}
                    <div data-ev-id="ev_5d7807a7c5" className="cursor-grab text-muted-foreground hover:text-foreground">
                      <GripVertical className="w-4 h-4" />
                    </div>
                    
                    {/* Checkbox */}
                    <input data-ev-id="ev_5cf36e6ac3"
                  type="checkbox"
                  checked={vehicle.selected}
                  onChange={() => toggleVehicle(vehicle.id)}
                  className="w-4 h-4 accent-primary" />
                    
                    {/* Name */}
                    <span data-ev-id="ev_d322b0639d" className={`flex-1 font-medium ${
                  vehicle.selected ? 'text-foreground' : 'text-muted-foreground'}`
                  }>
                      {vehicle.name}
                      {vehicle.isStandby && vehicle.selected &&
                    <span data-ev-id="ev_a22baaa299" className="ml-2 text-xs px-2 py-0.5 bg-orange-500 text-white rounded-full font-semibold">
                          BEREITSCHAFT
                        </span>
                    }
                    </span>
                    
                    {/* Position Count */}
                    <span data-ev-id="ev_23e1b0f694" className="text-xs text-muted-foreground">
                      {vehicle.positions.length} Pos.
                    </span>

                    {/* Bereitschaft Toggle - nur wenn ausgewählt */}
                    {vehicle.selected &&
                  <button
                    data-ev-id="ev_standby_toggle"
                    onClick={() => toggleStandby(vehicle.id)}
                    title={vehicle.isStandby ? 'Bereitschaft deaktivieren' : 'Als Bereitschaftsfahrzeug markieren'}
                    className={`p-1.5 rounded transition-colors ${
                    vehicle.isStandby ?
                    'bg-orange-500 text-white hover:bg-orange-600' :
                    'hover:bg-muted text-muted-foreground hover:text-orange-500'}`
                    }>

                        <AlertTriangle className="w-4 h-4" />
                      </button>
                  }
                    
                    {/* Move Buttons */}
                    <button data-ev-id="ev_1fa3157c0e"
                  onClick={() => moveVehicle(vehicle.id, 'up')}
                  disabled={index === 0}
                  className="p-1 hover:bg-muted rounded disabled:opacity-30">
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button data-ev-id="ev_44fda5de17"
                  onClick={() => moveVehicle(vehicle.id, 'down')}
                  disabled={index === vehicles.length - 1}
                  className="p-1 hover:bg-muted rounded disabled:opacity-30">
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    
                    {/* Edit Button */}
                    <button data-ev-id="ev_dd7b0c16cd"
                  onClick={() => setEditingVehicleId(editingVehicleId === vehicle.id ? null : vehicle.id)}
                  className={`p-1 rounded ${
                  editingVehicleId === vehicle.id ?
                  'bg-primary text-primary-foreground' :
                  'hover:bg-muted'}`
                  }>
                      <FileText className="w-4 h-4" />
                    </button>
                    
                    {/* Delete (nur für custom) */}
                    {vehicle.id.startsWith('custom-') &&
                  <button data-ev-id="ev_fb437065f0"
                  onClick={() => deleteVehicle(vehicle.id)}
                  className="p-1 hover:bg-red-100 text-red-600 rounded">
                        <Trash2 className="w-4 h-4" />
                      </button>
                  }
                  </div>
                  
                  {/* Rollcontainer-Beladung */}
                  {vehicle.loads && vehicle.loads.length > 0 &&
                <div data-ev-id="ev_31bf2378a5" className="border-t border-border px-3 py-2 pl-10 flex flex-col gap-1.5">
                      {vehicle.loads.map((load, li) =>
                  <div data-ev-id="ev_5fae3ac95b" key={load.id} className="flex items-center gap-2 text-sm">
                          <span data-ev-id="ev_6fb5060c10" className="w-28 text-xs text-muted-foreground">{(vehicle.rocoMax ?? 0) === 1 ? 'Wechselmodul (RoCo)' : `Beladung ${li + 1} (RoCo)`}</span>
                          <select data-ev-id="ev_a21666b45d"
                      value={load.name}
                      onChange={(e) => updateLoad(vehicle.id, load.id, e.target.value)}
                      className="flex-1 px-2 py-1 text-sm border border-border rounded bg-background">
                            <option data-ev-id="ev_bb38892814" value="">– leer (handschriftlich) –</option>
                            {load.name && !activeRocos.some((r) => r.name === load.name) && <option data-ev-id="ev_c309fa7834" value={load.name}>{load.name}</option>}
                            {activeRocos.map((r) =>
                        <option data-ev-id="ev_6d956267dc" key={r.id} value={r.name} disabled={vehicles.some((ov) => ov.selected && ov.loads?.some((l) => l.id !== load.id && l.name === r.name))}>
                                {r.name}{r.beschreibung ? ` – ${r.beschreibung}` : ''}
                              </option>
                        )}
                          </select>
                          {li >= (vehicle.rocoSlots ?? 0) &&
                    <button data-ev-id="ev_feeeeb036d" onClick={() => removeLoad(vehicle.id, load.id)} className="p-1 hover:bg-red-100 text-red-600 rounded" aria-label="Stellplatz entfernen">
                              <X className="w-3 h-3" />
                            </button>
                    }
                        </div>
                  )}
                      {(vehicle.loads?.length ?? 0) < (vehicle.rocoMax ?? 0) &&
                      <button data-ev-id="ev_5f8ce96818" onClick={() => addLoad(vehicle.id)} className="self-start text-xs flex items-center gap-1 px-2 py-1 rounded text-primary hover:bg-primary/10">
                        <Plus className="w-3.5 h-3.5" /> Weiterer RoCo
                      </button>
                      }
                    </div>
                }

                  {/* Positionen bearbeiten */}
                  {editingVehicleId === vehicle.id &&
                <div data-ev-id="ev_7e32d5b1ce" className="border-t border-border p-3 bg-muted/50">
                      <div data-ev-id="ev_2e96f6e17c" className="text-sm font-medium mb-2">Positionen:</div>
                      <div data-ev-id="ev_a43cfcd9da" className="flex flex-col gap-2 mb-3">
                        {vehicle.positions.map((pos) =>
                    <div data-ev-id="ev_f558f7fcc4" key={pos.id} className="flex items-center gap-2 text-sm bg-background rounded border border-border p-2">
                            <span data-ev-id="ev_02cb644690" className="w-32 text-xs text-muted-foreground truncate" title={pos.label}>
                              {pos.label}
                            </span>
                            <input data-ev-id="ev_3bc135797f"
                      type="text"
                      value={pos.prefillName || ''}
                      onChange={(e) => updatePositionName(vehicle.id, pos.id, e.target.value)}
                      placeholder="Name eingeben..."
                      className="flex-1 px-2 py-1 text-sm border border-border rounded bg-white dark:bg-background" />
                            <button data-ev-id="ev_106d2492c0"
                      onClick={() => removePosition(vehicle.id, pos.id)}
                      className="p-1 hover:bg-red-100 text-red-600 rounded">
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                    )}
                      </div>
                      <div data-ev-id="ev_a3c3dd50bd" className="flex gap-2">
                        <input data-ev-id="ev_ef2c271b7a"
                    type="text"
                    value={newPositionLabel}
                    onChange={(e) => setNewPositionLabel(e.target.value)}
                    placeholder="Neue Position"
                    className="flex-1 px-2 py-1 text-sm border border-border rounded bg-background"
                    onKeyDown={(e) => e.key === 'Enter' && addPosition(vehicle.id)} />
                        <button data-ev-id="ev_bf872d959d"
                    onClick={() => addPosition(vehicle.id)}
                    className="px-2 py-1 bg-primary text-primary-foreground rounded text-sm">
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                }
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>);
}