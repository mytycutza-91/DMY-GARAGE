export type AppSection =
  | 'manopera'
  | 'constatare'
  | 'piese'
  | 'masini'
  | 'oferte'
  | 'cupluri'
  | 'obd'
  | 'alerter'
  | 'utilitare';

export type VehicleCategory = 'auto' | 'camion' | 'utilaj';

export type WorkGroup = 'roata' | 'capota' | 'sub' | 'nimic';

export interface VehicleForm {
  vk: VehicleCategory;
  brand: string;
  model: string;
  ownBrand: string;
  ownModel: string;
  variant: string;
  engine: string;
  year: string;
  drivetrain: '4x2' | '4x4';
  plate: string;
  vin: string;
  gearbox: '' | 'Manuală' | 'Automată';
  doors: '' | '2/3' | '4/5';
  fuel: '' | 'Benzină' | 'Diesel' | 'Hybrid' | 'Electric';
  bodyType: string;
  clientName: string;
  mileage: string;
  validUntil: string;
  difficulty: string;
}

export interface WorkItem {
  uid: string;
  ci?: number;
  cu?: string;
  part: string;
  h: number;
  pos: 'c' | 'o';
  grp: WorkGroup;
  c: [number, number, number, number];
  note: string;
  cx: number;
  ai: number;
  nk?: string;
  nd?: string;
}

export interface SavedCustomWork {
  part: string;
  h: number;
  pos: 'c' | 'o';
  grp: WorkGroup;
  note: string;
}

export interface ConsumableItem {
  uid: string;
  ci?: number;
  name: string;
  qty: number;
  unit: string;
  price: number;
}

export interface PartLine {
  uid: string;
  name: string;
  qty: number;
  unitNet: number;
  zones: string[];
  manufacturer: string;
}

export interface ImportedCatalogPart {
  id: string;
  name: string;
  code: string;
  manufacturer: string;
  unitNet: number;
  defaultQty: number;
  zones: string[];
  note?: string;
  updatedAt: number;
}

export interface GarageSettings {
  rate: number;
  minLabor: number;
  pkm: number;
  sR: number;
  sC: number;
  sS: number;
  rE: number;
  cpr: number;
  vat: number;
  cp: Record<string, number>;
  allowBackdateEntry?: boolean;
  hideBackdateSetting?: boolean;
}

export interface CarTracking {
  svcD?: string;
  svcK?: string;
  svcI?: string;
  svcM?: string;
  disD?: string;
  disK?: string;
  disI?: string;
  disM?: string;
  itp?: string;
  rca?: string;
  rov?: string;
}

export interface CarPdfAttachment {
  id: string;
  name: string;
}

export type SchematicPdfCategory =
  | 'electric'
  | 'distributie'
  | 'transmisie'
  | 'pinout'
  | 'altele';

export interface SchematicPdfEntry {
  id: string;
  name: string;
  category: SchematicPdfCategory;
  vehicleTag?: string;
  notes?: string;
  sizeBytes: number;
  addedAt: number;
}

export type DiagramRenderMode = 'original' | 'sketch' | 'blueprint';

export interface DiagramCalloutPin {
  id: string;
  number: number;
  xPct: number;
  yPct: number;
  label: string;
  torque?: string;
  note?: string;
  color: 'amber' | 'red' | 'blue' | 'emerald';
}

export interface CustomPhotoDiagram {
  id: string;
  title: string;
  vehicleTag: string;
  engineOrSystem: string;
  mode: DiagramRenderMode;
  edgeThreshold: number;
  pins: DiagramCalloutPin[];
  updatedAt: number;
}

export interface CustomTorqueEntry {
  id: string;
  category:
    | 'Roți & Butuci'
    | 'Frâne & Suspensie'
    | 'Motor & Revizie'
    | 'Distribuție & Transmisie'
    | 'Camioane & Utilitare';
  component: string;
  scope: string;
  thread?: string;
  torqueNm: string;
  angleOrNote: string;
  createdAt: number;
}

export type AlertCategory = 'ITP / Acte' | 'Service / Distribuție' | 'Programare' | 'Piese / Client';

export interface CustomAlertItem {
  id: string;
  title: string;
  plateOrCar: string;
  dueDate: string;
  category: AlertCategory;
  note: string;
  done: boolean;
  createdAt: number;
}

export type ObdSystem =
  | 'Turbo & Aer'
  | 'Injecție & Rampă'
  | 'DPF & Emisii'
  | 'Distribuție & Motor'
  | 'Electrică & CAN'
  | 'ABS / Cutie / Renault DF';

export interface CustomObdCode {
  id: string;
  code: string;
  system: ObdSystem;
  title: string;
  symptoms: string;
  causes: string[];
  fixes: string[];
  appliesTo: string;
  createdAt: number;
}

export interface CustomFluidEntry {
  id: string;
  brandGroup: string;
  models: string;
  engineCode: string;
  oilCapacity: string;
  oilSpec: string;
  gearboxCapacity: string;
  coolantCapacity: string;
  acRefrigerant: string;
  notes?: string;
  createdAt: number;
}

export interface SavedCar {
  id: string;
  name: string;
  f: VehicleForm;
  mine: boolean;
  x: CarTracking;
  pdfs: CarPdfAttachment[];
}

export interface OfferDocRow {
  n: string;
  h: number;
  p: number;
  rv?: string;
}

export interface OfferDocPartLine {
  n: string;
  q: number;
  u: number;
  z: string[];
  f: string;
  c: number;
}

export interface OfferDocument {
  kind: 'of' | 'co' | 'pt';
  date: string;
  car: string;
  bm: string;
  eng: string;
  yr: string;
  dt: string;
  gb: string;
  bt: string;
  dr: string;
  vin: string;
  fuel: string;
  vk: VehicleCategory;
  exp: string;
  cli: string;
  odo: string;
  plate: string;
  rate: number;
  rows: OfferDocRow[];
  cons: { n: string; p: number }[];
  xn?: string;
  en?: string;
  eh?: number;
  rE?: number;
  ded?: { date: string; price: number; n: string }[];
  dedKeys?: string[];
  shownKeys?: string[];
  chk?: string[];
  chkp?: { n: string; p: number }[];
  probs?: string[];
  price?: number;
  paid?: boolean;
  unpaidPersonal?: boolean;
  freeNoCost?: boolean;
  sourcePartsOfferIds?: string[];
  lines?: OfferDocPartLine[];
  t: {
    tot: number;
    work?: number;
    comb?: number;
    parts?: string[];
    hc?: number;
    lab?: number;
    tv?: number;
    cs?: number;
    saved?: number;
    xh?: number;
    el?: number;
    ded?: number;
    dsc?: number;
    dp?: number;
    net?: number;
    vat?: number;
    r?: number;
    cost?: number;
    profit?: number;
  };
}

export interface SavedOffer {
  id: string;
  ts: number;
  carId?: string | null;
  acc?: boolean;
  accAt?: number;
  paidAt?: number;
  used?: boolean;
  usedK?: string[];
  sentToLabor?: boolean;
  unpaidPersonal?: boolean;
  freeNoCost?: boolean;
  d: OfferDocument;
}
