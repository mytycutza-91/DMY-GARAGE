import { useEffect, useState } from 'react';
import { Calendar, Check, CheckCircle2, Clock, Edit3, Gift, Home, Lock, Printer, Save, Wrench, X } from 'lucide-react';
import { formatDateRo, formatHoursMinutes, formatMoney } from '../data/catalog';
import type { OfferDocument } from '../types/garage';
import type { AcceptedLockInfo } from '../utils/offerLock';
import { BodyTypeSvg, CarBrandBadge } from './GarageSvgIcons';
import { DmyGarageLogo } from './DmyGarageLogo';

export interface SaveOfferOptions {
  customIsoDate?: string;
  markAccepted?: boolean;
  unpaidPersonal?: boolean;
  freeNoCost?: boolean;
}

interface DocumentModalProps {
  doc: OfferDocument | null;
  alreadySaved: boolean;
  isConfirmed?: boolean;
  isUnpaidPersonal?: boolean;
  onToggleUnpaidPersonal?: () => void;
  isFreeNoCost?: boolean;
  onToggleFreeNoCost?: () => void;
  isSentToLabor?: boolean;
  acceptedLockInfo?: AcceptedLockInfo;
  allowBackdateEntry?: boolean;
  onClose: () => void;
  onSaveOffer: (options?: SaveOfferOptions) => void;
  onToggleConfirmed?: () => void;
  onUpdateMileage?: (nextOdo: string) => void;
  existingLaborCount?: number;
  onSendPartsToLabor?: (mode: 'replace' | 'append') => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DocumentModal({
  doc,
  alreadySaved,
  isConfirmed = false,
  isUnpaidPersonal = false,
  onToggleUnpaidPersonal,
  isFreeNoCost = false,
  onToggleFreeNoCost,
  isSentToLabor = false,
  acceptedLockInfo,
  allowBackdateEntry = false,
  onClose,
  onSaveOffer,
  onToggleConfirmed,
  onUpdateMileage,
  existingLaborCount = 0,
  onSendPartsToLabor,
}: DocumentModalProps) {
  const [customIsoDate, setCustomIsoDate] = useState<string>(getTodayIso);
  const [markAccepted, setMarkAccepted] = useState<boolean>(false);
  const [unpaidPersonal, setUnpaidPersonal] = useState<boolean>(() =>
    Boolean(isUnpaidPersonal || doc?.unpaidPersonal)
  );
  const [freeNoCost, setFreeNoCost] = useState<boolean>(() =>
    !Boolean(isUnpaidPersonal || doc?.unpaidPersonal) &&
    Boolean(isFreeNoCost || doc?.freeNoCost)
  );
  const [editingOdo, setEditingOdo] = useState<boolean>(false);
  const [odoDraft, setOdoDraft] = useState<string>('');

  useEffect(() => {
    if (!doc) return;
    setCustomIsoDate(getTodayIso());
    setMarkAccepted(false);
    const nextPersonal = Boolean(isUnpaidPersonal || doc.unpaidPersonal);
    setUnpaidPersonal(nextPersonal);
    setFreeNoCost(!nextPersonal && Boolean(isFreeNoCost || doc.freeNoCost));
    setEditingOdo(false);
    setOdoDraft(doc.odo || '');
  }, [doc, isUnpaidPersonal, isFreeNoCost]);

  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, onClose]);

  if (!doc) return null;

  const title =
    doc.kind === 'co'
      ? 'CONSTATARE TEHNICĂ'
      : doc.kind === 'pt'
        ? 'OFERTĂ PIESE'
        : 'OFERTĂ MANOPERĂ';

  const specsSummary = [
    doc.vk === 'camion' ? 'Camion' : doc.vk === 'utilaj' ? 'Utilaj' : '',
    doc.fuel,
    doc.bt,
    doc.dr ? `${doc.dr} uși` : '',
    doc.gb ? `cutie ${doc.gb.toLowerCase()}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const displayedDate =
    !alreadySaved && allowBackdateEntry && customIsoDate
      ? formatDateRo(customIsoDate)
      : doc.date;

  const activeAcasa = alreadySaved
    ? Boolean(isUnpaidPersonal || doc.unpaidPersonal)
    : unpaidPersonal;
  const activeFree =
    !activeAcasa &&
    (doc.kind === 'of' || doc.kind === 'co') &&
    (alreadySaved ? Boolean(isFreeNoCost || doc.freeNoCost) : freeNoCost);

  const handleSave = () => {
    onSaveOffer({
      customIsoDate: allowBackdateEntry && customIsoDate ? customIsoDate : undefined,
      markAccepted: doc.kind !== 'co' ? markAccepted : undefined,
      unpaidPersonal,
      freeNoCost: (doc.kind === 'of' || doc.kind === 'co') && !unpaidPersonal ? freeNoCost : undefined,
    });
  };

  const handlePrintPdf = () => {
    if (!alreadySaved) handleSave();
    window.setTimeout(() => window.print(), 100);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto print-only-sheet"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-3xl bg-white text-zinc-900 rounded-xl overflow-hidden shadow-2xl my-auto print-only-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar (hidden during print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[var(--dmy-card)] text-white border-b border-white/10">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-semibold">Previzualizare document A4</span>
            {activeAcasa && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-purple-300">
                <Home className="w-3 h-3 text-purple-300" />
                <span>{doc.kind === 'of' ? 'Manoperă acasă' : 'Mașina mea'}</span>
              </span>
            )}
            {activeFree && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-300">
                <Gift className="w-3 h-3 text-sky-300" />
                <span>Fără costuri</span>
              </span>
            )}
            {alreadySaved && acceptedLockInfo?.isAccepted && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-semibold ${
                  acceptedLockInfo.isLocked
                    ? 'bg-zinc-700/80 text-zinc-200 border border-white/15'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                }`}
              >
                <Lock className="w-3 h-3" />
                <span>
                  {acceptedLockInfo.isLocked
                    ? `${acceptedLockInfo.statusLabel} · blocată (>72h)`
                    : `${acceptedLockInfo.statusLabel} · modificabilă încă ${acceptedLockInfo.remainingLabel}`}
                </span>
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {alreadySaved && onToggleUnpaidPersonal && (
              <button
                type="button"
                onClick={onToggleUnpaidPersonal}
                title={
                  doc.kind === 'of'
                    ? 'Marchează ca manoperă acasă pentru mașinile mele (contorizată separat)'
                    : 'Marchează ca mașina mea (separată în statistici)'
                }
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  activeAcasa
                    ? 'bg-purple-500/25 text-purple-200 border-purple-400/60 shadow-sm'
                    : 'bg-white/5 text-zinc-300 border-white/20 hover:border-purple-400 hover:text-purple-200'
                }`}
              >
                <Home className="w-3.5 h-3.5 text-purple-300" />
                <span>
                  {doc.kind === 'of'
                    ? activeAcasa
                      ? 'Manoperă acasă ✓'
                      : 'Manoperă acasă'
                    : activeAcasa
                      ? 'Mașina mea ✓'
                      : 'Mașina mea'}
                </span>
              </button>
            )}

            {alreadySaved && (doc.kind === 'of' || doc.kind === 'co') && onToggleFreeNoCost && (
              <button
                type="button"
                onClick={onToggleFreeNoCost}
                title="Marchează ca fără costuri / gratis (contorizată separat)"
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  activeFree
                    ? 'bg-sky-500/25 text-sky-200 border-sky-400/60 shadow-sm'
                    : 'bg-white/5 text-zinc-300 border-white/20 hover:border-sky-400 hover:text-sky-200'
                }`}
              >
                <Gift className="w-3.5 h-3.5 text-sky-300" />
                <span>{activeFree ? 'Fără costuri ✓' : 'Fără costuri'}</span>
              </button>
            )}

            {alreadySaved && onToggleConfirmed && (
              <button
                type="button"
                onClick={onToggleConfirmed}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border transition-colors ${
                  acceptedLockInfo?.isLocked
                    ? 'bg-emerald-500/10 text-emerald-300/70 border-emerald-500/25 cursor-not-allowed'
                    : isConfirmed
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 cursor-pointer'
                      : 'bg-white/5 text-zinc-200 border-white/20 hover:border-[#F59E0B] cursor-pointer'
                }`}
              >
                {acceptedLockInfo?.isLocked ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : isConfirmed ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-[#F59E0B]" />
                )}
                <span>
                  {doc.kind === 'co'
                    ? isConfirmed
                      ? 'Achitată'
                      : 'Marchează achitată'
                    : isConfirmed
                      ? 'Acceptată'
                      : 'Marchează acceptată'}
                </span>
              </button>
            )}

            {doc.kind === 'pt' &&
              onSendPartsToLabor &&
              (doc.lines?.length || 0) > 0 &&
              (existingLaborCount > 0 ? (
                <>
                  <button
                    type="button"
                    disabled={isSentToLabor}
                    onClick={() => onSendPartsToLabor('append')}
                    title={
                      isSentToLabor
                        ? 'Această comandă de piese este deja asociată cu manopera'
                        : 'Adaugă piesele la manopera curentă'
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border whitespace-nowrap ${
                      isSentToLabor
                        ? 'border-white/10 bg-white/5 text-zinc-500 cursor-not-allowed opacity-50'
                        : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 cursor-pointer'
                    }`}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>+ Adaugă la manoperă</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSentToLabor}
                    onClick={() => onSendPartsToLabor('replace')}
                    title={
                      isSentToLabor
                        ? 'Această comandă de piese este deja asociată cu manopera'
                        : 'Pornește o manoperă nouă'
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border whitespace-nowrap ${
                      isSentToLabor
                        ? 'border-white/10 bg-white/5 text-zinc-500 cursor-not-allowed opacity-50'
                        : 'border-white/15 bg-white/5 text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer'
                    }`}
                  >
                    <span>Manoperă nouă</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={isSentToLabor}
                  onClick={() => onSendPartsToLabor('replace')}
                  title={
                    isSentToLabor
                      ? 'Această comandă de piese este deja asociată cu manopera'
                      : 'Generează manopera pentru această comandă'
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border whitespace-nowrap ${
                    isSentToLabor
                      ? 'border-white/10 bg-white/5 text-zinc-500 cursor-not-allowed opacity-50'
                      : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 cursor-pointer'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>{isSentToLabor ? 'Asociată cu manopera ✓' : '→ Manoperă'}</span>
                </button>
              ))}

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-white/20 bg-white/5 hover:bg-white/10 cursor-pointer"
            >
              {alreadySaved ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
              <span>{alreadySaved ? 'Salvat ✓' : 'Salvează în istoric'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-[#F59E0B] text-[#0A0B0D] hover:bg-[#FBBF24] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Printează / Salvează PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Închide documentul"
              className="p-2 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional Backdate & Status Bar for Historical Entries / Save Options */}
        {!alreadySaved && (
          <div className="no-print flex flex-wrap items-center justify-between gap-3 px-6 py-2.5 bg-[var(--dmy-inset)] text-zinc-200 border-b border-white/10 text-xs">
            {allowBackdateEntry ? (
              <label className="inline-flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span className="text-zinc-300">Data lucrării / ofertei:</span>
                <input
                  type="date"
                  value={customIsoDate}
                  onChange={(e) => setCustomIsoDate(e.target.value)}
                  className="px-2.5 py-1 text-xs font-mono bg-[var(--dmy-card)] border border-white/20 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                />
              </label>
            ) : (
              <span className="text-zinc-400 font-medium">Opțiuni salvare document:</span>
            )}

            <div className="flex flex-wrap items-center gap-4">
              {allowBackdateEntry && doc.kind !== 'co' && (
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={markAccepted}
                    onChange={(e) => setMarkAccepted(e.target.checked)}
                    className="accent-[#F59E0B] w-3.5 h-3.5"
                  />
                  <span>Marchează direct ca acceptată / efectuată</span>
                </label>
              )}

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-purple-300 font-semibold hover:text-purple-200">
                <input
                  type="checkbox"
                  checked={unpaidPersonal}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setUnpaidPersonal(checked);
                    if (checked) setFreeNoCost(false);
                  }}
                  className="accent-purple-500 w-3.5 h-3.5 rounded cursor-pointer"
                />
                <Home className="w-3.5 h-3.5 text-purple-400" />
                <span>
                  {doc.kind === 'of'
                    ? 'Manoperă acasă (mașina mea)'
                    : 'Mașina mea (separă în statistici)'}
                </span>
              </label>

              {(doc.kind === 'of' || doc.kind === 'co') && (
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-sky-300 font-semibold hover:text-sky-200">
                  <input
                    type="checkbox"
                    checked={freeNoCost}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setFreeNoCost(checked);
                      if (checked) setUnpaidPersonal(false);
                    }}
                    className="accent-sky-500 w-3.5 h-3.5 rounded cursor-pointer"
                  />
                  <Gift className="w-3.5 h-3.5 text-sky-400" />
                  <span>Fără costuri (gratis)</span>
                </label>
              )}
            </div>
          </div>
        )}

        {/* Printable A4 Sheet */}
        <div className="p-6 sm:p-10 space-y-6">
          {/* Own-car / Acasă banner */}
          {activeAcasa && (
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-purple-50 border border-purple-200 rounded-lg text-purple-900 text-xs">
              <div className="flex items-center gap-2.5">
                <Home className="w-4 h-4 text-purple-700 shrink-0" />
                <div>
                  <span className="font-bold">
                    {doc.kind === 'of'
                      ? 'Manoperă acasă · Mașină proprie'
                      : 'Mașină proprie (Acasă)'}
                  </span>
                  <div className="text-[11px] text-purple-700 font-medium">
                    Lucrare / document pentru mașinile proprii · Separă valoarea de încasările de la clienți
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-bold font-mono bg-purple-200/80 text-purple-900 shrink-0">
                ACASĂ (MAȘINA MEA)
              </span>
            </div>
          )}

          {/* Fără costuri banner */}
          {activeFree && (
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-sky-50 border border-sky-200 rounded-lg text-sky-900 text-xs">
              <div className="flex items-center gap-2.5">
                <Gift className="w-4 h-4 text-sky-700 shrink-0" />
                <div>
                  <span className="font-bold">
                    {doc.kind === 'co'
                      ? 'Constatare fără costuri (Gratis)'
                      : 'Lucrare fără costuri (Gratis)'}
                  </span>
                  <div className="text-[11px] text-sky-700 font-medium">
                    Document neîncasat · Contorizat separat de încasările atelierului
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-bold font-mono bg-sky-200/80 text-sky-900 shrink-0">
                FĂRĂ COSTURI
              </span>
            </div>
          )}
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
              <div className="text-sm font-bold tracking-wide text-zinc-900">{title}</div>
              <div className="font-mono text-xs text-zinc-600 mt-1">{displayedDate}</div>
              {doc.exp && doc.kind !== 'co' && (
                <div className="text-[11px] text-zinc-500 mt-0.5">
                  Valabilă până la {formatDateRo(doc.exp)}
                </div>
              )}
            </div>
          </div>

          {/* Vehicle & Client Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-xs border-b border-zinc-200 pb-5">
            <div className="flex items-center justify-between gap-2 py-1 border-b border-zinc-100">
              <span className="text-zinc-500">Autovehicul</span>
              <span className="inline-flex items-center gap-2 font-semibold text-zinc-900">
                {(doc.bm || doc.car) && (
                  <CarBrandBadge brand={(doc.bm || doc.car).split(' ')[0]} size="sm" />
                )}
                <span>{doc.bm || doc.car || '—'}</span>
              </span>
            </div>
            {doc.plate && (
              <div className="flex items-center justify-between py-1 border-b border-zinc-100">
                <span className="text-zinc-500">Nr. înmatriculare</span>
                <span className="font-mono font-bold text-zinc-900">{doc.plate}</span>
              </div>
            )}
            {(doc.eng || doc.yr || doc.dt) && (
              <div className="flex items-center justify-between py-1 border-b border-zinc-100">
                <span className="text-zinc-500">Motor / An / Tracțiune</span>
                <span className="font-medium text-zinc-800">
                  {[doc.eng, doc.yr, doc.dt].filter(Boolean).join(' / ')}
                </span>
              </div>
            )}
            {doc.vin && (
              <div className="flex items-center justify-between py-1 border-b border-zinc-100">
                <span className="text-zinc-500">Serie șasiu (VIN)</span>
                <span className="font-mono text-zinc-800">{doc.vin}</span>
              </div>
            )}
            {doc.cli && (
              <div className="flex items-center justify-between py-1 border-b border-zinc-100">
                <span className="text-zinc-500">Client</span>
                <span className="font-medium text-zinc-800">{doc.cli}</span>
              </div>
            )}
            {(+doc.odo > 0 || (alreadySaved && !!onUpdateMileage && !acceptedLockInfo?.isLocked)) && (
              <div className="flex items-center justify-between gap-2 py-1 border-b border-zinc-100">
                <span className="text-zinc-500">Kilometraj</span>
                {editingOdo ? (
                  <div className="no-print flex items-center gap-1.5">
                    <input
                      type="number"
                      min="0"
                      value={odoDraft}
                      onChange={(e) => setOdoDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && onUpdateMileage) {
                          onUpdateMileage(odoDraft);
                          setEditingOdo(false);
                        } else if (e.key === 'Escape') {
                          e.stopPropagation();
                          setEditingOdo(false);
                          setOdoDraft(doc.odo || '');
                        }
                      }}
                      placeholder="200000"
                      autoFocus
                      className="w-28 px-2 py-0.5 text-xs font-mono bg-zinc-100 border border-zinc-400 rounded text-zinc-900 focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateMileage?.(odoDraft);
                        setEditingOdo(false);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-amber-500 text-zinc-950 rounded hover:bg-amber-400 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      <span>Salvează</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingOdo(false);
                        setOdoDraft(doc.odo || '');
                      }}
                      className="p-0.5 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                      aria-label="Anulează editarea kilometrajului"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <span className="font-mono text-zinc-800">
                      {+doc.odo > 0 ? `${Number(doc.odo).toLocaleString('ro-RO')} km` : 'Nespecificat'}
                    </span>
                    {alreadySaved && onUpdateMileage && !acceptedLockInfo?.isLocked && (
                      <button
                        type="button"
                        onClick={() => {
                          setOdoDraft(doc.odo || '');
                          setEditingOdo(true);
                        }}
                        className="no-print inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300 rounded hover:bg-amber-200 cursor-pointer"
                      >
                        <Edit3 className="w-2.5 h-2.5" />
                        <span>Editează km</span>
                      </button>
                    )}
                  </span>
                )}
              </div>
            )}
            {(specsSummary || doc.bt) && (
              <div className="flex items-center justify-between gap-3 py-1 border-b border-zinc-100 sm:col-span-2">
                <span className="text-zinc-500">Specificații</span>
                <span className="inline-flex items-center gap-2.5 text-zinc-800">
                  {doc.bt && <BodyTypeSvg type={doc.bt} width={44} className="text-zinc-800" />}
                  <span>{specsSummary || doc.bt}</span>
                </span>
              </div>
            )}
          </div>

          {/* Line Items by Document Kind */}
          <div className="divide-y divide-zinc-200 text-sm">
            {doc.kind === 'of' && (
              <>
                {doc.rows.map((r, i) => (
                  <div key={i} className="py-2.5 flex items-baseline justify-between gap-4">
                    <div>
                      <div className="font-medium text-zinc-900">{r.n}</div>
                      <div className="text-xs text-zinc-500 font-mono">
                        {formatHoursMinutes(r.h)}
                        {r.rv ? ` · ${r.rv}` : ''}
                      </div>
                    </div>
                    <div className="font-mono font-semibold text-zinc-900 tabular-nums shrink-0">
                      {r.p.toLocaleString('ro-RO')} lei
                    </div>
                  </div>
                ))}

                {(doc.t.comb || 0) > 0 && (
                  <div className="py-2.5 flex items-baseline justify-between gap-4">
                    <div>
                      <div className="font-medium text-zinc-900">Timp comun</div>
                      <div className="text-xs text-zinc-500 font-mono">
                        {doc.t.parts?.join(', ')} · {formatHoursMinutes(doc.t.comb || 0)}
                      </div>
                    </div>
                    <div className="font-mono font-semibold text-zinc-900 tabular-nums">
                      {Math.round((doc.t.comb || 0) * doc.rate)} lei
                    </div>
                  </div>
                )}

                {(doc.t.xh || 0) > 0 && (
                  <div className="py-2.5 flex items-baseline justify-between gap-4">
                    <div>
                      <div className="font-medium text-zinc-900">Timp suplimentar</div>
                      <div className="text-xs text-zinc-500">
                        {doc.xn || ''} {formatHoursMinutes(doc.t.xh || 0)}
                      </div>
                    </div>
                    <div className="font-mono font-semibold text-zinc-900 tabular-nums">
                      {Math.round((doc.t.xh || 0) * doc.rate)} lei
                    </div>
                  </div>
                )}

                {(doc.t.el || 0) > 0 && (
                  <div className="py-2.5 flex items-baseline justify-between gap-4">
                    <div>
                      <div className="font-medium text-zinc-900">Manoperă electrică</div>
                      <div className="text-xs text-zinc-500 font-mono">
                        {doc.en ? `${doc.en} · ` : ''}
                        {formatHoursMinutes(doc.eh || 0)} × {doc.rE} lei/h
                      </div>
                    </div>
                    <div className="font-mono font-semibold text-zinc-900 tabular-nums">
                      {Math.round(doc.t.el || 0)} lei
                    </div>
                  </div>
                )}

                {doc.cons.map((c, i) => (
                  <div key={i} className="py-2.5 flex items-baseline justify-between gap-4">
                    <div>
                      <div className="font-medium text-zinc-900">{c.n}</div>
                      <div className="text-xs text-zinc-500">Consumabil</div>
                    </div>
                    <div className="font-mono font-semibold text-zinc-900 tabular-nums">
                      {c.p} lei
                    </div>
                  </div>
                ))}

                {(doc.t.tv || 0) > 0 && (
                  <div className="py-2.5 flex items-baseline justify-between gap-4">
                    <div className="font-medium text-zinc-900">Deplasare</div>
                    <div className="font-mono font-semibold text-zinc-900 tabular-nums">
                      {Math.round(doc.t.tv || 0)} lei
                    </div>
                  </div>
                )}

                {(doc.ded || []).map((x, i) => (
                  <div key={i} className="py-2.5 flex items-baseline justify-between gap-4 text-emerald-700">
                    <div>
                      <div className="font-medium">{x.n || 'Constatare'} · achitat</div>
                      <div className="text-xs">din {x.date}</div>
                    </div>
                    <div className="font-mono font-semibold tabular-nums">−{x.price} lei</div>
                  </div>
                ))}

                {(doc.t.dsc || 0) > 0 && (
                  <div className="py-2.5 flex items-baseline justify-between gap-4 text-emerald-700">
                    <div className="font-medium">Reducere {doc.t.dp}%</div>
                    <div className="font-mono font-semibold tabular-nums">−{doc.t.dsc} lei</div>
                  </div>
                )}
              </>
            )}

            {doc.kind === 'co' && (
              <>
                {doc.chkp?.map((c, i) => (
                  <div key={i} className="py-2 flex items-baseline justify-between gap-4">
                    <span className="font-medium text-zinc-900">{c.n}</span>
                    <span className="font-mono text-zinc-800">
                      {c.p > 0 ? `${c.p} lei` : 'Inclus'}
                    </span>
                  </div>
                ))}
                {(doc.price || 0) > 0 && (
                  <div className="py-2 flex items-baseline justify-between gap-4">
                    <span className="font-medium text-zinc-900">Constatare de bază</span>
                    <span className="font-mono font-semibold text-zinc-900">{doc.price} lei</span>
                  </div>
                )}
                <div className="py-3 space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                    Probleme constatate
                  </div>
                  {(doc.probs && doc.probs.length > 0 ? doc.probs : ['Nicio problemă notată']).map(
                    (pr, i) => (
                      <div key={i} className="text-sm text-zinc-900">
                        • {pr}
                      </div>
                    )
                  )}
                </div>
              </>
            )}

            {doc.kind === 'pt' && (
              <>
                {doc.lines?.map((l, i) => {
                  const lineGross = l.q * l.u * (1 + (doc.t.r || 0) / 100);
                  return (
                    <div key={i} className="py-2.5 flex items-baseline justify-between gap-4">
                      <div>
                        <div className="font-medium text-zinc-900">{l.n}</div>
                        <div className="text-xs text-zinc-500 font-mono">
                          {l.z.length > 0 ? `${l.z.join(' · ')} · ` : ''}
                          {l.q} × {formatMoney(l.u)} lei fără TVA
                        </div>
                      </div>
                      <div className="font-mono font-semibold text-zinc-900 tabular-nums shrink-0">
                        {formatMoney(lineGross)} lei
                      </div>
                    </div>
                  );
                })}
                <div className="py-2 flex justify-between text-xs text-zinc-600">
                  <span>Total fără TVA</span>
                  <span className="font-mono">{formatMoney(doc.t.net || 0)} lei</span>
                </div>
                <div className="py-2 flex justify-between text-xs text-zinc-600">
                  <span>TVA {doc.t.r}%</span>
                  <span className="font-mono">{formatMoney(doc.t.vat || 0)} lei</span>
                </div>
              </>
            )}
          </div>

          {/* Grand Total Box */}
          <div className="bg-zinc-950 text-white rounded-lg px-6 py-4 flex items-center justify-between gap-4">
            <span className="text-sm font-semibold tracking-wide">
              {doc.kind === 'pt' ? 'TOTAL CU TVA' : doc.kind === 'co' ? 'TOTAL CONSTATARE' : 'TOTAL MANOPERĂ'}
            </span>
            <span className="font-mono text-2xl font-bold text-[#F59E0B] tabular-nums">
              {doc.kind === 'pt'
                ? `${formatMoney(doc.t.tot)} lei`
                : `${doc.t.tot.toLocaleString('ro-RO')} lei`}
            </span>
          </div>

          <p className="text-xs text-zinc-500">
            {doc.kind === 'pt'
              ? 'Prețurile unitare sunt fără TVA. Manopera de montaj nu este inclusă.'
              : doc.kind === 'co'
                ? `Constatare din ${doc.date} (${doc.paid ? 'achitată' : 'neachitată'}). Valoarea poate fi scăzută din oferta de manoperă.`
                : 'Piesele nu sunt incluse în devizul de manoperă. Totalul este rotunjit la 10 lei.'}
          </p>
        </div>
      </div>
    </div>
  );
}
