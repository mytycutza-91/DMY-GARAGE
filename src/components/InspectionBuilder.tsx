import { Check, FileText } from 'lucide-react';
import { INSPECTION_CHECKS } from '../data/catalog';
import type { GarageSettings } from '../types/garage';

interface InspectionBuilderProps {
  checks: string[];
  onChangeChecks: (next: string[]) => void;
  checkPrices: Record<string, number>;
  onChangeCheckPrices: (next: Record<string, number>) => void;
  problemsText: string;
  onChangeProblemsText: (text: string) => void;
  basePrice: number;
  onChangeBasePrice: (price: number) => void;
  paid: boolean;
  onChangePaid: (paid: boolean) => void;
  discountEnabled: boolean;
  onChangeDiscountEnabled: (b: boolean) => void;
  discountPercent: number;
  onChangeDiscountPercent: (pct: number) => void;
  settings: GarageSettings;
  onOpenDocument: () => void;
}

export function InspectionBuilder({
  checks,
  onChangeChecks,
  checkPrices,
  onChangeCheckPrices,
  problemsText,
  onChangeProblemsText,
  basePrice,
  onChangeBasePrice,
  paid,
  onChangePaid,
  discountEnabled,
  onChangeDiscountEnabled,
  discountPercent,
  onChangeDiscountPercent,
  onOpenDocument,
}: InspectionBuilderProps) {
  const toggleCheck = (name: string) => {
    if (checks.includes(name)) {
      onChangeChecks(checks.filter((c) => c !== name));
    } else {
      onChangeChecks([...checks, name]);
    }
  };

  const checksSum = checks.reduce((s, name) => s + (checkPrices[name] || 0), 0);
  const rawTotal = (basePrice || 0) + checksSum;
  const dp = Math.min(100, Math.max(0, discountPercent || 0));
  const discountVal = discountEnabled ? Math.round((rawTotal * dp) / 100) : 0;
  const finalTotal = Math.max(0, rawTotal - discountVal);

  const problemsCount = problemsText
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean).length;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-8 space-y-6">
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-semibold text-white">
            02. Verificări efectuate & tarifare
          </h2>

          <div className="flex flex-wrap gap-2">
            {INSPECTION_CHECKS.map((chk) => {
              const active = checks.includes(chk);
              return (
                <button
                  key={chk}
                  type="button"
                  onClick={() => toggleCheck(chk)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F59E0B] text-[#0A0B0D] border-[#F59E0B] font-semibold'
                      : 'bg-[var(--dmy-inset)] text-zinc-300 border-white/15 hover:border-white/30'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                  <span>{chk}</span>
                </button>
              );
            })}
          </div>

          {checks.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-xs text-zinc-400">
                Preț separat per verificare (opțional, lăsați 0 dacă intră în taxa de bază):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {checks.map((chk) => (
                  <div
                    key={chk}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[var(--dmy-inset)] border border-white/10 text-xs"
                  >
                    <span className="text-zinc-200">{chk}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        min="0"
                        value={checkPrices[chk] || ''}
                        onChange={(e) =>
                          onChangeCheckPrices({
                            ...checkPrices,
                            [chk]: parseFloat(e.target.value) || 0,
                          })
                        }
                        placeholder="0"
                        className="w-20 px-2 py-1 font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white text-right"
                      />
                      <span className="text-zinc-500">lei</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2 pt-2">
            <label htmlFor="co-probs" className="block text-xs font-medium text-zinc-400">
              Probleme constatate (câte una pe rând)
            </label>
            <textarea
              id="co-probs"
              rows={5}
              value={problemsText}
              onChange={(e) => onChangeProblemsText(e.target.value)}
              placeholder="ex. uzură plăcuțe frână față&#10;joc bieletă direcție dreapta&#10;pierdere ulei garnitură capac culbutori"
              className="w-full px-3.5 py-2.5 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-white/10">
            <div>
              <label htmlFor="co-price" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Preț constatare de bază (lei)
              </label>
              <input
                id="co-price"
                type="number"
                min="0"
                value={basePrice}
                onChange={(e) => onChangeBasePrice(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>

            <div>
              <label htmlFor="co-paid" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Stare plată
              </label>
              <select
                id="co-paid"
                value={paid ? '1' : '0'}
                onChange={(e) => onChangePaid(e.target.value === '1')}
                className="w-full px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              >
                <option value="1">Plătită</option>
                <option value="0">Neplătită</option>
              </select>
            </div>

            <div className="flex flex-col justify-end">
              <div className="flex items-center gap-2 py-2">
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={discountEnabled}
                    onChange={(e) => onChangeDiscountEnabled(e.target.checked)}
                    className="accent-[#F59E0B]"
                  />
                  <span>Reducere %</span>
                </label>
                {discountEnabled && (
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={discountPercent}
                    onChange={(e) => onChangeDiscountPercent(parseFloat(e.target.value) || 0)}
                    className="w-20 px-2 py-1 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                  />
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      <aside className="xl:col-span-4">
        <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <div className="text-xs text-zinc-400">Total constatare</div>
              <div className="font-mono text-3xl font-bold text-[#F59E0B] tabular-nums mt-1">
                {finalTotal.toLocaleString('ro-RO')} lei
              </div>
            </div>
            <span
              className={`text-xs font-medium ${
                paid ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {paid ? 'Achitată' : 'Neachitată'}
            </span>
          </div>

          <div className="space-y-2 text-xs text-zinc-300">
            <div className="flex justify-between">
              <span>Verificări bifate</span>
              <span className="font-mono tabular-nums">{checks.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Probleme notate</span>
              <span className="font-mono tabular-nums">{problemsCount}</span>
            </div>
            <div className="flex justify-between">
              <span>Constatare bază</span>
              <span className="font-mono tabular-nums">{basePrice} lei</span>
            </div>
            {checksSum > 0 && (
              <div className="flex justify-between">
                <span>Verificări tarifate separat</span>
                <span className="font-mono tabular-nums">{checksSum} lei</span>
              </div>
            )}
            {discountVal > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Reducere {dp}%</span>
                <span className="font-mono tabular-nums">−{discountVal} lei</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenDocument}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Previzualizează & Salvează Constatare</span>
          </button>

          <p className="text-[11px] text-zinc-500 leading-relaxed">
            Constatările marcate ca Plătite apar automat ca opțiune de scădere când întocmești o ofertă de manoperă pentru același număr de înmatriculare sau VIN.
          </p>
        </div>
      </aside>
    </div>
  );
}
