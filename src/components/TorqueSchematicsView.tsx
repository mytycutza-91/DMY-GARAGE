import { Suspense, lazy, useDeferredValue, useMemo, useState } from 'react';
import {
  Calculator,
  Camera,
  CarFront,
  Cog,
  Droplets,
  FileText,
  Gauge,
  Plus,
  Search,
  Trash2,
  Upload,
  Wrench,
  Zap,
} from 'lucide-react';
import { TORQUE_SPECS, type TorqueCategory } from '../data/torqueSpecs';
import { normalizeText } from '../data/catalog';
import type {
  CustomPhotoDiagram,
  CustomTorqueEntry,
  SchematicPdfEntry,
} from '../types/garage';
import {
  loadCustomDiagrams,
  loadCustomTorques,
  loadSchematicPdfs,
  saveCustomDiagrams,
  saveCustomTorques,
  saveSchematicPdfs,
} from '../utils/storage';

const TransmissionTimingPanel = lazy(() =>
  import('./TransmissionTimingPanel').then((m) => ({ default: m.TransmissionTimingPanel }))
);
const ElectricalPdfLibraryPanel = lazy(() =>
  import('./ElectricalPdfLibraryPanel').then((m) => ({ default: m.ElectricalPdfLibraryPanel }))
);
const NissanRenaultPanel = lazy(() =>
  import('./NissanRenaultPanel').then((m) => ({ default: m.NissanRenaultPanel }))
);
const PhotoDiagramEditorPanel = lazy(() =>
  import('./PhotoDiagramEditorPanel').then((m) => ({ default: m.PhotoDiagramEditorPanel }))
);
const FluidsSpecsPanel = lazy(() =>
  import('./FluidsSpecsPanel').then((m) => ({ default: m.FluidsSpecsPanel }))
);
const ServiceProceduresPanel = lazy(() =>
  import('./ServiceProceduresPanel').then((m) => ({ default: m.ServiceProceduresPanel }))
);

const TAB_PREFETCHERS: Partial<Record<SchematicTab, () => void>> = {
  nissan_renault: () => { void import('./NissanRenaultPanel'); },
  foto_diagrama: () => { void import('./PhotoDiagramEditorPanel'); },
  distributie: () => { void import('./TransmissionTimingPanel'); },
  demontare: () => { void import('./ServiceProceduresPanel'); },
  fluide: () => { void import('./FluidsSpecsPanel'); },
  electrice: () => { void import('./ElectricalPdfLibraryPanel'); },
  pdf: () => { void import('./ElectricalPdfLibraryPanel'); },
};

type SchematicTab =
  | 'nissan_renault'
  | 'foto_diagrama'
  | 'cupluri'
  | 'distributie'
  | 'demontare'
  | 'fluide'
  | 'electrice'
  | 'pdf';

const CATEGORIES: ('Toate' | TorqueCategory)[] = [
  'Toate',
  'Roți & Butuci',
  'Frâne & Suspensie',
  'Motor & Revizie',
  'Distribuție & Transmisie',
  'Camioane & Utilitare',
];

type BoltCount = 4 | 5 | 6 | 8;

const STAR_SEQUENCES: Record<BoltCount, number[]> = {
  4: [1, 3, 2, 4], // clockwise visual order -> tightening index
  5: [1, 4, 2, 5, 3], // 1 -> 3 -> 5 -> 2 -> 4 star pattern
  6: [1, 4, 2, 6, 3, 5],
  8: [1, 5, 3, 7, 2, 6, 4, 8],
};

// Coordinates on circle of radius 56 around (80, 80)
function getBoltPositions(count: BoltCount, sequence: number[]) {
  const r = 54;
  const cx = 80;
  const cy = 80;
  return Array.from({ length: count }, (_, idx) => {
    const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / count;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      order: sequence[idx],
    };
  });
}

export function TorqueSchematicsView({
  activeVehicleLabel,
  onNotify,
}: {
  activeVehicleLabel?: string;
  onNotify?: (msg: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<SchematicTab>('nissan_renault');
  const [pdfs, setPdfs] = useState<SchematicPdfEntry[]>(loadSchematicPdfs);
  const [diagrams, setDiagrams] = useState<CustomPhotoDiagram[]>(loadCustomDiagrams);
  const [customTorques, setCustomTorques] = useState<CustomTorqueEntry[]>(loadCustomTorques);
  const [selectedPdfId, setSelectedPdfId] = useState<string | null>(null);
  const [category, setCategory] = useState<'Toate' | TorqueCategory>('Toate');
  const [query, setQuery] = useState('');
  const [boltCount, setBoltCount] = useState<BoltCount>(5);
  const [macView, setMacView] = useState<'3d' | 'svg'>('3d');
  const [brakeView, setBrakeView] = useState<'svg' | '3d'>('3d');

  // Inline custom torque form
  const [showAddTorque, setShowAddTorque] = useState(false);
  const [newComp, setNewComp] = useState('');
  const [newScope, setNewScope] = useState(activeVehicleLabel || '');
  const [newThread, setNewThread] = useState('');
  const [newTorqueNm, setNewTorqueNm] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newCat, setNewCat] = useState<TorqueCategory>('Distribuție & Transmisie');

  // Torque converter + crowfoot adapter calculator
  const [targetNm, setTargetNm] = useState('120');
  const [wrenchLenMm, setWrenchLenMm] = useState('400');
  const [extLenMm, setExtLenMm] = useState('50');

  const handleSaveCustomTorque = (entry: Omit<CustomTorqueEntry, 'id' | 'createdAt'>) => {
    const created: CustomTorqueEntry = {
      ...entry,
      id: `ct_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      createdAt: Date.now(),
    };
    const next = [created, ...customTorques];
    setCustomTorques(next);
    saveCustomTorques(next);
  };

  const handleDeleteCustomTorque = (id: string) => {
    const next = customTorques.filter((t) => t.id !== id);
    setCustomTorques(next);
    saveCustomTorques(next);
    onNotify?.('Cuplul personalizat a fost șters.');
  };

  const handleCreateInlineTorque = () => {
    if (!newComp.trim() || !newTorqueNm.trim()) {
      onNotify?.('Completează denumirea piesei și valoarea cuplului (Nm).');
      return;
    }
    handleSaveCustomTorque({
      category: newCat,
      component: newComp.trim(),
      scope: newScope.trim() || activeVehicleLabel || 'Universal / Propriu',
      thread: newThread.trim() || undefined,
      torqueNm: newTorqueNm.trim(),
      angleOrNote: newNote.trim() || 'Introdus manual în atelier',
    });
    setNewComp('');
    setNewThread('');
    setNewTorqueNm('');
    setNewNote('');
    setShowAddTorque(false);
    onNotify?.('Cuplu salvat în tabelul atelierului.');
  };

  const deferredQuery = useDeferredValue(query);

  const filteredSpecs = useMemo(() => {
    const q = normalizeText(deferredQuery).trim();
    const combined = [
      ...customTorques.map((c) => ({ ...c, isCustom: true as const })),
      ...TORQUE_SPECS.map((s) => ({ ...s, isCustom: false as const })),
    ];
    return combined.filter((item) => {
      if (category !== 'Toate' && item.category !== category) return false;
      if (!q) return true;
      return normalizeText(
        `${item.component} ${item.scope} ${item.angleOrNote} ${item.thread || ''}`
      ).includes(q);
    });
  }, [category, customTorques, deferredQuery]);

  const bolts = useMemo(
    () => getBoltPositions(boltCount, STAR_SEQUENCES[boltCount]),
    [boltCount]
  );

  // Order coordinates by tightening sequence 1..N for connecting star lines
  const starPathPoints = useMemo(() => {
    return [...bolts]
      .sort((a, b) => a.order - b.order)
      .map((b) => `${b.x.toFixed(1)},${b.y.toFixed(1)}`)
      .join(' ');
  }, [bolts]);

  const nmNum = Math.max(0, parseFloat(targetNm) || 0);
  const ftLb = nmNum * 0.737562;
  const kgfM = nmNum * 0.101972;
  const L = Math.max(50, parseFloat(wrenchLenMm) || 400);
  const E = Math.max(0, parseFloat(extLenMm) || 0);
  const adjustedSettingNm = (nmNum * L) / (L + E);

  return (
    <div className="space-y-6">
      {/* Sub-module Segmented Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--dmy-card)] border border-white/10 rounded-xl p-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'nissan_renault', label: 'Nissan & Renault', icon: CarFront },
              {
                id: 'foto_diagrama',
                label: diagrams.length > 0 ? `Poză → Diagramă (${diagrams.length})` : 'Poză → Diagramă',
                icon: Camera,
              },
              { id: 'cupluri', label: 'Cupluri & Șasiu', icon: Gauge },
              { id: 'distributie', label: 'Distribuție & Transmisie', icon: Cog },
              { id: 'demontare', label: 'Demontare & Service', icon: Wrench },
              { id: 'fluide', label: 'Fluide & Capacități', icon: Droplets },
              { id: 'electrice', label: 'Scheme electrice', icon: Zap },
              { id: 'pdf', label: pdfs.length > 0 ? `Încarcă PDF (${pdfs.length})` : 'Încarcă PDF', icon: FileText },
            ] as { id: SchematicTab; label: string; icon: typeof Gauge }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                onMouseEnter={() => TAB_PREFETCHERS[tab.id]?.()}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#F59E0B] text-[#0A0B0D]'
                    : 'bg-[var(--dmy-inset)] text-zinc-300 border border-white/10 hover:border-white/25 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {activeVehicleLabel && (
            <div className="hidden xl:block text-xs text-zinc-400">
              Vehicul: <span className="font-medium text-white">{activeVehicleLabel}</span>
            </div>
          )}
          {activeTab !== 'pdf' && (
            <button
              type="button"
              onClick={() => setActiveTab('pdf')}
              onMouseEnter={() => TAB_PREFETCHERS.pdf?.()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[var(--dmy-inset)] text-[#F59E0B] border border-[#F59E0B]/40 rounded-lg hover:bg-[#F59E0B]/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Bibliotecă PDF</span>
            </button>
          )}
        </div>
      </div>

      <Suspense
        fallback={
          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-6 text-xs text-zinc-400">
            Se încarcă secțiunea...
          </div>
        }
      >
        {activeTab === 'nissan_renault' && (
          <NissanRenaultPanel
            activeVehicleLabel={activeVehicleLabel}
            onUploadedPdf={(entry) => {
              const next = [entry, ...pdfs];
              setPdfs(next);
              saveSchematicPdfs(next);
              setSelectedPdfId(entry.id);
            }}
            onOpenPdfLibrary={() => setActiveTab('pdf')}
            onOpenPhotoDiagram={() => setActiveTab('foto_diagrama')}
            onNotify={onNotify}
          />
        )}

        {activeTab === 'foto_diagrama' && (
          <PhotoDiagramEditorPanel
            activeVehicleLabel={activeVehicleLabel}
            diagrams={diagrams}
            onChangeDiagrams={(next) => {
              setDiagrams(next);
              saveCustomDiagrams(next);
            }}
            onSaveCustomTorque={handleSaveCustomTorque}
            onNotify={onNotify}
          />
        )}

        {activeTab === 'distributie' && (
          <TransmissionTimingPanel activeVehicleLabel={activeVehicleLabel} />
        )}

        {activeTab === 'demontare' && (
          <ServiceProceduresPanel activeVehicleLabel={activeVehicleLabel} />
        )}

        {activeTab === 'fluide' && (
          <FluidsSpecsPanel
            activeVehicleLabel={activeVehicleLabel}
            onNotify={onNotify}
          />
        )}

        {activeTab === 'electrice' && (
          <ElectricalPdfLibraryPanel
            activeVehicleLabel={activeVehicleLabel}
            onNotify={onNotify}
            viewSection="electrical"
          />
        )}

        {activeTab === 'pdf' && (
          <ElectricalPdfLibraryPanel
            activeVehicleLabel={activeVehicleLabel}
            onNotify={onNotify}
            viewSection="pdf"
            externalPdfs={pdfs}
            onChangeExternalPdfs={setPdfs}
            initialSelectedPdfId={selectedPdfId}
          />
        )}
      </Suspense>

      {activeTab === 'cupluri' && (
        <>
          {/* Interactive Technical Schematics Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Wheel Bolt Star Sequence */}
        <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                Schemă ordine strângere prezoane roată
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Strânge în cruce / stea în 2 treceri, cu roata pe sol la cuplul final.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
              {([4, 5, 6, 8] as BoltCount[]).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setBoltCount(cnt)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded cursor-pointer ${
                    boltCount === cnt
                      ? 'bg-[#F59E0B] text-[#0A0B0D] font-bold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cnt} prezoane
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 pt-2">
            <svg viewBox="0 0 160 160" width="170" height="170" className="shrink-0">
              <circle cx="80" cy="80" r="72" fill="#0A0B0D" stroke="#27272A" strokeWidth="2" />
              <circle cx="80" cy="80" r="22" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
              <polyline
                points={starPathPoints}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1.75"
                strokeDasharray="3 3"
                opacity="0.7"
              />
              {bolts.map((b, idx) => (
                <g key={idx}>
                  <circle cx={b.x} cy={b.y} r="12" fill="#F59E0B" />
                  <text
                    x={b.x}
                    y={b.y + 4}
                    textAnchor="middle"
                    fill="#0A0B0D"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {b.order}
                  </text>
                </g>
              ))}
            </svg>

            <div className="space-y-2 text-xs text-zinc-300 leading-relaxed">
              <div className="font-semibold text-white">Procedură recomandată în atelier:</div>
              <p>1. Curăță suprafața de așezare a butucului cu peria de sârmă (fără vaselină pe filetul prezoanelor).</p>
              <p>2. Apropie toate prezoanele manual pentru a evita încălecarea filetului.</p>
              <p>3. Strânge în ordinea numerotată ({[...Array(boltCount)].map((_, i) => i + 1).join(' → ')}) la 50% din cuplu, apoi finalizează cu cheia dinamometrică pe sol.</p>
            </div>
          </div>
        </div>

        {/* 2. Cylinder Head / Valve Cover Spiral + Brake Bleed Sequence */}
        <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-white">
              Schemă strângere chiulasă / capac & ordine aerisire frâne
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Principiu general 10 șuruburi (spirală din centru) și circuit hidraulic frâne.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 10-bolt spiral diagram */}
            <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-2">
              <div className="text-xs font-medium text-[#F59E0B]">
                Chiulasă / Capac (din centru spre margini)
              </div>
              <svg viewBox="0 0 220 90" className="w-full h-auto">
                <rect x="10" y="10" width="200" height="70" rx="6" fill="#121418" stroke="#3F3F46" />
                {[
                  { x: 30, y: 28, n: 8 },
                  { x: 70, y: 28, n: 4 },
                  { x: 110, y: 28, n: 1 },
                  { x: 150, y: 28, n: 5 },
                  { x: 190, y: 28, n: 9 },
                  { x: 30, y: 62, n: 10 },
                  { x: 70, y: 62, n: 6 },
                  { x: 110, y: 62, n: 2 },
                  { x: 150, y: 62, n: 3 },
                  { x: 190, y: 62, n: 7 },
                ].map((b) => (
                  <g key={b.n}>
                    <circle cx={b.x} cy={b.y} r="10" fill={b.n <= 2 ? '#F59E0B' : '#27272A'} stroke="#F59E0B" strokeWidth="1.2" />
                    <text
                      x={b.x}
                      y={b.y + 3.5}
                      textAnchor="middle"
                      fill={b.n <= 2 ? '#0A0B0D' : '#F4F4F5'}
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {b.n}
                    </text>
                  </g>
                ))}
              </svg>
              <p className="text-[11px] text-zinc-400">
                La desfacere se merge invers (10 → 1, din exterior spre centru) pentru a preveni deformarea.
              </p>
            </div>

            {/* Brake Bleeding Order + Exploded Caliper Illustration */}
            <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#F59E0B]">
                  Frâne & Aerisire
                </span>
                <div className="flex items-center gap-1 p-0.5 bg-[var(--dmy-card)] border border-white/10 rounded">
                  <button
                    type="button"
                    onClick={() => setBrakeView('3d')}
                    className={`px-2 py-0.5 text-[10px] font-medium rounded cursor-pointer ${
                      brakeView === '3d' ? 'bg-[#F59E0B] text-[#0A0B0D] font-bold' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Etrier 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrakeView('svg')}
                    className={`px-2 py-0.5 text-[10px] font-medium rounded cursor-pointer ${
                      brakeView === 'svg' ? 'bg-[#F59E0B] text-[#0A0B0D] font-bold' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Ordine
                  </button>
                </div>
              </div>

              {brakeView === '3d' ? (
                <div className="aspect-video w-full rounded overflow-hidden border border-white/10 bg-[var(--dmy-card)]">
                  <img
                    src="/src/assets/images/tech_brake_caliper_rotor_1796814381063.jpg"
                    alt="Vedere explodată disc frână ventilat, plăcuțe, suport etrier, culise și aerisitor"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <svg viewBox="0 0 220 90" className="w-full h-auto">
                  <rect x="45" y="18" width="130" height="54" rx="8" fill="#121418" stroke="#3F3F46" />
                  <text x="110" y="48" textAnchor="middle" fill="#71717A" fontSize="9" fontFamily="sans-serif">
                    FAȚĂ →
                  </text>
                  {[
                    { x: 52, y: 74, label: '1. SD', active: true },
                    { x: 52, y: 16, label: '2. SS', active: false },
                    { x: 168, y: 74, label: '3. FD', active: false },
                    { x: 168, y: 16, label: '4. FS', active: false },
                  ].map((w) => (
                    <g key={w.label}>
                      <rect
                        x={w.x - 22}
                        y={w.y - 9}
                        width="44"
                        height="18"
                        rx="4"
                        fill={w.active ? '#F59E0B' : '#27272A'}
                        stroke="#F59E0B"
                        strokeWidth="1"
                      />
                      <text
                        x={w.x}
                        y={w.y + 3.5}
                        textAnchor="middle"
                        fill={w.active ? '#0A0B0D' : '#F4F4F5'}
                        fontSize="9"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        {w.label}
                      </text>
                    </g>
                  ))}
                </svg>
              )}
              <p className="text-[11px] text-zinc-400">
                Aerisire: Spate dr. → Spate st. → Față dr. → Față st. (Culise 25–35 Nm · Aerisitor 8–12 Nm).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* MacPherson Front Suspension Schematic + Torque Extension Calculator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                Ansamblu punte față (MacPherson) — reperare rapidă piese
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Utilă la constatare pentru a arăta clientului exact piesa cu joc (bieletă, pivot, cap bară, flanșă, rulment).
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
              <button
                type="button"
                onClick={() => setMacView('3d')}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                  macView === '3d' ? 'bg-[#F59E0B] text-[#0A0B0D] font-bold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Ilustrație 3D
              </button>
              <button
                type="button"
                onClick={() => setMacView('svg')}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                  macView === 'svg' ? 'bg-[#F59E0B] text-[#0A0B0D] font-bold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Schemă repere
              </button>
            </div>
          </div>

          {macView === '3d' ? (
            <div className="space-y-3">
              <div className="aspect-video w-full rounded-lg overflow-hidden border border-white/10 bg-[var(--dmy-inset)]">
                <img
                  src="/src/assets/images/tech_macpherson_suspension_1796814378069.jpg"
                  alt="Secțiune tehnică ansamblu punte față MacPherson: arc, amortizor, flanșă, fuzetă, rulment, disc frână, braț inferior cu pivot și bieletă"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-zinc-300">
                <div><span className="font-mono text-[#F59E0B] font-bold mr-1.5">1.</span>Flanșă + rulment sarcină (20–30 Nm)</div>
                <div><span className="font-mono text-[#F59E0B] font-bold mr-1.5">2.</span>Arc + Amortizor telescopic față</div>
                <div><span className="font-mono text-[#F59E0B] font-bold mr-1.5">3.</span>Bieletă bară stabilizatoare (45–60 Nm)</div>
                <div><span className="font-mono text-[#F59E0B] font-bold mr-1.5">4.</span>Articulație axială + Cap bară (50 Nm)</div>
                <div><span className="font-mono text-[#F59E0B] font-bold mr-1.5">5.</span>Fuzetă + Rulment roată (200 Nm + 180°)</div>
                <div><span className="font-mono text-[#F59E0B] font-bold mr-1.5">6.</span>Braț oscilant + Bucșe + Pivot (strâns pe roți!)</div>
              </div>
            </div>
          ) : (
            <svg viewBox="0 0 560 220" className="w-full h-auto bg-[var(--dmy-inset)] rounded-lg border border-white/10">
              <rect x="200" y="20" width="90" height="14" rx="3" fill="#F59E0B" />
              <text x="305" y="31" fill="#F4F4F5" fontSize="11">1. Flanșă + rulment sarcină (20–30 Nm)</text>
              <rect x="236" y="34" width="18" height="100" rx="2" fill="#52525B" />
              <path
                d="M224 44 L266 54 L224 64 L266 74 L224 84 L266 94 L224 104"
                fill="none"
                stroke="#A1A1AA"
                strokeWidth="3"
              />
              <text x="285" y="72" fill="#D4D4D8" fontSize="11">2. Arc + Amortizor față</text>
              <line x1="120" y1="150" x2="225" y2="95" stroke="#38BDF8" strokeWidth="3" />
              <circle cx="225" cy="95" r="4" fill="#38BDF8" />
              <circle cx="120" cy="150" r="4" fill="#38BDF8" />
              <text x="18" y="95" fill="#38BDF8" fontSize="11">3. Bieletă stabilizator (45–60 Nm)</text>
              <rect x="30" y="132" width="80" height="12" rx="3" fill="#3F3F46" />
              <line x1="110" y1="138" x2="210" y2="138" stroke="#F59E0B" strokeWidth="3" />
              <circle cx="135" cy="138" r="5" fill="#F59E0B" />
              <circle cx="206" cy="138" r="5" fill="#F59E0B" />
              <text x="18" y="124" fill="#F59E0B" fontSize="11">4. Articulație axială → Cap bară (50 Nm)</text>
              <rect x="218" y="132" width="54" height="44" rx="6" fill="#27272A" stroke="#A1A1AA" strokeWidth="1.5" />
              <circle cx="245" cy="154" r="12" fill="#0A0B0D" stroke="#F59E0B" strokeWidth="2" />
              <text x="285" y="156" fill="#F4F4F5" fontSize="11">5. Fuzetă + Rulment roată (200 Nm + 180°)</text>
              <line x1="80" y1="184" x2="236" y2="176" stroke="#10B981" strokeWidth="6" strokeLinecap="round" />
              <circle cx="236" cy="176" r="5.5" fill="#F59E0B" />
              <text x="18" y="206" fill="#10B981" fontSize="11">6. Braț oscilant + Bucșe (strâns pe roți!) + Pivot</text>
            </svg>
          )}
        </div>

        {/* Torque Converter & Extension Calculator */}
        <div className="lg:col-span-5 bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#F59E0B]" />
            <h2 className="text-base font-semibold text-white">
              Calculator conversie & prelungitor cheie
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Cuplu țintă (Nm)</label>
              <input
                type="number"
                value={targetNm}
                onChange={(e) => setTargetNm(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Lungime cheie (mm)</label>
              <input
                type="number"
                value={wrenchLenMm}
                onChange={(e) => setWrenchLenMm(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Prelungitor crowfoot (mm)</label>
              <input
                type="number"
                value={extLenMm}
                onChange={(e) => setExtLenMm(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3 rounded-lg bg-[var(--dmy-inset)] border border-white/10">
              <div className="text-[11px] text-zinc-400">Echivalent imperial</div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                {ftLb.toFixed(1)} ft·lb
              </div>
              <div className="font-mono text-xs text-zinc-500 tabular-nums">
                {kgfM.toFixed(2)} kgf·m
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[var(--dmy-inset)] border border-[#F59E0B]/40">
              <div className="text-[11px] text-zinc-400">Reglaj cheie cu prelungitor</div>
              <div className="font-mono text-lg font-bold text-[#F59E0B] tabular-nums mt-0.5">
                {adjustedSettingNm.toFixed(1)} Nm
              </div>
              <div className="text-[11px] text-zinc-500">
                Formula: T × L / (L + E)
              </div>
            </div>
          </div>

          <p className="text-[11px] text-zinc-500 leading-relaxed">
            Dacă prelungești cheia dinamometrică în linie dreaptă cu un adaptor crowfoot de {E} mm, setează cheia la {adjustedSettingNm.toFixed(1)} Nm pentru a obține exact {nmNum} Nm la șurub. (La unghi de 90°, nu este necesară corecție.)
          </p>
        </div>
      </section>

      {/* Searchable Torque Specs Table + Custom Torque Addition */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Tabel orientativ cupluri de strângere ({filteredSpecs.length})
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Valori uzuale de referință; dacă lipsește o piesă sau un motor, adaugă tu cuplul în listă.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowAddTorque((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddTorque ? 'Închide formular' : 'Adaugă cuplu propriu'}</span>
            </button>

            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Caută piesă, marcă, filet..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>

            <div className="flex flex-wrap gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    category === cat
                      ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {showAddTorque && (
          <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-[#F59E0B]/40 space-y-3">
            <div className="text-xs font-semibold text-[#F59E0B]">
              Adaugă un cuplu de strângere nou în baza ta de atelier
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Piesă / Șurub *</label>
                <input
                  type="text"
                  value={newComp}
                  onChange={(e) => setNewComp(e.target.value)}
                  placeholder="ex: Fulie vibrochen R9M"
                  className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Mașină / Motor</label>
                <input
                  type="text"
                  value={newScope}
                  onChange={(e) => setNewScope(e.target.value)}
                  placeholder="ex: Nissan Qashqai 1.6 dCi"
                  className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Cuplu (Nm / °) *</label>
                <input
                  type="text"
                  value={newTorqueNm}
                  onChange={(e) => setNewTorqueNm(e.target.value)}
                  placeholder="ex: 80 Nm + 95°"
                  className="w-full px-3 py-1.5 text-xs font-mono bg-[var(--dmy-card)] border border-white/15 rounded text-[#F59E0B] focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Notă / Filet</label>
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="ex: Șurub nou · M14"
                  className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Categorie</label>
                <div className="flex gap-2">
                  <select
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value as TorqueCategory)}
                    className="w-full px-2 py-1.5 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                  >
                    {CATEGORIES.filter((c): c is TorqueCategory => c !== 'Toate').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleCreateInlineTorque}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
                  >
                    Salvează
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-x-auto border border-white/10 rounded-lg bg-[var(--dmy-inset)]">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-white/10 text-xs text-zinc-400 bg-[var(--dmy-inset)]">
              <tr>
                <th className="py-3 px-4 font-medium">Componentă</th>
                <th className="py-3 px-4 font-medium">Aplicabilitate / Filet</th>
                <th className="py-3 px-4 font-medium text-right whitespace-nowrap">Cuplu</th>
                <th className="py-3 px-4 font-medium">Notă tehnică / Unghi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredSpecs.map((spec) => (
                <tr key={spec.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4 font-medium text-white">
                    <div className="flex items-center gap-2">
                      <span>{spec.component}</span>
                      {spec.isCustom && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#F59E0B] border border-[#F59E0B]/40 rounded px-1.5 py-0.5">
                          Propriu
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-zinc-400 text-xs">
                    {spec.scope}
                    {spec.thread ? (
                      <span className="ml-2 font-mono text-zinc-300">({spec.thread})</span>
                    ) : null}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-[#F59E0B] text-right whitespace-nowrap tabular-nums">
                    {spec.torqueNm}
                  </td>
                  <td className="py-3 px-4 text-zinc-300 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span>{spec.angleOrNote}</span>
                      {spec.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomTorque(spec.id)}
                          aria-label="Șterge cuplu personalizat"
                          className="text-zinc-500 hover:text-red-400 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
        </>
      )}
    </div>
  );
}
