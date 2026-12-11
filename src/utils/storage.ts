import {
  DEFAULT_SETTINGS,
  MANUFACTURERS_DEFAULT,
  normalizePlateOrVin,
  normalizeText,
  type CatalogCategory,
} from '../data/catalog';
import { INITIAL_BACKUP_SEED } from '../data/initialBackupSeed';
import type {
  CustomAlertItem,
  CustomFluidEntry,
  CustomObdCode,
  CustomPhotoDiagram,
  CustomTorqueEntry,
  GarageSettings,
  ImportedCatalogPart,
  OfferDocument,
  SavedCar,
  SavedCustomWork,
  SavedOffer,
  SchematicPdfEntry,
  VehicleForm,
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
  partsMarkup: 'dmy_adaos',
  axles: 'dmy_axe',
  schematicPdfs: 'dmy_scheme_pdfs',
  customDiagrams: 'dmy_custom_diagrams',
  customTorques: 'dmy_custom_torques',
  alerts: 'dmy_alerte',
  customObd: 'dmy_custom_obd',
  customFluids: 'dmy_custom_fluids',
  partsCatalog: 'dmy_piese_catalog',
  seedFlag: 'dmy_seed_copie_2026_12_09_v1',
  insp100MigrationFlag: 'dmy_co_val_100_2026_12_11_v1',
  dobrinCoFreeAndRecoverPtFlag: 'dmy_dobrin_free_and_recover_pt_2026_12_11_v1',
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

export function loadPartsMarkup(): number {
  try {
    const raw = window.localStorage.getItem(KEYS.partsMarkup);
    if (raw === null) return 0;
    const n = Number(JSON.parse(raw));
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    try {
      const raw = Number(window.localStorage.getItem(KEYS.partsMarkup));
      return Number.isFinite(raw) && raw >= 0 ? raw : 0;
    } catch {
      return 0;
    }
  }
}

export function savePartsMarkup(pct: number): void {
  try {
    window.localStorage.setItem(KEYS.partsMarkup, String(pct));
  } catch {
    // Ignore
  }
}

export function inferOfferKind(rawDoc: Partial<OfferDocument> | Record<string, unknown>): 'of' | 'co' | 'pt' {
  const rawKind = (rawDoc as Record<string, unknown>)?.kind;
  if (rawKind === 'of' || rawKind === 'co' || rawKind === 'pt') return rawKind;
  const lines = (rawDoc as Record<string, unknown>)?.lines;
  if (Array.isArray(lines) && lines.length > 0) return 'pt';
  const probs = (rawDoc as Record<string, unknown>)?.probs;
  const chk = (rawDoc as Record<string, unknown>)?.chk;
  const chkp = (rawDoc as Record<string, unknown>)?.chkp;
  if (Array.isArray(probs) || Array.isArray(chk) || Array.isArray(chkp)) return 'co';
  return 'of';
}

export function loadOffers(): SavedOffer[] {
  const list = readJson<SavedOffer[]>(KEYS.offers, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((o) => o && typeof o === 'object' && o.d && typeof o.d === 'object')
    .map((o) => {
      const kind = inferOfferKind(o.d);
      if (o.d.kind === kind && o.d.t) return o;
      return {
        ...o,
        d: {
          ...o.d,
          kind,
          t: o.d.t || { tot: 0 },
        },
      };
    });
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

export function loadPartsCatalog(): ImportedCatalogPart[] {
  const list = readJson<ImportedCatalogPart[]>(KEYS.partsCatalog, []);
  return Array.isArray(list) ? list : [];
}

export function savePartsCatalog(items: ImportedCatalogPart[]): void {
  writeJson(KEYS.partsCatalog, items);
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
  partsCatalog?: ImportedCatalogPart[];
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

function toFiniteNumber(val: unknown, fallback: number): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const num = Number(val);
    if (Number.isFinite(num)) return num;
  }
  return fallback;
}

function normalizeImportedVehicleForm(rawF: Record<string, unknown>): VehicleForm {
  const vkRaw = String(rawF.vk ?? 'auto');
  const vk = vkRaw === 'camion' || vkRaw === 'utilaj' ? vkRaw : 'auto';
  const dtRaw = String(rawF.drivetrain ?? rawF.dt ?? '4x2');
  const gbRaw = String(rawF.gearbox ?? rawF.gb ?? '');
  const drRaw = String(rawF.doors ?? rawF.dr ?? '');
  const fuelRaw = String(rawF.fuel ?? '');

  return {
    vk,
    brand: String(rawF.brand ?? ''),
    model: String(rawF.model ?? ''),
    ownBrand: String(rawF.ownBrand ?? rawF.ownb ?? ''),
    ownModel: String(rawF.ownModel ?? rawF.ownm ?? ''),
    variant: String(rawF.variant ?? rawF.var ?? '').trim(),
    engine: String(rawF.engine ?? rawF.eng ?? '').trim(),
    year: String(rawF.year ?? rawF.yr ?? '').trim(),
    drivetrain: dtRaw === '4x4' ? '4x4' : '4x2',
    plate: String(rawF.plate ?? rawF.pl ?? '').trim().toUpperCase(),
    vin: String(rawF.vin ?? '').trim().toUpperCase(),
    gearbox: gbRaw === 'Manuală' || gbRaw === 'Automată' ? gbRaw : '',
    doors: drRaw === '2/3' || drRaw === '4/5' ? drRaw : '',
    fuel:
      fuelRaw === 'Benzină' ||
      fuelRaw === 'Diesel' ||
      fuelRaw === 'Hybrid' ||
      fuelRaw === 'Electric'
        ? fuelRaw
        : '',
    bodyType: String(rawF.bodyType ?? rawF.bt ?? ''),
    clientName: String(rawF.clientName ?? rawF.cli ?? '').trim(),
    mileage: String(rawF.mileage ?? rawF.odo ?? '').trim(),
    validUntil: String(rawF.validUntil ?? rawF.exp ?? ''),
    difficulty: String(rawF.difficulty ?? ''),
  };
}

function normalizeImportedOfferDoc(rawDoc: Record<string, unknown>): OfferDocument {
  const kind = inferOfferKind(rawDoc);

  const d = rawDoc as unknown as OfferDocument;
  return {
    ...d,
    kind,
    plate: String(rawDoc.plate ?? '').trim().toUpperCase(),
    vin: String(rawDoc.vin ?? '').trim().toUpperCase(),
    cli: String(rawDoc.cli ?? '').trim(),
    rows: Array.isArray(d.rows) ? d.rows : [],
    cons: Array.isArray(d.cons) ? d.cons : [],
    t: d.t || { tot: 0 },
  };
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
    partsCatalog: loadPartsCatalog(),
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

  // Unwrap legacy v1 envelope: { app: "dmy-garage", v: 1, d: { ... } }
  let targetPayload: unknown = parsed;
  if (
    !Array.isArray(parsed) &&
    parsed &&
    typeof parsed === 'object' &&
    'd' in parsed &&
    (parsed as Record<string, unknown>).d &&
    typeof (parsed as Record<string, unknown>).d === 'object' &&
    !Array.isArray((parsed as Record<string, unknown>).d)
  ) {
    const inner = (parsed as Record<string, unknown>).d as Record<string, unknown>;
    if (
      (parsed as Record<string, unknown>).app === 'dmy-garage' ||
      'dmy_oferte' in inner ||
      'dmy_masini' in inner ||
      'manopera' in inner ||
      'offers' in inner ||
      'cars' in inner
    ) {
      targetPayload = inner;
    }
  }

  // Allow direct arrays (either array of cars or array of offers) or object payloads
  const rawObj: Record<string, unknown> = Array.isArray(targetPayload)
    ? targetPayload[0] &&
      typeof targetPayload[0] === 'object' &&
      'd' in (targetPayload[0] as object)
      ? { offers: targetPayload }
      : { cars: targetPayload }
    : (targetPayload as Record<string, unknown>) || {};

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
    unwrapJsonValue<Record<string, unknown>>(rawObj.settings) ??
    unwrapJsonValue<Record<string, unknown>>(rawObj.manopera) ??
    unwrapJsonValue<Record<string, unknown>>(rawObj.setari);

  const rawVat = rawObj.dmy_tva !== undefined ? Number(rawObj.dmy_tva) : undefined;
  const rawMarkup =
    rawObj.dmy_adaos !== undefined ? Number(rawObj.dmy_adaos) : undefined;
  const rawAxles = unwrapJsonValue<{ camion: number; utilaj: number }>(rawObj.dmy_axe);
  const rawAlerts = unwrapJsonValue<CustomAlertItem[]>(rawObj.alerts);

  if (Array.isArray(rawOffers)) {
    const cur = loadOffers();
    const indexById = new Map(cur.map((o, i) => [o.id, i]));
    rawOffers.forEach((o, idx) => {
      if (!o || !o.d || typeof o.d !== 'object') return;
      const oid = o.id || `imp_of_${Date.now()}_${idx}`;
      const normalizedDoc = normalizeImportedOfferDoc(
        o.d as unknown as Record<string, unknown>
      );
      const existingIdx = indexById.get(oid);
      if (existingIdx === undefined) {
        cur.push({ ...o, id: oid, d: normalizedDoc });
        indexById.set(oid, cur.length - 1);
        addedOffers++;
      } else if (!cur[existingIdx].d?.kind) {
        cur[existingIdx] = {
          ...cur[existingIdx],
          d: { ...cur[existingIdx].d, kind: normalizedDoc.kind },
        };
      }
    });
    cur.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    saveOffers(cur);
  }

  if (Array.isArray(rawCars)) {
    const cur = loadCars();
    const indexById = new Map(cur.map((c, i) => [c.id, i]));
    rawCars.forEach((c, idx) => {
      if (!c || !c.f || typeof c.f !== 'object') return;
      const cid = c.id || `imp_car_${Date.now()}_${idx}`;
      const normF = normalizeImportedVehicleForm(c.f as unknown as Record<string, unknown>);
      const computedName =
        c.name ||
        [normF.brand === '__custom__' ? normF.ownBrand : normF.brand, normF.model, normF.variant]
          .filter(Boolean)
          .join(' ') ||
        'Vehicul importat';
      const existingIdx = indexById.get(cid);
      if (existingIdx === undefined) {
        cur.push({
          ...c,
          id: cid,
          name: computedName,
          f: normF,
          mine: Boolean(c.mine),
          x: c.x || {},
          pdfs: Array.isArray(c.pdfs) ? c.pdfs : [],
        });
        indexById.set(cid, cur.length - 1);
        addedCars++;
      } else {
        const existingCar = cur[existingIdx];
        // Repair previously half-imported legacy cars that missed short keys (pl -> plate, cli -> clientName)
        if (!existingCar.f?.plate && !existingCar.f?.clientName && (normF.plate || normF.clientName)) {
          cur[existingIdx] = {
            ...existingCar,
            name: existingCar.name || computedName,
            f: { ...normF, ...existingCar.f, plate: normF.plate, clientName: normF.clientName, year: existingCar.f?.year || normF.year, engine: existingCar.f?.engine || normF.engine, gearbox: existingCar.f?.gearbox || normF.gearbox, bodyType: existingCar.f?.bodyType || normF.bodyType, doors: existingCar.f?.doors || normF.doors, mileage: existingCar.f?.mileage || normF.mileage, variant: existingCar.f?.variant || normF.variant },
          };
        }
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

  const rawPartsCatalog = unwrapJsonValue<ImportedCatalogPart[]>(rawObj.partsCatalog);
  if (Array.isArray(rawPartsCatalog)) {
    const cur = loadPartsCatalog();
    const ids = new Set(cur.map((p) => p.id));
    rawPartsCatalog.forEach((p) => {
      if (p && p.id && p.name && !ids.has(p.id)) {
        cur.push(p);
        ids.add(p.id);
      }
    });
    savePartsCatalog(cur);
  }

  if (
    options?.overwriteSettings &&
    (rawSettings || (rawVat !== undefined && Number.isFinite(rawVat)))
  ) {
    const cur = loadSettings();
    const rs = rawSettings || {};
    const cpRaw = rs.cp && typeof rs.cp === 'object' ? (rs.cp as Record<string, unknown>) : {};
    const normalizedCp: Record<string, number> = { ...cur.cp };
    Object.entries(cpRaw).forEach(([k, v]) => {
      const n = toFiniteNumber(v, NaN);
      if (Number.isFinite(n)) normalizedCp[k] = n;
    });

    const merged: GarageSettings = {
      rate: toFiniteNumber(rs.rate, cur.rate),
      minLabor: toFiniteNumber(rs.minLabor ?? rs.min, cur.minLabor),
      pkm: toFiniteNumber(rs.pkm, cur.pkm),
      sR: toFiniteNumber(rs.sR, cur.sR),
      sC: toFiniteNumber(rs.sC, cur.sC),
      sS: toFiniteNumber(rs.sS, cur.sS),
      rE: toFiniteNumber(rs.rE, cur.rE),
      cpr: toFiniteNumber(rs.cpr, cur.cpr),
      vat:
        rawVat !== undefined && Number.isFinite(rawVat)
          ? rawVat
          : toFiniteNumber(rs.vat, cur.vat),
      cp: normalizedCp,
      allowBackdateEntry: Boolean(rs.allowBackdateEntry ?? cur.allowBackdateEntry),
      hideBackdateSetting: Boolean(rs.hideBackdateSetting ?? cur.hideBackdateSetting),
    };
    saveSettings(merged);
    if (rawMarkup !== undefined && Number.isFinite(rawMarkup) && rawMarkup >= 0) {
      savePartsMarkup(rawMarkup);
    }
    restoredSettings = true;
  } else if (rawMarkup !== undefined && Number.isFinite(rawMarkup) && rawMarkup >= 0 && loadPartsMarkup() === 0) {
    savePartsMarkup(rawMarkup);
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

export function seedInitialBackupOnce(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.localStorage.getItem(KEYS.seedFlag) !== 'done') {
      mergeGarageBackup(JSON.stringify(INITIAL_BACKUP_SEED), { overwriteSettings: true });
      window.localStorage.setItem(KEYS.seedFlag, 'done');
    }
    if (window.localStorage.getItem(KEYS.insp100MigrationFlag) !== 'done') {
      const existingOffers = loadOffers();
      let changed = false;
      const updatedOffers = existingOffers.map((o) => {
        if (inferOfferKind(o.d) !== 'co') return o;
        if (o.d.price === 100 && o.d.t?.tot === 100) return o;
        changed = true;
        return {
          ...o,
          d: {
            ...o.d,
            price: 100,
            t: {
              ...o.d.t,
              tot: 100,
              dsc: 0,
            },
          },
        };
      });
      if (changed) {
        saveOffers(updatedOffers);
      }
      const curSettings = loadSettings();
      if (!curSettings.cpr) {
        saveSettings({ ...curSettings, cpr: 100 });
      }
      window.localStorage.setItem(KEYS.insp100MigrationFlag, 'done');
    }
    if (window.localStorage.getItem(KEYS.dobrinCoFreeAndRecoverPtFlag) !== 'done') {
      const existingOffers = loadOffers();
      const laborOffers = existingOffers.filter((o) => inferOfferKind(o.d) === 'of');
      const hasMatchingLaborForParts = (pt: SavedOffer) => {
        const ptPlate = normalizePlateOrVin(pt.d.plate);
        const ptVin = normalizePlateOrVin(pt.d.vin);
        return laborOffers.some((lab) => {
          if (lab.d.sourcePartsOfferIds?.includes(pt.id)) return true;
          if (pt.carId && lab.carId && pt.carId === lab.carId) return true;
          const lp = normalizePlateOrVin(lab.d.plate);
          if (ptPlate && lp && ptPlate === lp) return true;
          const lv = normalizePlateOrVin(lab.d.vin);
          if (ptVin && lv && ptVin === lv) return true;
          return false;
        });
      };

      let changed = false;
      const updatedOffers = existingOffers.map((o) => {
        const k = inferOfferKind(o.d);
        if (k === 'co' && normalizeText(o.d.cli).trim() === 'dobrin gheorghe') {
          if (!o.freeNoCost || !o.d.freeNoCost || o.unpaidPersonal || o.d.unpaidPersonal) {
            changed = true;
            return {
              ...o,
              freeNoCost: true,
              unpaidPersonal: false,
              d: {
                ...o.d,
                freeNoCost: true,
                unpaidPersonal: false,
              },
            };
          }
        }
        if (k === 'pt' && o.sentToLabor && !hasMatchingLaborForParts(o)) {
          changed = true;
          return {
            ...o,
            sentToLabor: false,
          };
        }
        return o;
      });
      if (changed) {
        saveOffers(updatedOffers);
      }
      window.localStorage.setItem(KEYS.dobrinCoFreeAndRecoverPtFlag, 'done');
    }
  } catch {
    // Ignore storage issues
  }
}

export const CATALOG_CATEGORIES: ('Toate' | CatalogCategory)[] = [
  'Toate',
  'Frâne',
  'Suspensie & Direcție',
  'Revizie & Filtre',
  'Motor & Distribuție',
  'Electrică & Altele',
];
