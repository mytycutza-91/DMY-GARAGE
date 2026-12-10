import { useDeferredValue, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Clock,
  Download,
  EyeOff,
  FileSpreadsheet,
  FileText,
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
import { formatHoursMinutes, formatMoney, normalizeText } from '../data/catalog';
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
type KindFilter = 'all' | 'of' | 'pt' | 'co';

export function OffersStatsView({
  offers,
  onToggleAccepted,
  onToggleInspectionPaid,
  onOpenOffer,
  existingLaborCount = 0,
  onSendPartsOfferToLabor,
  onSendMultiplePartsOffersToLabor,
  onToggleSentToLabor,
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
  const [clientFilter, setClientFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [armedDeleteId, setArmedDeleteId] = useState<string | null>(null);
  const [selectedPartsIds, setSelectedPartsIds] = useState<string[]>([]);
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
      if (kindFilter !== 'all' && inferOfferKind(o.d) !== kindFilter) return false;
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
  }, [offers, period, kindFilter, clientFilter, deferredSearch]);

  const stats = useMemo(() => {
    const labor = filteredOffers.filter((o) => inferOfferKind(o.d) === 'of');
    const parts = filteredOffers.filter((o) => inferOfferKind(o.d) === 'pt');
    const inspections = filteredOffers.filter((o) => inferOfferKind(o.d) === 'co');

    const sumTot = (list: SavedOffer[]) =>
      list.reduce((s, o) => s + toNum(o.d.t?.tot), 0);

    const laborAcc = labor.filter((o) => Boolean(o.acc));
    const laborPend = labor.filter((o) => !o.acc);

    const partsAcc = parts.filter((o) => Boolean(o.acc));
    const partsProfitAcc = partsAcc.reduce((s, o) => s + toNum(o.d.t?.profit), 0);

    const inspPaid = inspections.filter((o) => Boolean(o.d.paid));
    const inspUnpaid = inspections.filter((o) => !o.d.paid);

    const laborAcceptedHours = laborAcc.reduce(
      (s, o) => s + toNum(o.d.t?.hc ?? o.d.t?.work ?? 0) + toNum(o.d.eh ?? 0),
      0
    );
    const laborPendingHours = laborPend.reduce(
      (s, o) => s + toNum(o.d.t?.hc ?? o.d.t?.work ?? 0) + toNum(o.d.eh ?? 0),
      0
    );
    const acceptancePct =
      labor.length > 0 ? Math.round((laborAcc.length / labor.length) * 100) : 0;

    const totalAcceptedCount = laborAcc.length + partsAcc.length + inspPaid.length;
    const totalAcceptedRevenue = sumTot(laborAcc) + sumTot(partsAcc) + sumTot(inspPaid);
    const avgAcceptedTicket =
      totalAcceptedCount > 0 ? totalAcceptedRevenue / totalAcceptedCount : 0;

    // Top 5 works across filtered labor offers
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
      acceptancePct,
      avgAcceptedTicket,
      partsAccCount: partsAcc.length,
      partsAccSum: sumTot(partsAcc),
      partsProfitAcc,
      inspPaidCount: inspPaid.length,
      inspPaidSum: sumTot(inspPaid),
      inspUnpaidCount: inspUnpaid.length,
      inspUnpaidSum: sumTot(inspUnpaid),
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
      const kind =
        k === 'co'
          ? 'Constatare'
          : k === 'pt'
            ? 'Piese'
            : 'Manopera';
      const status =
        k === 'co'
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

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/10 border border-white/10 rounded-xl overflow-hidden">
          <div className="bg-[var(--dmy-inset)] p-3.5 sm:p-4 space-y-1">
            <div className="text-[11px] sm:text-xs text-zinc-400">Încasat / Acceptat total</div>
            <div className="font-mono text-lg sm:text-2xl font-bold text-[#F59E0B] tabular-nums">
              {formatMoney(stats.totalAcceptedRevenue)} lei
            </div>
            <div className="text-[10px] sm:text-[11px] text-zinc-400 font-mono">
              Medie deviz: {formatMoney(stats.avgAcceptedTicket)} lei
            </div>
          </div>

          <div className="bg-[var(--dmy-inset)] p-3.5 sm:p-4 space-y-1">
            <div className="text-[11px] sm:text-xs text-zinc-400">
              Manoperă ({stats.laborAccCount}) · {stats.acceptancePct}% rată
            </div>
            <div className="font-mono text-base sm:text-xl font-semibold text-emerald-400 tabular-nums">
              {stats.laborAccSum.toLocaleString('ro-RO')} lei
            </div>
            <div className="text-[10px] sm:text-[11px] text-zinc-400 font-mono">
              Ore: {formatHoursMinutes(stats.laborAcceptedHours)} · Așt.:{' '}
              {stats.laborPendSum.toLocaleString('ro-RO')} lei
            </div>
          </div>

          <div className="bg-[var(--dmy-inset)] p-3.5 sm:p-4 space-y-1">
            <div className="text-[11px] sm:text-xs text-zinc-400">
              Piese acceptate ({stats.partsAccCount})
            </div>
            <div className="font-mono text-base sm:text-xl font-semibold text-white tabular-nums">
              {formatMoney(stats.partsAccSum)} lei
            </div>
            <div className="text-[10px] sm:text-[11px] text-emerald-400 font-mono">
              Profit adaos: +{formatMoney(stats.partsProfitAcc)} lei
            </div>
          </div>

          <div className="bg-[var(--dmy-inset)] p-3.5 sm:p-4 space-y-1">
            <div className="text-[11px] sm:text-xs text-zinc-400">
              Constatări achitate ({stats.inspPaidCount})
            </div>
            <div className="font-mono text-base sm:text-xl font-semibold text-white tabular-nums">
              {stats.inspPaidSum.toLocaleString('ro-RO')} lei
            </div>
            <div className="text-[10px] sm:text-[11px] text-zinc-500 font-mono">
              Neachitate ({stats.inspUnpaidCount}): {stats.inspUnpaidSum.toLocaleString('ro-RO')} lei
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

            <div className="grid grid-cols-4 sm:flex items-center gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
              {(
                [
                  ['all', 'Toate'],
                  ['of', 'Manoperă'],
                  ['pt', 'Piese'],
                  ['co', 'Constatări'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(k)}
                  className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-md cursor-pointer text-center whitespace-nowrap ${
                    kindFilter === k
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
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

        {filteredOffers.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-white/10 rounded-lg text-sm text-zinc-400">
            Nu există oferte salvate în filtrul curent. Deschide previzualizarea unui deviz și apasă „Salvează”.
          </div>
        ) : (
          <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[var(--dmy-inset)]">
            {filteredOffers.map((offer) => {
              const inferredKind = inferOfferKind(offer.d);
              const kindLabel =
                inferredKind === 'co'
                  ? 'Constatare'
                  : inferredKind === 'pt'
                    ? 'Ofertă Piese'
                    : 'Ofertă Manoperă';
              const isConfirmed = inferredKind === 'co' ? !!offer.d.paid : !!offer.acc;
              const lockInfo = getAcceptedLockInfo(offer, nowMs);
              const isPartsWithLines =
                inferredKind === 'pt' && (offer.d.lines?.length || 0) > 0;
              const isPartsChecked = selectedPartsIds.includes(offer.id);

              const priceText =
                inferredKind === 'pt'
                  ? `${formatMoney(offer.d.t.tot)} lei`
                  : `${offer.d.t.tot.toLocaleString('ro-RO')} lei`;

              return (
                <div
                  key={offer.id}
                  className={`p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                    isPartsChecked ? 'bg-emerald-500/5' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    {isPartsWithLines && onSendMultiplePartsOffersToLabor && (
                      <label
                        className="pt-0.5 shrink-0 cursor-pointer"
                        title="Selectează pentru a combina mai multe comenzi de piese pe aceeași manoperă"
                      >
                        <input
                          type="checkbox"
                          checked={isPartsChecked}
                          onChange={() =>
                            setSelectedPartsIds((prev) =>
                              prev.includes(offer.id)
                                ? prev.filter((id) => id !== offer.id)
                                : [...prev, offer.id]
                            )
                          }
                          className="w-4 h-4 accent-emerald-500 cursor-pointer"
                        />
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenOffer(offer)}
                      className="text-left space-y-1.5 flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400 min-w-0">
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
                      (inferOfferKind(offer.d) === 'pt' && offer.sentToLabor) ||
                      lockInfo.isAccepted) && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {inferOfferKind(offer.d) === 'pt' && offer.sentToLabor && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleSentToLabor?.(offer.id);
                            }}
                            title="Apasă pentru a anula legătura cu manopera"
                            className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-semibold cursor-pointer hover:bg-emerald-500/30"
                          >
                            Trimis în manoperă ✓
                          </span>
                        )}
                        {offer.d.kind === 'of' && (offer.d.t?.ded || 0) > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono text-[10px] font-semibold">
                            Constatare −{offer.d.t.ded} lei
                          </span>
                        )}
                        {offer.d.kind === 'co' && offer.used && (
                          <span className="px-1.5 py-0.5 rounded bg-zinc-700/60 text-zinc-300 text-[10px] font-medium">
                            Scăzută în manoperă
                          </span>
                        )}
                        {lockInfo.isAccepted && (
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold ${
                              lockInfo.isLocked
                                ? 'bg-zinc-700/70 text-zinc-300 border border-white/10'
                                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            <Lock className="w-2.5 h-2.5" />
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

                    {inferOfferKind(offer.d) === 'pt' &&
                      onSendPartsOfferToLabor &&
                      (offer.d.lines?.length || 0) > 0 &&
                      (existingLaborCount > 0 ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onSendPartsOfferToLabor(offer, 'append')}
                            title="Adaugă piesele din această comandă peste lucrările din manopera curentă"
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-emerald-500/15 border border-emerald-500/40 rounded-md text-emerald-300 hover:bg-emerald-500/25 cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Manoperă</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSendPartsOfferToLabor(offer, 'replace')}
                            title="Pornește o manoperă nouă doar din această comandă de piese"
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-300 cursor-pointer whitespace-nowrap"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            <span>Nouă</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSendPartsOfferToLabor(offer, 'replace')}
                          title="Generează automat lucrările de manoperă pentru această comandă de piese"
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[var(--dmy-inset)] border border-emerald-500/40 rounded-md text-emerald-300 hover:bg-emerald-500/15 cursor-pointer whitespace-nowrap"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          <span>→ Manoperă</span>
                        </button>
                      ))}

                    {inferOfferKind(offer.d) === 'pt' && onToggleSentToLabor && (
                      <button
                        type="button"
                        onClick={() => onToggleSentToLabor(offer.id)}
                        title={offer.sentToLabor ? 'Anulează asocierea cu manopera' : 'Asociază manual ca trimisă în manoperă'}
                        className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                          offer.sentToLabor
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                            : 'bg-[var(--dmy-inset)] text-zinc-300 border-white/15 hover:border-emerald-500/40 hover:text-emerald-300'
                        }`}
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>{offer.sentToLabor ? 'Asociată ✓' : 'Asociază'}</span>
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
                          of: 'Manoperă',
                          pt: 'Piese',
                          co: 'Constatări',
                        }[kindFilter]
                      }
                      {clientFilter ? ` · Client: ${clientFilter}` : ''}
                    </div>
                  </div>
                </div>

                {/* Summary KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 border border-zinc-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 bg-zinc-50">
                  <div className="p-3.5 space-y-0.5">
                    <div className="text-[11px] text-zinc-500">Încasat / Acceptat total</div>
                    <div className="font-mono text-lg font-bold text-zinc-950">
                      {formatMoney(stats.totalAcceptedRevenue)} lei
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500">
                      Medie: {formatMoney(stats.avgAcceptedTicket)} lei
                    </div>
                  </div>
                  <div className="p-3.5 space-y-0.5">
                    <div className="text-[11px] text-zinc-500">
                      Manoperă ({stats.laborAccCount}) · {stats.acceptancePct}%
                    </div>
                    <div className="font-mono text-base font-bold text-emerald-700">
                      {stats.laborAccSum.toLocaleString('ro-RO')} lei
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500">
                      Ore: {formatHoursMinutes(stats.laborAcceptedHours)}
                    </div>
                  </div>
                  <div className="p-3.5 space-y-0.5">
                    <div className="text-[11px] text-zinc-500">
                      Piese acceptate ({stats.partsAccCount})
                    </div>
                    <div className="font-mono text-base font-bold text-zinc-900">
                      {formatMoney(stats.partsAccSum)} lei
                    </div>
                    <div className="text-[10px] font-mono text-emerald-700">
                      Profit: +{formatMoney(stats.partsProfitAcc)} lei
                    </div>
                  </div>
                  <div className="p-3.5 space-y-0.5">
                    <div className="text-[11px] text-zinc-500">
                      Constatări achitate ({stats.inspPaidCount})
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
                        const kindLabel =
                          o.d.kind === 'co'
                            ? 'Constatare'
                            : o.d.kind === 'pt'
                              ? 'Piese'
                              : 'Manoperă';
                        const isConfirmed =
                          o.d.kind === 'co' ? !!o.d.paid : !!o.acc;
                        const statusLabel =
                          o.d.kind === 'co'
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
                                  isConfirmed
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
