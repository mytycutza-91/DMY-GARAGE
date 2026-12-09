import { useMemo, useState } from 'react';
import { FileText, Minus, Plus, Tag, Trash2 } from 'lucide-react';
import {
  MOUNT_ZONES_AUTO,
  PARTS_SUGGESTIONS,
  calcPartsQuote,
  formatMoney,
  normalizeText,
} from '../data/catalog';
import { MANUFACTURER_LOGOS, findManufacturerLogoKey } from '../data/brandLogos';
import type { GarageSettings, PartLine, VehicleCategory } from '../types/garage';
import { MountZoneSvg } from './GarageSvgIcons';

interface PartsBuilderProps {
  vehicleKind: VehicleCategory;
  parts: PartLine[];
  onChangeParts: (next: PartLine[]) => void;
  markupPct: number;
  onChangeMarkupPct: (pct: number) => void;
  settings: GarageSettings;
  onChangeSettings: (next: GarageSettings) => void;
  manufacturers: string[];
  onAddManufacturer: (name: string) => void;
  partNamesHistory: string[];
  onAddPartNameHistory: (name: string) => void;
  extraAxles: { camion: number; utilaj: number };
  onChangeExtraAxles: (next: { camion: number; utilaj: number }) => void;
  onOpenDocument: () => void;
}

export function PartsBuilder({
  vehicleKind,
  parts,
  onChangeParts,
  markupPct,
  onChangeMarkupPct,
  settings,
  onChangeSettings,
  manufacturers,
  onAddManufacturer,
  partNamesHistory,
  onAddPartNameHistory,
  extraAxles,
  onChangeExtraAxles,
  onOpenDocument,
}: PartsBuilderProps) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState('1');
  const [unitNet, setUnitNet] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [showLogoGrid, setShowLogoGrid] = useState(false);
  const [selectedZones, setSelectedZones] = useState<string[]>([]);
  const [clearArmed, setClearArmed] = useState(false);

  const zonesList = useMemo(() => {
    if (vehicleKind === 'auto') return MOUNT_ZONES_AUTO;
    const base = ['Axa față', 'Axa motrică'];
    const count = extraAxles[vehicleKind] || 0;
    for (let i = 1; i <= count; i++) {
      base.push(`Axa în plus ${i}`);
    }
    base.push('Remorcă axa 1', 'Remorcă axa 2', 'Remorcă axa 3');
    if (vehicleKind === 'utilaj') {
      base.push('Șenilă stânga', 'Șenilă dreapta');
    }
    return [
      ...base,
      'Cabină', 'Față', 'Spate', 'Stânga', 'Dreapta',
      'Sus', 'Jos', 'Interior', 'Exterior', 'Cutie', 'Motor', 'Caroserie', 'Electric',
    ];
  }, [vehicleKind, extraAxles]);

  const suggestions = useMemo(() => {
    const q = normalizeText(name).trim();
    if (q.length < 2) return [];
    const merged = Array.from(new Set([...partNamesHistory, ...PARTS_SUGGESTIONS]));
    return merged.filter((item) => normalizeText(item).includes(q)).slice(0, 6);
  }, [name, partNamesHistory]);

  const matchedManufacturerKey = useMemo(
    () => findManufacturerLogoKey(manufacturer),
    [manufacturer]
  );

  const toggleZone = (z: string) => {
    setSelectedZones((prev) =>
      prev.includes(z) ? prev.filter((item) => item !== z) : [...prev, z]
    );
  };

  const handleAddPart = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const q = Math.max(0.01, parseFloat(qty) || 1);
    const u = Math.max(0, parseFloat(unitNet) || 0);
    const mf = manufacturer.trim();

    onChangeParts([
      ...parts,
      {
        uid: `pt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        qty: q,
        unitNet: u,
        zones: [...selectedZones],
        manufacturer: mf,
      },
    ]);

    onAddPartNameHistory(trimmed);
    if (mf) onAddManufacturer(mf);

    setName('');
    setQty('1');
    setUnitNet('');
    setManufacturer('');
    setSelectedZones([]);
  };

  const totals = useMemo(
    () => calcPartsQuote(parts, markupPct, settings.vat),
    [parts, markupPct, settings.vat]
  );

  const handleClear = () => {
    if (!clearArmed) {
      setClearArmed(true);
      window.setTimeout(() => setClearArmed(false), 3000);
      return;
    }
    onChangeParts([]);
    setClearArmed(false);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-8 space-y-6">
        {/* Add New Part */}
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-semibold text-white">02. Adaugă piesă în ofertă</h2>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-6">
              <label htmlFor="pt-name" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Denumire piesă
              </label>
              <input
                id="pt-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ex. Plăcuțe frână față"
                className="w-full px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pt-qty" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Cantitate
              </label>
              <input
                id="pt-qty"
                type="number"
                min="0"
                step="any"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="pt-unit" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Preț unitar achiziție fără TVA (lei)
              </label>
              <input
                id="pt-unit"
                type="number"
                min="0"
                step="any"
                value={unitNet}
                onChange={(e) => setUnitNet(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>

          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setName(s)}
                  className="px-2.5 py-1 text-xs bg-[var(--dmy-inset)] border border-white/15 text-zinc-300 rounded hover:border-[#F59E0B] cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Manufacturer with live logo preview & expandable logo grid */}
          <div className="space-y-3">
            <label htmlFor="pt-mfg" className="block text-xs font-medium text-zinc-400">
              Producător (vizibil doar intern, nu apare în oferta clientului)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="pt-mfg"
                type="text"
                list="pt-mfg-list"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="ex. Bosch, TRW, ATE, Lemförder"
                className="w-full sm:w-72 px-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F59E0B]"
              />
              <datalist id="pt-mfg-list">
                {manufacturers.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>

              {matchedManufacturerKey && (
                <span className="inline-flex items-center px-2.5 py-1 rounded bg-white border border-white/20 h-9">
                  <img
                    src={MANUFACTURER_LOGOS[matchedManufacturerKey]}
                    alt={matchedManufacturerKey}
                    className="h-6 w-auto max-w-[96px] object-contain"
                  />
                </span>
              )}

              <button
                type="button"
                onClick={() => setShowLogoGrid((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[var(--dmy-inset)] border border-white/15 rounded-md text-zinc-200 hover:border-[#F59E0B] transition-colors cursor-pointer"
              >
                <Tag className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>{showLogoGrid ? 'Ascunde siglele' : 'Alege producătorul după logo'}</span>
              </button>
            </div>

            {showLogoGrid && (
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2 p-3 rounded-xl bg-[var(--dmy-inset)] border border-white/10">
                {Object.keys(MANUFACTURER_LOGOS).map((key) => {
                  const active = matchedManufacturerKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setManufacturer(key);
                        setShowLogoGrid(false);
                      }}
                      title={key}
                      className={`flex flex-col items-center justify-center gap-1 p-2 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-white border-[#F59E0B] ring-2 ring-[#F59E0B]'
                          : 'bg-white/95 border-white/20 hover:border-[#F59E0B]'
                      }`}
                    >
                      <img
                        src={MANUFACTURER_LOGOS[key]}
                        alt={key}
                        className="h-6 w-auto max-w-[84px] object-contain"
                        loading="lazy"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mounting position SVG Grid */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-400">
                Unde se montează (poți alege mai multe):
              </span>
              {vehicleKind !== 'auto' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeExtraAxles({
                        ...extraAxles,
                        [vehicleKind]: Math.min(8, (extraAxles[vehicleKind] || 0) + 1),
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-zinc-300 hover:text-white cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Axă în plus</span>
                  </button>
                  {(extraAxles[vehicleKind] || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeExtraAxles({
                          ...extraAxles,
                          [vehicleKind]: Math.max(0, (extraAxles[vehicleKind] || 0) - 1),
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                      <span>Scoate axa</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2">
              {zonesList.map((z) => {
                const active = selectedZones.includes(z);
                return (
                  <button
                    key={z}
                    type="button"
                    onClick={() => toggleZone(z)}
                    className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F59E0B] text-[#0A0B0D] border-[#F59E0B] font-semibold'
                        : 'bg-[var(--dmy-inset)] text-zinc-300 border-white/15 hover:border-white/30'
                    }`}
                  >
                    <MountZoneSvg zone={z} vehicleKind={vehicleKind} active={active} />
                    <span className="text-[11px] leading-tight text-center">{z}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddPart}
            disabled={!name.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Adaugă piesa în ofertă</span>
          </button>
        </section>

        {/* Parts List */}
        <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-white">
              03. Piesele din ofertă ({parts.length})
            </h2>
            {parts.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="text-xs text-zinc-400 hover:text-amber-400 transition-colors cursor-pointer"
              >
                {clearArmed ? 'Sigur? Apasă încă o dată' : 'Golește lista'}
              </button>
            )}
          </div>

          {parts.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-white/10 rounded-lg text-sm text-zinc-400">
              Nu ai adăugat piese încă. Completează piesa și prețul unitar fără TVA mai sus.
            </div>
          ) : (
            <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[var(--dmy-inset)]">
              {parts.map((part) => {
                const clientUnitNet = part.unitNet * totals.k;
                const lineGross = part.qty * clientUnitNet * (1 + totals.r / 100);
                const mfLogoKey = findManufacturerLogoKey(part.manufacturer);

                return (
                  <div key={part.uid} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-white">{part.name}</span>
                          {part.manufacturer && (
                            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                              {mfLogoKey && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-white">
                                  <img
                                    src={MANUFACTURER_LOGOS[mfLogoKey]}
                                    alt={mfLogoKey}
                                    className="h-3.5 w-auto object-contain"
                                  />
                                </span>
                              )}
                              <span>({part.manufacturer} · doar intern)</span>
                            </span>
                          )}
                        </div>
                        {part.zones.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                            {part.zones.map((z) => (
                              <span
                                key={z}
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[var(--dmy-inset)] border border-white/10"
                              >
                                <MountZoneSvg zone={z} vehicleKind={vehicleKind} />
                                <span>{z}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-sm font-semibold text-[#F59E0B] tabular-nums">
                          {formatMoney(lineGross)} lei
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeParts(parts.filter((x) => x.uid !== part.uid))
                          }
                          aria-label={`Șterge ${part.name}`}
                          className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <label className="inline-flex items-center gap-1.5 text-zinc-400">
                        <span>Cant.:</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={part.qty}
                          onChange={(e) =>
                            onChangeParts(
                              parts.map((x) =>
                                x.uid === part.uid
                                  ? { ...x, qty: parseFloat(e.target.value) || 0 }
                                  : x
                              )
                            )
                          }
                          className="w-16 px-2 py-1 font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                        />
                      </label>

                      <label className="inline-flex items-center gap-1.5 text-zinc-400">
                        <span>Cost unitar fără TVA:</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={part.unitNet}
                          onChange={(e) =>
                            onChangeParts(
                              parts.map((x) =>
                                x.uid === part.uid
                                  ? { ...x, unitNet: parseFloat(e.target.value) || 0 }
                                  : x
                              )
                            )
                          }
                          className="w-24 px-2 py-1 font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                        />
                        <span>lei</span>
                      </label>

                      <span className="font-mono text-zinc-500">
                        Preț client cu adaos (fără TVA): {formatMoney(clientUnitNet)} lei
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label htmlFor="pt-mk" className="block text-xs font-medium text-zinc-400 mb-1.5">
                Adaos comercial pe total (%)
              </label>
              <input
                id="pt-mk"
                type="number"
                min="0"
                step="any"
                value={markupPct}
                onChange={(e) => onChangeMarkupPct(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>

            <div>
              <label htmlFor="pt-vat" className="block text-xs font-medium text-zinc-400 mb-1.5">
                TVA (%)
              </label>
              <input
                id="pt-vat"
                type="number"
                min="0"
                step="any"
                value={settings.vat}
                onChange={(e) =>
                  onChangeSettings({ ...settings, vat: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>
        </section>
      </div>

      <aside className="xl:col-span-4 xl:sticky xl:top-20">
        <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-6 space-y-5">
          <div className="border-b border-white/10 pb-4">
            <div className="text-xs text-zinc-400">Total ofertă piese (cu TVA)</div>
            <div className="font-mono text-3xl font-bold text-[#F59E0B] tabular-nums mt-1">
              {formatMoney(totals.gross)} lei
            </div>
          </div>

          <div className="space-y-2 text-xs text-zinc-300">
            <div className="flex justify-between">
              <span>Total client fără TVA</span>
              <span className="font-mono tabular-nums">{formatMoney(totals.net)} lei</span>
            </div>
            <div className="flex justify-between">
              <span>TVA ({totals.r}%)</span>
              <span className="font-mono tabular-nums">{formatMoney(totals.vat)} lei</span>
            </div>
            <div className="pt-2 border-t border-white/10 flex justify-between text-zinc-400">
              <span>Cost achiziție intern (fără TVA)</span>
              <span className="font-mono tabular-nums">{formatMoney(totals.cost)} lei</span>
            </div>
            <div className="flex justify-between text-emerald-400 font-medium">
              <span>Adaos / Profit net estimat</span>
              <span className="font-mono tabular-nums">+{formatMoney(totals.profit)} lei</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenDocument}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Previzualizează & Salvează Ofertă Piese</span>
          </button>

          <p className="text-[11px] text-zinc-500 leading-relaxed">
            Producătorii și adaosul comercial rămân ascunse în documentul clientului. Clientul vede exclusiv prețurile finale.
          </p>
        </div>
      </aside>
    </div>
  );
}
