import { useDeferredValue, useMemo, useState } from 'react';
import {
  Droplets,
  Plus,
  Printer,
  Search,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { FLUID_SPECS, type FluidSpecEntry } from '../data/fluidsAndProcedures';
import { normalizeText } from '../data/catalog';
import type { CustomFluidEntry } from '../types/garage';
import { loadCustomFluids, saveCustomFluids } from '../utils/storage';
import {
  SchematicPrintModal,
  type PrintableSchematicData,
} from './SchematicPrintModal';

const BRAND_GROUPS = [
  'Toate',
  'Dacia / Renault / Nissan',
  'VW / Audi / Skoda / Seat',
  'BMW / Mini',
  'Mercedes-Benz',
  'Ford / Opel / PSA',
  'Toyota / Mazda / Hyundai / Volvo',
] as const;

type BrandFilter = (typeof BRAND_GROUPS)[number];

interface CombinedFluidRow {
  id: string;
  brandGroup: string;
  models: string;
  engineCode: string;
  oilCapacity: string;
  oilSpec: string;
  gearboxCapacity: string;
  coolantCapacity: string;
  brakeFluid: string;
  acRefrigerant: string;
  notes?: string;
  isCustom: boolean;
}

export function FluidsSpecsPanel({
  activeVehicleLabel,
  onNotify,
}: {
  activeVehicleLabel?: string;
  onNotify?: (msg: string) => void;
}) {
  const [brandFilter, setBrandFilter] = useState<BrandFilter>('Toate');
  const [query, setQuery] = useState('');
  const [customFluids, setCustomFluids] = useState<CustomFluidEntry[]>(loadCustomFluids);
  const [showAddForm, setShowAddForm] = useState(false);
  const [printData, setPrintData] = useState<PrintableSchematicData | null>(null);

  // Form states
  const [fBrandGroup, setFBrandGroup] = useState<string>('Dacia / Renault / Nissan');
  const [fModels, setFModels] = useState(activeVehicleLabel || '');
  const [fEngineCode, setFEngineCode] = useState('');
  const [fOilCapacity, setFOilCapacity] = useState('');
  const [fOilSpec, setFOilSpec] = useState('');
  const [fGearbox, setFGearbox] = useState('');
  const [fCoolant, setFCoolant] = useState('');
  const [fAc, setFAc] = useState('');
  const [fNotes, setFNotes] = useState('');

  const deferredQuery = useDeferredValue(query);

  const allRows = useMemo(() => {
    const customMapped = customFluids.map((c) => ({
      id: c.id,
      brandGroup: c.brandGroup || 'Propriu Atelier',
      models: c.models || 'Universal / Propriu',
      engineCode: c.engineCode,
      oilCapacity: c.oilCapacity,
      oilSpec: c.oilSpec,
      gearboxCapacity: c.gearboxCapacity || '—',
      coolantCapacity: c.coolantCapacity || '—',
      brakeFluid: 'DOT 4 / DOT 4 LV (~1.0 L)',
      acRefrigerant: c.acRefrigerant || '—',
      notes: c.notes,
      isCustom: true,
    }));

    const baseMapped = FLUID_SPECS.map((f: FluidSpecEntry) => ({
      ...f,
      isCustom: false,
    }));

    return [...customMapped, ...baseMapped].map((item) => ({
      ...item,
      _search: normalizeText(
        `${item.brandGroup} ${item.models} ${item.engineCode} ${item.oilSpec} ${item.oilCapacity} ${item.gearboxCapacity} ${item.coolantCapacity} ${item.acRefrigerant} ${item.notes || ''}`
      ),
    }));
  }, [customFluids]);

  const rows = useMemo<CombinedFluidRow[]>(() => {
    const q = normalizeText(deferredQuery).trim();
    return allRows.filter((item) => {
      if (brandFilter !== 'Toate' && item.brandGroup !== brandFilter) {
        return false;
      }
      if (!q) return true;
      return item._search.includes(q);
    });
  }, [allRows, brandFilter, deferredQuery]);

  const handleSaveCustom = () => {
    if (!fEngineCode.trim() || !fOilCapacity.trim()) {
      onNotify?.('Completează codul/motorizarea și cantitatea de ulei.');
      return;
    }
    const created: CustomFluidEntry = {
      id: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      brandGroup: fBrandGroup.trim() || 'Propriu Atelier',
      models: fModels.trim() || activeVehicleLabel || 'Propriu Atelier',
      engineCode: fEngineCode.trim(),
      oilCapacity: fOilCapacity.trim(),
      oilSpec: fOilSpec.trim() || 'Conform OEM',
      gearboxCapacity: fGearbox.trim() || '—',
      coolantCapacity: fCoolant.trim() || '—',
      acRefrigerant: fAc.trim() || '—',
      notes: fNotes.trim() || undefined,
      createdAt: Date.now(),
    };
    const next = [created, ...customFluids];
    setCustomFluids(next);
    saveCustomFluids(next);
    setFEngineCode('');
    setFOilCapacity('');
    setFOilSpec('');
    setFGearbox('');
    setFCoolant('');
    setFAc('');
    setFNotes('');
    setShowAddForm(false);
    onNotify?.('Specificația de fluide a fost salvată în atelier.');
  };

  const handleDeleteCustom = (id: string) => {
    const next = customFluids.filter((item) => item.id !== id);
    setCustomFluids(next);
    saveCustomFluids(next);
    onNotify?.('Intrarea personalizată a fost ștearsă.');
  };

  const openPrintForRow = (row: CombinedFluidRow) => {
    setPrintData({
      title: row.engineCode,
      subtitle: `Capacități fluide & norme OEM · ${row.brandGroup}`,
      vehicleLabel: row.models,
      renderGraphic: (forPrint) => (
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className={`p-3 rounded border ${forPrint ? 'border-zinc-300 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'}`}>
            <div className="font-bold uppercase text-zinc-500 text-[10px]">Ulei motor (cantitate + normă)</div>
            <div className="text-sm font-mono font-bold text-zinc-950 mt-1">{row.oilCapacity}</div>
            <div className="text-zinc-700 mt-1">{row.oilSpec}</div>
          </div>
          <div className={`p-3 rounded border ${forPrint ? 'border-zinc-300 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'}`}>
            <div className="font-bold uppercase text-zinc-500 text-[10px]">Cutie viteze / Transmisie / 4x4</div>
            <div className="text-zinc-800 mt-1">{row.gearboxCapacity}</div>
          </div>
          <div className={`p-3 rounded border ${forPrint ? 'border-zinc-300 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'}`}>
            <div className="font-bold uppercase text-zinc-500 text-[10px]">Antigel & circuit răcire</div>
            <div className="text-zinc-800 mt-1">{row.coolantCapacity}</div>
          </div>
          <div className={`p-3 rounded border ${forPrint ? 'border-zinc-300 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'}`}>
            <div className="font-bold uppercase text-zinc-500 text-[10px]">Freon A/C & Lichid frână</div>
            <div className="text-zinc-900 font-semibold mt-1">{row.acRefrigerant}</div>
            <div className="text-zinc-700 mt-0.5">{row.brakeFluid}</div>
          </div>
        </div>
      ),
      torqueSummary: [
        { label: 'Cantitate ulei motor', value: row.oilCapacity },
        { label: 'Agent frigorific A/C', value: row.acRefrigerant },
        { label: 'Lichid frână', value: row.brakeFluid },
      ],
      bulletNotes: [
        `Modele compatibile: ${row.models}`,
        `Normă ulei obligatorie: ${row.oilSpec}`,
        `Transmisie: ${row.gearboxCapacity}`,
        `Răcire: ${row.coolantCapacity}`,
        ...(row.notes ? [`Atenționare service: ${row.notes}`] : []),
      ],
    });
  };

  return (
    <div className="space-y-6">
      {/* Header + Filter Controls */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10 text-[#F59E0B] shrink-0">
              <Droplets className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Capacități fluide, uleiuri, cutii viteze, antigel & freon A/C ({rows.length})
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Cantități orientative cu filtru și norme OEM exacte pentru motoare uzuale din atelier.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-lg hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddForm ? 'Închide formular' : 'Adaugă capacitate / normă proprie'}</span>
            </button>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Caută motor, RN0720, DSG, R1234yf..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-lg text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>
        </div>

        {/* Brand Filter Bar */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {BRAND_GROUPS.map((group) => {
            const active = brandFilter === group;
            return (
              <button
                key={group}
                type="button"
                onClick={() => setBrandFilter(group)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                    : 'bg-[var(--dmy-inset)] text-zinc-400 border border-white/10 hover:text-white hover:border-white/25'
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>

        {/* Collapsible Custom Fluid Entry Form */}
        {showAddForm && (
          <div className="p-4 rounded-xl bg-[var(--dmy-inset)] border border-[#F59E0B]/40 space-y-3">
            <div className="text-xs font-semibold text-[#F59E0B]">
              Adaugă capacitate și specificație proprie pentru atelier
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Grup marcă</label>
                <select
                  value={fBrandGroup}
                  onChange={(e) => setFBrandGroup(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                >
                  {BRAND_GROUPS.filter((g) => g !== 'Toate').map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                  <option value="Alte mărci / Propriu">Alte mărci / Propriu</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Cod motor / Motorizare *</label>
                <input
                  type="text"
                  value={fEngineCode}
                  onChange={(e) => setFEngineCode(e.target.value)}
                  placeholder="ex: 2.0 EcoBlue (YLFS)"
                  className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Modele compatibile</label>
                <input
                  type="text"
                  value={fModels}
                  onChange={(e) => setFModels(e.target.value)}
                  placeholder="ex: Ford Transit Custom"
                  className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Cantitate ulei motor *</label>
                <input
                  type="text"
                  value={fOilCapacity}
                  onChange={(e) => setFOilCapacity(e.target.value)}
                  placeholder="ex: 9.0 L"
                  className="w-full px-3 py-1.5 text-xs font-mono bg-[var(--dmy-card)] border border-white/15 rounded text-[#F59E0B] focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Normă ulei & vâscozitate</label>
                <input
                  type="text"
                  value={fOilSpec}
                  onChange={(e) => setFOilSpec(e.target.value)}
                  placeholder="ex: 0W-30 WSS-M2C950-A"
                  className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Cutie viteze / Grup</label>
                <input
                  type="text"
                  value={fGearbox}
                  onChange={(e) => setFGearbox(e.target.value)}
                  placeholder="ex: Manuală 2.3 L 75W"
                  className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Antigel & capacitate</label>
                <input
                  type="text"
                  value={fCoolant}
                  onChange={(e) => setFCoolant(e.target.value)}
                  placeholder="ex: 8.5 L G12+"
                  className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Freon A/C (grame & tip)</label>
                <input
                  type="text"
                  value={fAc}
                  onChange={(e) => setFAc(e.target.value)}
                  placeholder="ex: 550 g R1234yf"
                  className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
              <div className="flex-1">
                <label className="block text-[11px] text-zinc-400 mb-1">Notă atelier (opțional)</label>
                <input
                  type="text"
                  value={fNotes}
                  onChange={(e) => setFNotes(e.target.value)}
                  placeholder="ex: Verifică nivelul la 40°C cu motorul pornit..."
                  className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <button
                type="button"
                onClick={handleSaveCustom}
                className="px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
              >
                Salvează specificație
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Fluid Cards Grid */}
      {rows.length === 0 ? (
        <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-10 text-center text-sm text-zinc-400">
          Nu s-a găsit nicio motorizare pentru filtrul curent. Poți adăuga o specificație proprie cu butonul de mai sus.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {rows.map((row) => (
            <article
              key={row.id}
              className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 space-y-4 hover:border-white/20 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#F59E0B]">
                      {row.brandGroup}
                    </span>
                    {row.isCustom && (
                      <span className="text-[10px] font-bold uppercase tracking-wide text-[#F59E0B] border border-[#F59E0B]/40 rounded px-1.5 py-0.5">
                        Propriu
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-white leading-snug">
                    {row.engineCode}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{row.models}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openPrintForRow(row)}
                    title="Printează fișă fluide A4"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold bg-[var(--dmy-inset)] text-zinc-200 border border-white/15 rounded-md hover:border-[#F59E0B] hover:text-[#F59E0B] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>A4</span>
                  </button>
                  {row.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustom(row.id)}
                      aria-label="Șterge specificație proprie"
                      className="p-1.5 text-zinc-500 hover:text-red-400 bg-[var(--dmy-inset)] border border-white/10 rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Structured Capacity Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Ulei motor & Normă OEM
                  </div>
                  <div className="font-mono text-sm font-bold text-[#F59E0B] tabular-nums">
                    {row.oilCapacity}
                  </div>
                  <div className="text-zinc-300 leading-relaxed">{row.oilSpec}</div>
                </div>

                <div className="p-3 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Cutie viteze / Transmisie / 4x4
                  </div>
                  <div className="text-zinc-200 leading-relaxed">{row.gearboxCapacity}</div>
                </div>

                <div className="p-3 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Antigel & Circuit răcire
                  </div>
                  <div className="text-zinc-200 leading-relaxed">{row.coolantCapacity}</div>
                </div>

                <div className="p-3 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Freon A/C & Lichid frână
                  </div>
                  <div className="font-mono text-xs font-semibold text-white">
                    {row.acRefrigerant}
                  </div>
                  <div className="text-zinc-400">{row.brakeFluid}</div>
                </div>
              </div>

              {row.notes && (
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-xs text-amber-200 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>{row.notes}</span>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <SchematicPrintModal data={printData} onClose={() => setPrintData(null)} />
    </div>
  );
}
