import {
  DEFAULT_SETTINGS,
  MANUFACTURERS_DEFAULT,
  type CatalogCategory,
} from '../data/catalog';
import type {
  CustomAlertItem,
  CustomFluidEntry,
  CustomObdCode,
  CustomPhotoDiagram,
  CustomTorqueEntry,
  GarageSettings,
  SavedCar,
  SavedCustomWork,
  SavedOffer,
  SchematicPdfEntry,
} from '../types/garage';

const KEYS = {
  settings: 'manopera',
  offers: 'dmy_oferte',
  cars: 'dmy_masini',
  customWorks: 'dmy_lucrari',
  customModels: 'dmy_modele',
  manufacturers: 'dmy_producatori',
  partNames: 'dmy_piese_nume',
  vat: 'dmy_tva',
  axles: 'dmy_axe',
  schematicPdfs: 'dmy_scheme_pdfs',
  customDiagrams: 'dmy_custom_diagrams',
  customTorques: 'dmy_custom_torques',
  alerts: 'dmy_alerte',
  customObd: 'dmy_custom_obd',
  customFluids: 'dmy_custom_fluids',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadSettings(): GarageSettings {
  const saved = readJson<Partial<GarageSettings>>(KEYS.settings, {});
  const vatRaw = window.localStorage.getItem(KEYS.vat);
  const vat = vatRaw ? Number(vatRaw) : saved.vat ?? DEFAULT_SETTINGS.vat;
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    vat: Number.isFinite(vat) ? vat : DEFAULT_SETTINGS.vat,
    cp: saved.cp || {},
  };
}

export function saveSettings(settings: GarageSettings): void {
  writeJson(KEYS.settings, settings);
  try {
    window.localStorage.setItem(KEYS.vat, String(settings.vat));
  } catch {
    // Ignore
  }
}

export function loadOffers(): SavedOffer[] {
  const list = readJson<SavedOffer[]>(KEYS.offers, []);
  return Array.isArray(list) ? list : [];
}

export function saveOffers(offers: SavedOffer[]): void {
  writeJson(KEYS.offers, offers.slice(0, 200));
}

export function loadCars(): SavedCar[] {
  const list = readJson<SavedCar[]>(KEYS.cars, []);
  return Array.isArray(list) ? list : [];
}

export function saveCars(cars: SavedCar[]): void {
  writeJson(KEYS.cars, cars);
}

export function loadCustomWorks(): Record<string, SavedCustomWork> {
  return readJson<Record<string, SavedCustomWork>>(KEYS.customWorks, {});
}

export function saveCustomWorks(works: Record<string, SavedCustomWork>): void {
  writeJson(KEYS.customWorks, works);
}

export function loadCustomModels(): Record<string, string[]> {
  return readJson<Record<string, string[]>>(KEYS.customModels, {});
}

export function saveCustomModels(models: Record<string, string[]>): void {
  writeJson(KEYS.customModels, models);
}

export function loadManufacturers(): string[] {
  const saved = readJson<string[]>(KEYS.manufacturers, []);
  const combined = [...saved];
  for (const m of MANUFACTURERS_DEFAULT) {
    if (!combined.includes(m)) combined.push(m);
  }
  return combined;
}

export function saveManufacturer(name: string): string[] {
  const trimmed = name.trim();
  const saved = readJson<string[]>(KEYS.manufacturers, []);
  if (trimmed && !saved.includes(trimmed)) {
    saved.unshift(trimmed);
    saved.length = Math.min(saved.length, 60);
    writeJson(KEYS.manufacturers, saved);
  }
  return loadManufacturers();
}

export function loadPartNamesHistory(): string[] {
  return readJson<string[]>(KEYS.partNames, []);
}

export function savePartNameHistory(name: string): string[] {
  const trimmed = name.trim();
  const list = loadPartNamesHistory();
  if (trimmed && !list.includes(trimmed)) {
    list.unshift(trimmed);
    list.length = Math.min(list.length, 100);
    writeJson(KEYS.partNames, list);
  }
  return list;
}

export function loadExtraAxles(): { camion: number; utilaj: number } {
  return readJson(KEYS.axles, { camion: 0, utilaj: 0 });
}

export function saveExtraAxles(axles: { camion: number; utilaj: number }): void {
  writeJson(KEYS.axles, axles);
}

// IndexedDB for vehicle PDF attachments (compatible with original 'dmy' DB)
function openPdfDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open('dmy', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('pdf')) {
        req.result.createObjectStore('pdf');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putCarPdf(id: string, file: Blob): Promise<void> {
  const db = await openPdfDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('pdf', 'readwrite');
    tx.objectStore('pdf').put(file, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCarPdf(id: string): Promise<Blob | undefined> {
  const db = await openPdfDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('pdf', 'readonly');
    const req = tx.objectStore('pdf').get(id);
    req.onsuccess = () => resolve(req.result as Blob | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteCarPdf(id: string): Promise<void> {
  const db = await openPdfDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('pdf', 'readwrite');
    tx.objectStore('pdf').delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function loadSchematicPdfs(): SchematicPdfEntry[] {
  const list = readJson<SchematicPdfEntry[]>(KEYS.schematicPdfs, []);
  return Array.isArray(list) ? list : [];
}

export function saveSchematicPdfs(entries: SchematicPdfEntry[]): void {
  writeJson(KEYS.schematicPdfs, entries);
}

export async function putSchematicPdf(id: string, file: Blob): Promise<void> {
  return putCarPdf(`sch_${id}`, file);
}

export async function getSchematicPdf(id: string): Promise<Blob | undefined> {
  return getCarPdf(`sch_${id}`);
}

export async function deleteSchematicPdf(id: string): Promise<void> {
  return deleteCarPdf(`sch_${id}`);
}

export function loadCustomDiagrams(): CustomPhotoDiagram[] {
  const list = readJson<CustomPhotoDiagram[]>(KEYS.customDiagrams, []);
  return Array.isArray(list) ? list : [];
}

export function saveCustomDiagrams(list: CustomPhotoDiagram[]): void {
  writeJson(KEYS.customDiagrams, list);
}

export async function putDiagramImage(id: string, file: Blob): Promise<void> {
  return putCarPdf(`diag_${id}`, file);
}

export async function getDiagramImage(id: string): Promise<Blob | undefined> {
  return getCarPdf(`diag_${id}`);
}

export async function deleteDiagramImage(id: string): Promise<void> {
  return deleteCarPdf(`diag_${id}`);
}

export function loadCustomTorques(): CustomTorqueEntry[] {
  const list = readJson<CustomTorqueEntry[]>(KEYS.customTorques, []);
  return Array.isArray(list) ? list : [];
}

export function saveCustomTorques(list: CustomTorqueEntry[]): void {
  writeJson(KEYS.customTorques, list);
}

export function loadAlerts(): CustomAlertItem[] {
  const list = readJson<CustomAlertItem[]>(KEYS.alerts, []);
  return Array.isArray(list) ? list : [];
}

export function saveAlerts(list: CustomAlertItem[]): void {
  writeJson(KEYS.alerts, list);
}

export function loadCustomObd(): CustomObdCode[] {
  const list = readJson<CustomObdCode[]>(KEYS.customObd, []);
  return Array.isArray(list) ? list : [];
}

export function saveCustomObd(list: CustomObdCode[]): void {
  writeJson(KEYS.customObd, list);
}

export function loadCustomFluids(): CustomFluidEntry[] {
  const list = readJson<CustomFluidEntry[]>(KEYS.customFluids, []);
  return Array.isArray(list) ? list : [];
}

export function saveCustomFluids(list: CustomFluidEntry[]): void {
  writeJson(KEYS.customFluids, list);
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  offers: SavedOffer[];
  cars: SavedCar[];
  customWorks: Record<string, SavedCustomWork>;
  customModels: Record<string, string[]>;
  manufacturers: string[];
  partNames?: string[];
  settings: GarageSettings;
  alerts?: CustomAlertItem[];
  customTorques?: CustomTorqueEntry[];
  customObd?: CustomObdCode[];
}

function unwrapJsonValue<T>(val: unknown): T | undefined {
  if (val === undefined || val === null) return undefined;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return undefined;
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      return undefined;
    }
  }
  return val as T;
}

export function exportGarageBackup(): string {
  const payload: BackupPayload = {
    version: 3,
    exportedAt: new Date().toISOString(),
    offers: loadOffers(),
    cars: loadCars(),
    customWorks: loadCustomWorks(),
    customModels: loadCustomModels(),
    manufacturers: readJson<string[]>(KEYS.manufacturers, []),
    partNames: loadPartNamesHistory(),
    settings: loadSettings(),
    alerts: loadAlerts(),
    customTorques: loadCustomTorques(),
    customObd: loadCustomObd(),
  };
  return JSON.stringify(payload, null, 2);
}

export function mergeGarageBackup(
  rawJson: string,
  options?: { overwriteSettings?: boolean }
): {
  addedOffers: number;
  addedCars: number;
  addedWorks: number;
  addedModels: number;
  addedManufacturers: number;
  addedAlerts: number;
  restoredSettings: boolean;
} {
  const parsed = JSON.parse(rawJson) as unknown;
  let addedOffers = 0;
  let addedCars = 0;
  let addedWorks = 0;
  let addedModels = 0;
  let addedManufacturers = 0;
  let addedAlerts = 0;
  let restoredSettings = false;

  // Allow direct arrays (either array of cars or array of offers) or object payloads
  const rawObj: Record<string, unknown> = Array.isArray(parsed)
    ? parsed[0] && typeof parsed[0] === 'object' && 'd' in (parsed[0] as object)
      ? { offers: parsed }
      : { cars: parsed }
    : (parsed as Record<string, unknown>) || {};

  // Support v2/v3 keys AND raw base-app localStorage keys (even double-stringified via JSON.stringify(localStorage))
  const rawOffers =
    unwrapJsonValue<SavedOffer[]>(rawObj.offers) ??
    unwrapJsonValue<SavedOffer[]>(rawObj.dmy_oferte) ??
    unwrapJsonValue<SavedOffer[]>(rawObj.oferte);

  const rawCars =
    unwrapJsonValue<SavedCar[]>(rawObj.cars) ??
    unwrapJsonValue<SavedCar[]>(rawObj.dmy_masini) ??
    unwrapJsonValue<SavedCar[]>(rawObj.masini);

  const rawWorks =
    unwrapJsonValue<Record<string, SavedCustomWork>>(rawObj.customWorks) ??
    unwrapJsonValue<Record<string, SavedCustomWork>>(rawObj.dmy_lucrari) ??
    unwrapJsonValue<Record<string, SavedCustomWork>>(rawObj.lucrari);

  const rawModels =
    unwrapJsonValue<Record<string, string[]>>(rawObj.customModels) ??
    unwrapJsonValue<Record<string, string[]>>(rawObj.dmy_modele) ??
    unwrapJsonValue<Record<string, string[]>>(rawObj.modele);

  const rawManufacturers =
    unwrapJsonValue<string[]>(rawObj.manufacturers) ??
    unwrapJsonValue<string[]>(rawObj.dmy_producatori) ??
    unwrapJsonValue<string[]>(rawObj.producatori);

  const rawPartNames =
    unwrapJsonValue<string[]>(rawObj.partNames) ??
    unwrapJsonValue<string[]>(rawObj.dmy_piese_nume);

  const rawSettings =
    unwrapJsonValue<Partial<GarageSettings>>(rawObj.settings) ??
    unwrapJsonValue<Partial<GarageSettings>>(rawObj.manopera) ??
    unwrapJsonValue<Partial<GarageSettings>>(rawObj.setari);

  const rawVat = rawObj.dmy_tva !== undefined ? Number(rawObj.dmy_tva) : undefined;
  const rawAxles = unwrapJsonValue<{ camion: number; utilaj: number }>(rawObj.dmy_axe);
  const rawAlerts = unwrapJsonValue<CustomAlertItem[]>(rawObj.alerts);

  if (Array.isArray(rawOffers)) {
    const cur = loadOffers();
    const ids = new Set(cur.map((o) => o.id));
    rawOffers.forEach((o, idx) => {
      if (!o || !o.d) return;
      const oid = o.id || `imp_of_${Date.now()}_${idx}`;
      if (!ids.has(oid)) {
        cur.push({ ...o, id: oid });
        ids.add(oid);
        addedOffers++;
      }
    });
    cur.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    saveOffers(cur);
  }

  if (Array.isArray(rawCars)) {
    const cur = loadCars();
    const ids = new Set(cur.map((c) => c.id));
    rawCars.forEach((c, idx) => {
      if (!c || !c.f) return;
      const cid = c.id || `imp_car_${Date.now()}_${idx}`;
      if (!ids.has(cid)) {
        cur.push({
          ...c,
          id: cid,
          name:
            c.name ||
            [c.f.brand === '__custom__' ? c.f.ownBrand : c.f.brand, c.f.model]
              .filter(Boolean)
              .join(' ') ||
            'Vehicul importat',
          mine: Boolean(c.mine),
          x: c.x || {},
          pdfs: Array.isArray(c.pdfs) ? c.pdfs : [],
        });
        ids.add(cid);
        addedCars++;
      }
    });
    saveCars(cur);
  }

  if (rawWorks && typeof rawWorks === 'object') {
    const cur = loadCustomWorks();
    Object.entries(rawWorks).forEach(([k, v]) => {
      if (v && v.part && !cur[k]) {
        cur[k] = v;
        addedWorks++;
      }
    });
    saveCustomWorks(cur);
  }

  if (rawModels && typeof rawModels === 'object') {
    const cur = loadCustomModels();
    Object.entries(rawModels).forEach(([brand, list]) => {
      if (!Array.isArray(list)) return;
      const existing = cur[brand] || [];
      const merged = Array.from(new Set([...existing, ...list.filter(Boolean)]));
      if (merged.length > existing.length) {
        addedModels += merged.length - existing.length;
      }
      cur[brand] = merged;
    });
    saveCustomModels(cur);
  }

  if (Array.isArray(rawManufacturers)) {
    const prevCount = loadManufacturers().length;
    rawManufacturers.forEach((m) => {
      if (typeof m === 'string' && m.trim()) saveManufacturer(m);
    });
    addedManufacturers = Math.max(0, loadManufacturers().length - prevCount);
  }

  if (Array.isArray(rawPartNames)) {
    rawPartNames.forEach((p) => {
      if (typeof p === 'string' && p.trim()) savePartNameHistory(p);
    });
  }

  if (Array.isArray(rawAlerts)) {
    const cur = loadAlerts();
    const ids = new Set(cur.map((a) => a.id));
    rawAlerts.forEach((al) => {
      if (al && al.id && !ids.has(al.id)) {
        cur.push(al);
        ids.add(al.id);
        addedAlerts++;
      }
    });
    saveAlerts(cur);
  }

  if (options?.overwriteSettings && (rawSettings || (rawVat !== undefined && Number.isFinite(rawVat)))) {
    const cur = loadSettings();
    const merged: GarageSettings = {
      ...cur,
      ...(rawSettings || {}),
      vat:
        rawVat !== undefined && Number.isFinite(rawVat)
          ? rawVat
          : rawSettings?.vat ?? cur.vat,
      cp: { ...cur.cp, ...(rawSettings?.cp || {}) },
    };
    saveSettings(merged);
    restoredSettings = true;
  }

  if (rawAxles && (rawAxles.camion || rawAxles.utilaj)) {
    saveExtraAxles({
      camion: Number(rawAxles.camion) || 0,
      utilaj: Number(rawAxles.utilaj) || 0,
    });
  }

  return {
    addedOffers,
    addedCars,
    addedWorks,
    addedModels,
    addedManufacturers,
    addedAlerts,
    restoredSettings,
  };
}

export const CATALOG_CATEGORIES: ('Toate' | CatalogCategory)[] = [
  'Toate',
  'Frâne',
  'Suspensie & Direcție',
  'Revizie & Filtre',
  'Motor & Distribuție',
  'Electrică & Altele',
];
