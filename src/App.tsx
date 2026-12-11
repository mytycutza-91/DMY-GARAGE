import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Calculator,
  CarFront,
  ChevronLeft,
  ClipboardCheck,
  FileText,
  Gauge,
  Package,
  Palette,
  Undo2,
  Wrench,
  X,
} from 'lucide-react';
import { DmyGarageLogo } from './components/DmyGarageLogo';
import {
  DEFAULT_VEHICLE,
  WHEEL_LABELS,
  calcLaborQuote,
  calcPartsQuote,
  formatDateRo,
  getVehicleFullName,
  getVehicleShortName,
  itemUnits,
  nextServiceText,
  normalizePlateOrVin,
  round5Min,
} from './data/catalog';
import type {
  AppSection,
  ConsumableItem,
  CustomAlertItem,
  CustomObdCode,
  GarageSettings,
  ImportedCatalogPart,
  OfferDocument,
  PartLine,
  SavedCar,
  SavedCustomWork,
  SavedOffer,
  VehicleForm,
  WorkItem,
} from './types/garage';
import {
  deleteCarPdf,
  loadAlerts,
  loadCars,
  loadCustomModels,
  loadCustomObd,
  loadCustomWorks,
  loadExtraAxles,
  loadManufacturers,
  loadOffers,
  loadPartNamesHistory,
  loadPartsCatalog,
  loadPartsMarkup,
  loadSettings,
  saveAlerts,
  saveCars,
  saveCustomModels,
  saveCustomObd,
  saveCustomWorks,
  saveExtraAxles,
  saveManufacturer,
  saveOffers,
  savePartNameHistory,
  savePartsCatalog,
  savePartsMarkup,
  saveSettings,
  seedInitialBackupOnce,
} from './utils/storage';
import { buildWorkshopAlerts } from './utils/alerts';
import {
  getPayableKeysForInspection,
  getVehiclePaidInspections,
} from './utils/inspections';
import {
  loadPhoneNotifEnabled,
  pushAlertsToPhoneBar,
  savePhoneNotifEnabled,
  syncScheduledPhoneNotifications,
} from './utils/notifications';
import { getAcceptedLockInfo } from './utils/offerLock';
import {
  buildVehicleFormFromOffer,
  convertPartsToLaborItems,
  fromOfferPartLines,
  fromPartLines,
  mergeLaborItems,
} from './utils/partsToLabor';
import { VehiclePanel } from './components/VehiclePanel';
import { LaborBuilder } from './components/LaborBuilder';
import { CarBrandBadge } from './components/GarageSvgIcons';

const InspectionBuilder = lazy(() =>
  import('./components/InspectionBuilder').then((m) => ({ default: m.InspectionBuilder }))
);
const PartsBuilder = lazy(() =>
  import('./components/PartsBuilder').then((m) => ({ default: m.PartsBuilder }))
);
const SavedCarsView = lazy(() =>
  import('./components/SavedCarsView').then((m) => ({ default: m.SavedCarsView }))
);
const OffersStatsView = lazy(() =>
  import('./components/OffersStatsView').then((m) => ({ default: m.OffersStatsView }))
);
const DocumentModal = lazy(() =>
  import('./components/DocumentModal').then((m) => ({ default: m.DocumentModal }))
);
const TorqueSchematicsView = lazy(() =>
  import('./components/TorqueSchematicsView').then((m) => ({ default: m.TorqueSchematicsView }))
);
const AlerterView = lazy(() =>
  import('./components/AlerterView').then((m) => ({ default: m.AlerterView }))
);
const ObdCodesView = lazy(() =>
  import('./components/ObdCodesView').then((m) => ({ default: m.ObdCodesView }))
);
const BaseAppImportModal = lazy(() =>
  import('./components/BaseAppImportModal').then((m) => ({ default: m.BaseAppImportModal }))
);
const WorkshopUtilitiesView = lazy(() =>
  import('./components/WorkshopUtilitiesView').then((m) => ({ default: m.WorkshopUtilitiesView }))
);

const SECTION_PREFETCHERS: Partial<Record<AppSection, () => void>> = {
  constatare: () => { void import('./components/InspectionBuilder'); },
  piese: () => { void import('./components/PartsBuilder'); },
  cupluri: () => { void import('./components/TorqueSchematicsView'); },
  obd: () => { void import('./components/ObdCodesView'); },
  utilitare: () => { void import('./components/WorkshopUtilitiesView'); },
  alerter: () => { void import('./components/AlerterView'); },
  masini: () => { void import('./components/SavedCarsView'); },
  oferte: () => { void import('./components/OffersStatsView'); },
};

function SectionFallback() {
  return (
    <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-6 text-xs text-zinc-400">
      Se încarcă modulul...
    </div>
  );
}

const NAV_ITEMS: { id: AppSection; label: string; icon: typeof Wrench }[] = [
  { id: 'manopera', label: 'Ofertă manoperă', icon: Wrench },
  { id: 'constatare', label: 'Constatare', icon: ClipboardCheck },
  { id: 'piese', label: 'Ofertă piese', icon: Package },
  { id: 'cupluri', label: 'Cupluri & Scheme', icon: Gauge },
  { id: 'obd', label: 'Coduri eroare OBD', icon: AlertTriangle },
  { id: 'utilitare', label: 'Utilitare Service', icon: Calculator },
  { id: 'alerter', label: 'Alerter Service', icon: Bell },
  { id: 'masini', label: 'Mașini salvate', icon: CarFront },
  { id: 'oferte', label: 'Oferte & Situație', icon: BarChart3 },
];

type ThemeMood = 'atelier' | 'warm' | 'sage' | 'steel' | 'offroad';

const THEME_MOODS: { id: ThemeMood; label: string; swatch: string; bgImage?: string }[] = [
  { id: 'atelier', label: 'Atelier Albastru', swatch: '#283A54' },
  { id: 'warm', label: 'Garaj Cald', swatch: '#3B3242' },
  { id: 'sage', label: 'Service Verde', swatch: '#243C38' },
  { id: 'steel', label: 'Gri Modern', swatch: '#2D3440' },
  { id: 'offroad', label: 'Off-Road (Nissan)', swatch: '#5A6B3C', bgImage: '/assets/aistudio/image_7d49cffe_7edf8e4d.jpg' },
];

export default function App() {
  seedInitialBackupOnce();
  const [section, setSection] = useState<AppSection>('manopera');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const swipeTouchRef = useRef<{ x: number; y: number; fromRightEdge: boolean } | null>(null);

  // Persisted workshop state
  const [settings, setSettings] = useState<GarageSettings>(loadSettings);
  const [savedCars, setSavedCars] = useState<SavedCar[]>(loadCars);
  const [savedOffers, setSavedOffers] = useState<SavedOffer[]>(loadOffers);
  const [customWorks, setCustomWorks] = useState<Record<string, SavedCustomWork>>(loadCustomWorks);
  const [customModels, setCustomModels] = useState<Record<string, string[]>>(loadCustomModels);
  const [manufacturers, setManufacturers] = useState<string[]>(loadManufacturers);
  const [partNamesHistory, setPartNamesHistory] = useState<string[]>(loadPartNamesHistory);
  const [extraAxles, setExtraAxles] = useState<{ camion: number; utilaj: number }>(loadExtraAxles);
  const [manualAlerts, setManualAlerts] = useState<CustomAlertItem[]>(loadAlerts);
  const [customObd, setCustomObd] = useState<CustomObdCode[]>(loadCustomObd);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [phoneNotifEnabled, setPhoneNotifEnabled] = useState<boolean>(loadPhoneNotifEnabled);
  const [customBgImage, setCustomBgImage] = useState<string>(() => {
    try {
      return window.localStorage.getItem('dmy_custom_bg_img') || '';
    } catch {
      return '';
    }
  });

  const [themeMood, setThemeMood] = useState<ThemeMood>(() => {
    try {
      const saved = window.localStorage.getItem('dmy_theme_mood') as ThemeMood | null;
      return saved && ['atelier', 'warm', 'sage', 'steel', 'offroad'].includes(saved) ? saved : 'atelier';
    } catch {
      return 'atelier';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = themeMood;
    try {
      window.localStorage.setItem('dmy_theme_mood', themeMood);
    } catch {
      // Ignore
    }
  }, [themeMood]);

  useEffect(() => {
    try {
      if (customBgImage) {
        window.localStorage.setItem('dmy_custom_bg_img', customBgImage);
      } else {
        window.localStorage.removeItem('dmy_custom_bg_img');
      }
    } catch {
      // Ignore
    }
  }, [customBgImage]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'alerter') {
      setSection('alerter');
    }
    const onSwMessage = (ev: MessageEvent) => {
      if (ev.data && ev.data.type === 'OPEN_ALERTER') {
        setSection('alerter');
      }
    };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onSwMessage);
      return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
    }
    return undefined;
  }, []);

  const computedAlerts = useMemo(
    () => buildWorkshopAlerts(savedCars, savedOffers, manualAlerts),
    [savedCars, savedOffers, manualAlerts]
  );

  const urgentAlertCount = useMemo(
    () =>
      computedAlerts.filter(
        (r) => !r.manualItem?.done && (r.severity === 'danger' || r.severity === 'warn')
      ).length,
    [computedAlerts]
  );

  useEffect(() => {
    if (!phoneNotifEnabled) return;
    void pushAlertsToPhoneBar(computedAlerts);
    void syncScheduledPhoneNotifications(computedAlerts);
  }, [phoneNotifEnabled, computedAlerts]);

  // Active vehicle state
  const [vehicle, setVehicle] = useState<VehicleForm>(DEFAULT_VEHICLE);
  const [activeCarId, setActiveCarId] = useState<string | null>(null);

  // Mode 1: Labor state
  const [items, setItems] = useState<WorkItem[]>([]);
  const [consumables, setConsumables] = useState<ConsumableItem[]>([]);
  const [deductedKeys, setDeductedKeys] = useState<Record<string, boolean>>({});
  const [extraMinutes, setExtraMinutes] = useState(0);
  const [extraReason, setExtraReason] = useState('');
  const [electricMinutes, setElectricMinutes] = useState(0);
  const [electricReason, setElectricReason] = useState('');
  const [travelEnabled, setTravelEnabled] = useState(false);
  const [travelKm, setTravelKm] = useState(20);
  const [discountEnabled, setDiscountEnabled] = useState(false);
  const [discountPercent, setDiscountPercent] = useState(10);

  // Mode 2: Inspection state
  const [inspChecks, setInspChecks] = useState<string[]>([]);
  const [inspCheckPrices, setInspCheckPrices] = useState<Record<string, number>>({});
  const [inspProblems, setInspProblems] = useState('');
  const [inspBasePrice, setInspBasePrice] = useState<number>(() => loadSettings().cpr || 100);
  const [inspPaid, setInspPaid] = useState(true);
  const [inspDiscountOn, setInspDiscountOn] = useState(false);
  const [inspDiscountPct, setInspDiscountPct] = useState(10);

  // Mode 3: Parts state
  const [parts, setParts] = useState<PartLine[]>([]);
  const [partsCatalog, setPartsCatalog] = useState<ImportedCatalogPart[]>(loadPartsCatalog);
  const [partsMarkupPct, setPartsMarkupPct] = useState<number>(loadPartsMarkup);

  // Undo history for work items, parts, and parts-to-labor conversions
  const [undoStack, setUndoStack] = useState<
    {
      items: WorkItem[];
      parts: PartLine[];
      revertedPartsOfferIds?: string[];
      prevSection?: AppSection;
    }[]
  >([]);
  const [pendingSourcePartsOfferIds, setPendingSourcePartsOfferIds] = useState<string[]>([]);

  // Active Document Preview & Toast
  const [previewDoc, setPreviewDoc] = useState<OfferDocument | null>(null);
  const [previewOfferId, setPreviewOfferId] = useState<string | null>(null);
  const [toast, setToast] = useState<string>('');

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleSettingsChange = (next: GarageSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleItemsChange = (next: WorkItem[]) => {
    setUndoStack((prev) => [...prev.slice(-24), { items, parts }]);
    setItems(next);
  };

  const handlePartsChange = (next: PartLine[]) => {
    setUndoStack((prev) => [...prev.slice(-24), { items, parts }]);
    setParts(next);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setItems(last.items);
    setParts(last.parts);

    if (last.revertedPartsOfferIds && last.revertedPartsOfferIds.length > 0) {
      const revertSet = new Set(last.revertedPartsOfferIds);
      const nextOffers = savedOffers.map((o) =>
        revertSet.has(o.id) ? { ...o, sentToLabor: false } : o
      );
      setSavedOffers(nextOffers);
      saveOffers(nextOffers);
      setPendingSourcePartsOfferIds((prev) => prev.filter((id) => !revertSet.has(id)));
      if (last.prevSection) {
        setSection(last.prevSection);
      }
      notify('Modificare anulată — oferta de piese a revenit la „Piese fără manoperă”.');
      return;
    }

    notify('Modificare anulată.');
  };

  const handleAddCustomModel = (brand: string, model: string) => {
    const existing = customModels[brand] || [];
    if (existing.includes(model)) return;
    const next = { ...customModels, [brand]: [...existing, model] };
    setCustomModels(next);
    saveCustomModels(next);
  };

  const handleSaveCustomWork = (work: SavedCustomWork) => {
    const next = { ...customWorks, [work.part]: work };
    setCustomWorks(next);
    saveCustomWorks(next);
  };

  const handleDeleteCustomWork = (key: string) => {
    const next = { ...customWorks };
    delete next[key];
    setCustomWorks(next);
    saveCustomWorks(next);
  };

  const handleSaveCar = () => {
    const plateN = normalizePlateOrVin(vehicle.plate);
    const vinN = normalizePlateOrVin(vehicle.vin);
    if (!plateN && !vinN) {
      notify('Completează numărul de înmatriculare sau seria VIN pentru a salva mașina.');
      return;
    }

    const existing =
      savedCars.find((c) => c.id === activeCarId) ||
      savedCars.find(
        (c) =>
          (plateN && normalizePlateOrVin(c.f.plate) === plateN) ||
          (vinN && normalizePlateOrVin(c.f.vin) === vinN)
      );

    const shortName = getVehicleShortName(vehicle);
    let nextList: SavedCar[];
    if (existing) {
      const updated: SavedCar = { ...existing, f: vehicle, name: shortName };
      nextList = savedCars.map((c) => (c.id === existing.id ? updated : c));
      setActiveCarId(existing.id);
    } else {
      const created: SavedCar = {
        id: `m${Date.now()}`,
        name: shortName,
        f: vehicle,
        mine: false,
        x: {},
        pdfs: [],
      };
      nextList = [created, ...savedCars];
      setActiveCarId(created.id);
    }

    setSavedCars(nextList);
    saveCars(nextList);
    notify('Mașină salvată în garaj.');
  };

  const handleResetCar = () => {
    setVehicle(DEFAULT_VEHICLE);
    setActiveCarId(null);
    setDeductedKeys({});
    notify('Datele vehiculului au fost resetate.');
  };

  const handleSelectCar = (car: SavedCar, targetSection: AppSection = 'manopera') => {
    setVehicle({ ...DEFAULT_VEHICLE, ...car.f });
    setActiveCarId(car.id);
    setDeductedKeys({});
    setSection(targetSection);
    notify(`Încărcat: ${car.f.plate || car.name}`);
  };

  const handleSelectCarInsideParts = (car: SavedCar) => {
    setVehicle({ ...DEFAULT_VEHICLE, ...car.f });
    setActiveCarId(car.id);
    setDeductedKeys({});
    notify(`Mașină selectată pentru piese: ${car.f.plate || car.name}`);
  };

  const handleChangePartsCatalog = (next: ImportedCatalogPart[]) => {
    setPartsCatalog(next);
    savePartsCatalog(next);
  };

  const handleImportPartsCatalog = (
    incoming: ImportedCatalogPart[],
    mode: 'merge' | 'replace'
  ) => {
    let nextCatalog: ImportedCatalogPart[];
    let added = 0;
    let updated = 0;

    if (mode === 'replace') {
      nextCatalog = incoming;
      added = incoming.length;
    } else {
      nextCatalog = [...partsCatalog];
      const keyOf = (p: ImportedCatalogPart) => {
        const c = p.code.trim().toLowerCase();
        const n = p.name.trim().toLowerCase();
        const m = p.manufacturer.trim().toLowerCase();
        return c ? `c:${c}|${n}` : `n:${n}|${m}`;
      };
      const indexByKey = new Map<string, number>();
      nextCatalog.forEach((p, idx) => indexByKey.set(keyOf(p), idx));

      for (const item of incoming) {
        const k = keyOf(item);
        const existingIdx = indexByKey.get(k);
        if (existingIdx !== undefined) {
          const prev = nextCatalog[existingIdx];
          nextCatalog[existingIdx] = {
            ...item,
            id: prev.id,
            zones: item.zones.length > 0 ? item.zones : prev.zones,
            manufacturer: item.manufacturer || prev.manufacturer,
            note: item.note || prev.note,
          };
          updated += 1;
        } else {
          nextCatalog.push(item);
          indexByKey.set(k, nextCatalog.length - 1);
          added += 1;
        }
      }
    }

    handleChangePartsCatalog(nextCatalog);

    let nextMfg = manufacturers;
    let nextNames = partNamesHistory;
    incoming.forEach((p) => {
      if (p.manufacturer) nextMfg = saveManufacturer(p.manufacturer);
      if (p.name) nextNames = savePartNameHistory(p.code ? `${p.name} (${p.code})` : p.name);
    });
    setManufacturers(nextMfg);
    setPartNamesHistory(nextNames);

    if (mode === 'replace') {
      notify(`Catalog înlocuit: ${added} piese importate din Excel.`);
    } else {
      notify(
        `Import Excel reușit: ${added} piese noi${updated > 0 ? `, ${updated} actualizate` : ''}.`
      );
    }
  };

  const applyPartsConversionToLabor = (
    convertedItems: WorkItem[],
    carLabel: string,
    skippedHardwareCount: number,
    mode: 'replace' | 'append' = 'replace',
    ordersCount = 1,
    extraUndo?: { revertedPartsOfferIds?: string[]; prevSection?: AppSection }
  ) => {
    if (convertedItems.length === 0) {
      notify('Nu există piese de convertit în manoperă.');
      return;
    }

    setUndoStack((prev) => [
      ...prev.slice(-24),
      {
        items,
        parts,
        revertedPartsOfferIds: extraUndo?.revertedPartsOfferIds,
        prevSection: extraUndo?.prevSection,
      },
    ]);

    const extraNote =
      skippedHardwareCount > 0 ? ' (accesoriile incluse în revizie au fost grupate)' : '';

    if (mode === 'append' && items.length > 0) {
      const merged = mergeLaborItems(items, convertedItems);
      setItems(merged.items);
      setSection('manopera');
      setPreviewDoc(null);
      setPreviewOfferId(null);

      const partsInfo =
        merged.addedCount > 0
          ? `+${merged.addedCount} operațiuni adăugate pe manoperă (total ${merged.items.length})`
          : `Lucrările din piesele selectate au fost îmbinate în manopera existentă (${merged.items.length} operațiuni)`;
      notify(`${partsInfo} pentru ${carLabel || 'vehiculul selectat'}${extraNote}.`);
      return;
    }

    setItems(convertedItems);
    setSection('manopera');
    setPreviewDoc(null);
    setPreviewOfferId(null);

    const orderNote = ordersCount > 1 ? ` din ${ordersCount} comenzi de piese` : '';
    notify(
      `${convertedItems.length} operațiuni de manoperă pregătite${orderNote} pentru ${carLabel || 'vehiculul selectat'}${extraNote}.`
    );
  };

  const handleSendCurrentPartsToLabor = (mode: 'replace' | 'append' = 'replace') => {
    if (parts.length === 0) {
      notify('Adaugă cel puțin o piesă înainte de a o trimite în manoperă.');
      return;
    }
    const conv = convertPartsToLaborItems(fromPartLines(parts), customWorks, {
      existingItems: mode === 'append' ? items : [],
    });
    const carLabel = vehicle.plate.trim().toUpperCase() || getVehicleShortName(vehicle);
    applyPartsConversionToLabor(conv.items, carLabel, conv.skippedHardwareCount, mode);
  };

  const handleSendPartsOfferToLabor = (
    offer: SavedOffer,
    mode: 'replace' | 'append' = 'replace'
  ) => {
    const lines = offer.d.lines || [];
    if (lines.length === 0) {
      notify('Această ofertă de piese nu conține rânduri.');
      return;
    }
    const hasActiveCar = Boolean(vehicle.plate.trim() || vehicle.ownBrand.trim() || (vehicle.brand && vehicle.brand !== '__custom__'));
    if (mode === 'replace' || !hasActiveCar || items.length === 0) {
      const resolved = buildVehicleFormFromOffer(offer.d, savedCars, offer.carId);
      setVehicle(resolved.vehicle);
      setActiveCarId(resolved.carId);
      setDeductedKeys({});
    }

    const conv = convertPartsToLaborItems(fromOfferPartLines(lines), customWorks, {
      existingItems: mode === 'append' ? items : [],
    });
    const carLabel = offer.d.plate || offer.d.bm || offer.d.car;

    const newlySentIds = offer.sentToLabor ? [] : [offer.id];
    const nextOffers = savedOffers.map((o) =>
      o.id === offer.id ? { ...o, sentToLabor: true } : o
    );
    setSavedOffers(nextOffers);
    saveOffers(nextOffers);
    setPendingSourcePartsOfferIds((prev) =>
      mode === 'append' ? Array.from(new Set([...prev, offer.id])) : [offer.id]
    );

    applyPartsConversionToLabor(conv.items, carLabel, conv.skippedHardwareCount, mode, 1, {
      revertedPartsOfferIds: newlySentIds,
      prevSection: section,
    });
  };

  const handleSendMultiplePartsOffersToLabor = (
    selectedOffers: SavedOffer[],
    mode: 'replace' | 'append' = 'replace'
  ) => {
    const valid = selectedOffers.filter((o) => (o.d.lines?.length || 0) > 0);
    if (valid.length === 0) {
      notify('Selectează cel puțin o comandă de piese cu rânduri.');
      return;
    }
    const primary = valid[0];
    const hasActiveCar = Boolean(vehicle.plate.trim() || vehicle.ownBrand.trim() || (vehicle.brand && vehicle.brand !== '__custom__'));
    if (mode === 'replace' || !hasActiveCar || items.length === 0) {
      const resolved = buildVehicleFormFromOffer(primary.d, savedCars, primary.carId);
      setVehicle(resolved.vehicle);
      setActiveCarId(resolved.carId);
      setDeductedKeys({});
    }

    const combinedLines = valid.flatMap((o) => fromOfferPartLines(o.d.lines || []));
    const conv = convertPartsToLaborItems(combinedLines, customWorks, {
      existingItems: mode === 'append' ? items : [],
    });
    const carLabel = primary.d.plate || primary.d.bm || primary.d.car;

    const ids = new Set(valid.map((o) => o.id));
    const newlySentIds = valid.filter((o) => !o.sentToLabor).map((o) => o.id);
    const nextOffers = savedOffers.map((o) =>
      ids.has(o.id) ? { ...o, sentToLabor: true } : o
    );
    setSavedOffers(nextOffers);
    saveOffers(nextOffers);
    setPendingSourcePartsOfferIds((prev) =>
      mode === 'append' ? Array.from(new Set([...prev, ...valid.map((o) => o.id)])) : valid.map((o) => o.id)
    );

    applyPartsConversionToLabor(
      conv.items,
      carLabel,
      conv.skippedHardwareCount,
      mode,
      valid.length,
      {
        revertedPartsOfferIds: newlySentIds,
        prevSection: section,
      }
    );
  };

  const handleToggleOfferSentToLabor = (id: string) => {
    const target = savedOffers.find((o) => o.id === id);
    if (!target || target.sentToLabor) return;
    const nextOffers = savedOffers.map((o) =>
      o.id === id ? { ...o, sentToLabor: true } : o
    );
    setSavedOffers(nextOffers);
    saveOffers(nextOffers);
    notify('Comanda de piese a fost asociată cu manopera.');
  };

  const handleToggleOfferUnpaidPersonal = (id: string) => {
    let nextState = false;
    let docKind: 'of' | 'co' | 'pt' = 'of';
    const nextOffers = savedOffers.map((o) => {
      if (o.id !== id) return o;
      docKind = o.d.kind;
      nextState = !Boolean(o.unpaidPersonal || o.d.unpaidPersonal);
      const nextFree = nextState ? false : Boolean(o.freeNoCost || o.d.freeNoCost);
      return {
        ...o,
        unpaidPersonal: nextState,
        freeNoCost: nextFree,
        d: { ...o.d, unpaidPersonal: nextState, freeNoCost: nextFree },
      };
    });
    setSavedOffers(nextOffers);
    saveOffers(nextOffers);
    if (previewOfferId === id && previewDoc) {
      setPreviewDoc({
        ...previewDoc,
        unpaidPersonal: nextState,
        freeNoCost: nextState ? false : previewDoc.freeNoCost,
      });
    }
    notify(
      nextState
        ? docKind === 'of'
          ? 'Marcată ca manoperă acasă (mașina mea).'
          : 'Marcată ca mașina mea (separată în statistici).'
        : 'Mutată înapoi la clienți.'
    );
  };

  const handleToggleOfferFreeNoCost = (id: string) => {
    let nextState = false;
    const nextOffers = savedOffers.map((o) => {
      if (o.id !== id) return o;
      nextState = !Boolean(o.freeNoCost || o.d.freeNoCost);
      const nextPersonal = nextState ? false : Boolean(o.unpaidPersonal || o.d.unpaidPersonal);
      return {
        ...o,
        freeNoCost: nextState,
        unpaidPersonal: nextPersonal,
        d: { ...o.d, freeNoCost: nextState, unpaidPersonal: nextPersonal },
      };
    });
    setSavedOffers(nextOffers);
    saveOffers(nextOffers);
    if (previewOfferId === id && previewDoc) {
      setPreviewDoc({
        ...previewDoc,
        freeNoCost: nextState,
        unpaidPersonal: nextState ? false : previewDoc.unpaidPersonal,
      });
    }
    notify(
      nextState
        ? 'Marcată ca lucrare fără costuri (gratis).'
        : 'Starea „Fără costuri” a fost anulată.'
    );
  };

  const handleUpdateCar = (updated: SavedCar) => {
    const next = savedCars.map((c) => (c.id === updated.id ? updated : c));
    setSavedCars(next);
    saveCars(next);
  };

  const handleDeleteCar = async (id: string) => {
    const target = savedCars.find((c) => c.id === id);
    if (target?.pdfs?.length) {
      for (const pdf of target.pdfs) {
        await deleteCarPdf(pdf.id);
      }
    }
    const next = savedCars.filter((c) => c.id !== id);
    setSavedCars(next);
    saveCars(next);
    if (activeCarId === id) setActiveCarId(null);
    notify('Mașină ștearsă.');
  };

  const buildCurrentDocument = (): OfferDocument => {
    const baseCommon = {
      date: new Date().toLocaleDateString('ro-RO'),
      car: getVehicleFullName(vehicle),
      bm: getVehicleShortName(vehicle),
      eng: vehicle.engine.trim(),
      yr: vehicle.year.trim(),
      dt: vehicle.drivetrain,
      gb: vehicle.gearbox,
      bt: vehicle.bodyType,
      dr: vehicle.doors,
      vin: vehicle.vin.trim().toUpperCase(),
      fuel: vehicle.fuel,
      vk: vehicle.vk,
      exp: vehicle.validUntil,
      cli: vehicle.clientName.trim(),
      odo: vehicle.mileage,
      plate: vehicle.plate.trim().toUpperCase(),
    };

    if (section === 'constatare') {
      const chkp = inspChecks.map((n) => ({ n, p: inspCheckPrices[n] || 0 }));
      const raw = (inspBasePrice || 0) + chkp.reduce((s, c) => s + c.p, 0);
      const dp = Math.min(100, Math.max(0, inspDiscountPct || 0));
      const dsc = inspDiscountOn ? Math.round((raw * dp) / 100) : 0;

      return {
        ...baseCommon,
        kind: 'co',
        rate: 0,
        rows: [],
        cons: [],
        chk: [...inspChecks],
        chkp,
        probs: inspProblems
          .split(/\n+/)
          .map((s) => s.trim())
          .filter(Boolean),
        price: inspBasePrice || 0,
        paid: inspPaid,
        t: {
          tot: Math.max(0, raw - dsc),
          dsc,
          dp,
        },
      };
    }

    if (section === 'piese') {
      const pt = calcPartsQuote(parts, partsMarkupPct, settings.vat);
      return {
        ...baseCommon,
        kind: 'pt',
        rate: 0,
        rows: [],
        cons: [],
        lines: parts.map((p) => ({
          n: p.name,
          q: p.qty,
          u: Math.round(p.unitNet * pt.k * 100) / 100,
          z: [...p.zones],
          f: p.manufacturer,
          c: p.unitNet,
        })),
        t: {
          tot: pt.gross,
          net: pt.net,
          vat: pt.vat,
          r: pt.r,
          cost: pt.cost,
          profit: pt.profit,
        },
      };
    }

    // Default: Labor ('manopera')
    const { available: availableInspections } = getVehiclePaidInspections(
      savedOffers,
      vehicle.plate,
      vehicle.vin,
      activeCarId
    );
    const dedList = availableInspections
      .filter((item) => Boolean(deductedKeys[item.key]))
      .map((item) => ({
        key: item.key,
        date: item.date,
        price: item.price,
        n: item.label,
      }));

    const dedSum = dedList.reduce((s, d) => s + d.price, 0);
    const calc = calcLaborQuote({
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
      deductionAmount: dedSum,
    });

    return {
      ...baseCommon,
      kind: 'of',
      rate: settings.rate,
      rows: items.map((it) => {
        const u = itemUnits(it);
        const wh = round5Min(it.h * u * (it.ai ? 1 : calc.factor));
        const posStr =
          it.pos === 'c'
            ? ` (${WHEEL_LABELS.filter((_, k) => it.c[k]).join(', ') || '?'})`
            : '';
        return {
          n: `${it.part}${posStr}`,
          h: Math.round(wh * 100) / 100,
          p: Math.round(wh * settings.rate),
          rv: nextServiceText(it),
        };
      }),
      cons: consumables.map((c) => ({
        n: `${c.name}${c.qty !== 1 ? ` ×${c.qty}` : ''}`,
        p: Math.round((c.qty || 0) * (c.price || 0)),
      })),
      xn: extraReason,
      en: electricReason,
      eh: (electricMinutes || 0) / 60,
      rE: settings.rE,
      ded: dedList.map(({ date, price, n }) => ({ date, price, n })),
      dedKeys: dedList.map((d) => d.key),
      sourcePartsOfferIds:
        pendingSourcePartsOfferIds.length > 0 ? pendingSourcePartsOfferIds : undefined,
      t: {
        tot: calc.totalPrice,
        work: calc.workHours,
        comb: calc.sharedHours,
        parts: calc.wheelsText ? [calc.wheelsText] : [],
        hc: calc.totalHours,
        lab: calc.laborPrice,
        tv: calc.travelPrice,
        cs: calc.consumablesPrice,
        saved: calc.savedPrice,
        xh: calc.extraHours,
        el: calc.electricPrice,
        ded: calc.deductionPrice,
        dsc: calc.discountPrice,
        dp: discountPercent,
      },
    };
  };

  const handleOpenPreview = () => {
    const doc = buildCurrentDocument();
    setPreviewDoc(doc);
    setPreviewOfferId(null);
  };

  const handleSaveOfferFromPreview = (options?: {
    customIsoDate?: string;
    markAccepted?: boolean;
    unpaidPersonal?: boolean;
    freeNoCost?: boolean;
  }) => {
    if (!previewDoc) return;
    if (previewOfferId) {
      notify('Documentul este deja salvat.');
      return;
    }

    const customIso = options?.customIsoDate?.trim();
    const parsedCustomTs = customIso
      ? new Date(`${customIso}T12:00:00`).getTime()
      : NaN;
    const offerTs = Number.isFinite(parsedCustomTs) ? parsedCustomTs : Date.now();
    const formattedDate = customIso ? formatDateRo(customIso) : previewDoc.date;
    const isUnpaidPersonal = Boolean(options?.unpaidPersonal || previewDoc.unpaidPersonal);
    const isFreeNoCost =
      !isUnpaidPersonal && (previewDoc.kind === 'of' || previewDoc.kind === 'co')
        ? Boolean(options?.freeNoCost || previewDoc.freeNoCost)
        : false;
    const docToSave: OfferDocument = {
      ...previewDoc,
      date: formattedDate,
      unpaidPersonal: isUnpaidPersonal,
      freeNoCost: isFreeNoCost,
    };

    const newId = String(Date.now());
    const isMarkAccepted = docToSave.kind !== 'co' ? Boolean(options?.markAccepted) : false;
    const isMarkPaid = docToSave.kind === 'co' ? Boolean(docToSave.paid) : false;
    const newOffer: SavedOffer = {
      id: newId,
      ts: offerTs,
      carId: activeCarId,
      acc: isMarkAccepted,
      accAt: isMarkAccepted ? Date.now() : undefined,
      paidAt: isMarkPaid ? Date.now() : undefined,
      unpaidPersonal: isUnpaidPersonal,
      freeNoCost: isFreeNoCost,
      d: docToSave,
    };

    // Mark deducted inspections as used (can only be deducted once)
    let updatedOffers = [newOffer, ...savedOffers];
    if (docToSave.dedKeys && docToSave.dedKeys.length > 0) {
      updatedOffers = updatedOffers.map((o) => {
        if (o.d.kind !== 'co') return o;
        const matched = docToSave.dedKeys!.filter(
          (k) => k === o.id || k.startsWith(`${o.id}|`)
        );
        if (matched.length === 0) return o;
        const nextUsedK = Array.from(new Set([...(o.usedK || []), ...matched]));
        const nextUsedSet = new Set(nextUsedK);
        const payable = getPayableKeysForInspection(o);
        const allPayableUsed =
          payable.length > 0 && payable.every((opt) => nextUsedSet.has(opt.key));
        return {
          ...o,
          usedK: nextUsedK,
          used: allPayableUsed || nextUsedSet.has(o.id),
        };
      });
    }

    updatedOffers.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    setSavedOffers(updatedOffers);
    saveOffers(updatedOffers);
    setPreviewDoc(docToSave);
    setPreviewOfferId(newId);
    notify('Document salvat în istoricul ofertelor.');
    setVehicle(DEFAULT_VEHICLE);
    setActiveCarId(null);
    setDeductedKeys({});
    setItems([]);
    setPendingSourcePartsOfferIds([]);
    setParts([]);
    setConsumables([]);
    setInspChecks([]);
    setInspProblems('');
  };

  const handleToggleOfferAccepted = (id: string) => {
    const target = savedOffers.find((o) => o.id === id);
    if (!target) return;

    if (target.acc && getAcceptedLockInfo(target).isLocked) {
      notify('Operațiunea acceptată nu mai poate fi modificată după 72 de ore.');
      return;
    }

    const nextAcc = !target.acc;
    const next = savedOffers.map((o) => {
      if (o.id !== id) return o;
      return {
        ...o,
        acc: nextAcc,
        accAt: nextAcc ? Date.now() : undefined,
      };
    });
    setSavedOffers(next);
    saveOffers(next);
    notify(
      nextAcc
        ? 'Ofertă marcată ca acceptată și inclusă în situație.'
        : 'Statusul ofertei a revenit la „În așteptare”.'
    );
  };

  const handleToggleInspectionPaid = (id: string) => {
    const target = savedOffers.find((o) => o.id === id);
    if (!target || target.d.kind !== 'co') return;

    if (target.d.paid && getAcceptedLockInfo(target).isLocked) {
      notify('Constatarea achitată nu mai poate fi modificată după 72 de ore.');
      return;
    }

    const nextPaid = !target.d.paid;
    const next = savedOffers.map((o) => {
      if (o.id !== id || o.d.kind !== 'co') return o;
      return {
        ...o,
        paidAt: nextPaid ? Date.now() : undefined,
        d: { ...o.d, paid: nextPaid },
      };
    });
    setSavedOffers(next);
    saveOffers(next);
    if (previewOfferId === id && previewDoc && previewDoc.kind === 'co') {
      setPreviewDoc({ ...previewDoc, paid: nextPaid });
    }
    notify(
      nextPaid
        ? 'Constatare marcată ca achitată și inclusă în situație.'
        : 'Constatarea a revenit la „Neachitată”.'
    );
  };

  const handleUpdateOfferMileage = (id: string, nextOdo: string) => {
    const target = savedOffers.find((o) => o.id === id);
    if (!target) return;

    if (getAcceptedLockInfo(target).isLocked) {
      notify('Operațiunea nu mai poate fi modificată după 72 de ore.');
      return;
    }

    const cleaned = nextOdo.replace(/\D/g, '');
    const next = savedOffers.map((o) =>
      o.id === id ? { ...o, d: { ...o.d, odo: cleaned } } : o
    );
    setSavedOffers(next);
    saveOffers(next);

    if (previewOfferId === id && previewDoc) {
      setPreviewDoc({ ...previewDoc, odo: cleaned });
    }

    notify(
      cleaned
        ? `Kilometrajul ofertei a fost modificat la ${Number(cleaned).toLocaleString('ro-RO')} km.`
        : 'Kilometrajul ofertei a fost șters.'
    );
  };

  const handleDeleteOffer = (id: string) => {
    const deleted = savedOffers.find((o) => o.id === id);
    if (deleted) {
      const lock = getAcceptedLockInfo(deleted);
      if (lock.isLocked) {
        notify(
          lock.statusLabel === 'Achitată'
            ? 'Constatarea achitată nu mai poate fi ștearsă după 72 de ore.'
            : 'Operațiunea acceptată nu mai poate fi ștearsă după 72 de ore.'
        );
        return;
      }
    }
    let next = savedOffers.filter((o) => o.id !== id);
    let reactivatedInspection = false;

    const freedKeys = new Set<string>([
      ...((deleted?.d?.dedKeys as string[] | undefined) || []),
      ...((deleted?.d?.shownKeys as string[] | undefined) || []),
    ]);

    if (deleted?.d?.kind === 'of' && freedKeys.size > 0) {
      next = next.map((o) => {
        if (o.d.kind !== 'co') return o;
        const hadKey =
          (o.usedK || []).some((k) => freedKeys.has(k)) || freedKeys.has(o.id);
        if (!hadKey) return o;
        reactivatedInspection = true;
        const remainingUsedK = (o.usedK || []).filter((k) => !freedKeys.has(k));
        const remainingSet = new Set(remainingUsedK);
        const payable = getPayableKeysForInspection(o);
        const stillAllUsed =
          payable.length > 0 && payable.every((opt) => remainingSet.has(opt.key));
        return {
          ...o,
          usedK: remainingUsedK,
          used: stillAllUsed,
        };
      });
    }

    let reactivatedParts = false;
    const sourcePartsIds = new Set<string>(
      (deleted?.d?.sourcePartsOfferIds as string[] | undefined) || []
    );
    if (deleted?.d?.kind === 'of') {
      const stillReferenced = new Set<string>();
      const remainingLabors = next.filter((o) => o.d.kind === 'of');
      remainingLabors.forEach((o) => {
        if (Array.isArray(o.d.sourcePartsOfferIds)) {
          o.d.sourcePartsOfferIds.forEach((pid) => stillReferenced.add(pid));
        }
      });
      const sameVeh = (a: SavedOffer, b: SavedOffer) => {
        if (a.carId && b.carId && a.carId === b.carId) return true;
        const ap = normalizePlateOrVin(a.d.plate);
        const bp = normalizePlateOrVin(b.d.plate);
        if (ap && bp && ap === bp) return true;
        const av = normalizePlateOrVin(a.d.vin);
        const bv = normalizePlateOrVin(b.d.vin);
        return Boolean(av && bv && av === bv);
      };
      next = next.map((o) => {
        if (o.d.kind !== 'pt' || !o.sentToLabor || stillReferenced.has(o.id)) return o;
        const matchedExplicit = sourcePartsIds.has(o.id);
        const matchedVehicleAndNoOtherLabor =
          sameVeh(o, deleted) && !remainingLabors.some((lab) => sameVeh(o, lab));
        if (matchedExplicit || matchedVehicleAndNoOtherLabor) {
          reactivatedParts = true;
          return { ...o, sentToLabor: false };
        }
        return o;
      });
    }

    setSavedOffers(next);
    saveOffers(next);
    notify(
      reactivatedInspection && reactivatedParts
        ? 'Ofertă ștearsă. Constatarea și piese au redevenit active.'
        : reactivatedInspection
          ? 'Ofertă ștearsă. Constatarea a redevenit activă pentru scădere.'
          : reactivatedParts
            ? 'Ofertă ștearsă. Piese au revenit în „Piese fără manoperă”.'
            : 'Document șters.'
    );
  };

  const handleReloadBackupData = () => {
    setSettings(loadSettings());
    setSavedOffers(loadOffers());
    setSavedCars(loadCars());
    setCustomWorks(loadCustomWorks());
    setCustomModels(loadCustomModels());
    setManufacturers(loadManufacturers());
    setPartNamesHistory(loadPartNamesHistory());
    setPartsCatalog(loadPartsCatalog());
    setExtraAxles(loadExtraAxles());
    setManualAlerts(loadAlerts());
    setCustomObd(loadCustomObd());
    setPartsMarkupPct(loadPartsMarkup());
  };

  const activeNavItem = NAV_ITEMS.find((n) => n.id === section)!;
  const showVehiclePanel =
    section === 'manopera' || section === 'constatare' || section === 'piese';

  const handleRootTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1 || typeof window === 'undefined') return;
    const t = e.touches[0];
    swipeTouchRef.current = {
      x: t.clientX,
      y: t.clientY,
      fromRightEdge: t.clientX >= window.innerWidth - 56,
    };
  };

  const handleRootTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = swipeTouchRef.current;
    swipeTouchRef.current = null;
    if (!start || e.changedTouches.length !== 1) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    // Swipe left from the right edge opens the hidden mobile menu
    if (!mobileNavOpen && start.fromRightEdge && dx <= -32 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      setMobileNavOpen(true);
      return;
    }

    // Swipe right closes the open mobile menu
    if (mobileNavOpen && dx >= 40 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      setMobileNavOpen(false);
    }
  };

  return (
    <div
      className="min-h-screen dmy-ambient-canvas text-[#F4F4F5] flex"
      onTouchStart={handleRootTouchStart}
      onTouchEnd={handleRootTouchEnd}
    >
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-white/10 bg-[var(--dmy-sidebar)] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10">
          <DmyGarageLogo size="lg" />
          <div>
            <div className="font-display text-lg font-extrabold tracking-wide text-white leading-none">
              DMY GARAGE
            </div>
            <div className="text-[10px] text-amber-400 font-medium tracking-wider uppercase mt-0.5">
              Mecanică & Diagnoză
            </div>
          </div>
        </div>

        <nav aria-label="Module atelier" className="flex-1 p-4 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                onMouseEnter={() => SECTION_PREFETCHERS[item.id]?.()}
                onFocus={() => SECTION_PREFETCHERS[item.id]?.()}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'alerter' && urgentAlertCount > 0 && (
                  <span
                    className={`font-mono text-xs px-1.5 py-0.5 rounded font-bold ${
                      active
                        ? 'bg-[var(--dmy-inset)] text-[#F59E0B]'
                        : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    {urgentAlertCount}
                  </span>
                )}
                {item.id === 'masini' && savedCars.length > 0 && (
                  <span
                    className={`font-mono text-xs ${
                      active ? 'text-[#0A0B0D]' : 'text-zinc-500'
                    }`}
                  >
                    {savedCars.length}
                  </span>
                )}
                {item.id === 'oferte' && savedOffers.length > 0 && (
                  <span
                    className={`font-mono text-xs ${
                      active ? 'text-[#0A0B0D]' : 'text-zinc-500'
                    }`}
                  >
                    {savedOffers.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3 text-xs text-zinc-400">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>Fundal & Teme</span>
              </span>
              <button
                type="button"
                onClick={() => setThemeMood(themeMood === 'offroad' ? 'atelier' : 'offroad')}
                className="text-[10px] text-amber-400 hover:underline cursor-pointer"
              >
                {themeMood === 'offroad' ? 'Revino la atelier' : 'Activează fundal Off-Road 🚙'}
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {THEME_MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setThemeMood(m.id)}
                  title={m.label}
                  className={`h-6 rounded border cursor-pointer transition-transform ${
                    themeMood === m.id
                      ? 'border-[#F59E0B] ring-1 ring-[#F59E0B] scale-105'
                      : 'border-white/20 hover:border-white/40'
                  }`}
                  style={{ backgroundColor: m.swatch }}
                  aria-label={`Fundal ${m.label}`}
                />
              ))}
            </div>

            <div className="pt-2 space-y-1.5 border-t border-white/10">
              <label className="block text-[11px] font-medium text-zinc-300">
                Pune propria imagine de fundal:
              </label>
              <div className="flex items-center gap-2">
                <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/5 border border-white/15 rounded-md text-zinc-200 hover:border-[#F59E0B] hover:text-white cursor-pointer truncate">
                  <span>{customBgImage ? 'Schimbă imaginea...' : 'Încarcă fișier foto'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        const res = ev.target?.result;
                        if (typeof res === 'string') {
                          setCustomBgImage(res);
                          setThemeMood('offroad');
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                    className="hidden"
                  />
                </label>
                {customBgImage && (
                  <button
                    type="button"
                    onClick={() => setCustomBgImage('')}
                    className="px-2 py-1.5 text-xs text-red-400 hover:text-red-300 bg-white/5 border border-white/15 rounded-md cursor-pointer"
                    title="Șterge imaginea custom"
                  >
                    Șterge
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-2 border-t border-white/10">
            {(vehicle.brand === '__custom__' ? vehicle.ownBrand : vehicle.brand) && (
              <CarBrandBadge
                brand={vehicle.brand === '__custom__' ? vehicle.ownBrand : vehicle.brand}
                size="sm"
              />
            )}
            <div className="min-w-0 space-y-0.5">
              <div className="font-medium text-zinc-200 truncate">
                {getVehicleShortName(vehicle) || 'Niciun auto'}
              </div>
              <div className="font-mono text-zinc-400 truncate">
                {vehicle.plate || 'Fără nr. înmatriculare'}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract */}
        <header className="no-print sticky top-0 z-30 bg-[var(--dmy-bg)]/95 backdrop-blur-sm border-b border-white/10 px-4 sm:px-6">
          {/* Primary Header Row */}
          <div className="h-14 lg:h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <DmyGarageLogo size="md" className="lg:hidden" />
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold tracking-tight text-white leading-tight whitespace-nowrap lg:hidden">
                  DMY Garage
                </div>
                <h1 className="text-[11px] lg:text-base font-semibold text-[#F59E0B] lg:text-white leading-tight truncate">
                  {activeNavItem.label}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSection('alerter')}
                className={`relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer whitespace-nowrap ${
                  urgentAlertCount > 0
                    ? 'bg-red-500/10 border-red-500/40 text-red-300 hover:bg-red-500/20'
                    : 'bg-[var(--dmy-card)] border-white/15 text-zinc-300 hover:border-white/30'
                }`}
                title="Deschide Alerter Service & Scadențe"
              >
                <Bell className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span className="hidden sm:inline">Alerte</span>
                {urgentAlertCount > 0 && (
                  <span className="font-mono text-[11px] font-bold text-red-400">
                    ({urgentAlertCount})
                  </span>
                )}
              </button>

              {undoStack.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium bg-[var(--dmy-card)] border border-white/15 rounded-md text-zinc-200 hover:border-white/30 cursor-pointer whitespace-nowrap"
                  aria-label="Anulează ultima modificare"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Anulează</span>
                </button>
              )}

              {showVehiclePanel && (
                <button
                  type="button"
                  onClick={handleOpenPreview}
                  className="hidden lg:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Previzualizează PDF</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile Secondary Action Strip (keeps App Logo & Name completely clear above) */}
          {showVehiclePanel && (
            <div className="lg:hidden flex items-center justify-between gap-2 pb-2.5 pt-1 border-t border-white/5">
              <div className="text-[11px] text-zinc-400 truncate">
                {vehicle.plate ? (
                  <span className="font-mono text-zinc-200">{vehicle.plate}</span>
                ) : (
                  <span>{getVehicleShortName(vehicle) || 'Selectează vehiculul'}</span>
                )}
              </div>
              <button
                type="button"
                onClick={handleOpenPreview}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Previzualizează PDF</span>
              </button>
            </div>
          )}
        </header>

        {/* Discreet Right-Edge Swipe Handle on Mobile */}
        {!mobileNavOpen && (
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Glisează din dreapta pentru meniu"
            title="Glisează din dreapta pentru meniu"
            className="no-print lg:hidden fixed right-0 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center w-5 h-16 bg-[var(--dmy-card)]/90 border border-r-0 border-[#F59E0B]/40 rounded-l-lg text-[#F59E0B] shadow-lg active:scale-95 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Right-Side Slide-Over Mobile Nav Drawer (hidden until swiped from right) */}
        {mobileNavOpen && (
          <div
            className="no-print lg:hidden fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileNavOpen(false)}
          >
            <aside
              className="w-72 max-w-[85vw] h-full bg-[var(--dmy-sidebar)] border-l border-white/15 shadow-2xl flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-14 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2.5">
                  <DmyGarageLogo size="md" />
                  <div>
                    <div className="text-sm font-bold text-white leading-none">
                      DMY Garage
                    </div>
                    <div className="text-[10px] text-amber-400 font-medium mt-0.5">
                      Meniu atelier
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Închide meniul"
                  className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav aria-label="Module atelier mobil" className="flex-1 overflow-y-auto p-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSection(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg cursor-pointer ${
                        active
                          ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                          : 'text-zinc-300 hover:bg-white/5'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.id === 'alerter' && urgentAlertCount > 0 && (
                        <span
                          className={`font-mono text-xs px-1.5 py-0.5 rounded font-bold ${
                            active
                              ? 'bg-[var(--dmy-inset)] text-[#F59E0B]'
                              : 'bg-red-500/20 text-red-400'
                          }`}
                        >
                          {urgentAlertCount}
                        </span>
                      )}
                      {item.id === 'masini' && savedCars.length > 0 && (
                        <span className={`font-mono text-xs ${active ? 'text-[#0A0B0D]' : 'text-zinc-500'}`}>
                          {savedCars.length}
                        </span>
                      )}
                      {item.id === 'oferte' && savedOffers.length > 0 && (
                        <span className={`font-mono text-xs ${active ? 'text-[#0A0B0D]' : 'text-zinc-500'}`}>
                          {savedOffers.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="p-4 border-t border-white/10 space-y-3 shrink-0">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                    <Palette className="w-3.5 h-3.5 text-[#F59E0B]" />
                    <span>Fundal prietenos</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {THEME_MOODS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setThemeMood(m.id)}
                        title={m.label}
                        className={`h-7 rounded border cursor-pointer transition-transform ${
                          themeMood === m.id
                            ? 'border-[#F59E0B] ring-1 ring-[#F59E0B] scale-105'
                            : 'border-white/20 hover:border-white/40'
                        }`}
                        style={{ backgroundColor: m.swatch }}
                        aria-label={`Fundal ${m.label}`}
                      />
                    ))}
                  </div>
                </div>
                <div className="text-[11px] text-zinc-500 text-center">
                  Glisează spre dreapta pentru a ascunde
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Workspace Content */}
        <main className="no-print flex-1 p-4 sm:p-6 max-w-[1280px] w-full mx-auto space-y-6">
          {showVehiclePanel && (
            <VehiclePanel
              vehicle={vehicle}
              onChange={setVehicle}
              savedCars={savedCars}
              customModels={customModels}
              onAddCustomModel={handleAddCustomModel}
              onSaveCar={handleSaveCar}
              onResetCar={handleResetCar}
              onOpenSavedCars={() => setSection('masini')}
              showDifficulty={section === 'manopera'}
            />
          )}

          {section === 'manopera' && (
            <LaborBuilder
              vehicle={vehicle}
              activeCarId={activeCarId}
              items={items}
              onChangeItems={handleItemsChange}
              consumables={consumables}
              onChangeConsumables={setConsumables}
              settings={settings}
              onChangeSettings={handleSettingsChange}
              customWorks={customWorks}
              onSaveCustomWork={handleSaveCustomWork}
              savedOffers={savedOffers}
              deductedKeys={deductedKeys}
              onToggleDeductKey={(key) =>
                setDeductedKeys((prev) => ({ ...prev, [key]: !prev[key] }))
              }
              extraMinutes={extraMinutes}
              onChangeExtraMinutes={setExtraMinutes}
              extraReason={extraReason}
              onChangeExtraReason={setExtraReason}
              electricMinutes={electricMinutes}
              onChangeElectricMinutes={setElectricMinutes}
              electricReason={electricReason}
              onChangeElectricReason={setElectricReason}
              travelEnabled={travelEnabled}
              onChangeTravelEnabled={setTravelEnabled}
              travelKm={travelKm}
              onChangeTravelKm={setTravelKm}
              discountEnabled={discountEnabled}
              onChangeDiscountEnabled={setDiscountEnabled}
              discountPercent={discountPercent}
              onChangeDiscountPercent={setDiscountPercent}
              onOpenDocument={handleOpenPreview}
              onImportPartsOffers={(selectedOffers, mode) =>
                handleSendMultiplePartsOffersToLabor(selectedOffers, mode)
              }
              onNotify={notify}
            />
          )}

          <Suspense fallback={<SectionFallback />}>
            {section === 'constatare' && (
              <InspectionBuilder
                checks={inspChecks}
                onChangeChecks={setInspChecks}
                checkPrices={inspCheckPrices}
                onChangeCheckPrices={setInspCheckPrices}
                problemsText={inspProblems}
                onChangeProblemsText={setInspProblems}
                basePrice={inspBasePrice}
                onChangeBasePrice={(p) => {
                  setInspBasePrice(p);
                  handleSettingsChange({ ...settings, cpr: p });
                }}
                paid={inspPaid}
                onChangePaid={setInspPaid}
                discountEnabled={inspDiscountOn}
                onChangeDiscountEnabled={setInspDiscountOn}
                discountPercent={inspDiscountPct}
                onChangeDiscountPercent={setInspDiscountPct}
                settings={settings}
                onOpenDocument={handleOpenPreview}
              />
            )}

            {section === 'piese' && (
              <PartsBuilder
                vehicleKind={vehicle.vk}
                activeVehicleLabel={getVehicleShortName(vehicle)}
                activeVehiclePlate={vehicle.plate.trim().toUpperCase()}
                activeCarId={activeCarId}
                savedCars={savedCars}
                onSelectSavedCarForParts={handleSelectCarInsideParts}
                parts={parts}
                onChangeParts={handlePartsChange}
                partsCatalog={partsCatalog}
                onChangePartsCatalog={handleChangePartsCatalog}
                onImportPartsCatalog={handleImportPartsCatalog}
                markupPct={partsMarkupPct}
                onChangeMarkupPct={(nextPct) => {
                  setPartsMarkupPct(nextPct);
                  savePartsMarkup(nextPct);
                }}
                settings={settings}
                onChangeSettings={handleSettingsChange}
                manufacturers={manufacturers}
                onAddManufacturer={(m) => setManufacturers(saveManufacturer(m))}
                partNamesHistory={partNamesHistory}
                onAddPartNameHistory={(n) => setPartNamesHistory(savePartNameHistory(n))}
                extraAxles={extraAxles}
                onChangeExtraAxles={(next) => {
                  setExtraAxles(next);
                  saveExtraAxles(next);
                }}
                onOpenDocument={handleOpenPreview}
                existingLaborCount={items.length}
                onSendToLabor={handleSendCurrentPartsToLabor}
                onNotify={notify}
              />
            )}

            {section === 'masini' && (
              <SavedCarsView
                cars={savedCars}
                activeCarId={activeCarId}
                onSelectCar={(car) => handleSelectCar(car, 'manopera')}
                onSelectCarForParts={(car) => handleSelectCar(car, 'piese')}
                onUpdateCar={handleUpdateCar}
                onDeleteCar={handleDeleteCar}
                onOpenImport={() => setImportModalOpen(true)}
                onNotify={notify}
              />
            )}

            {section === 'oferte' && (
              <OffersStatsView
                offers={savedOffers}
                onToggleAccepted={handleToggleOfferAccepted}
                onToggleInspectionPaid={handleToggleInspectionPaid}
                onOpenOffer={(offer) => {
                  setPreviewDoc(offer.d);
                  setPreviewOfferId(offer.id);
                }}
                existingLaborCount={items.length}
                onSendPartsOfferToLabor={handleSendPartsOfferToLabor}
                onSendMultiplePartsOffersToLabor={handleSendMultiplePartsOffersToLabor}
                onToggleSentToLabor={handleToggleOfferSentToLabor}
                onToggleUnpaidPersonal={handleToggleOfferUnpaidPersonal}
                onToggleFreeNoCost={handleToggleOfferFreeNoCost}
                onDeleteOffer={handleDeleteOffer}
                settings={settings}
                onChangeSettings={handleSettingsChange}
                customWorks={customWorks}
                onDeleteCustomWork={handleDeleteCustomWork}
                onAfterBackupImport={handleReloadBackupData}
                onOpenBaseImport={() => setImportModalOpen(true)}
                onNotify={notify}
              />
            )}

            {section === 'cupluri' && (
              <TorqueSchematicsView
                activeVehicleLabel={getVehicleShortName(vehicle)}
                onNotify={notify}
              />
            )}

            {section === 'obd' && (
              <ObdCodesView
                customCodes={customObd}
                onChangeCustomCodes={(next) => {
                  setCustomObd(next);
                  saveCustomObd(next);
                }}
                onNotify={notify}
              />
            )}

            {section === 'utilitare' && (
              <WorkshopUtilitiesView
                activeVin={vehicle.vin}
                activeVehicleLabel={getVehicleShortName(vehicle)}
                onApplyVinData={(data) => {
                  setVehicle((prev) => ({
                    ...prev,
                    vin: data.vin || prev.vin,
                    brand: data.brand || prev.brand,
                    model: data.model || prev.model,
                    engine: data.engine || prev.engine,
                    gearbox: data.gearbox === 'Automată' || data.gearbox === 'Manuală' ? data.gearbox : prev.gearbox,
                    year: data.year || prev.year,
                    drivetrain: data.drivetrain === '4x4' ? '4x4' : '4x2',
                    bodyType: data.bodyType || prev.bodyType,
                    plate: data.plate || prev.plate,
                  }));
                }}
                onNotify={notify}
              />
            )}

            {section === 'alerter' && (
              <AlerterView
                cars={savedCars}
                offers={savedOffers}
                manualAlerts={manualAlerts}
                phoneNotifEnabled={phoneNotifEnabled}
                onChangePhoneNotifEnabled={(enabled) => {
                  setPhoneNotifEnabled(enabled);
                  savePhoneNotifEnabled(enabled);
                }}
                onChangeManualAlerts={(next) => {
                  setManualAlerts(next);
                  saveAlerts(next);
                }}
                onSelectCar={handleSelectCar}
                onOpenImport={() => setImportModalOpen(true)}
                onNotify={notify}
              />
            )}
          </Suspense>
        </main>
      </div>

      <Suspense fallback={null}>
        {previewDoc && (
          <DocumentModal
            doc={previewDoc}
            alreadySaved={!!previewOfferId}
            isConfirmed={
              previewOfferId
                ? (() => {
                    const match = savedOffers.find((o) => o.id === previewOfferId);
                    if (!match) return false;
                    return match.d.kind === 'co' ? Boolean(match.d.paid) : Boolean(match.acc);
                  })()
                : false
            }
            isUnpaidPersonal={
              previewOfferId
                ? (() => {
                    const match = savedOffers.find((o) => o.id === previewOfferId);
                    return Boolean(match?.unpaidPersonal || match?.d.unpaidPersonal);
                  })()
                : Boolean(previewDoc.unpaidPersonal)
            }
            onToggleUnpaidPersonal={
              previewOfferId
                ? () => handleToggleOfferUnpaidPersonal(previewOfferId)
                : undefined
            }
            isFreeNoCost={
              previewOfferId
                ? (() => {
                    const match = savedOffers.find((o) => o.id === previewOfferId);
                    return Boolean(match?.freeNoCost || match?.d.freeNoCost);
                  })()
                : Boolean(previewDoc.freeNoCost)
            }
            onToggleFreeNoCost={
              previewOfferId
                ? () => handleToggleOfferFreeNoCost(previewOfferId)
                : undefined
            }
            isSentToLabor={
              previewOfferId
                ? Boolean(savedOffers.find((o) => o.id === previewOfferId)?.sentToLabor)
                : false
            }
            acceptedLockInfo={
              previewOfferId
                ? (() => {
                    const match = savedOffers.find((o) => o.id === previewOfferId);
                    return match ? getAcceptedLockInfo(match) : undefined;
                  })()
                : undefined
            }
            allowBackdateEntry={Boolean(settings.allowBackdateEntry)}
            onClose={() => setPreviewDoc(null)}
            onSaveOffer={handleSaveOfferFromPreview}
            onToggleConfirmed={
              previewOfferId
                ? () => {
                    const match = savedOffers.find((o) => o.id === previewOfferId);
                    if (!match) return;
                    if (match.d.kind === 'co') {
                      handleToggleInspectionPaid(match.id);
                    } else {
                      handleToggleOfferAccepted(match.id);
                    }
                  }
                : undefined
            }
            onUpdateMileage={
              previewOfferId
                ? (nextOdo) => handleUpdateOfferMileage(previewOfferId, nextOdo)
                : undefined
            }
            existingLaborCount={items.length}
            onSendPartsToLabor={
              previewDoc.kind === 'pt'
                ? (mode) => {
                    if (previewOfferId) {
                      const match = savedOffers.find((o) => o.id === previewOfferId);
                      if (match) {
                        handleSendPartsOfferToLabor(match, mode);
                        return;
                      }
                    }
                    handleSendCurrentPartsToLabor(mode);
                  }
                : undefined
            }
          />
        )}

        {importModalOpen && (
          <BaseAppImportModal
            open={importModalOpen}
            onClose={() => setImportModalOpen(false)}
            onAfterImport={handleReloadBackupData}
            onNotify={notify}
          />
        )}
      </Suspense>

      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-lg shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
