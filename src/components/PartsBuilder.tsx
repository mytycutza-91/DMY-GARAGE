import { useMemo, useState } from 'react';
import {
  CarFront,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  FileText,
  Minus,
  Plus,
  Search,
  Square,
  Tag,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  MOUNT_ZONES_AUTO,
  PARTS_SUGGESTIONS,
  calcPartsQuote,
  formatMoney,
  normalizeText,
} from '../data/catalog';
import { MANUFACTURER_LOGOS, findManufacturerLogoKey } from '../data/brandLogos';
import type {
  GarageSettings,
  ImportedCatalogPart,
  PartLine,
  SavedCar,
  VehicleCategory,
} from '../types/garage';
import { downloadPartsExcelTemplate } from '../utils/partsExcel';
import { MountZoneSvg } from './GarageSvgIcons';
import { PartsExcelImportModal } from './PartsExcelImportModal';

interface PartsBuilderProps {
  vehicleKind: VehicleCategory;
  activeVehicleLabel: string;
  activeVehiclePlate: string;
  activeCarId: string | null;
  savedCars: SavedCar[];
  onSelectSavedCarForParts: (car: SavedCar) => void;
  parts: PartLine[];
  onChangeParts: (next: PartLine[]) => void;
  partsCatalog: ImportedCatalogPart[];
  onChangePartsCatalog: (next: ImportedCatalogPart[]) => void;
  onImportPartsCatalog: (
    items: ImportedCatalogPart[],
    mode: 'merge' | 'replace'
  ) => void;
  markupPct: number;
  onChangeMarkupPct: (pct: number) => void;
  settings: GarageSettings;
  onChangeSettings: (next: GarageSettings) => void;
  manufacturers: string[];
  onAddManufacturer: (name: string) => void;
  partNamesHistory: string[];
  onAddPartNameHistory: (name: string) => void;
  extraAxles: { camion: number; utilaj: number };
  onChangeExtraAxles: (next: { camion: number; utilaj: number }) => void;
  onOpenDocument: () => void;
  existingLaborCount?: number;
  onSendToLabor?: (mode: 'replace' | 'append') => void;
  onNotify: (msg: string) => void;
}

export function PartsBuilder({
  vehicleKind,
  activeVehicleLabel,
  activeVehiclePlate,
  activeCarId,
  savedCars,
  onSelectSavedCarForParts,
  parts,
  onChangeParts,
  partsCatalog,
  onChangePartsCatalog,
  onImportPartsCatalog,
  markupPct,
  onChangeMarkupPct,
  settings,
  onChangeSettings,
  manufacturers,
  onAddManufacturer,
  partNamesHistory,
  onAddPartNameHistory,
  extraAxles,
  onChangeExtraAxles,
  onOpenDocument,
  existingLaborCount = 0,
  onSendToLabor,
  onNotify,
}: PartsBuilderProps) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState('1');
  const [unitNet, setUnitNet] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [showLogoGrid, setShowLogoGrid] = useState(false);
  const [selectedZones, setSelectedZones] = useState<string[]>([]);
  const [clearArmed, setClearArmed] = useState(false);

  // Excel import & catalog state
  const [excelModalOpen, setExcelModalOpen] = useState(false);
  const [catalogExpanded, setCatalogExpanded] = useState(true);
  const [catalogQuery, setCatalogQuery] = useState('');
  const [selectedCatalogIds, setSelectedCatalogIds] = useState<string[]>([]);
  const [catalogQtyDrafts, setCatalogQtyDrafts] = useState<Record<string, string>>({});
  const [clearCatalogArmed, setClearCatalogArmed] = useState(false);

  const zonesList = useMemo(() => {
    if (vehicleKind === 'auto') return MOUNT_ZONES_AUTO;
    const base = ['Axa față', 'Axa motrică'];
    const count = extraAxles[vehicleKind] || 0;
    for (let i = 1; i <= count; i++) {
      base.push(`Axa în plus ${i}`);
    }
    base.push('Remorcă axa 1', 'Remorcă axa 2', 'Remorcă axa 3');
    if (vehicleKind === 'utilaj') {
      base.push('Șenilă stânga', 'Șenilă dreapta');
    }
    return [
      ...base,
      'Cabină', 'Față', 'Spate', 'Stânga', 'Dreapta',
      'Sus', 'Jos', 'Interior', 'Exterior', 'Cutie', 'Motor', 'Caroserie', 'Electric',
    ];
  }, [vehicleKind, extraAxles]);

  const catalogSuggestions = useMemo(() => {
    const q = normalizeText(name).trim();
    if (q.length < 2 || partsCatalog.length === 0) return [];
    return partsCatalog
      .filter((item) =>
        normalizeText([item.name, item.code, item.manufacturer].join(' ')).includes(q)
      )
      .slice(0, 5);
  }, [name, partsCatalog]);

  const suggestions = useMemo(() => {
    const q = normalizeText(name).trim();
    if (q.length < 2) return [];
    const merged = Array.from(new Set([...partNamesHistory, ...PARTS_SUGGESTIONS]));
    return merged.filter((item) => normalizeText(item).includes(q)).slice(0, 6);
  }, [name, partNamesHistory]);

  const filteredCatalog = useMemo(() => {
    const q = normalizeText(catalogQuery).trim();
    if (!q) return partsCatalog;
    return partsCatalog.filter((item) =>
      normalizeText(
        [item.name, item.code, item.manufacturer, item.note || '', ...item.zones].join(' ')
      ).includes(q)
    );
  }, [partsCatalog, catalogQuery]);

  const matchedManufacturerKey = useMemo(
    () => findManufacturerLogoKey(manufacturer),
    [manufacturer]
  );

  const toggleZone = (z: string) => {
    setSelectedZones((prev) =>
      prev.includes(z) ? prev.filter((item) => item !== z) : [...prev, z]
    );
  };

  const handleAddPart = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const q = Math.max(0.01, parseFloat(qty) || 1);
    const u = Math.max(0, parseFloat(unitNet) || 0);
    const mf = manufacturer.trim();

    onChangeParts([
      ...parts,
      {
        uid: `pt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        qty: q,
        unitNet: u,
        zones: [...selectedZones],
        manufacturer: mf,
      },
    ]);

    onAddPartNameHistory(trimmed);
    if (mf) onAddManufacturer(mf);

    setName('');
    setQty('1');
    setUnitNet('');
    setManufacturer('');
    setSelectedZones([]);
  };

  const getCatalogItemQty = (item: ImportedCatalogPart): number => {
    const draft = catalogQtyDrafts[item.id];
    if (draft !== undefined) {
      const parsed = parseFloat(draft);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : item.defaultQty || 1;
    }
    return item.defaultQty || 1;
  };

  const buildPartLineFromCatalog = (item: ImportedCatalogPart): PartLine => {
    const label = item.code ? `${item.name} (${item.code})` : item.name;
    return {
      uid: `pt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: label,
      qty: getCatalogItemQty(item),
      unitNet: Math.max(0, item.unitNet || 0),
      zones: item.zones.length > 0 ? [...item.zones] : [],
      manufacturer: item.manufacturer || '',
    };
  };

  const handleAssignCatalogItem = (item: ImportedCatalogPart) => {
    const line = buildPartLineFromCatalog(item);
    onChangeParts([...parts, line]);
    onAddPartNameHistory(line.name);
    if (line.manufacturer) onAddManufacturer(line.manufacturer);

    const carTag = activeVehiclePlate || activeVehicleLabel;
    onNotify(
      carTag
        ? `Piesa „${item.name}” a fost pusă pe ${carTag}.`
        : `Piesa „${item.name}” a fost adăugată în ofertă.`
    );
  };

  const handleAssignSelectedCatalog = () => {
    const selectedSet = new Set(selectedCatalogIds);
    const chosen = partsCatalog.filter((item) => selectedSet.has(item.id));
    if (chosen.length === 0) return;

    const newLines = chosen.map(buildPartLineFromCatalog);
    onChangeParts([...parts, ...newLines]);
    chosen.forEach((item) => {
      onAddPartNameHistory(item.code ? `${item.name} (${item.code})` : item.name);
      if (item.manufacturer) onAddManufacturer(item.manufacturer);
    });
    setSelectedCatalogIds([]);

    const carTag = activeVehiclePlate || activeVehicleLabel;
    onNotify(
      carTag
        ? `${chosen.length} piese puse pe ${carTag}.`
        : `${chosen.length} piese adăugate în ofertă.`
    );
  };

  const toggleCatalogSelection = (id: string) => {
    setSelectedCatalogIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const visibleIds = filteredCatalog.map((item) => item.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedCatalogIds.includes(id));

  const handleToggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleIds);
      setSelectedCatalogIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedCatalogIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleClearCatalog = () => {
    if (!clearCatalogArmed) {
      setClearCatalogArmed(true);
      window.setTimeout(() => setClearCatalogArmed(false), 3000);
      return;
    }
    onChangePartsCatalog([]);
    setSelectedCatalogIds([]);
    setClearCatalogArmed(false);
    onNotify('Catalogul de piese importate a fost golit.');
  };

  const totals = useMemo(
    () => calcPartsQuote(parts, markupPct, settings.vat),
    [parts, markupPct, settings.vat]
  );

  const handleClear = () => {
    if (!clearArmed) {
      setClearArmed(true);
      window.setTimeout(() => setClearArmed(false), 3000);
      return;
    }
    onChangeParts([]);
    setClearArmed(false);
  };

  const currentCarSummary =
    activeVehiclePlate && activeVehicleLabel
      ? `${activeVehiclePlate} · ${activeVehicleLabel}`
      : activeVehiclePlate || activeVehicleLabel || 'Mașina curentă (necompletată încă)';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-8 space-y-6">
        {/* Excel Import & Workshop Parts Catalog */}
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#F59E0B]" />
                <h2 className="text-base font-semibold text-white">
                  Catalog Piese din Excel ({partsCatalog.length})
                </h2>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Importă piese din Excel, alege mașina și apasă „Pune pe mașină” pentru a le adăuga în ofertă.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  downloadPartsExcelTemplate();
                  onNotify('Modelul Excel (model-piese-dmy-garage.xlsx) a fost descărcat.');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[var(--dmy-inset)] text-zinc-200 border border-white/15 rounded-md hover:border-[#F59E0B] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>Model Excel (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={() => setExcelModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Importă din Excel</span>
              </button>
            </div>
          </div>

          {partsCatalog.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-white/10">
              {/* Target Car Quick Bar + Collapse Toggle */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-lg bg-[var(--dmy-inset)] border border-white/10">
                <div className="flex items-center gap-2 text-xs min-w-0">
                  <CarFront className="w-4 h-4 text-[#F59E0B] shrink-0" />
                  <span className="text-zinc-400 shrink-0">Mașină țintă:</span>
                  <span className="font-semibold text-white truncate">
                    {currentCarSummary}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {savedCars.length > 0 && (
                    <select
                      aria-label="Alege rapid o mașină salvată"
                      value={activeCarId || ''}
                      onChange={(e) => {
                        const chosen = savedCars.find((c) => c.id === e.target.value);
                        if (chosen) onSelectSavedCarForParts(chosen);
                      }}
                      className="max-w-[210px] px-2.5 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded-md text-zinc-200 focus:outline-none focus:border-[#F59E0B]"
                    >
                      <option value="">Schimbă din mașini salvate...</option>
                      {savedCars.map((car) => (
                        <option key={car.id} value={car.id}>
                          {car.f.plate ? `${car.f.plate} · ` : ''}
                          {car.name}
                          {car.f.clientName ? ` (${car.f.clientName})` : ''}
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={() => setCatalogExpanded((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-zinc-300 bg-[var(--dmy-card)] border border-white/15 rounded-md hover:border-white/30 cursor-pointer whitespace-nowrap"
                  >
                    {catalogExpanded ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        <span>Ascunde</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        <span>Arată ({partsCatalog.length})</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {catalogExpanded && (
                <div className="space-y-3">
                  {/* Search + Bulk Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={catalogQuery}
                        onChange={(e) => setCatalogQuery(e.target.value)}
                        placeholder="Caută piesă importată (nume, cod OEM, producător)..."
                        className="w-full pl-9 pr-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleSelectAllVisible}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-zinc-300 hover:text-white cursor-pointer whitespace-nowrap"
                      >
                        {allVisibleSelected ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#F59E0B]" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-zinc-400" />
                        )}
                        <span>
                          {allVisibleSelected ? 'Deselectează tot' : 'Selectează vizibile'}
                        </span>
                      </button>

                      {selectedCatalogIds.length > 0 && (
                        <button
                          type="button"
                          onClick={handleAssignSelectedCatalog}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-500 text-[#0A0B0D] rounded-md hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Pune {selectedCatalogIds.length} pe mașină</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleClearCatalog}
                        className="px-2.5 py-1.5 text-xs text-zinc-400 hover:text-amber-400 cursor-pointer whitespace-nowrap"
                      >
                        {clearCatalogArmed ? 'Sigur? Apasă din nou' : 'Golește catalogul'}
                      </button>
                    </div>
                  </div>

                  {/* Catalog Rows */}
                  {filteredCatalog.length === 0 ? (
                    <div className="py-6 text-center text-xs text-zinc-400 border border-dashed border-white/10 rounded-lg">
                      Nicio piesă din catalog nu corespunde căutării.
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-white/10 border border-white/10 rounded-lg bg-[var(--dmy-inset)]">
                      {filteredCatalog.map((item) => {
                        const checked = selectedCatalogIds.includes(item.id);
                        const mfLogo = findManufacturerLogoKey(item.manufacturer);
                        const qtyVal = catalogQtyDrafts[item.id] ?? String(item.defaultQty || 1);

                        return (
                          <div
                            key={item.id}
                            className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors ${
                              checked ? 'bg-[#F59E0B]/10' : 'hover:bg-white/[0.03]'
                            }`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCatalogSelection(item.id)}
                                aria-label={`Selectează ${item.name}`}
                                className="mt-0.5 accent-[#F59E0B] w-4 h-4 shrink-0 cursor-pointer"
                              />

                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs sm:text-sm font-semibold text-white">
                                    {item.name}
                                  </span>
                                  {item.code && (
                                    <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--dmy-card)] border border-white/10 text-zinc-300">
                                      {item.code}
                                    </span>
                                  )}
                                  {item.manufacturer && (
                                    <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                                      {mfLogo && (
                                        <span className="inline-flex items-center px-1 py-0.5 rounded bg-white">
                                          <img
                                            src={MANUFACTURER_LOGOS[mfLogo]}
                                            alt={mfLogo}
                                            className="h-3 w-auto object-contain"
                                          />
                                        </span>
                                      )}
                                      <span>{item.manufacturer}</span>
                                    </span>
                                  )}
                                </div>

                                {(item.zones.length > 0 || item.note) && (
                                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                                    {item.zones.map((z) => (
                                      <span
                                        key={z}
                                        className="px-1.5 py-0.5 rounded bg-[var(--dmy-card)] border border-white/10"
                                      >
                                        {z}
                                      </span>
                                    ))}
                                    {item.note && (
                                      <span className="text-zinc-500">· {item.note}</span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-2 shrink-0 pl-6 sm:pl-0">
                              <span className="font-mono text-xs font-semibold text-[#F59E0B] tabular-nums">
                                {formatMoney(item.unitNet)} lei
                              </span>

                              <label className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                                <span>Cant:</span>
                                <input
                                  type="number"
                                  min="0.01"
                                  step="any"
                                  value={qtyVal}
                                  onChange={(e) =>
                                    setCatalogQtyDrafts((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                  className="w-14 px-1.5 py-1 text-xs font-mono bg-[var(--dmy-card)] border border-white/15 rounded text-white text-center"
                                />
                              </label>

                              <button
                                type="button"
                                onClick={() => handleAssignCatalogItem(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Pune pe mașină</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  onChangePartsCatalog(
                                    partsCatalog.filter((x) => x.id !== item.id)
                                  );
                                  setSelectedCatalogIds((prev) =>
                                    prev.filter((x) => x !== item.id)
                                  );
                                }}
                                aria-label={`Șterge ${item.name} din catalog`}
                                className="p-1.5 text-zinc-500 hover:text-white rounded hover:bg-white/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Add New Part */}
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-semibold text-white">02. Adaugă piesă în ofertă</h2>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-6">
              <label htmlFor="pt-name" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Denumire piesă
              </label>
              <input
                id="pt-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ex. Plăcuțe frână față"
                className="w-full px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pt-qty" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Cantitate
              </label>
              <input
                id="pt-qty"
                type="number"
                min="0"
                step="any"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="pt-unit" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Preț unitar achiziție fără TVA (lei)
              </label>
              <input
                id="pt-unit"
                type="number"
                min="0"
                step="any"
                value={unitNet}
                onChange={(e) => setUnitNet(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>

          {(catalogSuggestions.length > 0 || suggestions.length > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {catalogSuggestions.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setName(cat.code ? `${cat.name} (${cat.code})` : cat.name);
                    setQty(String(cat.defaultQty || 1));
                    setUnitNet(cat.unitNet ? String(cat.unitNet) : '');
                    setManufacturer(cat.manufacturer || '');
                    setSelectedZones(cat.zones || []);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-[#F59E0B]/15 border border-[#F59E0B]/40 text-amber-200 rounded hover:border-[#F59E0B] cursor-pointer"
                >
                  <FileSpreadsheet className="w-3 h-3 text-[#F59E0B]" />
                  <span>{cat.name}</span>
                  {cat.code && <span className="font-mono text-[10px] opacity-80">{cat.code}</span>}
                  {cat.unitNet > 0 && (
                    <span className="font-mono text-[10px] text-[#F59E0B]">
                      {formatMoney(cat.unitNet)} lei
                    </span>
                  )}
                </button>
              ))}
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setName(s)}
                  className="px-2.5 py-1 text-xs bg-[var(--dmy-inset)] border border-white/15 text-zinc-300 rounded hover:border-[#F59E0B] cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Manufacturer with live logo preview & expandable logo grid */}
          <div className="space-y-3">
            <label htmlFor="pt-mfg" className="block text-xs font-medium text-zinc-400">
              Producător (vizibil doar intern, nu apare în oferta clientului)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="pt-mfg"
                type="text"
                list="pt-mfg-list"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="ex. Bosch, TRW, ATE, Lemförder"
                className="w-full sm:w-72 px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
              />
              <datalist id="pt-mfg-list">
                {manufacturers.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>

              {matchedManufacturerKey && (
                <span className="inline-flex items-center px-2.5 py-1 rounded bg-white border border-white/20 h-9">
                  <img
                    src={MANUFACTURER_LOGOS[matchedManufacturerKey]}
                    alt={matchedManufacturerKey}
                    className="h-6 w-auto max-w-[96px] object-contain"
                  />
                </span>
              )}

              <button
                type="button"
                onClick={() => setShowLogoGrid((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[var(--dmy-inset)] border border-white/15 rounded-md text-zinc-200 hover:border-[#F59E0B] transition-colors cursor-pointer"
              >
                <Tag className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>{showLogoGrid ? 'Ascunde siglele' : 'Alege producătorul după logo'}</span>
              </button>
            </div>

            {showLogoGrid && (
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2 p-3 rounded-xl bg-[var(--dmy-inset)] border border-white/10">
                {Object.keys(MANUFACTURER_LOGOS).map((key) => {
                  const active = matchedManufacturerKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setManufacturer(key);
                        setShowLogoGrid(false);
                      }}
                      title={key}
                      className={`flex flex-col items-center justify-center gap-1 p-2 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-white border-[#F59E0B] ring-2 ring-[#F59E0B]'
                          : 'bg-white/95 border-white/20 hover:border-[#F59E0B]'
                      }`}
                    >
                      <img
                        src={MANUFACTURER_LOGOS[key]}
                        alt={key}
                        className="h-6 w-auto max-w-[84px] object-contain"
                        loading="lazy"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mounting position SVG Grid */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-400">
                Unde se montează (poți alege mai multe):
              </span>
              {vehicleKind !== 'auto' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeExtraAxles({
                        ...extraAxles,
                        [vehicleKind]: Math.min(8, (extraAxles[vehicleKind] || 0) + 1),
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-zinc-300 hover:text-white cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Axă în plus</span>
                  </button>
                  {(extraAxles[vehicleKind] || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeExtraAxles({
                          ...extraAxles,
                          [vehicleKind]: Math.max(0, (extraAxles[vehicleKind] || 0) - 1),
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                      <span>Scoate axa</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2">
              {zonesList.map((z) => {
                const active = selectedZones.includes(z);
                return (
                  <button
                    key={z}
                    type="button"
                    onClick={() => toggleZone(z)}
                    className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F59E0B] text-[#0A0B0D] border-[#F59E0B] font-semibold'
                        : 'bg-[var(--dmy-inset)] text-zinc-300 border-white/15 hover:border-white/30'
                    }`}
                  >
                    <MountZoneSvg zone={z} vehicleKind={vehicleKind} active={active} />
                    <span className="text-[11px] leading-tight text-center">{z}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddPart}
            disabled={!name.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Adaugă piesa în ofertă</span>
          </button>
        </section>

        {/* Parts List */}
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-white">
              03. Piesele din ofertă ({parts.length})
            </h2>
            {parts.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="text-xs text-zinc-400 hover:text-amber-400 transition-colors cursor-pointer"
              >
                {clearArmed ? 'Sigur? Apasă încă o dată' : 'Golește lista'}
              </button>
            )}
          </div>

          {parts.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-white/10 rounded-lg text-sm text-zinc-400">
              Nu ai adăugat piese încă. Importă din Excel sau completează piesa mai sus.
            </div>
          ) : (
            <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[var(--dmy-inset)]">
              {parts.map((part) => {
                const clientUnitNet = part.unitNet * totals.k;
                const lineGross = part.qty * clientUnitNet * (1 + totals.r / 100);
                const mfLogoKey = findManufacturerLogoKey(part.manufacturer);

                return (
                  <div key={part.uid} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-white">{part.name}</span>
                          {part.manufacturer && (
                            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                              {mfLogoKey && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-white">
                                  <img
                                    src={MANUFACTURER_LOGOS[mfLogoKey]}
                                    alt={mfLogoKey}
                                    className="h-3.5 w-auto object-contain"
                                  />
                                </span>
                              )}
                              <span>({part.manufacturer} · doar intern)</span>
                            </span>
                          )}
                        </div>
                        {part.zones.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                            {part.zones.map((z) => (
                              <span
                                key={z}
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[var(--dmy-inset)] border border-white/10"
                              >
                                <MountZoneSvg zone={z} vehicleKind={vehicleKind} />
                                <span>{z}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-sm font-semibold text-[#F59E0B] tabular-nums">
                          {formatMoney(lineGross)} lei
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeParts(parts.filter((x) => x.uid !== part.uid))
                          }
                          aria-label={`Șterge ${part.name}`}
                          className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <label className="inline-flex items-center gap-1.5 text-zinc-400">
                        <span>Cant.:</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={part.qty}
                          onChange={(e) =>
                            onChangeParts(
                              parts.map((x) =>
                                x.uid === part.uid
                                  ? { ...x, qty: parseFloat(e.target.value) || 0 }
                                  : x
                              )
                            )
                          }
                          className="w-16 px-2 py-1 font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                        />
                      </label>

                      <label className="inline-flex items-center gap-1.5 text-zinc-400">
                        <span>Cost unitar fără TVA:</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={part.unitNet}
                          onChange={(e) =>
                            onChangeParts(
                              parts.map((x) =>
                                x.uid === part.uid
                                  ? { ...x, unitNet: parseFloat(e.target.value) || 0 }
                                  : x
                              )
                            )
                          }
                          className="w-24 px-2 py-1 font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                        />
                        <span>lei</span>
                      </label>

                      <span className="font-mono text-zinc-500">
                        Preț client cu adaos (fără TVA): {formatMoney(clientUnitNet)} lei
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label htmlFor="pt-mk" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Adaos comercial pe total (%)
              </label>
              <input
                id="pt-mk"
                type="number"
                min="0"
                step="any"
                value={markupPct}
                onChange={(e) => onChangeMarkupPct(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>

            <div>
              <label htmlFor="pt-vat" className="block text-xs font-medium text-zinc-400 mb-1.5">
                TVA (%)
              </label>
              <input
                id="pt-vat"
                type="number"
                min="0"
                step="any"
                value={settings.vat}
                onChange={(e) =>
                  onChangeSettings({ ...settings, vat: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>
        </section>
      </div>

      <aside className="xl:col-span-4 xl:sticky xl:top-20">
        <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-6 space-y-5">
          <div className="border-b border-white/10 pb-4">
            <div className="text-xs text-zinc-400">Total ofertă piese (cu TVA)</div>
            <div className="font-mono text-3xl font-bold text-[#F59E0B] tabular-nums mt-1">
              {formatMoney(totals.gross)} lei
            </div>
          </div>

          <div className="space-y-2 text-xs text-zinc-300">
            <div className="flex justify-between">
              <span>Total client fără TVA</span>
              <span className="font-mono tabular-nums">{formatMoney(totals.net)} lei</span>
            </div>
            <div className="flex justify-between">
              <span>TVA ({totals.r}%)</span>
              <span className="font-mono tabular-nums">{formatMoney(totals.vat)} lei</span>
            </div>
            <div className="pt-2 border-t border-white/10 flex justify-between text-zinc-400">
              <span>Cost achiziție intern (fără TVA)</span>
              <span className="font-mono tabular-nums">{formatMoney(totals.cost)} lei</span>
            </div>
            <div className="flex justify-between text-emerald-400 font-medium">
              <span>Adaos / Profit net estimat</span>
              <span className="font-mono tabular-nums">+{formatMoney(totals.profit)} lei</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenDocument}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Previzualizează & Salvează Ofertă Piese</span>
          </button>

          {onSendToLabor &&
            (existingLaborCount > 0 ? (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={parts.length === 0}
                  onClick={() => onSendToLabor('append')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[var(--dmy-inset)] text-emerald-300 border border-emerald-500/40 rounded-md hover:bg-emerald-500/15 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Wrench className="w-4 h-4" />
                  <span>+ Adaugă pe manopera curentă ({existingLaborCount} lucrări)</span>
                </button>
                <button
                  type="button"
                  disabled={parts.length === 0}
                  onClick={() => onSendToLabor('replace')}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 text-[11px] font-medium text-zinc-400 border border-white/10 rounded-md hover:text-zinc-200 hover:border-white/25 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <span>Înlocuiește manopera cu aceste piese</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={parts.length === 0}
                onClick={() => onSendToLabor('replace')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[var(--dmy-inset)] text-emerald-300 border border-emerald-500/40 rounded-md hover:bg-emerald-500/15 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Wrench className="w-4 h-4" />
                <span>Trimite automat în Manoperă</span>
              </button>
            ))}

          <p className="text-[11px] text-zinc-500 leading-relaxed">
            Producătorii și adaosul comercial rămân ascunse în documentul clientului. Clientul vede exclusiv prețurile finale.
          </p>
        </div>
      </aside>

      <PartsExcelImportModal
        open={excelModalOpen}
        existingCount={partsCatalog.length}
        onClose={() => setExcelModalOpen(false)}
        onConfirmImport={(imported, mode) => {
          onImportPartsCatalog(imported, mode);
          setCatalogExpanded(true);
        }}
        onNotify={onNotify}
      />
    </div>
  );
}
