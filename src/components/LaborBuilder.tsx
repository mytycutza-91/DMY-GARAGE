import { useDeferredValue, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  CONSUMABLES_CATALOG,
  LABOR_CATALOG,
  WHEEL_LABELS,
  calcLaborQuote,
  detectWheelPositions,
  formatHoursMinutes,
  getAllCatalogMatches,
  getVehicleFullName,
  guessCatalogIndex,
  itemUnits,
  nextServiceText,
  normalizePlateOrVin,
  normalizeText,
  round5Min,
  type CatalogCategory,
} from '../data/catalog';
import type {
  ConsumableItem,
  GarageSettings,
  SavedCustomWork,
  SavedOffer,
  VehicleForm,
  WorkItem,
} from '../types/garage';
import { CATALOG_CATEGORIES, inferOfferKind } from '../utils/storage';
import { getVehiclePaidInspections } from '../utils/inspections';
import { WheelChassisSvg } from './GarageSvgIcons';

interface LaborBuilderProps {
  vehicle: VehicleForm;
  activeCarId?: string | null;
  items: WorkItem[];
  onChangeItems: (next: WorkItem[]) => void;
  consumables: ConsumableItem[];
  onChangeConsumables: (next: ConsumableItem[]) => void;
  settings: GarageSettings;
  onChangeSettings: (next: GarageSettings) => void;
  customWorks: Record<string, SavedCustomWork>;
  onSaveCustomWork: (work: SavedCustomWork) => void;
  savedOffers: SavedOffer[];
  deductedKeys: Record<string, boolean>;
  onToggleDeductKey: (key: string) => void;
  extraMinutes: number;
  onChangeExtraMinutes: (m: number) => void;
  extraReason: string;
  onChangeExtraReason: (s: string) => void;
  electricMinutes: number;
  onChangeElectricMinutes: (m: number) => void;
  electricReason: string;
  onChangeElectricReason: (s: string) => void;
  travelEnabled: boolean;
  onChangeTravelEnabled: (b: boolean) => void;
  travelKm: number;
  onChangeTravelKm: (km: number) => void;
  discountEnabled: boolean;
  onChangeDiscountEnabled: (b: boolean) => void;
  discountPercent: number;
  onChangeDiscountPercent: (pct: number) => void;
  onOpenDocument: () => void;
  onImportPartsOffers?: (offers: SavedOffer[], mode: 'append' | 'replace') => void;
  onNotify: (msg: string) => void;
}

export function LaborBuilder({
  vehicle,
  activeCarId,
  items,
  onChangeItems,
  consumables,
  onChangeConsumables,
  settings,
  onChangeSettings,
  customWorks,
  onSaveCustomWork,
  savedOffers,
  deductedKeys,
  onToggleDeductKey,
  extraMinutes,
  onChangeExtraMinutes,
  extraReason,
  onChangeExtraReason,
  electricMinutes,
  onChangeElectricMinutes,
  electricReason,
  onChangeElectricReason,
  travelEnabled,
  onChangeTravelEnabled,
  travelKm,
  onChangeTravelKm,
  discountEnabled,
  onChangeDiscountEnabled,
  discountPercent,
  onChangeDiscountPercent,
  onOpenDocument,
  onImportPartsOffers,
  onNotify,
}: LaborBuilderProps) {
  const [catFilter, setCatFilter] = useState<'Toate' | CatalogCategory>('Toate');
  const [catSearch, setCatSearch] = useState('');
  const [catalogCollapsed, setCatalogCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('dmy_catalog_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [freeText, setFreeText] = useState('');
  const [freeHours, setFreeHours] = useState('1.0');
  const [activeSugIdx, setActiveSugIdx] = useState(0);
  const [customConsName, setCustomConsName] = useState('');
  const [customConsPrice, setCustomConsPrice] = useState('');
  const [showPartsPicker, setShowPartsPicker] = useState(false);
  const [pickedPartsOfferIds, setPickedPartsOfferIds] = useState<string[]>([]);
  const [showSentParts, setShowSentParts] = useState(false);

  const savedPartsOffers = useMemo(() => {
    const activePlate = normalizePlateOrVin(vehicle.plate);
    const activeVin = normalizePlateOrVin(vehicle.vin);
    return savedOffers
      .filter((o) => {
        if (inferOfferKind(o.d) !== 'pt' || (o.d.lines?.length || 0) === 0) return false;
        if (!showSentParts && o.sentToLabor) return false;
        return true;
      })
      .sort((a, b) => {
        const aMatch =
          (activePlate && normalizePlateOrVin(a.d.plate) === activePlate) ||
          (activeVin && normalizePlateOrVin(a.d.vin) === activeVin) ||
          (activeCarId && a.carId === activeCarId)
            ? 1
            : 0;
        const bMatch =
          (activePlate && normalizePlateOrVin(b.d.plate) === activePlate) ||
          (activeVin && normalizePlateOrVin(b.d.vin) === activeVin) ||
          (activeCarId && b.carId === activeCarId)
            ? 1
            : 0;
        if (aMatch !== bMatch) return bMatch - aMatch;
        return new Date(b.ts).getTime() - new Date(a.ts).getTime();
      });
  }, [savedOffers, vehicle.plate, vehicle.vin, activeCarId, showSentParts]);

  const toggleCatalogCollapsed = () => {
    setCatalogCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('dmy_catalog_collapsed', next ? '1' : '0');
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  // Matching paid inspections (Constatări) for this plate, VIN, or carId
  const { available: matchedPaidInspections, alreadyUsed: usedPaidInspections } = useMemo(
    () => getVehiclePaidInspections(savedOffers, vehicle.plate, vehicle.vin, activeCarId),
    [vehicle.plate, vehicle.vin, activeCarId, savedOffers]
  );

  const deductionAmount = useMemo(
    () =>
      matchedPaidInspections.reduce(
        (sum, item) => (deductedKeys[item.key] ? sum + item.price : sum),
        0
      ),
    [matchedPaidInspections, deductedKeys]
  );

  const calc = useMemo(
    () =>
      calcLaborQuote({
        vehicle,
        items,
        consumables,
        settings,
        extraMinutes,
        electricMinutes,
        travelEnabled,
        travelKm,
        discountEnabled,
        discountPercent,
        deductionAmount,
      }),
    [
      vehicle,
      items,
      consumables,
      settings,
      extraMinutes,
      electricMinutes,
      travelEnabled,
      travelKm,
      discountEnabled,
      discountPercent,
      deductionAmount,
    ]
  );

  const deferredCatSearch = useDeferredValue(catSearch);
  const deferredFreeText = useDeferredValue(freeText);

  const filteredCatalog = useMemo(() => {
    const q = normalizeText(deferredCatSearch).trim();
    return LABOR_CATALOG.filter((entry) => {
      if (catFilter !== 'Toate' && entry.category !== catFilter) return false;
      if (!q) return true;
      return normalizeText(entry.name).includes(q);
    });
  }, [catFilter, deferredCatSearch]);

  type LiveSuggestion =
    | { kind: 'catalog'; ci: number; label: string; hours: number; note: string; category: string }
    | { kind: 'custom'; key: string; label: string; hours: number; note: string };

  const liveSuggestions = useMemo<LiveSuggestion[]>(() => {
    const raw = deferredFreeText.trim();
    const q = normalizeText(raw).trim();
    if (!q) return [];

    const out: LiveSuggestion[] = [];
    const seen = new Set<string>();

    Object.keys(customWorks).forEach((k) => {
      if (normalizeText(k).includes(q)) {
        const cw = customWorks[k];
        seen.add(normalizeText(cw.part));
        out.push({
          kind: 'custom',
          key: k,
          label: cw.part,
          hours: cw.h,
          note: cw.note || 'Lucrare salvată de tine',
        });
      }
    });

    const catMatches = getAllCatalogMatches(raw);
    catMatches.forEach((entry) => {
      const norm = normalizeText(entry.name);
      if (!seen.has(norm)) {
        seen.add(norm);
        out.push({
          kind: 'catalog',
          ci: entry.ci,
          label: entry.name,
          hours: entry.hours,
          note: entry.note || entry.category,
          category: entry.category,
        });
      }
    });

    return out.slice(0, 8);
  }, [deferredFreeText, customWorks]);

  const addSuggestionImmediately = (sug: LiveSuggestion) => {
    if (sug.kind === 'custom') {
      const cw = customWorks[sug.key];
      if (!cw) return;
      onChangeItems([
        ...items,
        {
          uid: `cu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          cu: sug.key,
          part: cw.part,
          h: cw.h,
          pos: cw.pos,
          grp: cw.grp,
          c: detectWheelPositions(freeText, [1, 1, 0, 0]),
          note: cw.note,
          cx: 0,
          ai: 1,
        },
      ]);
      setFreeText('');
      setActiveSugIdx(0);
      onNotify(`Adăugat: ${cw.part}`);
      return;
    }

    const entry = LABOR_CATALOG[sug.ci];
    if (!entry) return;
    const defaultWheels: [number, number, number, number] =
      entry.defaultAxle === 's' ? [0, 0, 1, 1] : [1, 1, 0, 0];
    const detectedWheels = detectWheelPositions(freeText, defaultWheels);

    const existingIdx = items.findIndex((x) => x.ci === entry.ci);
    if (existingIdx >= 0) {
      if (items[existingIdx].pos === 'c') {
        const updated = items.map((it, idx) =>
          idx === existingIdx
            ? {
                ...it,
                c: it.c.map((v, k) => (v || detectedWheels[k] ? 1 : 0)) as [
                  number,
                  number,
                  number,
                  number,
                ],
              }
            : it
        );
        onChangeItems(updated);
      } else {
        onNotify(`${entry.name} este deja în listă.`);
      }
    } else {
      onChangeItems([
        ...items,
        {
          uid: `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          ci: entry.ci,
          part: entry.name,
          h: entry.hours,
          pos: entry.pos,
          grp: entry.grp,
          c: detectedWheels,
          note: entry.note,
          cx: 0,
          ai: 0,
        },
      ]);
      onNotify(`Adăugat: ${entry.name}`);
    }
    setFreeText('');
    setActiveSugIdx(0);
  };

  const toggleCatalogItem = (ci: number) => {
    const existingIdx = items.findIndex((x) => x.ci === ci);
    if (existingIdx >= 0) {
      onChangeItems(items.filter((_, i) => i !== existingIdx));
      return;
    }
    const entry = LABOR_CATALOG[ci];
    const defaultWheels: [number, number, number, number] =
      entry.defaultAxle === 's' ? [0, 0, 1, 1] : [1, 1, 0, 0];
    onChangeItems([
      ...items,
      {
        uid: `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        ci,
        part: entry.name,
        h: entry.hours,
        pos: entry.pos,
        grp: entry.grp,
        c: defaultWheels,
        note: entry.note,
        cx: 0,
        ai: 0,
      },
    ]);
  };

  const toggleSavedCustomWork = (key: string) => {
    const existingIdx = items.findIndex((x) => x.cu === key);
    if (existingIdx >= 0) {
      onChangeItems(items.filter((_, i) => i !== existingIdx));
      return;
    }
    const cw = customWorks[key];
    if (!cw) return;
    onChangeItems([
      ...items,
      {
        uid: `cu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        cu: key,
        part: cw.part,
        h: cw.h,
        pos: cw.pos,
        grp: cw.grp,
        c: [1, 1, 0, 0],
        note: cw.note,
        cx: 0,
        ai: 1,
      },
    ]);
  };

  const handleAddFreeWork = () => {
    const lines = freeText
      .split(/[\n;,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      onNotify('Scrie cel puțin o lucrare sau piesă de adăugat.');
      return;
    }

    const nextItems = [...items];
    const manualHours = Math.max(0.1, parseFloat(freeHours) || 1);

    lines.forEach((line) => {
      const idx = guessCatalogIndex(line);
      if (idx >= 0) {
        const entry = LABOR_CATALOG[idx];
        const existing = nextItems.find((x) => x.ci === idx);
        const posArr = detectWheelPositions(line, entry.defaultAxle === 's' ? [0, 0, 1, 1] : [1, 1, 0, 0]);
        if (existing) {
          if (existing.pos === 'c') {
            existing.c = existing.c.map((v, k) => (v || posArr[k] ? 1 : 0)) as [
              number,
              number,
              number,
              number,
            ];
          }
        } else {
          nextItems.push({
            uid: `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            ci: idx,
            part: entry.name,
            h: entry.hours,
            pos: entry.pos,
            grp: entry.grp,
            c: posArr,
            note: entry.note,
            cx: 0,
            ai: 0,
          });
        }
        return;
      }

      const cuMatchKey = Object.keys(customWorks).find(
        (k) => normalizeText(k).trim() === normalizeText(line).trim()
      );
      if (cuMatchKey) {
        if (!nextItems.some((x) => x.cu === cuMatchKey)) {
          const cw = customWorks[cuMatchKey];
          nextItems.push({
            uid: `cu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            cu: cuMatchKey,
            part: cw.part,
            h: cw.h,
            pos: cw.pos,
            grp: cw.grp,
            c: [1, 1, 0, 0],
            note: cw.note,
            cx: 0,
            ai: 1,
          });
        }
        return;
      }

      const newWork: SavedCustomWork = {
        part: line,
        h: manualHours,
        pos: 'o',
        grp: 'nimic',
        note: '',
      };
      onSaveCustomWork(newWork);
      nextItems.push({
        uid: `cu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        cu: line,
        part: line,
        h: manualHours,
        pos: 'o',
        grp: 'nimic',
        c: [1, 1, 0, 0],
        note: '',
        cx: 0,
        ai: 1,
      });
    });

    onChangeItems(nextItems);
    setFreeText('');
    onNotify(`${lines.length} ${lines.length === 1 ? 'lucrare adăugată' : 'lucrări adăugate'}.`);
  };

  const updateItemMinutes = (uid: string, totalMinutes: number) => {
    const safeMin = Math.max(0, totalMinutes);
    onChangeItems(
      items.map((it) => {
        if (it.uid !== uid) return it;
        const nextH = safeMin / 60;
        if (it.cu && customWorks[it.cu]) {
          onSaveCustomWork({ ...customWorks[it.cu], h: nextH });
        }
        return { ...it, h: nextH };
      })
    );
  };

  const toggleItemWheel = (uid: string, wheelIdx: number) => {
    onChangeItems(
      items.map((it) => {
        if (it.uid !== uid) return it;
        const c = [...it.c] as [number, number, number, number];
        c[wheelIdx] = c[wheelIdx] ? 0 : 1;
        return { ...it, c };
      })
    );
  };

  const toggleItemAxle = (uid: string, axle: 'f' | 's') => {
    onChangeItems(
      items.map((it) => {
        if (it.uid !== uid) return it;
        const c = [...it.c] as [number, number, number, number];
        const pair = axle === 'f' ? [0, 1] : [2, 3];
        const bothOn = c[pair[0]] && c[pair[1]];
        pair.forEach((k) => {
          c[k] = bothOn ? 0 : 1;
        });
        return { ...it, c };
      })
    );
  };

  const toggleCatalogConsumable = (ci: number) => {
    const idx = consumables.findIndex((c) => c.ci === ci);
    if (idx >= 0) {
      onChangeConsumables(consumables.filter((_, i) => i !== idx));
      return;
    }
    const base = CONSUMABLES_CATALOG[ci];
    const remembered = settings.cp[base.name];
    onChangeConsumables([
      ...consumables,
      {
        uid: `cons_${Date.now()}_${ci}`,
        ci,
        name: base.name,
        qty: 1,
        unit: base.unit,
        price: remembered !== undefined ? remembered : base.price,
      },
    ]);
  };

  const handleAddCustomConsumable = () => {
    const price = parseFloat(customConsPrice) || 0;
    const name = customConsName.trim() || (price > 0 ? 'Consumabile' : '');
    if (!name && price <= 0) return;
    onChangeConsumables([
      ...consumables,
      {
        uid: `cons_${Date.now()}`,
        name,
        qty: 1,
        unit: 'buc',
        price,
      },
    ]);
    setCustomConsName('');
    setCustomConsPrice('');
  };

  const handleCopyText = async () => {
    const carLabel = getVehicleFullName(vehicle) || 'Vehicul';
    const workLines = items.map((it) => {
      const u = itemUnits(it);
      const wh = round5Min(it.h * u * (it.ai ? 1 : calc.factor));
      const posStr =
        it.pos === 'c'
          ? ` (${WHEEL_LABELS.filter((_, k) => it.c[k]).join(', ') || '?'})`
          : '';
      const rev = nextServiceText(it);
      return `• ${it.part}${posStr} – ${formatHoursMinutes(wh)} (${Math.round(wh * settings.rate)} lei)${rev ? ` [${rev}]` : ''}`;
    });

    const text = [
      `DMY GARAGE · Ofertă Manoperă`,
      `Auto: ${carLabel}`,
      vehicle.plate ? `Nr. înmatriculare: ${vehicle.plate}` : '',
      vehicle.vin ? `Serie șasiu: ${vehicle.vin}` : '',
      vehicle.clientName ? `Client: ${vehicle.clientName}` : '',
      vehicle.mileage ? `Km: ${Number(vehicle.mileage).toLocaleString('ro-RO')}` : '',
      '',
      ...workLines,
      calc.sharedHours > 0
        ? `• Timp comun (${calc.wheelsText || 'acces'}): ${formatHoursMinutes(calc.sharedHours)} (${Math.round(calc.sharedHours * settings.rate)} lei)`
        : '',
      calc.extraHours > 0
        ? `• Timp suplimentar${extraReason ? ` (${extraReason})` : ''}: ${formatHoursMinutes(calc.extraHours)}`
        : '',
      calc.electricPrice > 0
        ? `• Manoperă electrică${electricReason ? ` (${electricReason})` : ''}: ${Math.round(calc.electricPrice)} lei`
        : '',
      consumables.length > 0
        ? `• Consumabile: ${consumables.map((c) => `${c.name}${c.qty !== 1 ? ` ×${c.qty}` : ''}`).join(', ')} – ${Math.round(calc.consumablesPrice)} lei`
        : '',
      calc.travelPrice > 0 ? `• Deplasare: ${Math.round(calc.travelPrice)} lei` : '',
      calc.deductionPrice > 0 ? `• Constatare achitată scăzută: -${calc.deductionPrice} lei` : '',
      calc.discountPrice > 0 ? `• Reducere ${discountPercent}%: -${calc.discountPrice} lei` : '',
      '',
      `TOTAL: ${calc.totalPrice} lei (piesele nu sunt incluse)`,
    ]
      .filter((line) => line !== undefined && line !== '')
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      onNotify('Oferta a fost copiată în clipboard.');
    } catch {
      onNotify('Nu am putut accesa clipboard-ul. Folosește Previzualizare PDF.');
    }
  };

  const customWorkKeys = Object.keys(customWorks);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left 8 columns: Catalog, Selected Works, Consumables & Extras */}
      <div className="xl:col-span-8 space-y-6">
        {matchedPaidInspections.length > 0 && (
          <section className="bg-[#F59E0B]/10 border border-[#F59E0B]/60 rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#F59E0B]">
                Constatare achitată disponibilă pentru scădere (o singură dată)
              </div>
            </div>
            <div className="space-y-2">
              {matchedPaidInspections.map((item) => {
                const checked = !!deductedKeys[item.key];
                return (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[var(--dmy-inset)] border border-white/10 text-xs text-zinc-100 cursor-pointer hover:border-[#F59E0B]/60"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleDeductKey(item.key)}
                        className="accent-[#F59E0B] w-4 h-4"
                      />
                      <span>
                        Scade {item.label} ({item.date})
                      </span>
                    </span>
                    <span className="font-mono font-bold text-emerald-400">
                      −{item.price} lei
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        )}

        {matchedPaidInspections.length === 0 && usedPaidInspections.length > 0 && (
          <div className="px-4 py-2.5 rounded-lg bg-[var(--dmy-card)] border border-white/10 text-xs text-zinc-400">
            Constatarea achitată ({usedPaidInspections.map((u) => `${u.date} · ${u.price} lei`).join(', ')}) a fost deja scăzută pe o ofertă de manoperă anterioară. Dacă ștergi acea manoperă, constatarea redevine activă.
          </div>
        )}

        {/* Frequent Works Catalog (collapsible + smart live suggestions) */}
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-semibold text-white">
                02. Catalog lucrări frecvente ({LABOR_CATALOG.length})
              </h2>
              <button
                type="button"
                onClick={toggleCatalogCollapsed}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[var(--dmy-inset)] text-zinc-200 border border-white/15 rounded-md hover:border-[#F59E0B] hover:text-[#F59E0B] transition-colors cursor-pointer whitespace-nowrap"
              >
                {catalogCollapsed ? (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Arată catalogul</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Ascunde catalogul</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>

            {!catalogCollapsed && (
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  placeholder="Filtrează butoanele catalog..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
            )}
          </div>

          {!catalogCollapsed && (
            <>
              <div className="flex flex-wrap gap-1.5">
                {CATALOG_CATEGORIES.map((cat) => {
                  const active = catFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                          : 'bg-[var(--dmy-inset)] text-zinc-400 border border-white/10 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto pr-1">
                {filteredCatalog.map((entry) => {
                  const selected = items.some((x) => x.ci === entry.ci);
                  return (
                    <button
                      key={entry.ci}
                      type="button"
                      onClick={() => toggleCatalogItem(entry.ci)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#F59E0B] text-[#0A0B0D] border-[#F59E0B] font-semibold'
                          : 'bg-[var(--dmy-inset)] text-zinc-200 border-white/15 hover:border-white/30'
                      }`}
                    >
                      <span>{entry.name}</span>
                      <span
                        className={`font-mono text-[11px] ${
                          selected ? 'text-[#0A0B0D]/80' : 'text-zinc-500'
                        }`}
                      >
                        {formatHoursMinutes(entry.hours)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {customWorkKeys.length > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="text-xs font-medium text-zinc-400">
                    Lucrările mele salvate ({customWorkKeys.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {customWorkKeys.map((key) => {
                      const selected = items.some((x) => x.cu === key);
                      const cw = customWorks[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => toggleSavedCustomWork(key)}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#F59E0B] text-[#0A0B0D] border-[#F59E0B] font-semibold'
                              : 'bg-[var(--dmy-inset)] text-zinc-300 border-white/15 hover:border-white/30'
                          }`}
                        >
                          <Wrench className="w-3 h-3" />
                          <span>{cw.part}</span>
                          <span className="font-mono text-[11px] opacity-75">
                            {formatHoursMinutes(cw.h)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Always-visible Free-text Smart Autocomplete Input */}
          <div className={`${catalogCollapsed ? '' : 'pt-4 border-t border-white/10'} space-y-2.5`}>
            <label htmlFor="free-work" className="block text-xs font-medium text-zinc-300">
              Scrie lucrarea sau piesa — sugestii automate în timp real (ex: „plăcuțe spate”, „turbină”, „revizie”, „freon”)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-7 relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="free-work"
                  type="text"
                  value={freeText}
                  onChange={(e) => {
                    setFreeText(e.target.value);
                    setActiveSugIdx(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown' && liveSuggestions.length > 0) {
                      e.preventDefault();
                      setActiveSugIdx((prev) => (prev + 1) % liveSuggestions.length);
                    } else if (e.key === 'ArrowUp' && liveSuggestions.length > 0) {
                      e.preventDefault();
                      setActiveSugIdx((prev) => (prev - 1 + liveSuggestions.length) % liveSuggestions.length);
                    } else if (e.key === 'Enter') {
                      e.preventDefault();
                      if (liveSuggestions.length > 0 && liveSuggestions[activeSugIdx]) {
                        addSuggestionImmediately(liveSuggestions[activeSugIdx]);
                      } else {
                        handleAddFreeWork();
                      }
                    }
                  }}
                  placeholder="Scrie orice lucrare (↑/↓ și Enter pentru adăugare rapidă)..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={freeHours}
                  onChange={(e) => setFreeHours(e.target.value)}
                  title="Ore estimate (dacă adaugi o lucrare nouă)"
                  className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="button"
                  onClick={handleAddFreeWork}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adaugă</span>
                </button>
              </div>
            </div>

            {freeText.trim().length > 0 && (
              <div className="rounded-lg border border-white/15 bg-[var(--dmy-inset)] overflow-hidden divide-y divide-white/10">
                {liveSuggestions.map((sug, idx) => {
                  const isHighlighted = idx === activeSugIdx;
                  const alreadyIn =
                    sug.kind === 'catalog'
                      ? items.some((x) => x.ci === sug.ci)
                      : items.some((x) => x.cu === sug.key);
                  const estLei = Math.round(
                    round5Min(sug.hours * (sug.kind === 'catalog' ? calc.factor : 1)) * settings.rate
                  );

                  return (
                    <button
                      key={`${sug.kind}-${sug.label}`}
                      type="button"
                      onClick={() => addSuggestionImmediately(sug)}
                      onMouseEnter={() => setActiveSugIdx(idx)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                        isHighlighted
                          ? 'bg-[#F59E0B]/15 text-white'
                          : 'hover:bg-white/5 text-zinc-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-white flex items-center gap-2">
                          <span>{sug.label}</span>
                          {alreadyIn && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                              <Check className="w-3 h-3" /> în listă
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {sug.note}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 font-mono">
                        <span className="text-zinc-400">{formatHoursMinutes(sug.hours)}</span>
                        <span className="font-bold text-[#F59E0B]">{estLei} lei</span>
                        <span className="px-2 py-0.5 rounded bg-[#F59E0B] text-[#0A0B0D] font-sans font-semibold text-[11px]">
                          + Adaugă
                        </span>
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleAddFreeWork}
                  className="w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left text-xs text-zinc-300 hover:bg-white/5 cursor-pointer"
                >
                  <span>
                    Salvează și adaugă ca lucrare nouă: <strong className="text-white">„{freeText.trim()}”</strong>
                  </span>
                  <span className="font-mono text-[#F59E0B] shrink-0">
                    {freeHours || '1.0'} h · {Math.round((parseFloat(freeHours) || 1) * settings.rate)} lei
                  </span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Active Work Items List */}
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-white">
              03. Lucrări selectate ({items.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2.5">
              {onImportPartsOffers && savedPartsOffers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPartsPicker((p) => !p)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    showPartsPicker
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                      : 'bg-[var(--dmy-inset)] text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/15'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Preia comenzi piese ({savedPartsOffers.length})</span>
                </button>
              )}
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeItems([])}
                  className="text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  Golește lucrările
                </button>
              )}
            </div>
          </div>

          {showPartsPicker && onImportPartsOffers && savedPartsOffers.length > 0 && (
            <div className="rounded-lg border border-emerald-500/40 bg-[var(--dmy-inset)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-emerald-300">
                  Selectează una sau mai multe comenzi de piese pentru a le adăuga pe aceeași manoperă
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowPartsPicker(false);
                    setPickedPartsOfferIds([]);
                  }}
                  className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                >
                  Închide
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showSentParts}
                    onChange={(e) => setShowSentParts(e.target.checked)}
                    className="accent-emerald-500 w-3.5 h-3.5"
                  />
                  <span>Arată și comenzi deja trimise în manoperă</span>
                </label>
              </div>
              <div className="max-h-56 overflow-y-auto divide-y divide-white/10 border border-white/10 rounded-md bg-[var(--dmy-card)]">
                {savedPartsOffers.map((po) => {
                  const checked = pickedPartsOfferIds.includes(po.id);
                  const activePlate = normalizePlateOrVin(vehicle.plate);
                  const isSameCar =
                    (activePlate && normalizePlateOrVin(po.d.plate) === activePlate) ||
                    Boolean(activeCarId && po.carId === activeCarId);
                  return (
                    <label
                      key={po.id}
                      className={`flex items-center justify-between gap-3 px-3 py-2 text-xs cursor-pointer ${
                        checked ? 'bg-emerald-500/10' : 'hover:bg-white/5'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setPickedPartsOfferIds((prev) =>
                              prev.includes(po.id)
                                ? prev.filter((id) => id !== po.id)
                                : [...prev, po.id]
                            )
                          }
                          className="w-4 h-4 accent-emerald-500 shrink-0"
                        />
                        <span className="min-w-0 truncate text-zinc-200">
                          <span className="font-mono text-zinc-400">{po.d.date}</span>
                          {po.d.plate ? ` · ${po.d.plate}` : ''}
                          {' · '}
                          <span className="font-medium text-white">
                            {po.d.bm || po.d.car}
                          </span>
                          {' · '}
                          <span className="text-zinc-400">
                            {po.d.lines?.length || 0} piese
                          </span>
                        </span>
                      </span>
                      {isSameCar && (
                        <span className="shrink-0 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30">
                          Același vehicul
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {items.length > 0 && (
                  <button
                    type="button"
                    disabled={pickedPartsOfferIds.length === 0}
                    onClick={() => {
                      const chosen = savedPartsOffers.filter((o) =>
                        pickedPartsOfferIds.includes(o.id)
                      );
                      onImportPartsOffers(chosen, 'replace');
                      setShowPartsPicker(false);
                      setPickedPartsOfferIds([]);
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-white/15 text-zinc-300 hover:text-white disabled:opacity-40 cursor-pointer"
                  >
                    Înlocuiește cu selecția
                  </button>
                )}
                <button
                  type="button"
                  disabled={pickedPartsOfferIds.length === 0}
                  onClick={() => {
                    const chosen = savedPartsOffers.filter((o) =>
                      pickedPartsOfferIds.includes(o.id)
                    );
                    onImportPartsOffers(chosen, items.length > 0 ? 'append' : 'replace');
                    setShowPartsPicker(false);
                    setPickedPartsOfferIds([]);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-emerald-500 text-[#0A0B0D] hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {items.length > 0
                      ? `Adaugă pe manopera curentă (${pickedPartsOfferIds.length})`
                      : `Preia în manoperă (${pickedPartsOfferIds.length})`}
                  </span>
                </button>
              </div>
            </div>
          )}

          {items.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-white/10 rounded-lg text-sm text-zinc-400">
              Selectează lucrări din catalogul de mai sus pentru a calcula timpul și manopera.
            </div>
          ) : (
            <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[var(--dmy-inset)]">
              {items.map((it) => {
                const u = itemUnits(it);
                const wh = round5Min(it.h * u * (it.ai ? 1 : calc.factor));
                const price = Math.round(wh * settings.rate);
                const minsTotal = Math.round(it.h * 60);
                const catEntry =
                  it.ci !== undefined ? LABOR_CATALOG[it.ci] : undefined;

                return (
                  <div key={it.uid} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-white">{it.part}</div>
                        <div className="text-xs text-zinc-400 mt-0.5">
                          {it.grp === 'roata'
                            ? 'Include demontat roată comun'
                            : it.grp === 'capota'
                              ? 'Acces compartiment motor'
                              : it.grp === 'sub'
                                ? 'Acces sub vehicul'
                                : 'Operațiune directă'}
                          {it.note ? ` · ${it.note}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-sm font-semibold text-[#F59E0B] tabular-nums">
                          {price.toLocaleString('ro-RO')} lei
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeItems(items.filter((x) => x.uid !== it.uid))
                          }
                          aria-label={`Șterge ${it.part}`}
                          className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {/* Time editor (hours + mins per unit) */}
                      <div className="flex items-center gap-2 text-xs text-zinc-400">
                        <span>Timp bază{it.pos === 'c' ? ' / roată' : ''}:</span>
                        <input
                          type="number"
                          min="5"
                          step="5"
                          value={minsTotal}
                          onChange={(e) =>
                            updateItemMinutes(it.uid, parseInt(e.target.value, 10) || 0)
                          }
                          className="w-20 px-2 py-1 font-mono text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white text-right focus:outline-none focus:border-[#F59E0B]"
                        />
                        <span>min</span>
                        <span className="text-zinc-500 font-mono">
                          (Total calculat: {formatHoursMinutes(wh)})
                        </span>
                      </div>

                      {/* Wheel position toggles */}
                      {it.pos === 'c' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <WheelChassisSvg wheels={it.c} />
                          <div className="flex flex-wrap items-center gap-1.5">
                            {WHEEL_LABELS.map((label, k) => {
                              const active = !!it.c[k];
                              return (
                                <button
                                  key={label}
                                  type="button"
                                  onClick={() => toggleItemWheel(it.uid, k)}
                                  className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[#F59E0B] text-[#0A0B0D] border-[#F59E0B] font-semibold'
                                      : 'bg-[var(--dmy-inset)] text-zinc-400 border-white/15 hover:text-white'
                                  }`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => toggleItemAxle(it.uid, 'f')}
                              className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                                it.c[0] && it.c[1]
                                  ? 'bg-white/15 text-white border-white/30'
                                  : 'bg-[var(--dmy-inset)] text-zinc-400 border-white/10 hover:text-white'
                              }`}
                            >
                              Axa față
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleItemAxle(it.uid, 's')}
                              className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                                it.c[2] && it.c[3]
                                  ? 'bg-white/15 text-white border-white/30'
                                  : 'bg-[var(--dmy-inset)] text-zinc-400 border-white/10 hover:text-white'
                              }`}
                            >
                              Axa spate
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {catEntry?.hasServiceReminder && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">
                            Km următoarea revizie (opțional)
                          </label>
                          <input
                            type="number"
                            value={it.nk || ''}
                            onChange={(e) =>
                              onChangeItems(
                                items.map((x) =>
                                  x.uid === it.uid ? { ...x, nk: e.target.value } : x
                                )
                              )
                            }
                            placeholder="ex. 215000"
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">
                            Data următoarei revizii (opțional)
                          </label>
                          <input
                            type="date"
                            value={it.nd || ''}
                            onChange={(e) =>
                              onChangeItems(
                                items.map((x) =>
                                  x.uid === it.uid ? { ...x, nd: e.target.value } : x
                                )
                              )
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Consumables + Extra Time + Electric + Travel */}
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-semibold text-white">
            04. Consumabile, timp electric & deplasare
          </h2>

          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {CONSUMABLES_CATALOG.map((c) => {
                const active = consumables.some((x) => x.ci === c.ci);
                return (
                  <button
                    key={c.ci}
                    type="button"
                    onClick={() => toggleCatalogConsumable(c.ci)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F59E0B] text-[#0A0B0D] border-[#F59E0B] font-semibold'
                        : 'bg-[var(--dmy-inset)] text-zinc-300 border-white/15 hover:border-white/30'
                    }`}
                  >
                    {c.name} ({settings.cp[c.name] ?? c.price} lei)
                  </button>
                );
              })}
            </div>

            {consumables.length > 0 && (
              <div className="space-y-2">
                {consumables.map((c) => (
                  <div
                    key={c.uid}
                    className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10 text-xs"
                  >
                    <span className="col-span-5 font-medium text-white truncate">
                      {c.name}
                    </span>
                    <div className="col-span-3 flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={c.qty}
                        onChange={(e) =>
                          onChangeConsumables(
                            consumables.map((x) =>
                              x.uid === c.uid
                                ? { ...x, qty: parseFloat(e.target.value) || 0 }
                                : x
                            )
                          )
                        }
                        className="w-full px-2 py-1 font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                      />
                      <span className="text-zinc-500">{c.unit}</span>
                    </div>
                    <div className="col-span-3 flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={c.price}
                        onChange={(e) => {
                          const p = parseFloat(e.target.value) || 0;
                          if (c.ci !== undefined) {
                            onChangeSettings({
                              ...settings,
                              cp: { ...settings.cp, [c.name]: p },
                            });
                          }
                          onChangeConsumables(
                            consumables.map((x) =>
                              x.uid === c.uid ? { ...x, price: p } : x
                            )
                          );
                        }}
                        className="w-full px-2 py-1 font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                      />
                      <span className="text-zinc-500">lei</span>
                    </div>
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeConsumables(consumables.filter((x) => x.uid !== c.uid))
                        }
                        aria-label={`Șterge ${c.name}`}
                        className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={customConsName}
                onChange={(e) => setCustomConsName(e.target.value)}
                placeholder="Alt consumabil (ex. degripant)"
                className="sm:col-span-6 px-3 py-1.5 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
              />
              <input
                type="number"
                value={customConsPrice}
                onChange={(e) => setCustomConsPrice(e.target.value)}
                placeholder="Preț (lei)"
                className="sm:col-span-3 px-3 py-1.5 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
              />
              <button
                type="button"
                onClick={handleAddCustomConsumable}
                className="sm:col-span-3 px-3 py-1.5 text-xs font-medium bg-white/10 text-white rounded-md hover:bg-white/15 cursor-pointer whitespace-nowrap"
              >
                + Adaugă consumabil
              </button>
            </div>
          </div>

          <hr className="border-white/10" />

          {/* Extra Time, Electric Labor, Travel */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-400">
                Timp suplimentar (șuruburi înțepenite etc.)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={extraMinutes}
                  onChange={(e) => onChangeExtraMinutes(parseInt(e.target.value, 10) || 0)}
                  className="w-24 px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white"
                  placeholder="min"
                />
                <input
                  type="text"
                  value={extraReason}
                  onChange={(e) => onChangeExtraReason(e.target.value)}
                  placeholder="Motiv (opțional)"
                  className="flex-1 px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-400">
                Manoperă electrică ({settings.rE} lei/h)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={electricMinutes}
                  onChange={(e) => onChangeElectricMinutes(parseInt(e.target.value, 10) || 0)}
                  className="w-24 px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white"
                  placeholder="min"
                />
                <input
                  type="text"
                  value={electricReason}
                  onChange={(e) => onChangeElectricReason(e.target.value)}
                  placeholder="Lucrare electrică (opțional)"
                  className="flex-1 px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-400">
                Deplasare la client ({settings.pkm} lei/km)
              </label>
              <div className="flex items-center gap-2">
                <select
                  value={travelEnabled ? '1' : '0'}
                  onChange={(e) => onChangeTravelEnabled(e.target.value === '1')}
                  className="flex-1 px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white"
                >
                  <option value="0">Vine clientul la garaj</option>
                  <option value="1">Deplasare la client</option>
                </select>
                {travelEnabled && (
                  <input
                    type="number"
                    min="0"
                    value={travelKm}
                    onChange={(e) => onChangeTravelKm(parseFloat(e.target.value) || 0)}
                    placeholder="km"
                    className="w-24 px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white"
                  />
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-400">
                Tarif orar, minim manoperă & reducere
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    value={settings.rate}
                    onChange={(e) =>
                      onChangeSettings({
                        ...settings,
                        rate: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-20 px-2.5 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
                    title="Tarif lei/oră"
                    aria-label="Tarif orar (lei/h)"
                  />
                  <span className="text-xs text-zinc-500">lei/h</span>
                </div>
                <div className="inline-flex items-center gap-1.5 ml-1">
                  <span className="text-xs text-zinc-400">Minim</span>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={settings.minLabor}
                    onChange={(e) =>
                      onChangeSettings({
                        ...settings,
                        minLabor: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-20 px-2.5 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
                    title="Valoare minimă pe manoperă (lei)"
                    aria-label="Valoare minimă manoperă (lei)"
                  />
                  <span className="text-xs text-zinc-500">lei</span>
                </div>
                <label className="ml-1 inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={discountEnabled}
                    onChange={(e) => onChangeDiscountEnabled(e.target.checked)}
                    className="accent-[#F59E0B]"
                  />
                  <span>Reducere</span>
                </label>
                {discountEnabled && (
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={discountPercent}
                    onChange={(e) => onChangeDiscountPercent(parseFloat(e.target.value) || 0)}
                    className="w-16 px-2 py-1.5 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                  />
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Right 4 columns: Live Total & Actions */}
      <aside className="xl:col-span-4 space-y-4 xl:sticky xl:top-20">
        {matchedPaidInspections.length > 0 && (
          <div className="bg-[var(--dmy-card)] border border-[#F59E0B]/60 rounded-xl p-5 space-y-3">
            <div className="text-xs font-semibold text-[#F59E0B]">
              Constatare achitată găsită pentru acest auto
            </div>
            <div className="space-y-2">
              {matchedPaidInspections.map((item) => {
                const checked = !!deductedKeys[item.key];
                return (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-2 text-xs text-zinc-200 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleDeductKey(item.key)}
                        className="accent-[#F59E0B]"
                      />
                      <span>
                        Scade {item.label} ({item.date})
                      </span>
                    </span>
                    <span className="font-mono font-semibold text-emerald-400">
                      −{item.price} lei
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <div className="text-xs text-zinc-400">Total manoperă estimată</div>
              <div className="font-mono text-3xl font-bold text-[#F59E0B] tracking-tight tabular-nums mt-1">
                {calc.totalPrice.toLocaleString('ro-RO')} lei
              </div>
            </div>
            <span className="text-xs font-mono text-zinc-400 tabular-nums">
              {formatHoursMinutes(calc.totalHours)}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-zinc-300">
              <span>Lucrări ({items.length})</span>
              <span className="font-mono tabular-nums">
                {formatHoursMinutes(calc.workHours)}
              </span>
            </div>
            {calc.sharedHours > 0 && (
              <div className="flex justify-between text-zinc-300">
                <span>Timp comun ({calc.wheelsText || 'acces'})</span>
                <span className="font-mono tabular-nums">
                  {formatHoursMinutes(calc.sharedHours)}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center text-zinc-300">
              <span>
                Manoperă ({formatHoursMinutes(calc.totalHours)})
                {calc.totalHours > 0 &&
                  calc.totalHours * settings.rate < (settings.minLabor || 0) && (
                    <span className="ml-1.5 text-[11px] text-[#F59E0B]">
                      (minim aplicat)
                    </span>
                  )}
              </span>
              <span className="font-mono font-medium text-white tabular-nums">
                {Math.round(calc.laborPrice).toLocaleString('ro-RO')} lei
              </span>
            </div>
            <div className="flex justify-between items-center text-zinc-400">
              <span>Valoare minimă manoperă</span>
              <div className="inline-flex items-center gap-1">
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={settings.minLabor}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      minLabor: Math.max(0, parseFloat(e.target.value) || 0),
                    })
                  }
                  aria-label="Valoare minimă manoperă în sumar (lei)"
                  className="w-16 px-2 py-1 text-right text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                />
                <span className="font-mono text-zinc-500">lei</span>
              </div>
            </div>
            {calc.electricPrice > 0 && (
              <div className="flex justify-between text-zinc-300">
                <span>Manoperă electrică</span>
                <span className="font-mono tabular-nums">
                  {Math.round(calc.electricPrice).toLocaleString('ro-RO')} lei
                </span>
              </div>
            )}
            {calc.consumablesPrice > 0 && (
              <div className="flex justify-between text-zinc-300">
                <span>Consumabile</span>
                <span className="font-mono tabular-nums">
                  {Math.round(calc.consumablesPrice).toLocaleString('ro-RO')} lei
                </span>
              </div>
            )}
            {calc.travelPrice > 0 && (
              <div className="flex justify-between text-zinc-300">
                <span>Deplasare</span>
                <span className="font-mono tabular-nums">
                  {Math.round(calc.travelPrice).toLocaleString('ro-RO')} lei
                </span>
              </div>
            )}
            {calc.deductionPrice > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Constatare achitată scăzută</span>
                <span className="font-mono tabular-nums">−{calc.deductionPrice} lei</span>
              </div>
            )}
            {calc.discountPrice > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Reducere {discountPercent}%</span>
                <span className="font-mono tabular-nums">−{calc.discountPrice} lei</span>
              </div>
            )}
            {calc.savedPrice > 0 && (
              <div className="flex justify-between text-emerald-400 pt-1 border-t border-white/10">
                <span>Economie timp comun față de lucrări separate</span>
                <span className="font-mono tabular-nums">−{calc.savedPrice} lei</span>
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={onOpenDocument}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              <span>Previzualizează & Salvează PDF</span>
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[var(--dmy-inset)] text-white border border-white/15 rounded-md hover:border-white/30 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-4 h-4 text-[#F59E0B]" />
              <span>Copiază text ofertă</span>
            </button>
          </div>

          <p className="text-[11px] text-zinc-500 leading-relaxed">
            Consumabilele sunt incluse în total, piesele se ofertează separat. Totalul este rotunjit la 10 lei.
          </p>
        </div>
      </aside>
    </div>
  );
}
