import { useMemo, useState } from 'react';
import { BarChart3, CarFront, Clock, Wrench } from 'lucide-react';
import { formatHoursMinutes } from '../data/catalog';
import type { SavedOffer } from '../types/garage';
import { inferOfferKind } from '../utils/storage';

type ChartMode = 'timeline' | 'cars' | 'works';

interface WorkshopHoursChartProps {
  offers: SavedOffer[];
  period: 'all' | 'd' | 'w' | 'm' | 'pm' | 'y';
}

interface TimelineBucket {
  key: string;
  label: string;
  fullLabel: string;
  acceptedH: number;
  pendingH: number;
  acasaH: number;
  freeH: number;
  electricH: number;
  jobsCount: number;
  revenue: number;
  sortTs: number;
}

interface BreakdownBucket {
  key: string;
  label: string;
  sublabel?: string;
  acceptedH: number;
  pendingH: number;
  acasaH: number;
  freeH: number;
  jobsCount: number;
}

const MONTHS_SHORT_RO = [
  'Ian',
  'Feb',
  'Mar',
  'Apr',
  'Mai',
  'Iun',
  'Iul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function toNum(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string') {
    const n = Number(v.replace(',', '.').replace(/[^\d.-]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function getOfferDateObj(offer: SavedOffer): Date {
  // Prefer DD.MM.YYYY from offer.d.date if valid so backdated entries land on their real day
  const raw = String(offer.d.date || '').trim();
  const m = raw.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (m) {
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), 12, 0, 0);
    if (!Number.isNaN(d.getTime())) return d;
  }
  const ts = offer.ts || Date.now();
  return new Date(ts);
}

function getOfferHours(offer: SavedOffer): { totalH: number; mechH: number; elecH: number } {
  const mechH = Math.max(0, toNum(offer.d.t?.hc ?? offer.d.t?.work ?? 0));
  const elecH = Math.max(0, toNum(offer.d.eh ?? 0));
  return {
    mechH,
    elecH,
    totalH: mechH + elecH,
  };
}

export function WorkshopHoursChart({ offers, period }: WorkshopHoursChartProps) {
  const [mode, setMode] = useState<ChartMode>('timeline');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const laborOffers = useMemo(
    () => offers.filter((o) => inferOfferKind(o.d) === 'of'),
    [offers]
  );

  const totals = useMemo(() => {
    let acceptedH = 0;
    let pendingH = 0;
    let acasaH = 0;
    let freeH = 0;
    let electricH = 0;

    for (const o of laborOffers) {
      const { totalH, elecH } = getOfferHours(o);
      const isAcasa = Boolean(o.unpaidPersonal || o.d.unpaidPersonal);
      const isFree = !isAcasa && Boolean(o.freeNoCost || o.d.freeNoCost);
      if (isAcasa) {
        acasaH += totalH;
      } else if (isFree) {
        freeH += totalH;
      } else if (o.acc) {
        acceptedH += totalH;
        electricH += elecH;
      } else {
        pendingH += totalH;
      }
    }

    return {
      acceptedH,
      pendingH,
      acasaH,
      freeH,
      electricH,
      totalH: acceptedH + pendingH + acasaH + freeH,
    };
  }, [laborOffers]);

  const { buckets, isMonthly } = useMemo(() => {
    if (laborOffers.length === 0) {
      return { buckets: [] as TimelineBucket[], isMonthly: false };
    }

    const dates = laborOffers.map((o) => getOfferDateObj(o).getTime());
    const spanDays =
      dates.length > 1 ? (Math.max(...dates) - Math.min(...dates)) / 86400000 : 0;

    const useMonthly =
      period === 'y' || (period === 'all' && spanDays > 45);

    const map = new Map<string, TimelineBucket>();

    for (const o of laborOffers) {
      const d = getOfferDateObj(o);
      const y = d.getFullYear();
      const m = d.getMonth();
      const day = d.getDate();

      const key = useMonthly
        ? `${y}-${String(m + 1).padStart(2, '0')}`
        : `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      const label = useMonthly
        ? `${MONTHS_SHORT_RO[m]} '${String(y).slice(-2)}`
        : `${String(day).padStart(2, '0')}.${String(m + 1).padStart(2, '0')}`;

      const fullLabel = useMonthly
        ? `${MONTHS_SHORT_RO[m]} ${y}`
        : `${String(day).padStart(2, '0')}.${String(m + 1).padStart(2, '0')}.${y}`;

      const sortTs = useMonthly
        ? new Date(y, m, 1).getTime()
        : new Date(y, m, day).getTime();

      const { totalH, elecH } = getOfferHours(o);
      const isAcasa = Boolean(o.unpaidPersonal || o.d.unpaidPersonal);
      const isFree = !isAcasa && Boolean(o.freeNoCost || o.d.freeNoCost);
      const cur = map.get(key) || {
        key,
        label,
        fullLabel,
        acceptedH: 0,
        pendingH: 0,
        acasaH: 0,
        freeH: 0,
        electricH: 0,
        jobsCount: 0,
        revenue: 0,
        sortTs,
      };

      if (isAcasa) {
        cur.acasaH += totalH;
      } else if (isFree) {
        cur.freeH += totalH;
      } else if (o.acc) {
        cur.acceptedH += totalH;
        cur.revenue += toNum(o.d.t?.tot);
      } else {
        cur.pendingH += totalH;
      }
      cur.electricH += elecH;
      cur.jobsCount += 1;
      map.set(key, cur);
    }

    const sorted = Array.from(map.values()).sort((a, b) => a.sortTs - b.sortTs);
    return {
      buckets: sorted.slice(-14),
      isMonthly: useMonthly,
    };
  }, [laborOffers, period]);

  const carBuckets = useMemo<BreakdownBucket[]>(() => {
    const map = new Map<string, BreakdownBucket>();
    for (const o of laborOffers) {
      const plate = (o.d.plate || '').trim().toUpperCase();
      const model = (o.d.bm || o.d.car || 'Vehicul nespecificat').trim();
      const key = plate || model.toLowerCase();
      const { totalH } = getOfferHours(o);
      const isAcasa = Boolean(o.unpaidPersonal || o.d.unpaidPersonal);
      const isFree = !isAcasa && Boolean(o.freeNoCost || o.d.freeNoCost);

      const cur = map.get(key) || {
        key,
        label: plate ? `${plate} · ${model}` : model,
        sublabel: o.d.cli || undefined,
        acceptedH: 0,
        pendingH: 0,
        acasaH: 0,
        freeH: 0,
        jobsCount: 0,
      };

      if (isAcasa) cur.acasaH += totalH;
      else if (isFree) cur.freeH += totalH;
      else if (o.acc) cur.acceptedH += totalH;
      else cur.pendingH += totalH;
      cur.jobsCount += 1;
      map.set(key, cur);
    }
    return Array.from(map.values())
      .sort(
        (a, b) =>
          b.acceptedH +
          b.pendingH +
          b.acasaH +
          b.freeH -
          (a.acceptedH + a.pendingH + a.acasaH + a.freeH)
      )
      .slice(0, 8);
  }, [laborOffers]);

  const workBuckets = useMemo<BreakdownBucket[]>(() => {
    const map = new Map<string, BreakdownBucket>();
    const addWork = (
      label: string,
      h: number,
      acc: boolean,
      isAcasa: boolean,
      isFree: boolean
    ) => {
      if (h <= 0) return;
      const key = label.toLowerCase();
      const cur = map.get(key) || {
        key,
        label,
        acceptedH: 0,
        pendingH: 0,
        acasaH: 0,
        freeH: 0,
        jobsCount: 0,
      };
      if (isAcasa) cur.acasaH += h;
      else if (isFree) cur.freeH += h;
      else if (acc) cur.acceptedH += h;
      else cur.pendingH += h;
      cur.jobsCount += 1;
      map.set(key, cur);
    };

    for (const o of laborOffers) {
      const acc = Boolean(o.acc);
      const isAcasa = Boolean(o.unpaidPersonal || o.d.unpaidPersonal);
      const isFree = !isAcasa && Boolean(o.freeNoCost || o.d.freeNoCost);
      (o.d.rows || []).forEach((r) => {
        const clean = r.n.replace(/\s*\([^)]*\)$/, '').trim() || 'Lucrare manoperă';
        addWork(clean, toNum(r.h), acc, isAcasa, isFree);
      });
      const comb = toNum(o.d.t?.comb);
      if (comb > 0) addWork('Timp comun (roți / acces)', comb, acc, isAcasa, isFree);
      const xh = toNum(o.d.t?.xh);
      if (xh > 0) addWork('Timp suplimentar', xh, acc, isAcasa, isFree);
      const eh = toNum(o.d.eh);
      if (eh > 0) addWork('Manoperă electrică / diagnoză', eh, acc, isAcasa, isFree);
    }

    return Array.from(map.values())
      .sort(
        (a, b) =>
          b.acceptedH +
          b.pendingH +
          b.acasaH +
          b.freeH -
          (a.acceptedH + a.pendingH + a.acasaH + a.freeH)
      )
      .slice(0, 8);
  }, [laborOffers]);

  const maxTimelineH = useMemo(() => {
    const rawMax = Math.max(
      1,
      ...buckets.map((b) => b.acceptedH + b.pendingH + b.acasaH + b.freeH)
    );
    return Math.ceil(rawMax);
  }, [buckets]);

  const selectedBucket = useMemo(() => {
    if (buckets.length === 0) return null;
    return buckets.find((b) => b.key === selectedKey) || buckets[buckets.length - 1];
  }, [buckets, selectedKey]);

  const activeList = mode === 'cars' ? carBuckets : workBuckets;
  const maxListH = Math.max(
    0.5,
    ...activeList.map((b) => b.acceptedH + b.pendingH + b.acasaH + b.freeH)
  );

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-[var(--dmy-inset)] border border-white/10 space-y-4">
      {/* Header & Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Clock className="w-4 h-4 text-[#F59E0B]" />
            <h3 className="text-sm font-semibold text-white">
              Diagramă ore în garaj
            </h3>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--dmy-card)] border border-white/10 text-zinc-200">
              Total: {formatHoursMinutes(totals.totalH)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
              <span>
                Acceptate:{' '}
                <strong className="font-mono text-emerald-400">
                  {formatHoursMinutes(totals.acceptedH)}
                </strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B] inline-block" />
              <span>
                În așteptare:{' '}
                <strong className="font-mono text-[#F59E0B]">
                  {formatHoursMinutes(totals.pendingH)}
                </strong>
              </span>
            </span>
            {totals.acasaH > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-purple-500 inline-block" />
                <span>
                  Manoperă acasă:{' '}
                  <strong className="font-mono text-purple-300">
                    {formatHoursMinutes(totals.acasaH)}
                  </strong>
                </span>
              </span>
            )}
            {totals.freeH > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-500 inline-block" />
                <span>
                  Fără costuri:{' '}
                  <strong className="font-mono text-sky-300">
                    {formatHoursMinutes(totals.freeH)}
                  </strong>
                </span>
              </span>
            )}
            {totals.electricH > 0 && (
              <span className="text-zinc-400">
                (incl.{' '}
                <span className="font-mono text-zinc-200">
                  {formatHoursMinutes(totals.electricH)}
                </span>{' '}
                electric)
              </span>
            )}
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-lg bg-[var(--dmy-card)] border border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => setMode('timeline')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md cursor-pointer whitespace-nowrap ${
              mode === 'timeline'
                ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{isMonthly ? 'Pe luni' : 'Pe zile'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('cars')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md cursor-pointer whitespace-nowrap ${
              mode === 'cars'
                ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <CarFront className="w-3.5 h-3.5" />
            <span>Pe mașini</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('works')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md cursor-pointer whitespace-nowrap ${
              mode === 'works'
                ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Pe lucrări</span>
          </button>
        </div>
      </div>

      {laborOffers.length === 0 ? (
        <div className="py-8 text-center text-xs text-zinc-400 border border-dashed border-white/10 rounded-lg">
          Nu există oferte de manoperă în filtrul selectat pentru afișarea orelor în garaj.
        </div>
      ) : mode === 'timeline' ? (
        <div className="space-y-3">
          {/* Vertical Stacked Bar Chart */}
          <div className="relative pt-4 pb-1 overflow-x-auto">
            <div className="min-w-[320px] relative">
              {/* Background Horizontal Grid + 8h/day capacity line when daily */}
              <div className="relative h-44 flex items-end gap-2 sm:gap-3 px-1 border-b border-white/15">
                {[0.25, 0.5, 0.75, 1].map((ratio) => (
                  <div
                    key={ratio}
                    style={{ bottom: `${ratio * 100}%` }}
                    className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-white/[0.07] flex justify-end"
                  >
                    <span className="text-[9px] font-mono text-zinc-500 -translate-y-2.5 pr-1">
                      {Math.round(maxTimelineH * ratio * 10) / 10}h
                    </span>
                  </div>
                ))}

                {!isMonthly && maxTimelineH >= 8 && (
                  <div
                    style={{ bottom: `${(8 / maxTimelineH) * 100}%` }}
                    className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-amber-400/40"
                    title="Normă 8 ore / zi"
                  >
                    <span className="text-[9px] font-mono text-amber-400/80 bg-[var(--dmy-inset)] px-1 -translate-y-2 inline-block">
                      8h/zi
                    </span>
                  </div>
                )}

                {buckets.map((b) => {
                  const total = b.acceptedH + b.pendingH + b.acasaH + b.freeH;
                  const totalPct = Math.min(100, (total / maxTimelineH) * 100);
                  const accPctOfTotal = total > 0 ? (b.acceptedH / total) * 100 : 0;
                  const pendPctOfTotal = total > 0 ? (b.pendingH / total) * 100 : 0;
                  const acasaPctOfTotal = total > 0 ? (b.acasaH / total) * 100 : 0;
                  const freePctOfTotal = total > 0 ? (b.freeH / total) * 100 : 0;
                  const isSelected = selectedBucket?.key === b.key;

                  return (
                    <button
                      key={b.key}
                      type="button"
                      onClick={() => setSelectedKey(b.key)}
                      title={`${b.fullLabel}: ${formatHoursMinutes(total)} (${b.jobsCount} lucrări)`}
                      className={`group flex-1 min-w-[34px] max-w-[68px] h-full flex flex-col justify-end items-center cursor-pointer focus:outline-none ${
                        isSelected ? 'opacity-100' : 'opacity-90 hover:opacity-100'
                      }`}
                    >
                      <span className="font-mono text-[10px] text-zinc-300 mb-1 whitespace-nowrap">
                        {total >= 1
                          ? `${Math.round(total * 10) / 10}h`
                          : `${Math.round(total * 60)}m`}
                      </span>

                      <div
                        style={{ height: `${Math.max(6, totalPct)}%` }}
                        className={`w-full max-w-[34px] rounded-t-md overflow-hidden flex flex-col justify-end transition-all ${
                          isSelected
                            ? 'ring-2 ring-white/80 shadow-lg'
                            : 'ring-1 ring-white/10 group-hover:ring-[#F59E0B]/70'
                        }`}
                      >
                        {b.freeH > 0 && (
                          <div
                            style={{ height: `${freePctOfTotal}%` }}
                            className="w-full bg-sky-500"
                            title={`Fără costuri: ${formatHoursMinutes(b.freeH)}`}
                          />
                        )}
                        {b.acasaH > 0 && (
                          <div
                            style={{ height: `${acasaPctOfTotal}%` }}
                            className="w-full bg-purple-500"
                            title={`Manoperă acasă: ${formatHoursMinutes(b.acasaH)}`}
                          />
                        )}
                        {b.pendingH > 0 && (
                          <div
                            style={{ height: `${pendPctOfTotal}%` }}
                            className="w-full bg-[#F59E0B]"
                          />
                        )}
                        {b.acceptedH > 0 && (
                          <div
                            style={{ height: `${accPctOfTotal}%` }}
                            className="w-full bg-emerald-500"
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* X-Axis Labels */}
              <div className="flex items-center gap-2 sm:gap-3 px-1 pt-1.5">
                {buckets.map((b) => {
                  const isSelected = selectedBucket?.key === b.key;
                  return (
                    <button
                      key={b.key}
                      type="button"
                      onClick={() => setSelectedKey(b.key)}
                      className={`flex-1 min-w-[34px] max-w-[68px] text-center font-mono text-[10px] truncate cursor-pointer ${
                        isSelected ? 'text-[#F59E0B] font-bold' : 'text-zinc-400'
                      }`}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Day/Month Details */}
          {selectedBucket && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--dmy-card)] border border-white/10 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-white">
                  {selectedBucket.fullLabel}
                </span>
                <span className="text-zinc-400">·</span>
                <span className="text-zinc-300">
                  {selectedBucket.jobsCount}{' '}
                  {selectedBucket.jobsCount === 1 ? 'deviz' : 'devize'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                <span className="text-emerald-400">
                  Acceptate: {formatHoursMinutes(selectedBucket.acceptedH)}
                </span>
                {selectedBucket.pendingH > 0 && (
                  <span className="text-[#F59E0B]">
                    Așteptare: {formatHoursMinutes(selectedBucket.pendingH)}
                  </span>
                )}
                {selectedBucket.acasaH > 0 && (
                  <span className="text-purple-300">
                    Acasă: {formatHoursMinutes(selectedBucket.acasaH)}
                  </span>
                )}
                {selectedBucket.freeH > 0 && (
                  <span className="text-sky-300">
                    Fără costuri: {formatHoursMinutes(selectedBucket.freeH)}
                  </span>
                )}
                {selectedBucket.revenue > 0 && (
                  <span className="text-white font-semibold">
                    {selectedBucket.revenue.toLocaleString('ro-RO')} lei
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Horizontal Breakdown (Cars or Works) */
        <div className="space-y-2.5">
          {activeList.map((row) => {
            const total = row.acceptedH + row.pendingH + row.acasaH + row.freeH;
            const accW = (row.acceptedH / maxListH) * 100;
            const pendW = (row.pendingH / maxListH) * 100;
            const acasaW = (row.acasaH / maxListH) * 100;
            const freeW = (row.freeH / maxListH) * 100;

            return (
              <div key={row.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 truncate">
                    <span className="font-medium text-white">{row.label}</span>
                    {row.sublabel && (
                      <span className="text-zinc-400 ml-1.5">· {row.sublabel}</span>
                    )}
                  </div>
                  <div className="font-mono text-[11px] shrink-0 text-zinc-200">
                    <span className="font-semibold text-white">
                      {formatHoursMinutes(total)}
                    </span>
                    <span className="text-zinc-500 ml-1.5">({row.jobsCount}×)</span>
                  </div>
                </div>
                <div className="h-3 w-full rounded bg-[var(--dmy-card)] border border-white/10 overflow-hidden flex">
                  {row.acceptedH > 0 && (
                    <div
                      style={{ width: `${accW}%` }}
                      className="h-full bg-emerald-500"
                      title={`Acceptate: ${formatHoursMinutes(row.acceptedH)}`}
                    />
                  )}
                  {row.pendingH > 0 && (
                    <div
                      style={{ width: `${pendW}%` }}
                      className="h-full bg-[#F59E0B]"
                      title={`În așteptare: ${formatHoursMinutes(row.pendingH)}`}
                    />
                  )}
                  {row.acasaH > 0 && (
                    <div
                      style={{ width: `${acasaW}%` }}
                      className="h-full bg-purple-500"
                      title={`Manoperă acasă: ${formatHoursMinutes(row.acasaH)}`}
                    />
                  )}
                  {row.freeH > 0 && (
                    <div
                      style={{ width: `${freeW}%` }}
                      className="h-full bg-sky-500"
                      title={`Fără costuri: ${formatHoursMinutes(row.freeH)}`}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
