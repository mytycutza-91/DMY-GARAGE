import { useEffect } from 'react';
import { Check, Printer, Save, X } from 'lucide-react';
import { formatDateRo, formatHoursMinutes, formatMoney } from '../data/catalog';
import type { OfferDocument } from '../types/garage';
import { BodyTypeSvg, CarBrandBadge } from './GarageSvgIcons';
import { DmyGarageLogo } from './DmyGarageLogo';

interface DocumentModalProps {
  doc: OfferDocument | null;
  alreadySaved: boolean;
  onClose: () => void;
  onSaveOffer: () => void;
}

export function DocumentModal({
  doc,
  alreadySaved,
  onClose,
  onSaveOffer,
}: DocumentModalProps) {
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

  const handlePrintPdf = () => {
    if (!alreadySaved) onSaveOffer();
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
          <div className="text-sm font-semibold">Previzualizare document A4</div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSaveOffer}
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

        {/* Printable A4 Sheet */}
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
              <div className="text-sm font-bold tracking-wide text-zinc-900">{title}</div>
              <div className="font-mono text-xs text-zinc-600 mt-1">{doc.date}</div>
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
            {+doc.odo > 0 && (
              <div className="flex items-center justify-between py-1 border-b border-zinc-100">
                <span className="text-zinc-500">Kilometraj</span>
                <span className="font-mono text-zinc-800">
                  {Number(doc.odo).toLocaleString('ro-RO')} km
                </span>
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
