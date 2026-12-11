import { useDeferredValue, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Gift,
  Home,
  Lock,
  Plus,
  Printer,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { formatHoursMinutes, formatMoney, normalizePlateOrVin, normalizeText } from '../data/catalog';
import type {
  GarageSettings,
  SavedCustomWork,
  SavedOffer,
} from '../types/garage';
import { getAcceptedLockInfo } from '../utils/offerLock';
import { exportGarageBackup, inferOfferKind, mergeGarageBackup } from '../utils/storage';
import { DmyGarageLogo } from './DmyGarageLogo';
import { WorkshopHoursChart } from './WorkshopHoursChart';

function toNum(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string') {
    const n = Number(v.replace(',', '.').replace(/[^\d.-]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

interface OffersStatsViewProps {
  offers: SavedOffer[];
  onToggleAccepted: (id: string) => void;
  onToggleInspectionPaid?: (id: string) => void;
  onOpenOffer: (offer: SavedOffer) => void;
  existingLaborCount?: number;
  onSendPartsOfferToLabor?: (offer: SavedOffer, mode?: 'replace' | 'append') => void;
  onSendMultiplePartsOffersToLabor?: (
    offers: SavedOffer[],
    mode?: 'replace' | 'append'
  ) => void;
  onToggleSentToLabor?: (id: string) => void;
  onToggleUnpaidPersonal?: (id: string) => void;
  onToggleFreeNoCost?: (id: string) => void;
  onDeleteOffer: (id: string) => void;
  settings: GarageSettings;
  onChangeSettings: (next: GarageSettings) => void;
  customWorks: Record<string, SavedCustomWork>;
  onDeleteCustomWork: (key: string) => void;
  onAfterBackupImport: () => void;
  onOpenBaseImport?: () => void;
  onNotify: (msg: string) => void;
}

type PeriodFilter = 'all' | 'd' | 'w' | 'm' | 'pm' | 'y';
type KindFilter =
  | 'all'
  | 'of'
  | 'of_acasa'
  | 'of_free'
  | 'mine'
  | 'pt'
  | 'co'
  | 'pt_unlinked';

function isOfferAcasa(o: SavedOffer): boolean {
  return Boolean(o.unpaidPersonal || o.d.unpaidPersonal);
}

function isOfferFreeNoCost(o: SavedOffer): boolean {
  return !isOfferAcasa(o) && Boolean(o.freeNoCost || o.d.freeNoCost);
}

function areOffersSameVehicle(a: SavedOffer, b: SavedOffer): boolean {
  if (a.carId && b.carId && a.carId === b.carId) return true;
  const ap = normalizePlateOrVin(a.d.plate);
  const bp = normalizePlateOrVin(b.d.plate);
  if (ap && bp && ap === bp) return true;
  const av = normalizePlateOrVin(a.d.vin);
  const bv = normalizePlateOrVin(b.d.vin);
  if (av && bv && av === bv) return true;
  return false;
}

const KIND_ORDER: Record<'co' | 'pt' | 'of', number> = { co: 0, pt: 1, of: 2 };

interface OfferGroup {
  key: string;
  primary: SavedOffer;
  associated: SavedOffer[];
  latestTs: number;
}

function getVehicleAssociationBadge(offer: SavedOffer, allOffers: SavedOffer[]) {
  const matchOffers = allOffers.filter(
    (o) => o.id === offer.id || areOffersSameVehicle(offer, o)
  );

  const hasCo = matchOffers.some((o) => inferOfferKind(o.d) === 'co');
  const hasPt = matchOffers.some((o) => inferOfferKind(o.d) === 'pt');
  const hasOf = matchOffers.some((o) => inferOfferKind(o.d) === 'of');

  const partsOffer =
    inferOfferKind(offer.d) === 'pt'
      ? offer
      : matchOffers.find((o) => inferOfferKind(o.d) === 'pt');
  const isPtUnlinked = partsOffer && !partsOffer.sentToLabor;

  const parts = [];
  if (hasCo) parts.push('Constatare');
  if (hasPt) parts.push(partsOffer?.sentToLabor ? 'Piese' : 'Piese (fără manoperă)');
  if (hasOf) parts.push('Manoperă');

  if (parts.length <= 1) {
    if (inferOfferKind(offer.d) === 'pt' && isPtUnlinked) {
      return { label: '⚠️ Piese fără manoperă', type: 'unlinked' };
    }
    return null;
  }

  return {
    label: `Asociat: ${parts.join(' · ')}`,
    type: isPtUnlinked && inferOfferKind(offer.d) === 'pt' ? 'unlinked' : 'linked',
  };
}

export function OffersStatsView({
  offers,
  onToggleAccepted,
  onToggleInspectionPaid,
  onOpenOffer,
  existingLaborCount = 0,
  onSendPartsOfferToLabor,
  onSendMultiplePartsOffersToLabor,
  onToggleSentToLabor,
  onToggleUnpaidPersonal,
  onToggleFreeNoCost,
  onDeleteOffer,
  settings,
  onChangeSettings,
  customWorks,
  onDeleteCustomWork,
  onAfterBackupImport,
  onOpenBaseImport,
  onNotify,
}: OffersStatsViewProps) {
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [onlyUnacceptedLabor, setOnlyUnacceptedLabor] = useState(false);
  const [clientFilter, setClientFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [armedDeleteId, setArmedDeleteId] = useState<string | null>(null);
  const [selectedPartsIds, setSelectedPartsIds] = useState<string[]>([]);
  const [expandedGroupKeys, setExpandedGroupKeys] = useState<Record<string, boolean>>({});
  const [showPdfReport, setShowPdfReport] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!showPdfReport) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPdfReport(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showPdfReport]);

  const clientNames = useMemo(() => {
    const map = new Map<string, string>();
    offers.forEach((o) => {
      const cli = (o.d.cli || '').trim();
      if (cli) map.set(cli.toLowerCase(), cli);
    });
    return Array.from(map.values()).sort();
  }, [offers]);

  const filteredOffers = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m0 = now.getMonth();
    const d0 = now.getDate();
    let lo = 0;
    let hi = Infinity;
    if (period === 'd') {
      lo = new Date(y, m0, d0).getTime();
    } else if (period === 'w') {
      const day = (now.getDay() + 6) % 7; // Monday = 0
      lo = new Date(y, m0, d0 - day).getTime();
    } else if (period === 'm') {
      lo = new Date(y, m0, 1).getTime();
    } else if (period === 'pm') {
      lo = new Date(y, m0 - 1, 1).getTime();
      hi = new Date(y, m0, 1).getTime();
    } else if (period === 'y') {
      lo = new Date(y, 0, 1).getTime();
    }

    const q = normalizeText(deferredSearch).trim();

    return offers.filter((o) => {
      const ts = o.ts || 0;
      if (ts < lo || ts >= hi) return false;
      const k = inferOfferKind(o.d);
      const isAcasa = isOfferAcasa(o);
      const isFree = isOfferFreeNoCost(o);
      if (kindFilter === 'pt_unlinked') {
        if (k !== 'pt' || o.sentToLabor) return false;
      } else if (kindFilter === 'of_acasa') {
        if (k !== 'of' || !isAcasa) return false;
      } else if (kindFilter === 'of_free') {
        if (!isFree) return false;
      } else if (kindFilter === 'mine') {
        if (!isAcasa) return false;
      } else if (kindFilter === 'of') {
        if (k !== 'of' || isAcasa || isFree) return false;
      } else if (kindFilter !== 'all' && k !== kindFilter) {
        return false;
      }
      if (onlyUnacceptedLabor && k === 'of' && (o.acc || isAcasa || isFree)) {
        return false;
      }
      if (
        clientFilter &&
        (o.d.cli || '').trim().toLowerCase() !== clientFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = normalizeText(
          `${o.d.plate || ''} ${o.d.vin || ''} ${o.d.bm || ''} ${o.d.car || ''} ${o.d.cli || ''} ${(o.d.rows || []).map((r) => r.n).join(' ')} ${(o.d.lines || []).map((l) => l.n).join(' ')}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [offers, period, kindFilter, onlyUnacceptedLabor, clientFilter, deferredSearch]);

  const offerGroups = useMemo<OfferGroup[]>(() => {
    if (filteredOffers.length === 0) return [];

    if (kindFilter !== 'all') {
      return filteredOffers.map((offer) => {
        const associated = offers
          .filter((o) => o.id !== offer.id && areOffersSameVehicle(o, offer))
          .sort((a, b) => {
            const dt = (a.ts || 0) - (b.ts || 0);
            if (Math.abs(dt) > 60000) return dt;
            return KIND_ORDER[inferOfferKind(a.d)] - KIND_ORDER[inferOfferKind(b.d)];
          });
        return {
          key: `single-${offer.id}`,
          primary: offer,
          associated,
          latestTs: offer.ts || 0,
        };
      });
    }

    const n = filteredOffers.length;
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = (x: number): number => {
      let r = x;
      while (parent[r] !== r) r = parent[r];
      let c = x;
      while (parent[c] !== r) {
        const next = parent[c];
        parent[c] = r;
        c = next;
      }
      return r;
    };
    const unite = (a: number, b: number) => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent[rb] = ra;
    };

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (areOffersSameVehicle(filteredOffers[i], filteredOffers[j])) {
          unite(i, j);
        }
      }
    }

    const compMap = new Map<number, SavedOffer[]>();
    for (let i = 0; i < n; i++) {
      const root = find(i);
      const arr = compMap.get(root) || [];
      arr.push(filteredOffers[i]);
      compMap.set(root, arr);
    }

    const groups: OfferGroup[] = [];
    compMap.forEach((comp) => {
      const sortedAsc = [...comp].sort((a, b) => {
        const dt = (a.ts || 0) - (b.ts || 0);
        if (Math.abs(dt) > 60000) return dt;
        return KIND_ORDER[inferOfferKind(a.d)] - KIND_ORDER[inferOfferKind(b.d)];
      });
      const primary = sortedAsc[0];
      const associated = sortedAsc.slice(1);
      const latestTs = comp.reduce((mx, o) => Math.max(mx, o.ts || 0), 0);
      groups.push({
        key: `grp-${primary.id}`,
        primary,
        associated,
        latestTs,
      });
    });

    return groups.sort((a, b) => b.latestTs - a.latestTs);
  }, [filteredOffers, kindFilter, offers]);

  const stats = useMemo(() => {
    const labor = filteredOffers.filter((o) => inferOfferKind(o.d) === 'of');
    const parts = filteredOffers.filter((o) => inferOfferKind(o.d) === 'pt');
    const inspections = filteredOffers.filter((o) => inferOfferKind(o.d) === 'co');

    const sumTot = (list: SavedOffer[]) =>
      list.reduce((s, o) => s + toNum(o.d.t?.tot), 0);

    // Split labor into client vs acasa (mașinile mele) vs fara costuri (gratis)
    const laborClient = labor.filter((o) => !isOfferAcasa(o) && !isOfferFreeNoCost(o));
    const laborAcasa = labor.filter((o) => isOfferAcasa(o));
    const laborFree = labor.filter((o) => isOfferFreeNoCost(o));

    const laborAcc = laborClient.filter((o) => Boolean(o.acc));
    const laborPend = laborClient.filter((o) => !o.acc);

    // Split parts into client vs mașinile mele
    const partsClient = parts.filter((o) => !isOfferAcasa(o) && !isOfferFreeNoCost(o));
    const partsAcasa = parts.filter((o) => isOfferAcasa(o));
    const partsAcc = partsClient.filter((o) => Boolean(o.acc));
    const partsProfitAcc = partsAcc.reduce((s, o) => s + toNum(o.d.t?.profit), 0);

    // Split inspections into client vs mașinile mele vs fara costuri
    const inspClient = inspections.filter((o) => !isOfferAcasa(o) && !isOfferFreeNoCost(o));
    const inspAcasa = inspections.filter((o) => isOfferAcasa(o));
    const inspFree = inspections.filter((o) => isOfferFreeNoCost(o));
    const inspPaid = inspClient.filter((o) => Boolean(o.d.paid));
    const inspUnpaid = inspClient.filter((o) => !o.d.paid);

    const laborAcceptedHours = laborAcc.reduce(
      (s, o) => s + toNum(o.d.t?.hc ?? o.d.t?.work ?? 0) + toNum(o.d.eh ?? 0),
      0
    );
    const laborPendingHours = laborPend.reduce(
      (s, o) => s + toNum(o.d.t?.hc ?? o.d.t?.work ?? 0) + toNum(o.d.eh ?? 0),
      0
    );
    const laborAcasaHours = laborAcasa.reduce(
      (s, o) => s + toNum(o.d.t?.hc ?? o.d.t?.work ?? 0) + toNum(o.d.eh ?? 0),
      0
    );
    const laborAcasaSum = sumTot(laborAcasa);

    const laborFreeHours = laborFree.reduce(
      (s, o) => s + toNum(o.d.t?.hc ?? o.d.t?.work ?? 0) + toNum(o.d.eh ?? 0),
      0
    );
    const laborFreeSum = sumTot(laborFree);

    const acceptancePct =
      laborClient.length > 0 ? Math.round((laborAcc.length / laborClient.length) * 100) : 0;

    const totalAcceptedCount = laborAcc.length + partsAcc.length + inspPaid.length;
    const totalAcceptedRevenue = sumTot(laborAcc) + sumTot(partsAcc) + sumTot(inspPaid);
    const avgAcceptedTicket =
      totalAcceptedCount > 0 ? totalAcceptedRevenue / totalAcceptedCount : 0;

    // Top 5 works across filtered client accepted labor offers
    const workCounts = new Map<string, { name: string; count: number; total: number }>();
    laborAcc.forEach((o) => {
      (o.d.rows || []).forEach((r) => {
        const cleanName = r.n.replace(/\s*\([^)]*\)$/, '').trim();
        const key = cleanName.toLowerCase();
        const prev = workCounts.get(key) || { name: cleanName, count: 0, total: 0 };
        workCounts.set(key, {
          name: prev.name,
          count: prev.count + 1,
          total: prev.total + toNum(r.p),
        });
      });
    });
    const topWorks = Array.from(workCounts.values())
      .sort((a, b) => b.total - a.total || b.count - a.count)
      .slice(0, 5);

    return {
      laborAccCount: laborAcc.length,
      laborAccSum: sumTot(laborAcc),
      laborPendCount: laborPend.length,
      laborPendSum: sumTot(laborPend),
      laborAcceptedHours,
      laborPendingHours,
      laborAcasaCount: laborAcasa.length,
      laborAcasaSum,
      laborAcasaHours,
      laborFreeCount: laborFree.length,
      laborFreeSum,
      laborFreeHours,
      acceptancePct,
      avgAcceptedTicket,
      partsAccCount: partsAcc.length,
      partsAccSum: sumTot(partsAcc),
      partsProfitAcc,
      partsAcasaCount: partsAcasa.length,
      partsAcasaSum: sumTot(partsAcasa),
      inspPaidCount: inspPaid.length,
      inspPaidSum: sumTot(inspPaid),
      inspUnpaidCount: inspUnpaid.length,
      inspUnpaidSum: sumTot(inspUnpaid),
      inspAcasaCount: inspAcasa.length,
      inspAcasaSum: sumTot(inspAcasa),
      inspFreeCount: inspFree.length,
      inspFreeSum: sumTot(inspFree),
      totalAcceptedRevenue,
      topWorks,
    };
  }, [filteredOffers]);

  const handleExportCsv = () => {
    if (filteredOffers.length === 0) {
      onNotify('Nu există documente în filtrul curent pentru export.');
      return;
    }
    const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = [
      'Data',
      'Tip',
      'Regim',
      'Nr. Auto',
      'Vehicul',
      'Client',
      'Status',
      'Ore Manopera',
      'Total (lei)',
      'Profit Piese (lei)',
    ];
    const rows = filteredOffers.map((o) => {
      const k = inferOfferKind(o.d);
      const isAcasa = isOfferAcasa(o);
      const isFree = isOfferFreeNoCost(o);
      const kind =
        k === 'co'
          ? 'Constatare'
          : k === 'pt'
            ? 'Piese'
            : 'Manopera';
      const regim = isAcasa
        ? 'Acasa (Masina mea)'
        : isFree
          ? 'Fara costuri'
          : 'Client';
      const status = isAcasa
        ? 'Masina mea (Acasa)'
        : isFree
          ? 'Fara costuri (Gratis)'
          : k === 'co'
            ? o.d.paid
              ? 'Achitata'
              : 'Neachitata'
            : o.acc
              ? 'Acceptata'
              : 'In asteptare';
      const hours = k === 'of' ? toNum(o.d.t?.hc ?? o.d.t?.work ?? 0).toFixed(2) : '';
      const profit = k === 'pt' ? toNum(o.d.t?.profit ?? 0).toFixed(2) : '';
      return [
        esc(o.d.date),
        esc(kind),
        esc(regim),
        esc(o.d.plate || ''),
        esc(o.d.bm || o.d.car || ''),
        esc(o.d.cli || ''),
        esc(status),
        esc(hours),
        esc(toNum(o.d.t?.tot).toFixed(2)),
        esc(profit),
      ].join(';');
    });
    const csvContent = `\uFEFF${header.join(';')}\n${rows.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dmy-situatie-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Situația filtrată a fost exportată în format Excel (CSV).');
  };

  const handleExportBackup = () => {
    const json = exportGarageBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dmy-garage-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Copie de siguranță exportată.');
  };

  const handleImportBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = mergeGarageBackup(text, { overwriteSettings: true });
      onAfterBackupImport();
      onNotify(
        `Import reușit: +${res.addedOffers} oferte, +${res.addedCars} mașini, +${res.addedWorks} lucrări.`
      );
    } catch {
      onNotify('Fișierul selectat nu este o copie de siguranță validă.');
    } finally {
      e.target.value = '';
    }
  };

  const customWorkKeys = Object.keys(customWorks);

  return (
    <div className="space-y-6">
      {/* Financial Analytics Summary */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Situație oferte, încasări și statistici
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Filtrează după perioadă, tip document sau client pentru a urmări rata de acceptare și profitul.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
            <div className="grid grid-cols-6 sm:flex sm:flex-wrap items-center gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
              {(
                [
                  ['d', 'Azi'],
                  ['w', 'Săpt.'],
                  ['m', 'Luna'],
                  ['pm', 'Luna tr.'],
                  ['y', 'An'],
                  ['all', 'Tot'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPeriod(id)}
                  className={`px-1.5 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-md transition-colors cursor-pointer text-center whitespace-nowrap ${
                    period === id
                      ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {clientNames.length > 0 && (
                <select
                  value={clientFilter}
                  onChange={(e) => setClientFilter(e.target.value)}
                  className="flex-1 sm:flex-initial px-3 py-1.5 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white"
                >
                  <option value="">Toți clienții</option>
                  {clientNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[var(--dmy-inset)] border border-white/15 rounded-md text-zinc-200 hover:border-[#F59E0B] cursor-pointer whitespace-nowrap"
                title="Descarcă situația curentă pentru Excel"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (filteredOffers.length === 0) {
                    onNotify('Nu există documente în filtrul curent pentru printare PDF.');
                    return;
                  }
                  setShowPdfReport(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
                title="Previzualizează și printează / salvează situația în PDF (A4)"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Printează PDF</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-px bg-white/10 border border-white/10 rounded-xl overflow-hidden">
          <div className="bg-[var(--dmy-inset)] p-3.5 sm:p-4 space-y-1">
            <div className="text-[11px] sm:text-xs text-zinc-400">Încasat total (Clienți)</div>
            <div className="font-mono text-lg sm:text-xl font-bold text-[#F59E0B] tabular-nums">
              {formatMoney(stats.totalAcceptedRevenue)} lei
            </div>
            <div className="text-[10px] sm:text-[11px] text-zinc-400 font-mono tabular-nums">
              Medie deviz: {formatMoney(stats.avgAcceptedTicket)} lei
            </div>
          </div>

          <div className="bg-[var(--dmy-inset)] p-3.5 sm:p-4 space-y-1">
            <div className="text-[11px] sm:text-xs text-zinc-400">
              Manoperă clienți ({stats.laborAccCount}) · {stats.acceptancePct}%
            </div>
            <div className="font-mono text-base sm:text-xl font-semibold text-emerald-400 tabular-nums">
              {stats.laborAccSum.toLocaleString('ro-RO')} lei
            </div>
            <div className="text-[10px] sm:text-[11px] text-zinc-400 font-mono tabular-nums">
              Ore: {formatHoursMinutes(stats.laborAcceptedHours)} · Așt.:{' '}
              {stats.laborPendSum.toLocaleString('ro-RO')} lei
            </div>
          </div>

          <div className="bg-[var(--dmy-inset)] p-3.5 sm:p-4 space-y-1">
            <div className="text-[11px] sm:text-xs text-purple-300 flex items-center gap-1 font-semibold">
              <Home className="w-3.5 h-3.5 text-purple-400 shrink-0" />
              <span>Manoperă acasă</span>
            </div>
            <div className="font-mono text-base sm:text-xl font-bold text-purple-300 tabular-nums">
              {stats.laborAcasaSum.toLocaleString('ro-RO')} lei
            </div>
            <div className="text-[10px] sm:text-[11px] text-purple-200/80 font-mono tabular-nums">
              Ore: {formatHoursMinutes(stats.laborAcasaHours)} · {stats.laborAcasaCount} devize
            </div>
          </div>

          <div className="bg-[var(--dmy-inset)] p-3.5 sm:p-4 space-y-1">
            <div className="text-[11px] sm:text-xs text-sky-300 flex items-center gap-1 font-semibold">
              <Gift className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>Fără costuri (Gratis)</span>
            </div>
            <div className="font-mono text-base sm:text-xl font-bold text-sky-300 tabular-nums">
              {stats.laborFreeSum.toLocaleString('ro-RO')} lei
            </div>
            <div className="text-[10px] sm:text-[11px] text-sky-200/80 font-mono tabular-nums">
              Ore: {formatHoursMinutes(stats.laborFreeHours)} · {stats.laborFreeCount} lucrări
            </div>
          </div>

          <div className="bg-[var(--dmy-inset)] p-3.5 sm:p-4 space-y-1">
            <div className="text-[11px] sm:text-xs text-zinc-400">
              Piese clienți ({stats.partsAccCount})
            </div>
            <div className="font-mono text-base sm:text-xl font-semibold text-white tabular-nums">
              {formatMoney(stats.partsAccSum)} lei
            </div>
            <div className="text-[10px] sm:text-[11px] font-mono tabular-nums">
              <span className="text-emerald-400">
                Profit: +{formatMoney(stats.partsProfitAcc)} lei
              </span>
              {stats.partsAcasaCount > 0 && (
                <span className="block text-purple-300">
                  Mașinile mele ({stats.partsAcasaCount}): {formatMoney(stats.partsAcasaSum)} lei
                </span>
              )}
            </div>
          </div>

          <div className="bg-[var(--dmy-inset)] p-3.5 sm:p-4 space-y-1">
            <div className="text-[11px] sm:text-xs text-zinc-400">
              Constatări clienți ({stats.inspPaidCount})
            </div>
            <div className="font-mono text-base sm:text-xl font-semibold text-white tabular-nums">
              {stats.inspPaidSum.toLocaleString('ro-RO')} lei
            </div>
            <div className="text-[10px] sm:text-[11px] text-zinc-500 font-mono tabular-nums">
              <span>
                Neachitate ({stats.inspUnpaidCount}): {stats.inspUnpaidSum.toLocaleString('ro-RO')} lei
              </span>
              {stats.inspAcasaCount > 0 && (
                <span className="block text-purple-300">
                  Mașinile mele: {stats.inspAcasaCount} ({stats.inspAcasaSum.toLocaleString('ro-RO')} lei)
                </span>
              )}
              {stats.inspFreeCount > 0 && (
                <span className="block text-sky-300">
                  Fără costuri: {stats.inspFreeCount} ({stats.inspFreeSum.toLocaleString('ro-RO')} lei)
                </span>
              )}
            </div>
          </div>
        </div>

        <WorkshopHoursChart offers={filteredOffers} period={period} />

        {stats.topWorks.length > 0 && (
          <div className="p-3.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Top lucrări din devizele acceptate (perioada filtrată)
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
              {stats.topWorks.map((w) => (
                <div
                  key={w.name}
                  className="px-3 py-2 rounded bg-[var(--dmy-card)] border border-white/10 flex flex-col justify-between gap-1"
                >
                  <span className="font-medium text-white truncate" title={w.name}>
                    {w.name}
                  </span>
                  <span className="font-mono text-[11px] text-[#F59E0B]">
                    {w.count}× · {w.total.toLocaleString('ro-RO')} lei
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Saved Offers List */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-white">
            Oferte și constatări salvate ({filteredOffers.length})
          </h3>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Caută nr., client, piesă..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
              {(
                [
                  ['all', 'Toate'],
                  ['of', 'Manoperă clienți'],
                  ['of_acasa', 'Manoperă acasă'],
                  ['of_free', 'Fără costuri'],
                  ['mine', 'Mașinile mele'],
                  ['pt', 'Piese'],
                  ['co', 'Constatări'],
                  ['pt_unlinked', '⚠️ Piese fără manoperă'],
                ] as [KindFilter, string][]
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(k)}
                  className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-md cursor-pointer text-center whitespace-nowrap ${
                    kindFilter === k
                      ? 'bg-white/15 text-white font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <label className="inline-flex items-center gap-2 text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyUnacceptedLabor}
              onChange={(e) => setOnlyUnacceptedLabor(e.target.checked)}
              className="accent-[#F59E0B] w-3.5 h-3.5"
            />
            <span>Arată doar manoperă neacceptată (neachitată)</span>
          </label>
        </div>

        {selectedPartsIds.length > 0 && onSendMultiplePartsOffersToLabor && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40">
            <div className="text-xs font-medium text-emerald-200">
              {selectedPartsIds.length}{' '}
              {selectedPartsIds.length === 1
                ? 'comandă de piese selectată'
                : 'comenzi de piese selectate'}{' '}
              pentru aceeași manoperă
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const chosen = offers.filter((o) => selectedPartsIds.includes(o.id));
                  onSendMultiplePartsOffersToLabor(chosen, 'replace');
                  setSelectedPartsIds([]);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-500 text-[#0A0B0D] hover:bg-emerald-400 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Combină în Manoperă ({selectedPartsIds.length})</span>
              </button>
              {existingLaborCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const chosen = offers.filter((o) => selectedPartsIds.includes(o.id));
                    onSendMultiplePartsOffersToLabor(chosen, 'append');
                    setSelectedPartsIds([]);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-emerald-500/50 bg-[var(--dmy-inset)] text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adaugă peste manopera curentă</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedPartsIds([])}
                className="px-2.5 py-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                Deselectează
              </button>
            </div>
          </div>
        )}

        {offerGroups.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-white/10 rounded-lg text-sm text-zinc-400">
            Nu există oferte salvate în filtrul curent. Deschide previzualizarea unui deviz și apasă „Salvează”.
          </div>
        ) : (
          <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[var(--dmy-inset)] overflow-hidden">
            {offerGroups.map((group) => {
              const isExpanded = Boolean(expandedGroupKeys[group.key]);

              const renderOfferRow = (
                offer: SavedOffer,
                opts?: { isNested?: boolean; associatedCount?: number }
              ) => {
                const isNested = Boolean(opts?.isNested);
                const associatedCount = opts?.associatedCount ?? 0;
                const inferredKind = inferOfferKind(offer.d);
                const kindLabel =
                  inferredKind === 'co'
                    ? 'Constatare'
                    : inferredKind === 'pt'
                      ? 'Ofertă Piese'
                      : 'Ofertă Manoperă';
                const isConfirmed = inferredKind === 'co' ? !!offer.d.paid : !!offer.acc;
                const isAcasa = isOfferAcasa(offer);
                const isFree = isOfferFreeNoCost(offer);
                const isPartsAssociated = inferredKind === 'pt' && Boolean(offer.sentToLabor);
                const lockInfo = getAcceptedLockInfo(offer, nowMs);
                const assocBadge = getVehicleAssociationBadge(offer, offers);
                const isPartsWithLines =
                  inferredKind === 'pt' && (offer.d.lines?.length || 0) > 0;
                const isPartsChecked = !isPartsAssociated && selectedPartsIds.includes(offer.id);

                const priceText =
                  inferredKind === 'pt'
                    ? `${formatMoney(offer.d.t.tot)} lei`
                    : `${offer.d.t.tot.toLocaleString('ro-RO')} lei`;

                return (
                  <div
                    key={offer.id}
                    className={`p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                      isNested
                        ? 'bg-black/25 border-t border-white/10 pl-5 sm:pl-10'
                        : isPartsChecked
                          ? 'bg-emerald-500/5'
                          : ''
                    }`}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {isPartsWithLines && onSendMultiplePartsOffersToLabor && (
                        <label
                          className={`pt-0.5 shrink-0 ${
                            isPartsAssociated ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'
                          }`}
                          title={
                            isPartsAssociated
                              ? 'Comanda de piese are deja manoperă asociată'
                              : 'Selectează pentru a combina mai multe comenzi de piese pe aceeași manoperă'
                          }
                        >
                          <input
                            type="checkbox"
                            disabled={isPartsAssociated}
                            checked={isPartsChecked}
                            onChange={() => {
                              if (isPartsAssociated) return;
                              setSelectedPartsIds((prev) =>
                                prev.includes(offer.id)
                                  ? prev.filter((id) => id !== offer.id)
                                  : [...prev, offer.id]
                              );
                            }}
                            className={`w-4 h-4 accent-emerald-500 ${
                              isPartsAssociated ? 'cursor-not-allowed' : 'cursor-pointer'
                            }`}
                          />
                        </label>
                      )}

                      <div className="flex-1 min-w-0 space-y-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenOffer(offer)}
                          className="w-full text-left space-y-1.5 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400 min-w-0">
                              {isNested && (
                                <span className="text-zinc-500 font-mono">↳</span>
                              )}
                              <span className="font-semibold text-[#F59E0B]">{kindLabel}</span>
                              <span>·</span>
                              <span className="font-mono">{offer.d.date}</span>
                              {offer.d.plate && (
                                <>
                                  <span>·</span>
                                  <span className="font-mono text-zinc-200">{offer.d.plate}</span>
                                </>
                              )}
                              {+offer.d.odo > 0 && (
                                <>
                                  <span>·</span>
                                  <span className="font-mono text-zinc-300">
                                    {Number(offer.d.odo).toLocaleString('ro-RO')} km
                                  </span>
                                </>
                              )}
                            </div>
                            <span className="lg:hidden font-mono text-sm font-bold text-white tabular-nums shrink-0">
                              {priceText}
                            </span>
                          </div>

                          <div className="text-sm font-semibold text-white truncate">
                            {offer.d.bm || offer.d.car || 'Vehicul nespecificat'}
                            {offer.d.cli ? ` — ${offer.d.cli}` : ''}
                          </div>

                          {((offer.d.kind === 'of' && (offer.d.t?.ded || 0) > 0) ||
                            (offer.d.kind === 'co' && offer.used) ||
                            isPartsAssociated ||
                            isAcasa ||
                            isFree ||
                            assocBadge ||
                            lockInfo.isAccepted) && (
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                              {isAcasa && (
                                <span className="inline-flex items-center gap-1 font-semibold text-purple-300">
                                  <Home className="w-3 h-3" />
                                  <span>
                                    {inferredKind === 'of' ? 'Manoperă acasă' : 'Mașina mea'}
                                  </span>
                                </span>
                              )}
                              {isFree && (
                                <span className="inline-flex items-center gap-1 font-semibold text-sky-300">
                                  <Gift className="w-3 h-3" />
                                  <span>Fără costuri (gratis)</span>
                                </span>
                              )}
                              {assocBadge && (
                                <span
                                  className={`font-medium ${
                                    assocBadge.type === 'unlinked'
                                      ? 'text-amber-300'
                                      : 'text-emerald-300'
                                  }`}
                                >
                                  {assocBadge.label}
                                </span>
                              )}
                              {isPartsAssociated && (
                                <span className="font-semibold text-emerald-400">
                                  Trimis în manoperă ✓
                                </span>
                              )}
                              {offer.d.kind === 'of' && (offer.d.t?.ded || 0) > 0 && (
                                <span className="font-mono font-semibold text-emerald-400">
                                  Constatare −{offer.d.t.ded} lei
                                </span>
                              )}
                              {offer.d.kind === 'co' && offer.used && (
                                <span className="text-zinc-400">
                                  Scăzută în manoperă
                                </span>
                              )}
                              {lockInfo.isAccepted && (
                                <span
                                  className={`inline-flex items-center gap-1 font-mono font-semibold ${
                                    lockInfo.isLocked ? 'text-zinc-400' : 'text-amber-300'
                                  }`}
                                >
                                  <Lock className="w-3 h-3" />
                                  <span>
                                    {lockInfo.isLocked
                                      ? 'Blocată (>72h)'
                                      : `Modificabilă încă ${lockInfo.remainingLabel}`}
                                  </span>
                                </span>
                              )}
                            </div>
                          )}
                        </button>

                        {associatedCount > 0 && !isNested && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedGroupKeys((prev) => ({
                                  ...prev,
                                  [group.key]: !prev[group.key],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border border-white/15 bg-white/[0.04] text-zinc-200 hover:border-[#F59E0B] hover:text-white cursor-pointer whitespace-nowrap"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5 text-[#F59E0B]" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-[#F59E0B]" />
                              )}
                              <span>
                                {isExpanded
                                  ? `Ascunde asociate (${associatedCount})`
                                  : `Extinde (+${associatedCount} ${
                                      associatedCount === 1 ? 'asociată' : 'asociate'
                                    })`}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span className="hidden lg:inline font-mono text-sm font-bold text-white tabular-nums mr-1">
                        {priceText}
                      </span>

                      {offer.d.kind === 'co' && onToggleInspectionPaid && (
                        <button
                          type="button"
                          onClick={() => onToggleInspectionPaid(offer.id)}
                          title={
                            lockInfo.isLocked
                              ? 'Constatarea achitată nu mai poate fi modificată după 72 de ore'
                              : undefined
                          }
                          className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                            lockInfo.isLocked
                              ? 'bg-emerald-500/10 text-emerald-300/70 border-emerald-500/25 cursor-not-allowed'
                              : isConfirmed
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40 cursor-pointer'
                                : 'bg-[var(--dmy-inset)] text-zinc-300 border-white/15 hover:border-white/30 cursor-pointer'
                          }`}
                        >
                          {lockInfo.isLocked ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : isConfirmed ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {lockInfo.isLocked
                              ? 'Achitată (blocată)'
                              : isConfirmed
                                ? 'Achitată'
                                : 'Marchează achitată'}
                          </span>
                        </button>
                      )}

                      {offer.d.kind !== 'co' && (
                        <button
                          type="button"
                          onClick={() => onToggleAccepted(offer.id)}
                          title={
                            lockInfo.isLocked
                              ? 'Operațiunea acceptată nu mai poate fi modificată după 72 de ore'
                              : undefined
                          }
                          className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                            lockInfo.isLocked
                              ? 'bg-emerald-500/10 text-emerald-300/70 border-emerald-500/25 cursor-not-allowed'
                              : isConfirmed
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40 cursor-pointer'
                                : 'bg-[var(--dmy-inset)] text-zinc-300 border-white/15 hover:border-white/30 cursor-pointer'
                          }`}
                        >
                          {lockInfo.isLocked ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : isConfirmed ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {lockInfo.isLocked
                              ? 'Acceptată (blocată)'
                              : isConfirmed
                                ? 'Acceptată'
                                : 'Marchează acceptată'}
                          </span>
                        </button>
                      )}

                      {onToggleUnpaidPersonal && (
                        <label
                          title={
                            inferredKind === 'of'
                              ? 'Manoperă acasă (mașinile mele — nu intră la încasări clienți)'
                              : 'Marchează piesele / constatarea pentru mașinile mele (separată în statistici)'
                          }
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer select-none ${
                            isAcasa
                              ? 'bg-purple-500/20 text-purple-200 border-purple-400/60'
                              : 'bg-[var(--dmy-inset)] text-zinc-300 border-white/15 hover:border-purple-400/60'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isAcasa}
                            onChange={() => onToggleUnpaidPersonal(offer.id)}
                            className="w-3.5 h-3.5 accent-purple-500 cursor-pointer"
                          />
                          <span>
                            {inferredKind === 'of' ? 'Manoperă acasă' : 'Mașina mea'}
                          </span>
                        </label>
                      )}

                      {(inferredKind === 'of' || inferredKind === 'co') && onToggleFreeNoCost && (
                        <label
                          title="Document fără costuri / gratis (nu intră la încasări clienți)"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer select-none ${
                            isFree
                              ? 'bg-sky-500/20 text-sky-200 border-sky-400/60'
                              : 'bg-[var(--dmy-inset)] text-zinc-300 border-white/15 hover:border-sky-400/60'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isFree}
                            onChange={() => onToggleFreeNoCost(offer.id)}
                            className="w-3.5 h-3.5 accent-sky-400 cursor-pointer"
                          />
                          <span>Fără costuri</span>
                        </label>
                      )}

                      {inferredKind === 'pt' &&
                        onSendPartsOfferToLabor &&
                        (offer.d.lines?.length || 0) > 0 &&
                        (existingLaborCount > 0 ? (
                          <>
                            <button
                              type="button"
                              disabled={isPartsAssociated}
                              onClick={() => onSendPartsOfferToLabor(offer, 'append')}
                              title={
                                isPartsAssociated
                                  ? 'Manopera este deja asociată'
                                  : 'Adaugă piesele din această comandă peste lucrările din manopera curentă'
                              }
                              className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap ${
                                isPartsAssociated
                                  ? 'bg-white/[0.03] border-white/10 text-zinc-500 cursor-not-allowed opacity-60'
                                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 cursor-pointer'
                              }`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Manoperă</span>
                            </button>
                            <button
                              type="button"
                              disabled={isPartsAssociated}
                              onClick={() => onSendPartsOfferToLabor(offer, 'replace')}
                              title={
                                isPartsAssociated
                                  ? 'Manopera este deja asociată'
                                  : 'Pornește o manoperă nouă doar din această comandă de piese'
                              }
                              className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs rounded-md border whitespace-nowrap ${
                                isPartsAssociated
                                  ? 'bg-white/[0.03] border-white/10 text-zinc-500 cursor-not-allowed opacity-60'
                                  : 'bg-[var(--dmy-inset)] border-white/15 text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-300 cursor-pointer'
                              }`}
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              <span>Nouă</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={isPartsAssociated}
                            onClick={() => onSendPartsOfferToLabor(offer, 'replace')}
                            title={
                              isPartsAssociated
                                ? 'Manopera este deja asociată'
                                : 'Generează automat lucrările de manoperă pentru această comandă de piese'
                            }
                            className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap ${
                              isPartsAssociated
                                ? 'bg-white/[0.03] border-white/10 text-zinc-500 cursor-not-allowed opacity-60'
                                : 'bg-[var(--dmy-inset)] border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/15 cursor-pointer'
                            }`}
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            <span>→ Manoperă</span>
                          </button>
                        ))}

                      {inferredKind === 'pt' && onToggleSentToLabor && (
                        <button
                          type="button"
                          disabled={isPartsAssociated}
                          onClick={() => onToggleSentToLabor(offer.id)}
                          title={
                            isPartsAssociated
                              ? 'Manopera este deja asociată'
                              : 'Asociază manual ca trimisă în manoperă'
                          }
                          className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                            isPartsAssociated
                              ? 'bg-emerald-500/10 text-emerald-300/60 border-emerald-500/20 cursor-not-allowed opacity-65'
                              : 'bg-[var(--dmy-inset)] text-zinc-300 border-white/15 hover:border-emerald-500/40 hover:text-emerald-300 cursor-pointer'
                          }`}
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          <span>{isPartsAssociated ? 'Asociată ✓' : 'Asociază'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenOffer(offer)}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-zinc-200 hover:border-[#F59E0B] cursor-pointer whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#F59E0B]" />
                        <span className="hidden sm:inline">Deschide / PDF</span>
                        <span className="sm:hidden">PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (lockInfo.isLocked) {
                            onNotify(
                              lockInfo.statusLabel === 'Achitată'
                                ? 'Constatarea achitată nu mai poate fi ștearsă după 72 de ore.'
                                : 'Operațiunea acceptată nu mai poate fi ștearsă după 72 de ore.'
                            );
                            return;
                          }
                          if (armedDeleteId === offer.id) {
                            onDeleteOffer(offer.id);
                            setArmedDeleteId(null);
                          } else {
                            setArmedDeleteId(offer.id);
                            window.setTimeout(() => setArmedDeleteId(null), 3000);
                          }
                        }}
                        className={`px-2 py-1.5 text-xs rounded-md ${
                          lockInfo.isLocked
                            ? 'text-zinc-600 cursor-not-allowed'
                            : armedDeleteId === offer.id
                              ? 'bg-red-500/20 text-red-400 border border-red-500/40 cursor-pointer'
                              : 'text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer'
                        }`}
                        aria-label={
                          lockInfo.isLocked
                            ? 'Operațiune blocată după 72 de ore'
                            : 'Șterge oferta'
                        }
                        title={
                          lockInfo.isLocked
                            ? 'Blocată: nu se poate șterge după 72 de ore'
                            : 'Șterge oferta'
                        }
                      >
                        {lockInfo.isLocked ? (
                          <Lock className="w-4 h-4" />
                        ) : armedDeleteId === offer.id ? (
                          'Șterge?'
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              };

              return (
                <div key={group.key}>
                  {renderOfferRow(group.primary, {
                    associatedCount: group.associated.length,
                  })}
                  {isExpanded &&
                    group.associated.map((assocOffer) =>
                      renderOfferRow(assocOffer, { isNested: true })
                    )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Settings, Saved Custom Works & JSON Backup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-white">Tarife atelier & timpi comuni</h3>
            <button
              type="button"
              onClick={() =>
                onChangeSettings({
                  ...settings,
                  hideBackdateSetting: !settings.hideBackdateSetting,
                })
              }
              title={
                settings.hideBackdateSetting
                  ? 'Afișează opțiunea pentru lucrări din urmă'
                  : 'Ascunde opțiunea pentru lucrări din urmă'
              }
              aria-label="Opțiuni suplimentare setări"
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-white/5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Tarif orar (lei/h)</label>
              <input
                type="number"
                value={settings.rate}
                onChange={(e) =>
                  onChangeSettings({ ...settings, rate: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Tarif electric (lei/h)</label>
              <input
                type="number"
                value={settings.rE}
                onChange={(e) =>
                  onChangeSettings({ ...settings, rE: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Minim manoperă (lei)</label>
              <input
                type="number"
                value={settings.minLabor}
                onChange={(e) =>
                  onChangeSettings({ ...settings, minLabor: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Demontat roată (min)</label>
              <input
                type="number"
                value={settings.sR}
                onChange={(e) =>
                  onChangeSettings({ ...settings, sR: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Tarif deplasare (lei/km)</label>
              <input
                type="number"
                value={settings.pkm}
                onChange={(e) =>
                  onChangeSettings({ ...settings, pkm: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">TVA implicit (%)</label>
              <input
                type="number"
                value={settings.vat}
                onChange={(e) =>
                  onChangeSettings({ ...settings, vat: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
              />
            </div>
          </div>

          {!settings.hideBackdateSetting && (
            <div className="flex items-start justify-between gap-3 pt-1">
              <label className="flex items-start gap-2.5 text-xs text-zinc-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(settings.allowBackdateEntry)}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, allowBackdateEntry: e.target.checked })
                  }
                  className="accent-[#F59E0B] w-4 h-4 mt-0.5 shrink-0"
                />
                <span>
                  Activează introducerea lucrărilor/pieselor din urmă (dată personalizată și confirmare rapidă la salvare)
                </span>
              </label>

              <button
                type="button"
                onClick={() =>
                  onChangeSettings({ ...settings, hideBackdateSetting: true })
                }
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-zinc-400 hover:text-white rounded border border-white/10 hover:border-white/25 cursor-pointer shrink-0"
                title="Ascunde această opțiune din setări"
              >
                <EyeOff className="w-3 h-3" />
                <span>Ascunde</span>
              </button>
            </div>
          )}

          <hr className="border-white/10" />

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-white">Copie de siguranță date</h4>
            <p className="text-xs text-zinc-400">
              Exportă ofertele, mașinile salvate, lucrările și producătorii într-un fișier JSON sau importă o copie fără a șterge datele existente.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white hover:border-[#F59E0B] cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#F59E0B]" />
                <span>Exportă datele (.json)</span>
              </button>

              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white hover:border-[#F59E0B] cursor-pointer">
                <Upload className="w-4 h-4 text-[#F59E0B]" />
                <span>Importă fișier (.json)</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>

              {onOpenBaseImport && (
                <button
                  type="button"
                  onClick={onOpenBaseImport}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Import din aplicația de bază (Paste / .json)</span>
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-semibold text-white">
            Lucrările mele personalizate ({customWorkKeys.length})
          </h3>
          {customWorkKeys.length === 0 ? (
            <p className="text-xs text-zinc-400">
              Lucrările adăugate manual în secțiunea Manoperă sunt salvate automat aici pentru refolosire rapidă.
            </p>
          ) : (
            <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[var(--dmy-inset)] max-h-64 overflow-y-auto">
              {customWorkKeys.map((key) => {
                const cw = customWorks[key];
                return (
                  <div
                    key={key}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="text-zinc-200">
                      {cw.part}{' '}
                      <span className="font-mono text-zinc-400">
                        · {formatHoursMinutes(cw.h)}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomWork(key)}
                      className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                      aria-label={`Șterge ${cw.part}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {showPdfReport &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto print-only-sheet"
            onClick={() => setShowPdfReport(false)}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="w-full max-w-4xl bg-white text-zinc-900 rounded-xl overflow-hidden shadow-2xl my-auto print-only-sheet"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="no-print flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[var(--dmy-card)] text-white border-b border-white/10">
                <div className="text-sm font-semibold">
                  Previzualizare raport A4 · Oferte & Situații
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-[#F59E0B] text-[#0A0B0D] hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Printează / Salvează PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPdfReport(false)}
                    aria-label="Închide previzualizarea raportului"
                    className="p-2 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-6 sm:p-10 space-y-6">
                <div className="flex items-start justify-between gap-6 border-b-2 border-[#F59E0B] pb-5">
                  <div className="flex items-center gap-3.5">
                    <DmyGarageLogo size="lg" />
                    <div>
                      <div className="font-display text-3xl font-bold tracking-tight text-zinc-950 leading-none">
                        DMY GARAGE
                      </div>
                      <div className="text-xs text-zinc-600 mt-1 font-medium">
                        Atelier Auto · Mecanică & Diagnoză
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm font-bold tracking-wide text-zinc-900">
                      RAPORT OFERTE & SITUAȚII
                    </div>
                    <div className="font-mono text-xs text-zinc-600 mt-1">
                      Generat la {new Date().toLocaleDateString('ro-RO')}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      {
                        {
                          all: 'Toată perioada',
                          d: 'Azi',
                          w: 'Săptămâna curentă',
                          m: 'Luna curentă',
                          pm: 'Luna trecută',
                          y: 'Anul curent',
                        }[period]
                      }{' '}
                      ·{' '}
                      {
                        {
                          all: 'Toate documentele',
                          of: 'Manoperă clienți',
                          of_acasa: 'Manoperă acasă',
                          of_free: 'Fără costuri (Gratis)',
                          mine: 'Mașinile mele (Acasă)',
                          pt: 'Piese',
                          co: 'Constatări',
                          pt_unlinked: 'Piese fără manoperă',
                        }[kindFilter]
                      }
                      {clientFilter ? ` · Client: ${clientFilter}` : ''}
                    </div>
                  </div>
                </div>

                {/* Summary KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border border-zinc-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 bg-zinc-50">
                  <div className="p-3 space-y-0.5">
                    <div className="text-[11px] text-zinc-500">Încasat total (Clienți)</div>
                    <div className="font-mono text-base font-bold text-zinc-950">
                      {formatMoney(stats.totalAcceptedRevenue)} lei
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500">
                      Medie: {formatMoney(stats.avgAcceptedTicket)} lei
                    </div>
                  </div>
                  <div className="p-3 space-y-0.5">
                    <div className="text-[11px] text-zinc-500">
                      Manoperă clienți ({stats.laborAccCount}) · {stats.acceptancePct}%
                    </div>
                    <div className="font-mono text-base font-bold text-emerald-700">
                      {stats.laborAccSum.toLocaleString('ro-RO')} lei
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500">
                      Ore: {formatHoursMinutes(stats.laborAcceptedHours)}
                    </div>
                  </div>
                  <div className="p-3 space-y-0.5">
                    <div className="text-[11px] text-purple-700 font-semibold flex items-center gap-1">
                      <Home className="w-3 h-3 text-purple-700" />
                      <span>Manoperă acasă</span>
                    </div>
                    <div className="font-mono text-base font-bold text-purple-800">
                      {stats.laborAcasaSum.toLocaleString('ro-RO')} lei
                    </div>
                    <div className="text-[10px] font-mono text-purple-600">
                      Ore: {formatHoursMinutes(stats.laborAcasaHours)} · {stats.laborAcasaCount} devize
                    </div>
                  </div>
                  <div className="p-3 space-y-0.5">
                    <div className="text-[11px] text-sky-700 font-semibold flex items-center gap-1">
                      <Gift className="w-3 h-3 text-sky-700" />
                      <span>Fără costuri</span>
                    </div>
                    <div className="font-mono text-base font-bold text-sky-800">
                      {stats.laborFreeSum.toLocaleString('ro-RO')} lei
                    </div>
                    <div className="text-[10px] font-mono text-sky-600">
                      Ore: {formatHoursMinutes(stats.laborFreeHours)} · {stats.laborFreeCount} lucrări
                    </div>
                  </div>
                  <div className="p-3 space-y-0.5">
                    <div className="text-[11px] text-zinc-500">
                      Piese clienți ({stats.partsAccCount})
                    </div>
                    <div className="font-mono text-base font-bold text-zinc-900">
                      {formatMoney(stats.partsAccSum)} lei
                    </div>
                    <div className="text-[10px] font-mono text-emerald-700">
                      Profit: +{formatMoney(stats.partsProfitAcc)} lei
                    </div>
                  </div>
                  <div className="p-3 space-y-0.5">
                    <div className="text-[11px] text-zinc-500">
                      Constatări clienți ({stats.inspPaidCount})
                    </div>
                    <div className="font-mono text-base font-bold text-zinc-900">
                      {stats.inspPaidSum.toLocaleString('ro-RO')} lei
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500">
                      Neachitate ({stats.inspUnpaidCount}): {stats.inspUnpaidSum.toLocaleString('ro-RO')} lei
                    </div>
                  </div>
                </div>

                {stats.topWorks.length > 0 && (
                  <div className="border border-zinc-200 rounded-lg p-3.5 space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-zinc-500">
                      Top lucrări din devizele acceptate
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {stats.topWorks.map((w) => (
                        <div
                          key={w.name}
                          className="px-2.5 py-1 rounded border border-zinc-200 bg-zinc-50 text-xs"
                        >
                          <span className="font-medium text-zinc-900">{w.name}</span>{' '}
                          <span className="font-mono text-zinc-600">
                            ({w.count}× · {w.total.toLocaleString('ro-RO')} lei)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Filtered Documents Table */}
                <div className="border border-zinc-200 rounded-lg overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-zinc-100 border-b border-zinc-200 text-zinc-600 uppercase text-[10px] tracking-wider">
                        <th className="py-2.5 px-3 font-semibold">#</th>
                        <th className="py-2.5 px-3 font-semibold">Data</th>
                        <th className="py-2.5 px-3 font-semibold">Tip</th>
                        <th className="py-2.5 px-3 font-semibold">Auto / Nr.</th>
                        <th className="py-2.5 px-3 font-semibold">Client</th>
                        <th className="py-2.5 px-3 font-semibold">Status</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {filteredOffers.map((o, idx) => {
                        const isAcasa = isOfferAcasa(o);
                        const isFree = isOfferFreeNoCost(o);
                        const kindLabel =
                          o.d.kind === 'co'
                            ? isAcasa
                              ? 'Constatare (Mașina mea)'
                              : isFree
                                ? 'Constatare (Fără costuri)'
                                : 'Constatare'
                            : o.d.kind === 'pt'
                              ? isAcasa
                                ? 'Piese (Mașina mea)'
                                : 'Piese'
                              : isAcasa
                                ? 'Manoperă acasă'
                                : isFree
                                  ? 'Manoperă (Fără costuri)'
                                  : 'Manoperă';
                        const isConfirmed =
                          o.d.kind === 'co' ? !!o.d.paid : !!o.acc;
                        const statusLabel = isAcasa
                          ? 'Mașina mea (Acasă)'
                          : isFree
                            ? 'Fără costuri'
                            : o.d.kind === 'co'
                              ? o.d.paid
                                ? 'Achitată'
                                : 'Neachitată'
                              : o.acc
                                ? 'Acceptată'
                                : 'În așteptare';
                        return (
                          <tr key={o.id} className="hover:bg-zinc-50">
                            <td className="py-2 px-3 font-mono text-zinc-500">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-3 font-mono text-zinc-700 whitespace-nowrap">
                              {o.d.date}
                            </td>
                            <td className="py-2 px-3 font-medium text-zinc-900 whitespace-nowrap">
                              {kindLabel}
                            </td>
                            <td className="py-2 px-3 text-zinc-800">
                              <div className="font-medium">
                                {o.d.bm || o.d.car || 'Vehicul nespecificat'}
                              </div>
                              {o.d.plate && (
                                <div className="font-mono text-[10px] text-zinc-500">
                                  {o.d.plate}
                                </div>
                              )}
                            </td>
                            <td className="py-2 px-3 text-zinc-700">
                              {o.d.cli || '—'}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                                  isAcasa
                                    ? 'bg-purple-100 text-purple-900'
                                    : isFree
                                      ? 'bg-sky-100 text-sky-900'
                                      : isConfirmed
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-zinc-100 text-zinc-600'
                                }`}
                              >
                                {statusLabel}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-mono font-bold text-right text-zinc-950 whitespace-nowrap">
                              {o.d.kind === 'pt'
                                ? `${formatMoney(o.d.t.tot)} lei`
                                : `${(+o.d.t.tot || 0).toLocaleString('ro-RO')} lei`}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-500 pt-2 border-t border-zinc-200">
                  <span>Documente listate: {filteredOffers.length}</span>
                  <span className="font-mono font-bold text-zinc-900">
                    Total confirmat / încasat: {formatMoney(stats.totalAcceptedRevenue)} lei
                  </span>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
