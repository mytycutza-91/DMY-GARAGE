import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CarFront,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  RotateCcw,
  Save,
  Search,
  Tractor,
  Truck,
} from 'lucide-react';
import {
  BODY_TYPES,
  BRANDS_MODELS,
  TRUCK_WMI_MAKES,
  WMI_PREFIXES,
  calcAutoDifficulty,
  decodeVinYear,
  getBrandsCatalogByKind,
  getDifficultyMultiplier,
  getVehicleShortName,
  normalizePlateOrVin,
  normalizeText,
} from '../data/catalog';
import type { SavedCar, VehicleCategory, VehicleForm } from '../types/garage';
import { BodyTypeSvg, CarBrandBadge } from './GarageSvgIcons';

interface VehiclePanelProps {
  vehicle: VehicleForm;
  onChange: (next: VehicleForm) => void;
  savedCars: SavedCar[];
  customModels: Record<string, string[]>;
  onAddCustomModel: (brand: string, model: string) => void;
  onSaveCar: () => void;
  onResetCar: () => void;
  onOpenSavedCars: () => void;
  showDifficulty?: boolean;
}

const VEHICLE_KINDS: { id: VehicleCategory; label: string; icon: typeof CarFront }[] = [
  { id: 'auto', label: 'Auto', icon: CarFront },
  { id: 'camion', label: 'Camioane', icon: Truck },
  { id: 'utilaj', label: 'Utilaje', icon: Tractor },
];

export function VehiclePanel({
  vehicle,
  onChange,
  savedCars,
  customModels,
  onAddCustomModel,
  onSaveCar,
  onResetCar,
  onOpenSavedCars,
  showDifficulty = true,
}: VehiclePanelProps) {
  const [showBrandPicker, setShowBrandPicker] = useState(false);
  const [showBodyPicker, setShowBodyPicker] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [addingModel, setAddingModel] = useState(false);
  const [newModelName, setNewModelName] = useState('');
  const [vinStatus, setVinStatus] = useState<string>('');
  const [vinLoading, setVinLoading] = useState(false);
  const lastDecodedVinRef = useRef<string>('');

  const activeCatalog = useMemo(
    () => getBrandsCatalogByKind(vehicle.vk),
    [vehicle.vk]
  );

  const allBrands = useMemo(
    () => Object.keys(activeCatalog).sort(),
    [activeCatalog]
  );

  const modelsForBrand = useMemo(() => {
    if (vehicle.brand === '__custom__') return [];
    const base = activeCatalog[vehicle.brand] || [];
    const extra = customModels[vehicle.brand] || [];
    return Array.from(new Set([...base, ...extra]));
  }, [vehicle.brand, activeCatalog, customModels]);

  const autoFactor = useMemo(() => calcAutoDifficulty(vehicle), [vehicle]);
  const activeFactor = useMemo(() => getDifficultyMultiplier(vehicle), [vehicle]);

  const updateField = <K extends keyof VehicleForm>(key: K, value: VehicleForm[K]) => {
    onChange({ ...vehicle, [key]: value });
  };

  const handleKindChange = (nextKind: VehicleCategory) => {
    const nextCatalog = getBrandsCatalogByKind(nextKind);
    const firstBrand = Object.keys(nextCatalog).sort()[0] || '__custom__';
    const firstModel = (nextCatalog[firstBrand] || [])[0] || '';
    onChange({
      ...vehicle,
      vk: nextKind,
      brand: firstBrand,
      model: firstModel,
      bodyType: nextKind === 'auto' ? vehicle.bodyType : '',
    });
  };

  const handleBrandChange = (nextBrand: string) => {
    if (nextBrand === '__custom__') {
      onChange({ ...vehicle, brand: '__custom__', model: '' });
      setShowBrandPicker(false);
      return;
    }
    const list = activeCatalog[nextBrand] || customModels[nextBrand] || [];
    onChange({
      ...vehicle,
      brand: nextBrand,
      model: list[0] || '',
    });
    setShowBrandPicker(false);
  };

  const handleAddModelSubmit = () => {
    const trimmed = newModelName.trim();
    if (!trimmed || vehicle.brand === '__custom__') return;
    onAddCustomModel(vehicle.brand, trimmed);
    onChange({ ...vehicle, model: trimmed });
    setNewModelName('');
    setAddingModel(false);
  };

  const runVinDecode = async (clean: string, currentVehicle: VehicleForm) => {
    if (clean.length !== 17) return;
    if (lastDecodedVinRef.current === clean) return;
    lastDecodedVinRef.current = clean;

    // 1) Check exact match in Saved Cars
    const exactCar = savedCars.find((c) => normalizePlateOrVin(c.f.vin) === clean);
    if (exactCar) {
      onChange({ ...currentVehicle, ...exactCar.f, vin: clean });
      setVinStatus(`✓ Mașină găsită în „Mașini salvate”: ${exactCar.name}`);
      return;
    }

    // 2) Instant WMI 3-char prefix + 10th-char VIN Year + similar saved VIN model prediction
    const wmiMake = WMI_PREFIXES[clean.slice(0, 3)];
    const yrFromVin = decodeVinYear(clean[9]);
    let working: VehicleForm = { ...currentVehicle, vin: clean };

    if (wmiMake && TRUCK_WMI_MAKES.has(wmiMake)) {
      working.vk = 'camion';
    }

    const catalogForKind = getBrandsCatalogByKind(working.vk);
    const findBrandInCatalog = (make: string) =>
      Object.keys(catalogForKind).find(
        (b) =>
          normalizeText(b).trim() === normalizeText(make).trim() ||
          normalizeText(make).includes(normalizeText(b).trim())
      );

    let localSummary: string[] = [];
    if (wmiMake) {
      const matchedBrand = findBrandInCatalog(wmiMake);
      const similarCar =
        savedCars.find((c) => normalizePlateOrVin(c.f.vin).slice(0, 8) === clean.slice(0, 8)) ||
        savedCars.find((c) => normalizePlateOrVin(c.f.vin).slice(0, 6) === clean.slice(0, 6));

      if (matchedBrand) {
        const modelsList = [
          ...(catalogForKind[matchedBrand] || []),
          ...(customModels[matchedBrand] || []),
        ];
        working.brand = matchedBrand;
        if (
          similarCar &&
          normalizeText(similarCar.f.brand).trim() === normalizeText(matchedBrand).trim() &&
          similarCar.f.model
        ) {
          working.model = similarCar.f.model;
          if (similarCar.f.variant && !working.variant) working.variant = similarCar.f.variant;
        } else if (!modelsList.includes(working.model)) {
          working.model = modelsList[0] || '';
        }
        localSummary.push(matchedBrand);
      } else {
        working.brand = '__custom__';
        working.ownBrand = wmiMake;
        localSummary.push(wmiMake);
      }

      if (yrFromVin && !working.year) {
        working.year = yrFromVin;
        localSummary.push(yrFromVin);
      }

      onChange(working);
      setVinStatus(
        `✓ Din VIN: ${localSummary.join(' · ')}. Verific și baza online pentru motorizare și model...`
      );
    } else {
      setVinStatus('Caut datele autovehiculului după VIN...');
    }

    // 3) Online NHTSA API enrichment
    setVinLoading(true);
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      const res = await fetch(
        `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${clean}?format=json`,
        { signal: controller.signal }
      );
      window.clearTimeout(timeout);
      const json = await res.json();
      const r = (json?.Results || [])[0] || {};
      const makeRaw = String(r.Make || '').trim();
      const modelRaw = String(r.Model || '').trim();
      const modelYear = String(r.ModelYear || '').trim();
      const dispL = Number(r.DisplacementL);
      const fuelRaw = `${r.FuelTypePrimary || ''} ${r.ElectrificationLevel || ''}`.toLowerCase();
      const transRaw = String(r.TransmissionStyle || '').toLowerCase();
      const doorsNum = Number(r.Doors);
      const bc = String(r.BodyClass || '').toLowerCase();

      if (!makeRaw && !modelRaw) {
        if (wmiMake) {
          setVinStatus(
            `✓ Din VIN (WMI): ${localSummary.join(' · ')}. Modelul nu apare în baza SUA — alege-l din listă.`
          );
        } else {
          setVinStatus('Nu am găsit date automate pentru acest VIN. Completează manual.');
        }
        return;
      }

      const targetCatalog = getBrandsCatalogByKind(working.vk);
      const matchedBrand =
        Object.keys(targetCatalog).find(
          (b) =>
            normalizeText(b).trim() === normalizeText(makeRaw).trim() ||
            normalizeText(makeRaw).includes(normalizeText(b).trim())
        ) ||
        Object.keys(BRANDS_MODELS).find(
          (b) =>
            normalizeText(b).trim() === normalizeText(makeRaw).trim() ||
            normalizeText(makeRaw).includes(normalizeText(b).trim())
        );

      const enriched: VehicleForm = { ...working };
      const gotParts: string[] = [];

      if (matchedBrand) {
        enriched.brand = matchedBrand;
        gotParts.push(matchedBrand);
        const mList = [
          ...(targetCatalog[matchedBrand] || BRANDS_MODELS[matchedBrand] || []),
          ...(customModels[matchedBrand] || []),
        ];
        const mdNorm = normalizeText(modelRaw).trim();
        const matchedModel = mList.find((m) => {
          const mn = normalizeText(m).trim();
          return mdNorm && mn && (mn.includes(mdNorm) || mdNorm.includes(mn));
        });
        if (matchedModel) {
          enriched.model = matchedModel;
          gotParts.push(matchedModel);
        } else if (modelRaw) {
          enriched.variant = enriched.variant || modelRaw;
        }
      } else if (makeRaw) {
        enriched.brand = '__custom__';
        enriched.ownBrand = makeRaw;
        enriched.ownModel = modelRaw;
        gotParts.push(`${makeRaw} ${modelRaw}`.trim());
      }

      if (modelYear) {
        enriched.year = modelYear;
        gotParts.push(modelYear);
      } else if (yrFromVin && !enriched.year) {
        enriched.year = yrFromVin;
      }

      if (dispL > 0 && !enriched.engine) {
        enriched.engine = `${dispL.toFixed(1)}L`;
      }

      if (!enriched.fuel) {
        if (/hybrid|phev|hev/.test(fuelRaw)) enriched.fuel = 'Hybrid';
        else if (/diesel/.test(fuelRaw)) enriched.fuel = 'Diesel';
        else if (/electric/.test(fuelRaw)) enriched.fuel = 'Electric';
        else if (/gasoline|petrol/.test(fuelRaw)) enriched.fuel = 'Benzină';
      }

      if (!enriched.gearbox) {
        if (/manual/.test(transRaw)) enriched.gearbox = 'Manuală';
        else if (/auto|cvt|dual/.test(transRaw)) enriched.gearbox = 'Automată';
      }

      if (!enriched.doors && doorsNum >= 2) {
        enriched.doors = doorsNum <= 3 ? '2/3' : doorsNum <= 5 ? '4/5' : '';
      }

      if (!enriched.bodyType && working.vk === 'auto' && bc) {
        if (/pickup/.test(bc)) enriched.bodyType = 'Pickup';
        else if (/sport utility|crossover|suv/.test(bc)) enriched.bodyType = 'SUV';
        else if (/hatchback/.test(bc)) enriched.bodyType = 'Hatchback';
        else if (/wagon|estate/.test(bc)) enriched.bodyType = 'Break (combi)';
        else if (/minivan|mpv/.test(bc)) enriched.bodyType = 'Monovolum';
        else if (/convertible|cabriolet|roadster/.test(bc)) enriched.bodyType = 'Cabrio';
        else if (/coupe/.test(bc)) enriched.bodyType = 'Coupe';
        else if (/sedan|saloon/.test(bc)) enriched.bodyType = 'Berlină';
        else if (/van|truck/.test(bc)) enriched.bodyType = 'Utilitară';
      }

      onChange(enriched);
      setVinStatus(`✓ Date găsite din VIN: ${gotParts.join(' · ')}. Verifică-le.`);
    } catch {
      if (!wmiMake) {
        setVinStatus('Nu pot verifica VIN-ul online acum. Completează manual.');
      } else {
        setVinStatus(`✓ Din VIN (WMI): ${localSummary.join(' · ')}. Verifică modelul.`);
      }
    } finally {
      setVinLoading(false);
    }
  };

  useEffect(() => {
    if (vehicle.vin.length < 17) {
      lastDecodedVinRef.current = '';
      if (!vehicle.vin) setVinStatus('');
    }
  }, [vehicle.vin]);

  return (
    <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
      {/* Header row with category switcher and quick fleet actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-base font-semibold text-white">01. Date vehicul & client</h2>
          <div className="flex items-center gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
            {VEHICLE_KINDS.map((kind) => {
              const Icon = kind.icon;
              const active = vehicle.vk === kind.id;
              return (
                <button
                  key={kind.id}
                  type="button"
                  onClick={() => handleKindChange(kind.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{kind.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenSavedCars}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-[var(--dmy-inset)] border border-white/15 rounded-md hover:border-white/30 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Mașini salvate ({savedCars.length})</span>
          </button>

          <button
            type="button"
            onClick={onSaveCar}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-[var(--dmy-inset)] border border-white/15 rounded-md hover:border-[#F59E0B] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Salvează mașina</span>
          </button>

          <button
            type="button"
            onClick={() => {
              lastDecodedVinRef.current = '';
              setVinStatus('');
              onResetCar();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-400 bg-[var(--dmy-inset)] border border-white/10 rounded-md hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Resetează</span>
          </button>
        </div>
      </div>

      {/* Primary Vehicle Fields Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label htmlFor="veh-plate" className="block text-xs font-medium text-zinc-400 mb-1.5">
            Nr. înmatriculare
          </label>
          <input
            id="veh-plate"
            type="text"
            value={vehicle.plate}
            onChange={(e) => updateField('plate', e.target.value.toUpperCase())}
            placeholder="ex. SB 12 ABC"
            className="w-full px-3 py-2 text-sm font-mono uppercase bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
          />
        </div>

        <div>
          <label htmlFor="veh-client" className="block text-xs font-medium text-zinc-400 mb-1.5">
            Nume client
          </label>
          <input
            id="veh-client"
            type="text"
            value={vehicle.clientName}
            onChange={(e) => updateField('clientName', e.target.value)}
            placeholder="ex. Ion Popescu"
            className="w-full px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
          />
        </div>

        <div>
          <label htmlFor="veh-vin" className="block text-xs font-medium text-zinc-400 mb-1.5">
            Serie șasiu (VIN · 17 caractere)
          </label>
          <div className="relative">
            <input
              id="veh-vin"
              type="text"
              maxLength={17}
              value={vehicle.vin}
              onChange={(e) => {
                const clean = e.target.value
                  .toUpperCase()
                  .replace(/[^A-Z0-9]/g, '')
                  .slice(0, 17);
                if (clean === '') {
                  onChange({
                    ...vehicle,
                    vin: '',
                    brand: 'Volkswagen',
                    model: 'Golf',
                    engine: '',
                    gearbox: '',
                    year: '',
                    plate: '',
                  });
                  setVinStatus('');
                  lastDecodedVinRef.current = '';
                } else {
                  const next = { ...vehicle, vin: clean };
                  onChange(next);
                  if (clean.length === 17) {
                    void runVinDecode(clean, next);
                  }
                }
              }}
              placeholder="La 17 caractere completează automat"
              className="w-full px-3 py-2 pr-9 text-sm font-mono uppercase bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
            />
            <button
              type="button"
              onClick={() => {
                if (vehicle.vin.length === 17) {
                  lastDecodedVinRef.current = '';
                  void runVinDecode(vehicle.vin, vehicle);
                }
              }}
              aria-label="Caută VIN"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <Search
                className={`w-4 h-4 ${
                  vinLoading ? 'text-[#F59E0B]' : 'text-zinc-400 hover:text-white'
                }`}
              />
            </button>
          </div>
          {vinStatus && <p className="mt-1 text-[11px] text-[#F59E0B] leading-snug">{vinStatus}</p>}
        </div>

        <div>
          <label htmlFor="veh-odo" className="block text-xs font-medium text-zinc-400 mb-1.5">
            {vehicle.vk === 'utilaj' ? 'Ore funcționare' : 'Kilometraj (km)'}
          </label>
          <input
            id="veh-odo"
            type="number"
            inputMode="numeric"
            value={vehicle.mileage}
            onChange={(e) => updateField('mileage', e.target.value)}
            placeholder={vehicle.vk === 'utilaj' ? 'ex. 4200' : 'ex. 185000'}
            className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
          />
        </div>
      </div>

      {/* Brand Logo Badge + Brand/Model/Engine/Year/Drivetrain */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
        <div className="lg:col-span-4">
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="veh-brand" className="text-xs font-medium text-zinc-400">
              Marcă
            </label>
            <button
              type="button"
              onClick={() => setShowBrandPicker((prev) => !prev)}
              className="text-[11px] font-medium text-[#F59E0B] hover:underline cursor-pointer"
            >
              {showBrandPicker ? 'Ascunde siglele' : 'Alege după siglă'}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <CarBrandBadge
              brand={vehicle.brand === '__custom__' ? vehicle.ownBrand : vehicle.brand}
              size="md"
            />
            <select
              id="veh-brand"
              value={vehicle.brand}
              onChange={(e) => handleBrandChange(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
            >
              {allBrands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
              <option value="__custom__">Altă marcă (scriu manual)</option>
            </select>
          </div>
        </div>

        {vehicle.brand === '__custom__' ? (
          <>
            <div className="lg:col-span-2">
              <label htmlFor="veh-own-b" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Marcă (manual)
              </label>
              <input
                id="veh-own-b"
                type="text"
                value={vehicle.ownBrand}
                onChange={(e) => updateField('ownBrand', e.target.value)}
                placeholder="ex. Iveco"
                className="w-full px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="veh-own-m" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Model (manual)
              </label>
              <input
                id="veh-own-m"
                type="text"
                value={vehicle.ownModel}
                onChange={(e) => updateField('ownModel', e.target.value)}
                placeholder="ex. Daily"
                className="w-full px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </>
        ) : (
          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="veh-model" className="text-xs font-medium text-zinc-400">
                Model
              </label>
              <button
                type="button"
                onClick={() => setAddingModel((prev) => !prev)}
                className="text-[11px] text-[#F59E0B] hover:underline cursor-pointer"
              >
                {addingModel ? 'Anulează' : '+ Model nou'}
              </button>
            </div>
            {addingModel ? (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newModelName}
                  onChange={(e) => setNewModelName(e.target.value)}
                  placeholder="Nume model"
                  className="w-full px-2.5 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
                />
                <button
                  type="button"
                  onClick={handleAddModelSubmit}
                  className="px-3 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md whitespace-nowrap cursor-pointer"
                >
                  OK
                </button>
              </div>
            ) : (
              <select
                id="veh-model"
                value={vehicle.model}
                onChange={(e) => updateField('model', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              >
                {modelsForBrand.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <div className={vehicle.brand === '__custom__' ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <label htmlFor="veh-eng" className="block text-xs font-medium text-zinc-400 mb-1.5">
            Motorizare
          </label>
          <input
            id="veh-eng"
            type="text"
            value={vehicle.engine}
            onChange={(e) => updateField('engine', e.target.value)}
            placeholder="ex. 1.5 dCi / 2.0 TDI"
            className="w-full px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
          />
        </div>

        <div className="lg:col-span-2 grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="veh-yr" className="block text-xs font-medium text-zinc-400 mb-1.5">
              An
            </label>
            <input
              id="veh-yr"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={vehicle.year}
              onChange={(e) => updateField('year', e.target.value)}
              placeholder="2018"
              className="w-full px-2.5 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
            />
          </div>

          <div>
            <label htmlFor="veh-dt" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Tracțiune
            </label>
            <select
              id="veh-dt"
              value={vehicle.drivetrain}
              onChange={(e) => updateField('drivetrain', e.target.value as '4x2' | '4x4')}
              className="w-full px-2 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
            >
              <option value="4x2">4x2</option>
              <option value="4x4">4x4</option>
            </select>
          </div>
        </div>
      </div>

      {/* Expandable Brand Logo Grid (from original app) */}
      {showBrandPicker && (
        <div className="p-4 rounded-xl bg-[var(--dmy-inset)] border border-white/10 space-y-3">
          <div className="text-xs font-medium text-zinc-400">
            Selectează marca ({vehicle.vk === 'camion' ? 'Camioane' : vehicle.vk === 'utilaj' ? 'Utilaje' : 'Autoturisme'}):
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9 gap-2">
            {allBrands.map((b) => {
              const active = vehicle.brand === b;
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => handleBrandChange(b)}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border text-center transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#171A20] border-[#F59E0B] text-white'
                      : 'bg-[var(--dmy-card)] border-white/10 text-zinc-300 hover:border-white/30'
                  }`}
                >
                  <CarBrandBadge brand={b} size="md" />
                  <span className="text-[11px] font-medium leading-tight truncate w-full">
                    {b}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Visual Body Type Silhouette Selector (Auto only) + Difficulty & Extra Specs */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex flex-wrap items-center gap-4">
          {vehicle.vk === 'auto' && (
            <button
              type="button"
              onClick={() => setShowBodyPicker((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-[var(--dmy-inset)] border border-white/15 rounded-md text-zinc-200 hover:border-[#F59E0B] transition-colors cursor-pointer"
            >
              {vehicle.bodyType ? (
                <>
                  <BodyTypeSvg type={vehicle.bodyType} width={32} className="text-[#F59E0B]" />
                  <span>{vehicle.bodyType}</span>
                </>
              ) : (
                <span>Tip caroserie (siluetă)</span>
              )}
              {showBodyPicker ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            <span>Cutie, combustibil, valabilitate ofertă</span>
          </button>
        </div>

        {showDifficulty && (
          <div className="flex items-center gap-2.5">
            <label htmlFor="veh-dif" className="text-xs text-zinc-400">
              Dificultate:
            </label>
            <select
              id="veh-dif"
              value={vehicle.difficulty}
              onChange={(e) => updateField('difficulty', e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
            >
              <option value="auto">
                Auto ({getVehicleShortName(vehicle) || 'auto'}: ×{autoFactor.toFixed(2).replace('.', ',')})
              </option>
              <option value="0.85">Mai ușoară (×0,85)</option>
              <option value="1">Normală (×1,00)</option>
              <option value="1.25">Mai grea (×1,25)</option>
              <option value="1.5">Foarte grea / ruginită (×1,50)</option>
            </select>
            <span className="font-mono text-xs text-[#F59E0B] tabular-nums">
              ×{activeFactor.toFixed(2).replace('.', ',')}
            </span>
          </div>
        )}
      </div>

      {vehicle.vk === 'auto' && showBodyPicker && (
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2 p-3 rounded-xl bg-[var(--dmy-inset)] border border-white/10">
          {BODY_TYPES.map((bt) => {
            const active = vehicle.bodyType === bt;
            return (
              <button
                key={bt}
                type="button"
                onClick={() => {
                  updateField('bodyType', active ? '' : bt);
                  if (!active) setShowBodyPicker(false);
                }}
                className={`flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F59E0B] text-[#0A0B0D] border-[#F59E0B] font-semibold'
                    : 'bg-[var(--dmy-card)] text-zinc-300 border-white/10 hover:border-white/30'
                }`}
              >
                <BodyTypeSvg type={bt} width={54} />
                <span className="text-[11px] leading-tight text-center">{bt}</span>
              </button>
            );
          })}
        </div>
      )}

      {showAdvanced && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-3 border-t border-white/10">
          <div>
            <label htmlFor="veh-var" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Generație / Variantă
            </label>
            <input
              id="veh-var"
              type="text"
              value={vehicle.variant}
              onChange={(e) => updateField('variant', e.target.value)}
              placeholder="ex. VII / Facelift"
              className="w-full px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
            />
          </div>

          <div>
            <label htmlFor="veh-gb" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Cutie viteze
            </label>
            <select
              id="veh-gb"
              value={vehicle.gearbox}
              onChange={(e) => updateField('gearbox', e.target.value as VehicleForm['gearbox'])}
              className="w-full px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
            >
              <option value="">—</option>
              <option value="Manuală">Manuală</option>
              <option value="Automată">Automată</option>
            </select>
          </div>

          <div>
            <label htmlFor="veh-fuel" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Combustibil
            </label>
            <select
              id="veh-fuel"
              value={vehicle.fuel}
              onChange={(e) => updateField('fuel', e.target.value as VehicleForm['fuel'])}
              className="w-full px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
            >
              <option value="">—</option>
              <option value="Benzină">Benzină</option>
              <option value="Diesel">Diesel</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Electric">Electric</option>
            </select>
          </div>

          {vehicle.vk === 'auto' && (
            <div>
              <label htmlFor="veh-dr" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Nr. uși
              </label>
              <select
                id="veh-dr"
                value={vehicle.doors}
                onChange={(e) => updateField('doors', e.target.value as VehicleForm['doors'])}
                className="w-full px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              >
                <option value="">—</option>
                <option value="2/3">2/3</option>
                <option value="4/5">4/5</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="veh-exp" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Ofertă valabilă până la
            </label>
            <input
              id="veh-exp"
              type="date"
              value={vehicle.validUntil}
              onChange={(e) => updateField('validUntil', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
            />
          </div>
        </div>
      )}
    </section>
  );
}
