import { useDeferredValue, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  ClipboardCheck,
  Disc,
  Droplets,
  Gauge,
  Printer,
  RotateCcw,
  Ruler,
  Search,
  SearchCheck,
  ShieldAlert,
  ThermometerSnowflake,
  Wrench,
  Zap,
} from 'lucide-react';
import { WMI_PREFIXES, decodeVinYear, normalizePlateOrVin, normalizeText } from '../data/catalog';
import {
  AC_DIAGNOSIS_PATTERNS,
  AC_PRESSURE_TABLE,
  CRITICAL_WORKSHOP_RULES,
  DASHBOARD_WARNINGS,
  METRIC_BOLT_TABLE,
  OIL_PLUG_KEYS,
  SENSOR_VALUES_GUIDE,
  SERVICE_RESET_GUIDES,
  SPECIALTY_TOOL_CASES,
  SYMPTOM_QUICK_GUIDE,
} from '../data/workshopReferences';
import {
  SchematicPrintModal,
  type PrintableSchematicData,
} from './SchematicPrintModal';
import { loadCars, loadOffers } from '../utils/storage';

type UtilityTab =
  | 'vin'
  | 'chei_scule'
  | 'martori'
  | 'senzori_ac'
  | 'reset_service'
  | 'filete_conversii'
  | 'anvelope'
  | 'baterie'
  | 'antigel'
  | 'itp';

const VIN_TRANSLIT: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8,
  J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
  S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9,
  '0': 0, '1': 1, '2': 2, '3': 3, '4': 4,
  '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
};

const VIN_WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

function validateVinCheckDigit(vin: string): 'valid' | 'invalid' | 'na' {
  if (vin.length !== 17) return 'na';
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const ch = vin[i];
    if (ch === 'I' || ch === 'O' || ch === 'Q') return 'invalid';
    const val = VIN_TRANSLIT[ch];
    if (val === undefined) return 'invalid';
    sum += val * VIN_WEIGHTS[i];
  }
  const rem = sum % 11;
  const expected = rem === 10 ? 'X' : String(rem);
  return vin[8] === expected ? 'valid' : 'na'; // Note: EU VINs often don't enforce North-American check digit
}

function getWmiRegion(char1: string): string {
  if (!char1) return '—';
  if ('ABCDEFGH'.includes(char1)) return 'Africa';
  if ('JKLMNPR'.includes(char1)) return 'Asia';
  if ('STUVWXYZ'.includes(char1)) return 'Europa';
  if ('12345'.includes(char1)) return 'America de Nord';
  if ('67'.includes(char1)) return 'Oceania';
  if ('89'.includes(char1)) return 'America de Sud';
  return '—';
}

const FUSE_TABLE = [
  { amp: 2, color: 'Gri', colorHex: '#9CA3AF', miniMvPer100mA: 5.5 },
  { amp: 3, color: 'Mov', colorHex: '#A855F7', miniMvPer100mA: 3.1 },
  { amp: 5, color: 'Portocaliu / Bej', colorHex: '#F97316', miniMvPer100mA: 1.7 },
  { amp: 7.5, color: 'Maro', colorHex: '#92400E', miniMvPer100mA: 1.0 },
  { amp: 10, color: 'Roșu', colorHex: '#EF4444', miniMvPer100mA: 0.7 },
  { amp: 15, color: 'Albastru', colorHex: '#3B82F6', miniMvPer100mA: 0.45 },
  { amp: 20, color: 'Galben', colorHex: '#EAB308', miniMvPer100mA: 0.32 },
  { amp: 25, color: 'Alb / Transparent', colorHex: '#E4E4E7', miniMvPer100mA: 0.25 },
  { amp: 30, color: 'Verde', colorHex: '#22C55E', miniMvPer100mA: 0.19 },
];

type ItpStatus = 'ok' | 'warn' | 'fail';

interface ItpRow {
  id: string;
  label: string;
  rule: string;
  status: ItpStatus;
}

const DEFAULT_ITP_ROWS: ItpRow[] = [
  { id: 'serii', label: 'Serie șasiu (VIN) & cod motor vizibile + plăcuțe', rule: 'Lisibil, fără rugină severă sau modificări', status: 'ok' },
  { id: 'lumini', label: 'Faruri (fază scurtă/lungă), stopuri, semnalizări, marșarier', rule: 'Reglaj corect, fără aburire severă / becuri arse', status: 'ok' },
  { id: 'frane_svc', label: 'Eficiență & dezechilibru frână de serviciu', rule: 'Dezechilibru max < 30% pe aceeași punte · furtune fără crăpături', status: 'ok' },
  { id: 'frane_mana', label: 'Frână de staționare (mecanică / EPB)', rule: 'Blochează simetric ambele roți spate', status: 'ok' },
  { id: 'directie', label: 'Jocuri direcție & suspensie (pivoți, capete bară, bucșe, arcuri)', rule: 'Zero joc sesizabil; arc nerupt; burdufuri etanșe', status: 'ok' },
  { id: 'anvelope', label: 'Dimensiuni anvelope conform CIV + profil minim', rule: 'Minim 1.6 mm profil; același profil/dimensiune pe punte', status: 'ok' },
  { id: 'noxe', label: 'Noxe / Opacitate / DPF / EGR / Martor Check Engine & OBD', rule: 'Zero martori aprinși (Check, ABS, Airbag); DPF prezent!', status: 'ok' },
  { id: 'scurgeri', label: 'Scurgeri fluide motor / cutie / direcție & evacuare etanșă', rule: 'Fără picurare activă și fără tobe sparte', status: 'ok' },
  { id: 'parbriz', label: 'Parbriz (zona ștergătoarelor), ștergătoare & claxon', rule: 'Fără fisuri în câmpul vizual', status: 'ok' },
  { id: 'kit', label: 'Pachet obligatoriu: Trusă medicală, 2 triunghiuri, extinctor valabil', rule: 'Termen valabilitate neexpirat', status: 'ok' },
];

export function WorkshopUtilitiesView({
  activeVin,
  activeVehicleLabel,
  onApplyVinData,
  onNotify,
}: {
  activeVin?: string;
  activeVehicleLabel?: string;
  onApplyVinData?: (data: {
    vin: string;
    brand?: string;
    model?: string;
    engine?: string;
    gearbox?: string;
    year?: string;
    drivetrain?: string;
    bodyType?: string;
    plate?: string;
  }) => void;
  onNotify?: (msg: string) => void;
}) {
  const [tab, setTab] = useState<UtilityTab>('vin');
  const [printData, setPrintData] = useState<PrintableSchematicData | null>(null);

  // 1. VIN Decoder state
  const [vinInput, setVinInput] = useState(activeVin || '');
  const cleanVin = normalizePlateOrVin(vinInput);
  const wmi = cleanVin.slice(0, 3);
  const decodedBrand = WMI_PREFIXES[wmi];
  const decodedYear = cleanVin.length >= 10 ? decodeVinYear(cleanVin[9]) : '';
  const vinCheck = validateVinCheckDigit(cleanVin);

  const savedCarsList = useMemo(() => loadCars(), []);
  const savedOffersList = useMemo(() => loadOffers(), []);

  const matchedVehicleInfo = useMemo(() => {
    if (!cleanVin || cleanVin.length < 6) return null;
    for (const c of savedCarsList) {
      const cvin = normalizePlateOrVin(c.f?.vin);
      if (cvin && (cvin.includes(cleanVin) || cleanVin.includes(cvin))) {
        return {
          brand: c.f.brand === '__custom__' ? c.f.ownBrand : c.f.brand,
          model: c.f.brand === '__custom__' ? c.f.ownModel : c.f.model,
          engine: c.f.engine,
          gearbox: c.f.gearbox,
          year: c.f.year,
          drivetrain: c.f.drivetrain,
          bodyType: c.f.bodyType,
          plate: c.f.plate,
          source: 'Baza de date mașini',
        };
      }
    }
    for (const o of savedOffersList) {
      const ofvin = normalizePlateOrVin(o.d?.vin);
      if (ofvin && (ofvin.includes(cleanVin) || cleanVin.includes(ofvin))) {
        return {
          brand: o.d.bm ? o.d.bm.split(' ')[0] : '',
          model: o.d.bm ? o.d.bm.split(' ').slice(1).join(' ') : '',
          engine: o.d.eng,
          gearbox: o.d.gb,
          year: o.d.yr,
          drivetrain: o.d.dt,
          bodyType: o.d.bt,
          plate: o.d.plate,
          source: 'Istoric oferte',
        };
      }
    }
    return null;
  }, [cleanVin, savedCarsList, savedOffersList]);

  // 2. Tire Calculator state
  const [t1W, setT1W] = useState('205');
  const [t1P, setT1P] = useState('55');
  const [t1R, setT1R] = useState('16');
  const [t2W, setT2W] = useState('225');
  const [t2P, setT2P] = useState('45');
  const [t2R, setT2R] = useState('17');
  const [dotCode, setDotCode] = useState('2421');

  const tireCalc = useMemo(() => {
    const calcOne = (wStr: string, pStr: string, rStr: string) => {
      const w = Math.max(100, parseFloat(wStr) || 205);
      const p = Math.max(20, parseFloat(pStr) || 55);
      const r = Math.max(10, parseFloat(rStr) || 16);
      const sidewallMm = (w * p) / 100;
      const rimMm = r * 25.4;
      const diameterMm = rimMm + 2 * sidewallMm;
      const circMm = diameterMm * Math.PI;
      return { sidewallMm, diameterMm, circMm };
    };
    const a = calcOne(t1W, t1P, t1R);
    const b = calcOne(t2W, t2P, t2R);
    const diffPct = ((b.diameterMm - a.diameterMm) / a.diameterMm) * 100;
    const radiusDiffMm = (b.diameterMm - a.diameterMm) / 2;
    const ratio = b.diameterMm / a.diameterMm;
    return {
      a,
      b,
      diffPct,
      radiusDiffMm,
      speed50: 50 * ratio,
      speed90: 90 * ratio,
      speed130: 130 * ratio,
    };
  }, [t1W, t1P, t1R, t2W, t2P, t2R]);

  const dotDecoded = useMemo(() => {
    const clean = dotCode.replace(/\D/g, '');
    if (clean.length !== 4) return null;
    const week = parseInt(clean.slice(0, 2), 10);
    const yr = 2000 + parseInt(clean.slice(2, 4), 10);
    if (week < 1 || week > 53) return null;
    const nowYr = new Date().getFullYear();
    const ageYears = Math.max(0, nowYr - yr);
    return { week, yr, ageYears };
  }, [dotCode]);

  // 3. Battery & Parasitic Draw state
  const [restVolt, setRestVolt] = useState('12.4');
  const [chargeVolt, setChargeVolt] = useState('14.2');
  const [fuseAmp, setFuseAmp] = useState(10);
  const [fuseMv, setFuseMv] = useState('1.4');

  const batteryEval = useMemo(() => {
    const v = parseFloat(restVolt) || 0;
    if (v >= 12.65) return { soc: '100%', label: 'Baterie încărcată complet', tone: 'text-emerald-400' };
    if (v >= 12.45) return { soc: '~75%', label: 'Stare bună (acceptabil)', tone: 'text-emerald-300' };
    if (v >= 12.2) return { soc: '~50%', label: 'Descărcată parțial — pune pe redresor', tone: 'text-amber-400' };
    if (v > 0) return { soc: '< 25%', label: 'Sulfatare / Critic — risc nepornire!', tone: 'text-red-400' };
    return { soc: '—', label: 'Introdu tensiunea', tone: 'text-zinc-400' };
  }, [restVolt]);

  const chargeEval = useMemo(() => {
    const v = parseFloat(chargeVolt) || 0;
    if (v >= 13.7 && v <= 14.8) return { label: 'Încărcare normală alternator', tone: 'text-emerald-400' };
    if (v >= 12.7 && v < 13.7) return { label: 'Posibil alternator Smart (BMS/IBS) cu baterie încărcată — verifică cu faza lungă aprinsă!', tone: 'text-amber-300' };
    if (v > 14.9) return { label: 'SUPRAÎNCĂRCARE! Regulator defect — risc ardere calculatoare/becuri', tone: 'text-red-400' };
    if (v > 0) return { label: 'NU încarcă! Verifică punte diode, releu, cărbuni, curea, fir excitație/LIN', tone: 'text-red-400' };
    return { label: '—', tone: 'text-zinc-400' };
  }, [chargeVolt]);

  const selectedFuseSpec = FUSE_TABLE.find((f) => f.amp === fuseAmp) || FUSE_TABLE[4];
  const estimatedMa = ((parseFloat(fuseMv) || 0) / selectedFuseSpec.miniMvPer100mA) * 100;

  // 4. ITP Checklist state
  const [itpRows, setItpRows] = useState<ItpRow[]>(DEFAULT_ITP_ROWS);
  const [itpNote, setItpNote] = useState('');

  const handlePrintItp = () => {
    setPrintData({
      title: 'FIȘĂ VERIFICARE PRE-ITP & RAMPĂ',
      subtitle: 'Inspecție tehnică vizuală și mecanică înainte de ITP / predare client',
      vehicleLabel: activeVehicleLabel,
      renderGraphic: (forPrint) => (
        <div className="space-y-2">
          {itpRows.map((row) => (
            <div
              key={row.id}
              className={`flex items-center justify-between gap-3 px-3 py-2 rounded border text-xs ${
                forPrint ? 'border-zinc-300 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
              }`}
            >
              <div>
                <div className="font-semibold text-zinc-900">{row.label}</div>
                <div className="text-[11px] text-zinc-500">{row.rule}</div>
              </div>
              <span
                className={`font-mono font-bold uppercase px-2 py-0.5 rounded text-[11px] ${
                  row.status === 'ok'
                    ? 'bg-emerald-100 text-emerald-800'
                    : row.status === 'warn'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-red-100 text-red-800'
                }`}
              >
                {row.status === 'ok' ? 'ADMIS' : row.status === 'warn' ? 'ATENȚIE' : 'RESPINS'}
              </span>
            </div>
          ))}
        </div>
      ),
      bulletNotes: [
        ...(itpNote.trim() ? [`Observații mecanic: ${itpNote.trim()}`] : []),
        'Verificarea în atelier este orientativă și ajută la remedierea problemelor înaintea stației ITP.',
      ],
    });
  };

  // 5. Coolant Dilution Calculator
  const [coolantTotalL, setCoolantTotalL] = useState('7.0');
  const [targetFreeze, setTargetFreeze] = useState<-20 | -30 | -37 | -45>(-37);
  const ratioMap: Record<-20 | -30 | -37 | -45, number> = {
    '-20': 0.35,
    '-30': 0.45,
    '-37': 0.5,
    '-45': 0.55,
  };
  const totalL = Math.max(1, parseFloat(coolantTotalL) || 7);
  const concentrateL = totalL * ratioMap[targetFreeze];
  const waterL = totalL - concentrateL;

  // 6. Searchable Reference states (Martori, Reset Service, Chei & Scule)
  const [warnQuery, setWarnQuery] = useState('');
  const deferredWarnQuery = useDeferredValue(warnQuery);
  const [resetQuery, setResetQuery] = useState('');
  const deferredResetQuery = useDeferredValue(resetQuery);
  const [toolsQuery, setToolsQuery] = useState('');
  const deferredToolsQuery = useDeferredValue(toolsQuery);

  // 7. Quick Workshop Converters (bar/PSI, kW/CP, Nm/ft-lb)
  const [pressBar, setPressBar] = useState('2.3');
  const [powerKw, setPowerKw] = useState('110');
  const [convNm, setConvNm] = useState('120');

  const filteredWarnings = useMemo(() => {
    const q = normalizeText(deferredWarnQuery).trim();
    if (!q) return DASHBOARD_WARNINGS;
    return DASHBOARD_WARNINGS.filter((w) =>
      normalizeText(`${w.name} ${w.badge} ${w.meaning} ${w.action} ${w.checks.join(' ')}`).includes(q)
    );
  }, [deferredWarnQuery]);

  const filteredResets = useMemo(() => {
    const q = normalizeText(deferredResetQuery).trim();
    if (!q) return SERVICE_RESET_GUIDES;
    return SERVICE_RESET_GUIDES.filter((r) =>
      normalizeText(`${r.brand} ${r.title} ${r.steps.join(' ')} ${r.note}`).includes(q)
    );
  }, [deferredResetQuery]);

  const filteredToolCases = useMemo(() => {
    const q = normalizeText(deferredToolsQuery).trim();
    if (!q) return SPECIALTY_TOOL_CASES;
    return SPECIALTY_TOOL_CASES.filter((t) =>
      normalizeText(`${t.job} ${t.brands} ${t.exactKeys} ${t.trapWarning}`).includes(q)
    );
  }, [deferredToolsQuery]);

  const filteredPlugKeys = useMemo(() => {
    const q = normalizeText(deferredToolsQuery).trim();
    if (!q) return OIL_PLUG_KEYS;
    return OIL_PLUG_KEYS.filter((p) =>
      normalizeText(`${p.brandGroup} ${p.sumpPlugKey} ${p.oilFilterCapKey} ${p.gearboxPlugKey} ${p.note}`).includes(q)
    );
  }, [deferredToolsQuery]);

  return (
    <div className="space-y-6">
      {/* Sub-module Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--dmy-card)] border border-white/10 rounded-xl p-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'vin', label: 'Decodor VIN', icon: SearchCheck },
              { id: 'chei_scule', label: 'Chei & Scule Desfacere', icon: Wrench },
              { id: 'martori', label: 'Martori Bord & Simptome', icon: AlertTriangle },
              { id: 'senzori_ac', label: 'Senzori, Vacuum & Clima A/C', icon: ThermometerSnowflake },
              { id: 'reset_service', label: 'Resetare Service Bord', icon: RotateCcw },
              { id: 'filete_conversii', label: 'Filete, Burghie & Conversii', icon: Ruler },
              { id: 'anvelope', label: 'Anvelope & DOT', icon: Disc },
              { id: 'baterie', label: 'Baterie & Siguranțe', icon: BatteryCharging },
              { id: 'antigel', label: 'Antigel & Compresie', icon: Droplets },
              { id: 'itp', label: 'Checklist Pre-ITP (A4)', icon: ClipboardCheck },
            ] as { id: UtilityTab; label: string; icon: typeof SearchCheck }[]
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#F59E0B] text-[#0A0B0D]'
                    : 'bg-[var(--dmy-inset)] text-zinc-300 border border-white/10 hover:border-white/25 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. VIN Decoder */}
      {tab === 'vin' && (
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                Decodor rapid serie șasiu (VIN 17 caractere)
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Identifică instant fabricantul (WMI), motorizarea, cutia, anul, tracțiunea, caroseria și validează structura VIN.
              </p>
            </div>
            {onApplyVinData && cleanVin.length >= 6 && (
              <button
                type="button"
                onClick={() => {
                  onApplyVinData({
                    vin: cleanVin,
                    brand: matchedVehicleInfo?.brand || decodedBrand || '',
                    model: matchedVehicleInfo?.model || '',
                    engine: matchedVehicleInfo?.engine || '',
                    gearbox: matchedVehicleInfo?.gearbox || '',
                    year: matchedVehicleInfo?.year || decodedYear || '',
                    drivetrain: matchedVehicleInfo?.drivetrain || '4x2',
                    bodyType: matchedVehicleInfo?.bodyType || '',
                    plate: matchedVehicleInfo?.plate || '',
                  });
                  onNotify?.('Datele detaliate ale vehiculului au fost trimise în fișă.');
                }}
                className="px-3.5 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-lg hover:bg-[#FBBF24] cursor-pointer shadow-md"
              >
                Aplică în vehiculul activ ✓
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              maxLength={17}
              value={vinInput}
              onChange={(e) => setVinInput(e.target.value.toUpperCase())}
              placeholder="Introdu seria VIN (ex. UU1DJF00665123456 sau WVWZZZ1KZBW...)"
              className="flex-1 px-4 py-2.5 text-sm font-mono uppercase tracking-wider bg-[var(--dmy-inset)] border border-white/15 rounded-lg text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
            />
            <div className="px-4 py-2.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10 font-mono text-xs flex items-center gap-2">
              <span className="text-zinc-400">Lungime:</span>
              <span className={cleanVin.length === 17 ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                {cleanVin.length} / 17
              </span>
            </div>
          </div>

          {matchedVehicleInfo && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Găsit în {matchedVehicleInfo.source}
                </span>
                <span className="text-xs font-mono text-zinc-300">Număr: {matchedVehicleInfo.plate || 'Nespecificat'}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <div className="text-zinc-400">Marcă / Model</div>
                  <div className="font-bold text-white mt-0.5">{matchedVehicleInfo.brand} {matchedVehicleInfo.model}</div>
                </div>
                <div>
                  <div className="text-zinc-400">Motorizare</div>
                  <div className="font-bold text-white mt-0.5">{matchedVehicleInfo.engine || '—'}</div>
                </div>
                <div>
                  <div className="text-zinc-400">Cutie / Tracțiune</div>
                  <div className="font-bold text-white mt-0.5">{matchedVehicleInfo.gearbox || '—'} · {matchedVehicleInfo.drivetrain || '4x2'}</div>
                </div>
                <div>
                  <div className="text-zinc-400">An / Caroserie</div>
                  <div className="font-bold text-white mt-0.5">{matchedVehicleInfo.year || '—'} · {matchedVehicleInfo.bodyType || '—'}</div>
                </div>
              </div>
            </div>
          )}

          {cleanVin.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10">
                <div className="text-[11px] text-zinc-500 uppercase">Marcă / WMI ({wmi || '—'})</div>
                <div className="text-base font-bold text-[#F59E0B] mt-1">
                  {matchedVehicleInfo?.brand || decodedBrand || 'Necunoscut în tabel'}
                </div>
                <div className="text-zinc-400 mt-1">Regiune: {getWmiRegion(cleanVin[0])}</div>
              </div>

              <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10">
                <div className="text-[11px] text-zinc-500 uppercase">An model (poziția 10: {cleanVin[9] || '—'})</div>
                <div className="text-base font-mono font-bold text-white mt-1">
                  {matchedVehicleInfo?.year || decodedYear || '—'}
                </div>
                <div className="text-zinc-400 mt-1">Cod uzină (poz. 11): {cleanVin[10] || '—'}</div>
              </div>

              <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10">
                <div className="text-[11px] text-zinc-500 uppercase">Secțiune VDS (poz. 4–9)</div>
                <div className="text-base font-mono font-bold text-white mt-1">
                  {cleanVin.slice(3, 9) || '—'}
                </div>
                <div className="text-zinc-400 mt-1">Caracteristici caroserie / motor</div>
              </div>

              <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10">
                <div className="text-[11px] text-zinc-500 uppercase">Serie producție (ultimele 6)</div>
                <div className="text-base font-mono font-bold text-white mt-1">
                  {cleanVin.slice(11, 17) || '—'}
                </div>
                <div className="mt-1">
                  {vinCheck === 'invalid' ? (
                    <span className="text-red-400 font-semibold">Conține caractere interzise (I/O/Q)!</span>
                  ) : vinCheck === 'valid' ? (
                    <span className="text-emerald-400 font-semibold">Cifră control ISO validă ✓</span>
                  ) : (
                    <span className="text-zinc-400">Structură EU / standard</span>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 2. Tire & Speedometer Calculator + DOT */}
      {tab === 'anvelope' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-white">
                Calculator echivalență anvelope, jante & vitezometru (RAR / ITP)
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Verifică diferența de diametru față de dimensiunea din talon (admis uzual max ±2% – ±2.5%).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-2">
                <div className="text-xs font-semibold text-zinc-300">Dimensiune originală (CIV / Talon)</div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] text-zinc-500 mb-1">Lățime (mm)</label>
                    <input type="number" value={t1W} onChange={(e) => setT1W(e.target.value)} className="w-full px-2.5 py-1.5 text-sm font-mono bg-[var(--dmy-card)] border border-white/15 rounded text-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-500 mb-1">Talon (%)</label>
                    <input type="number" value={t1P} onChange={(e) => setT1P(e.target.value)} className="w-full px-2.5 py-1.5 text-sm font-mono bg-[var(--dmy-card)] border border-white/15 rounded text-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-500 mb-1">Jantă (R)</label>
                    <input type="number" value={t1R} onChange={(e) => setT1R(e.target.value)} className="w-full px-2.5 py-1.5 text-sm font-mono bg-[var(--dmy-card)] border border-white/15 rounded text-white" />
                  </div>
                </div>
                <div className="text-xs font-mono text-zinc-400 pt-1">
                  Diametru: <span className="text-white font-semibold">{tireCalc.a.diameterMm.toFixed(1)} mm</span> · Talon: {tireCalc.a.sidewallMm.toFixed(1)} mm
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-[#F59E0B]/40 space-y-2">
                <div className="text-xs font-semibold text-[#F59E0B]">Dimensiune nouă / propusă</div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] text-zinc-500 mb-1">Lățime (mm)</label>
                    <input type="number" value={t2W} onChange={(e) => setT2W(e.target.value)} className="w-full px-2.5 py-1.5 text-sm font-mono bg-[var(--dmy-card)] border border-white/15 rounded text-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-500 mb-1">Talon (%)</label>
                    <input type="number" value={t2P} onChange={(e) => setT2P(e.target.value)} className="w-full px-2.5 py-1.5 text-sm font-mono bg-[var(--dmy-card)] border border-white/15 rounded text-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-500 mb-1">Jantă (R)</label>
                    <input type="number" value={t2R} onChange={(e) => setT2R(e.target.value)} className="w-full px-2.5 py-1.5 text-sm font-mono bg-[var(--dmy-card)] border border-white/15 rounded text-white" />
                  </div>
                </div>
                <div className="text-xs font-mono text-zinc-400 pt-1">
                  Diametru: <span className="text-white font-semibold">{tireCalc.b.diameterMm.toFixed(1)} mm</span> · Talon: {tireCalc.b.sidewallMm.toFixed(1)} mm
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10">
                <div className="text-zinc-500">Diferență diametru</div>
                <div
                  className={`font-mono text-lg font-bold mt-1 ${
                    Math.abs(tireCalc.diffPct) <= 2.5 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {tireCalc.diffPct >= 0 ? '+' : ''}
                  {tireCalc.diffPct.toFixed(2)}%
                </div>
                <div className="text-[11px] text-zinc-400">
                  {Math.abs(tireCalc.diffPct) <= 2.5 ? 'În toleranță (±2.5%) ✓' : 'Depășește toleranța!'}
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10">
                <div className="text-zinc-500">Modificare gardă la sol</div>
                <div className="font-mono text-lg font-bold text-white mt-1">
                  {tireCalc.radiusDiffMm >= 0 ? '+' : ''}
                  {tireCalc.radiusDiffMm.toFixed(1)} mm
                </div>
                <div className="text-[11px] text-zinc-400">Față de centrul roții</div>
              </div>

              <div className="p-3.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10">
                <div className="text-zinc-500">Viteză reală la bord</div>
                <div className="font-mono text-xs text-white mt-1 space-y-0.5">
                  <div>50 km/h → <strong className="text-[#F59E0B]">{tireCalc.speed50.toFixed(1)} km/h</strong></div>
                  <div>90 km/h → <strong className="text-[#F59E0B]">{tireCalc.speed90.toFixed(1)} km/h</strong></div>
                  <div>130 km/h → <strong className="text-[#F59E0B]">{tireCalc.speed130.toFixed(1)} km/h</strong></div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-semibold text-white">Decodor DOT vârstă anvelopă</h3>
            <p className="text-xs text-zinc-400">
              Introdu cele 4 cifre de pe flancul anvelopei (ex. 2421).
            </p>
            <input
              type="text"
              maxLength={4}
              value={dotCode}
              onChange={(e) => setDotCode(e.target.value)}
              placeholder="ex. 2421"
              className="w-full px-3 py-2 text-base font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-lg text-[#F59E0B]"
            />
            {dotDecoded ? (
              <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-1.5 text-xs">
                <div className="text-white font-semibold">
                  Săptămâna {dotDecoded.week}, Anul {dotDecoded.yr}
                </div>
                <div className="text-zinc-400">
                  Vârstă estimată: <strong className="text-white">{dotDecoded.ageYears} ani</strong>
                </div>
                <div className={dotDecoded.ageYears >= 6 ? 'text-amber-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                  {dotDecoded.ageYears >= 8
                    ? 'Anvelopă îmbătrânită (≥ 8 ani) — recomandă înlocuire!'
                    : dotDecoded.ageYears >= 6
                      ? 'Verifică micro-fisurile de îmbătrânire pe flanc.'
                      : 'Vârstă optimă de exploatare.'}
                </div>
              </div>
            ) : (
              <div className="text-xs text-zinc-500">Introdu 4 cifre valide (ex. 0523).</div>
            )}

            <div className="pt-3 border-t border-white/10 space-y-2 text-xs">
              <div className="font-semibold text-white">Referință rapidă presiuni & prezoane:</div>
              <div className="p-3 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-1 text-zinc-300">
                <div>• Turism normal: <strong className="text-white font-mono">2.1 – 2.4 bar</strong> (încărcat +0.3 bar)</div>
                <div>• SUV / Crossover: <strong className="text-white font-mono">2.3 – 2.6 bar</strong></div>
                <div>• Dubă / Utilitară 3.5t: <strong className="text-white font-mono">3.4 – 4.5 bar</strong></div>
                <div className="pt-1 text-[#F59E0B]">
                  Prezoane roată: Tablă 100–110 Nm · Aliaj 110–130 Nm · SUV 130–150 Nm · Dubă 160–200 Nm
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Battery, Alternator & Parasitic Drain + Fuses */}
      {tab === 'baterie' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Resting Voltage */}
            <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">1. Tensiune baterie în repaus (motor oprit)</h3>
              <input
                type="number"
                step="0.1"
                value={restVolt}
                onChange={(e) => setRestVolt(e.target.value)}
                className="w-full px-3 py-2 text-base font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-lg text-white"
              />
              <div className="p-3 rounded-lg bg-[var(--dmy-inset)] border border-white/10 text-xs space-y-1">
                <div>Nivel încărcare: <strong className={`font-mono ${batteryEval.tone}`}>{batteryEval.soc}</strong></div>
                <div className={batteryEval.tone}>{batteryEval.label}</div>
              </div>
            </div>

            {/* Charging Voltage */}
            <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">2. Tensiune încărcare alternator (motor pornit)</h3>
              <input
                type="number"
                step="0.1"
                value={chargeVolt}
                onChange={(e) => setChargeVolt(e.target.value)}
                className="w-full px-3 py-2 text-base font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-lg text-white"
              />
              <div className="p-3 rounded-lg bg-[var(--dmy-inset)] border border-white/10 text-xs">
                <div className={chargeEval.tone}>{chargeEval.label}</div>
              </div>
            </div>

            {/* Parasitic Draw mV Calculator */}
            <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">3. Consum parazit fără scoaterea siguranței (mV)</h3>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-zinc-500 mb-1">Siguranță (A)</label>
                  <select
                    value={fuseAmp}
                    onChange={(e) => setFuseAmp(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                  >
                    {FUSE_TABLE.map((f) => (
                      <option key={f.amp} value={f.amp}>
                        {f.amp}A ({f.color})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-500 mb-1">Citire multimetru (mV)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={fuseMv}
                    onChange={(e) => setFuseMv(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-[#F59E0B]"
                  />
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--dmy-inset)] border border-white/10 text-xs">
                <div>
                  Curent estimat pe circuit:{' '}
                  <strong className={`font-mono ${estimatedMa > 50 ? 'text-red-400' : 'text-emerald-400'}`}>
                    ~{Math.round(estimatedMa)} mA
                  </strong>
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  Normal în sleep (după 30 min încuiată): ≤ 30–50 mA total.
                </div>
              </div>
            </div>
          </div>

          {/* Fuse Colors + Relay Pinout Reference */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Zap className="w-4 h-4 text-[#F59E0B]" />
                <span>Cod culori siguranțe auto (Mini / ATO)</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 text-xs">
                {FUSE_TABLE.map((f) => (
                  <div
                    key={f.amp}
                    className="p-2.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10 flex items-center gap-2"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm shrink-0 border border-white/20"
                      style={{ backgroundColor: f.colorHex }}
                    />
                    <div>
                      <div className="font-mono font-bold text-white">{f.amp} A</div>
                      <div className="text-[10px] text-zinc-400">{f.color}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 space-y-2.5 text-xs">
              <div className="text-sm font-semibold text-white">Numerotare standard pini releu auto (BOSCH / DIN)</div>
              <div className="space-y-1.5 text-zinc-300">
                <div><span className="font-mono font-bold text-[#F59E0B] mr-2">30</span>Intrare putere (+12V baterie / siguranță principală)</div>
                <div><span className="font-mono font-bold text-[#F59E0B] mr-2">85 / 86</span>Bobina releului (comandă ECU / buton + masă · 60–90 Ω)</div>
                <div><span className="font-mono font-bold text-[#F59E0B] mr-2">87</span>Ieșire normal-deschisă (spre consumator când bobina e alimentată)</div>
                <div><span className="font-mono font-bold text-[#F59E0B] mr-2">87a</span>Ieșire normal-închisă (doar pe relee cu 5 pini)</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. Pre-ITP & Ramp Checklist */}
      {tab === 'itp' && (
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                Checklist pregătire ITP & verificare generală pe rampă
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Bifează fiecare punct înainte de a trimite mașina la stația ITP și printează fișa pentru client.
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrintItp}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-lg hover:bg-[#FBBF24] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Printează fișă ITP A4</span>
            </button>
          </div>

          <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[var(--dmy-inset)]">
            {itpRows.map((row) => (
              <div
                key={row.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-white">{row.label}</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">{row.rule}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {(['ok', 'warn', 'fail'] as ItpStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setItpRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, status: st } : r))
                        )
                      }
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        row.status === st
                          ? st === 'ok'
                            ? 'bg-emerald-500 text-[#0A0B0D]'
                            : st === 'warn'
                              ? 'bg-[#F59E0B] text-[#0A0B0D]'
                              : 'bg-red-500 text-white'
                          : 'bg-[var(--dmy-card)] text-zinc-400 border border-white/10 hover:text-white'
                      }`}
                    >
                      {st === 'ok' ? 'OK' : st === 'warn' ? 'Atenție' : 'Respins'}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Observații suplimentare pentru client</label>
            <input
              type="text"
              value={itpNote}
              onChange={(e) => setItpNote(e.target.value)}
              placeholder="ex. De înlocuit bieletă antiruliu dreapta și reglat far stânga înainte de ITP..."
              className="w-full px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-lg text-white"
            />
          </div>
        </section>
      )}

      {/* 5. Coolant Dilution & Compression Guide */}
      {tab === 'antigel' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">Calculator diluție antigel concentrat + apă distilată</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Volum total instalație (Litri)</label>
                <input
                  type="number"
                  step="0.5"
                  value={coolantTotalL}
                  onChange={(e) => setCoolantTotalL(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Protecție îngheț dorită</label>
                <select
                  value={targetFreeze}
                  onChange={(e) => setTargetFreeze(Number(e.target.value) as -20 | -30 | -37 | -45)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-lg text-white"
                >
                  <option value={-20}>-20 °C (35% concentrat)</option>
                  <option value={-30}>-30 °C (45% concentrat)</option>
                  <option value={-37}>-37 °C (50/50 optim)</option>
                  <option value={-45}>-45 °C (55% concentrat)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-[#F59E0B]/40">
                <div className="text-zinc-400">Antigel concentrat pur</div>
                <div className="font-mono text-2xl font-bold text-[#F59E0B] mt-1">
                  {concentrateL.toFixed(2)} L
                </div>
              </div>
              <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10">
                <div className="text-zinc-400">Apă distilată / demineralizată</div>
                <div className="font-mono text-2xl font-bold text-white mt-1">
                  {waterL.toFixed(2)} L
                </div>
              </div>
            </div>
            <p className="text-[11px] text-zinc-400">
              Atenție: peste 60% antigel concentrat scade transferul termic și crește punctul de îngheț (nu folosi niciodată antigel 100% nediluat!).
            </p>
          </div>

          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4 text-xs">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#F59E0B]" />
              <h2 className="text-base font-semibold text-white">Referință test compresie motor (Manometru)</h2>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-1">
                <div className="font-semibold text-[#F59E0B]">Motor Diesel (TDI / dCi / HDi / CDI)</div>
                <div className="text-zinc-200">Normal: <strong>24 – 32 bar</strong> (minim limită: ~19–20 bar)</div>
                <div className="text-zinc-400">Diferență maximă admisă între cilindri: <strong>max 3 bar</strong></div>
              </div>

              <div className="p-3.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-1">
                <div className="font-semibold text-sky-400">Motor Benzină (aspirat / turbo TSI/TCe)</div>
                <div className="text-zinc-200">Normal: <strong>10 – 14 bar</strong> (motoare turbo uneori 9.5–12 bar)</div>
                <div className="text-zinc-400">Diferență maximă admisă între cilindri: <strong>max 1.5 bar</strong></div>
              </div>

              <div className="flex items-start gap-2 p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Testul umed (diferențiere segmenți vs supape):</strong> pune ~5 ml ulei în cilindrul cu compresie slabă și măsoară din nou. Dacă presiunea CREȘTE mult → <strong>segmenți uzați/blocați</strong>. Dacă rămâne jos → <strong>supape arse/strâmbe sau garnitură chiulasă</strong> (dacă sunt 2 cilindri vecini slabi = garnitură arsă între ei!).
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 6. Martori Bord & Simptome Rapide */}
      {tab === 'martori' && (
        <section className="space-y-6">
          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Ghid Martori de Bord & Gravitate ({filteredWarnings.length})
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Ce înseamnă fiecare martor, dacă clientul mai poate merge cu mașina și primele verificări în rampă.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={warnQuery}
                  onChange={(e) => setWarnQuery(e.target.value)}
                  placeholder="Caută martor (ex. DPF, EPC, ulei)..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredWarnings.map((w) => (
                <article
                  key={w.id}
                  className="dmy-perf-card p-4 rounded-xl bg-[var(--dmy-inset)] border border-white/10 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">{w.name}</h3>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${
                        w.severity === 'danger'
                          ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                          : w.severity === 'warn'
                            ? 'bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/40'
                            : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                      }`}
                    >
                      {w.badge}
                    </span>
                  </div>
                  <p className="text-zinc-300">{w.meaning}</p>
                  <div className="text-[#F59E0B] font-medium">Acțiune: {w.action}</div>
                  <ul className="space-y-1 pt-1 border-t border-white/10 text-zinc-300">
                    {w.checks.map((c, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#F59E0B] font-bold">•</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>

          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#F59E0B]" />
              <h3 className="text-base font-semibold text-white">
                Piatra de încercare: Simptom raportat → Cauze probabile în atelier
              </h3>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
              {SYMPTOM_QUICK_GUIDE.map((s) => (
                <div
                  key={s.symptom}
                  className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-2"
                >
                  <div className="font-semibold text-[#F59E0B]">{s.symptom}</div>
                  <ul className="space-y-1 text-zinc-300">
                    {s.likelyCauses.map((c, idx) => (
                      <li key={idx}>• {c}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Senzori, Vacuum & Clima A/C */}
      {tab === 'senzori_ac' && (
        <section className="space-y-6">
          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Tabel Presiuni Normale Clima A/C (R134a & R1234yf) + Interpretare Manometre
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Măsurat cu motorul la ~1500 rpm, ventilator habitaclu pe MAX și temperatură A/C pe LO (minim).
              </p>
            </div>

            <div className="overflow-x-auto border border-white/10 rounded-lg bg-[var(--dmy-inset)]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-zinc-400">
                  <tr>
                    <th className="py-2.5 px-4">Temp. Exterioară</th>
                    <th className="py-2.5 px-4">Joasă Presiune (LP / Albastru)</th>
                    <th className="py-2.5 px-4">Înaltă Presiune (HP / Roșu)</th>
                    <th className="py-2.5 px-4">Observație atelier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {AC_PRESSURE_TABLE.map((row) => (
                    <tr key={row.ambientC}>
                      <td className="py-2.5 px-4 font-mono font-bold text-[#F59E0B]">{row.ambientC}</td>
                      <td className="py-2.5 px-4 font-mono text-sky-300">{row.lowSideBar}</td>
                      <td className="py-2.5 px-4 font-mono text-red-300">{row.highSideBar}</td>
                      <td className="py-2.5 px-4 text-zinc-300">{row.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {AC_DIAGNOSIS_PATTERNS.map((p) => (
                <div
                  key={p.pattern}
                  className="p-3.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-1"
                >
                  <div className="font-mono font-bold text-[#F59E0B]">{p.pattern}</div>
                  <div className="text-zinc-300">{p.diagnosis}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-[#F59E0B]" />
              <h3 className="text-base font-semibold text-white">
                Valori normale senzori, rampă Common Rail, bujii & vacuum (Multimetru / Tester)
              </h3>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
              {SENSOR_VALUES_GUIDE.map((item) => (
                <div
                  key={item.sensor}
                  className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-1.5"
                >
                  <div className="font-semibold text-white text-sm">{item.sensor}</div>
                  <div className="font-mono text-[#F59E0B]">{item.normalValues}</div>
                  <div className="text-zinc-300 pt-1 border-t border-white/10">{item.tip}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. Resetare Service Bord (Fără Tester) */}
      {tab === 'reset_service' && (
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                Proceduri Resetare Manuală Bord („Oil / Service Reset” fără tester)
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Pași rapizi pentru ștergerea mesajului de revizie după schimbul de ulei pe cele mai frecvente mărci.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={resetQuery}
                onChange={(e) => setResetQuery(e.target.value)}
                placeholder="Caută marcă (ex. Dacia, BMW, VW)..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredResets.map((g) => (
              <article
                key={g.brand}
                className="dmy-perf-card p-4 rounded-xl bg-[var(--dmy-inset)] border border-white/10 space-y-2.5 text-xs"
              >
                <div>
                  <div className="text-sm font-bold text-[#F59E0B]">{g.brand}</div>
                  <div className="text-white font-semibold mt-0.5">{g.title}</div>
                </div>
                <ol className="space-y-1.5 text-zinc-200 leading-relaxed">
                  {g.steps.map((st, idx) => (
                    <li key={idx}>
                      <span className="font-mono font-bold text-[#F59E0B] mr-1.5">{idx + 1}.</span>
                      {st}
                    </li>
                  ))}
                </ol>
                <div className="p-2.5 rounded bg-[var(--dmy-card)] border border-white/10 text-[11px] text-zinc-400">
                  {g.note}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 9. Filete, Burghie, Chei & Conversii Atelier */}
      {tab === 'filete_conversii' && (
        <section className="space-y-6">
          {/* Quick Converters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 space-y-2.5 text-xs">
              <div className="font-semibold text-white">Presiune (bar → PSI / kPa)</div>
              <input
                type="number"
                step="0.1"
                value={pressBar}
                onChange={(e) => setPressBar(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-lg text-[#F59E0B]"
              />
              <div className="flex justify-between font-mono text-zinc-300 pt-1">
                <span>{((parseFloat(pressBar) || 0) * 14.5038).toFixed(1)} PSI</span>
                <span>{((parseFloat(pressBar) || 0) * 100).toFixed(0)} kPa</span>
              </div>
            </div>

            <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 space-y-2.5 text-xs">
              <div className="font-semibold text-white">Putere motor (kW → CP / HP)</div>
              <input
                type="number"
                step="1"
                value={powerKw}
                onChange={(e) => setPowerKw(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-lg text-[#F59E0B]"
              />
              <div className="flex justify-between font-mono text-zinc-300 pt-1">
                <span>{Math.round((parseFloat(powerKw) || 0) * 1.35962)} CP (DIN)</span>
                <span>{Math.round((parseFloat(powerKw) || 0) * 1.34102)} BHP</span>
              </div>
            </div>

            <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 space-y-2.5 text-xs">
              <div className="font-semibold text-white">Cuplu strângere (Nm → ft-lb / kgf·m)</div>
              <input
                type="number"
                step="1"
                value={convNm}
                onChange={(e) => setConvNm(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-lg text-[#F59E0B]"
              />
              <div className="flex justify-between font-mono text-zinc-300 pt-1">
                <span>{((parseFloat(convNm) || 0) * 0.737562).toFixed(1)} ft-lb</span>
                <span>{((parseFloat(convNm) || 0) * 0.101972).toFixed(2)} kgf·m</span>
              </div>
            </div>
          </div>

          {/* Metric Bolt, Drill & Standard Torques Table */}
          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Tabel șuruburi metrice (M5 – M20): Cheie, Burghiu pentru tarodare & Cupluri standard (8.8 / 10.9 / 12.9)
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Util la refacerea filetelor rupte/smulse și la șuruburile fără specificație exactă din manual (cupluri pentru filet uscat/curat).
              </p>
            </div>
            <div className="overflow-x-auto border border-white/10 rounded-lg bg-[var(--dmy-inset)]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-zinc-400">
                  <tr>
                    <th className="py-2.5 px-4">Filet</th>
                    <th className="py-2.5 px-4">Pas</th>
                    <th className="py-2.5 px-4">Cheie / Tubulară</th>
                    <th className="py-2.5 px-4">Burghiu tarodare</th>
                    <th className="py-2.5 px-4">Clasa 8.8</th>
                    <th className="py-2.5 px-4">Clasa 10.9</th>
                    <th className="py-2.5 px-4">Clasa 12.9</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 font-mono">
                  {METRIC_BOLT_TABLE.map((row) => (
                    <tr key={row.thread} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-4 font-bold text-[#F59E0B]">{row.thread}</td>
                      <td className="py-2.5 px-4 text-zinc-300">{row.pitch}</td>
                      <td className="py-2.5 px-4 text-white">{row.wrenchMm}</td>
                      <td className="py-2.5 px-4 text-emerald-400 font-bold">{row.tapDrillMm}</td>
                      <td className="py-2.5 px-4 text-zinc-200">{row.torque88}</td>
                      <td className="py-2.5 px-4 text-sky-300">{row.torque109}</td>
                      <td className="py-2.5 px-4 text-amber-300">{row.torque129}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* 10. Chei & Scule Necesare pentru Desfacere */}
      {tab === 'chei_scule' && (
        <section className="space-y-6">
          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Chei & Scule Speciale Necesare pentru Desfacere (pe operațiuni & mărci)
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Verifică înainte să urci mașina pe elevator ce XZN, E-Torx, Polydrive, inbus sau tubulară 12-lat îți trebuie exact.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={toolsQuery}
                  onChange={(e) => setToolsQuery(e.target.value)}
                  placeholder="Caută (ex. XZN, etrier, bușon, BMW)..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredToolCases.map((tc) => (
                <article
                  key={tc.id}
                  className="dmy-perf-card p-4 rounded-xl bg-[var(--dmy-inset)] border border-white/10 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">{tc.job}</h3>
                    <span className="text-[11px] font-medium text-zinc-400 shrink-0">{tc.brands}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--dmy-card)] border border-[#F59E0B]/30 font-mono text-[#F59E0B] leading-relaxed">
                    {tc.exactKeys}
                  </div>
                  <p className="text-zinc-300 leading-relaxed">
                    <strong className="text-red-300">Atenție:</strong> {tc.trapWarning}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-semibold text-white">
              Chei pentru Bușoane Baie Ulei, Capace Filtre & Cutii Viteze
            </h3>
            <div className="overflow-x-auto border border-white/10 rounded-lg bg-[var(--dmy-inset)]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-zinc-400">
                  <tr>
                    <th className="py-2.5 px-4">Grup Auto</th>
                    <th className="py-2.5 px-4">Bușon Baie Ulei</th>
                    <th className="py-2.5 px-4">Capac Filtru Ulei</th>
                    <th className="py-2.5 px-4">Bușoane Cutie Viteze</th>
                    <th className="py-2.5 px-4">Notă atelier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredPlugKeys.map((row) => (
                    <tr key={row.brandGroup} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-semibold text-white">{row.brandGroup}</td>
                      <td className="py-3 px-4 font-mono text-[#F59E0B]">{row.sumpPlugKey}</td>
                      <td className="py-3 px-4 font-mono text-sky-300">{row.oilFilterCapKey}</td>
                      <td className="py-3 px-4 font-mono text-emerald-300">{row.gearboxPlugKey}</td>
                      <td className="py-3 px-4 text-zinc-300">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-3">
            <h3 className="text-sm font-semibold text-white">
              Reguli de aur & proceduri de siguranță în atelier
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
              {CRITICAL_WORKSHOP_RULES.map((rule) => (
                <div
                  key={rule.title}
                  className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-1.5"
                >
                  <div className="font-semibold text-[#F59E0B]">{rule.title}</div>
                  <p className="text-zinc-300 leading-relaxed">{rule.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <SchematicPrintModal data={printData} onClose={() => setPrintData(null)} />
    </div>
  );
}
