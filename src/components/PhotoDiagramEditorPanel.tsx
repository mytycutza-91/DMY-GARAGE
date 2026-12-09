import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Camera,
  Download,
  Eye,
  EyeOff,
  Plus,
  Printer,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CustomPhotoDiagram,
  CustomTorqueEntry,
  DiagramCalloutPin,
  DiagramRenderMode,
} from '../types/garage';
import {
  deleteDiagramImage,
  getDiagramImage,
  putDiagramImage,
} from '../utils/storage';
import {
  SchematicPrintModal,
  type PrintableSchematicData,
} from './SchematicPrintModal';

const PIN_COLORS: Record<
  DiagramCalloutPin['color'],
  { bg: string; hex: string; border: string; text: string; label: string }
> = {
  amber: {
    bg: 'bg-[#F59E0B]',
    hex: '#F59E0B',
    border: 'border-[#F59E0B]',
    text: 'text-[#0A0B0D]',
    label: 'Galben',
  },
  red: {
    bg: 'bg-red-500',
    hex: '#EF4444',
    border: 'border-red-500',
    text: 'text-white',
    label: 'Roșu',
  },
  blue: {
    bg: 'bg-sky-400',
    hex: '#38BDF8',
    border: 'border-sky-400',
    text: 'text-[#0A0B0D]',
    label: 'Albastru',
  },
  emerald: {
    bg: 'bg-emerald-500',
    hex: '#10B981',
    border: 'border-emerald-500',
    text: 'text-[#0A0B0D]',
    label: 'Verde',
  },
};

const QUICK_TORQUES = [
  '10 Nm',
  '25 Nm',
  '45 Nm',
  '80 Nm + 90°',
  '120 Nm + 95°',
  '150 Nm + 115°',
];

function createEmptyDiagram(vehicleTag?: string): CustomPhotoDiagram {
  return {
    id: `diag_${Date.now()}`,
    title: 'Diagramă piesă / distribuție proprie',
    vehicleTag: vehicleTag || '',
    engineOrSystem: '',
    mode: 'sketch',
    edgeThreshold: 45,
    pins: [],
    updatedAt: Date.now(),
  };
}

function renderDiagramToDataUrl(
  img: HTMLImageElement,
  mode: DiagramRenderMode,
  threshold: number
): string {
  const maxDim = 1100;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.drawImage(img, 0, 0, w, h);
  if (mode === 'original') {
    return canvas.toDataURL('image/png');
  }

  const srcData = ctx.getImageData(0, 0, w, h);
  const src = srcData.data;
  const gray = new Float32Array(w * h);

  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    gray[i] = 0.299 * src[o] + 0.587 * src[o + 1] + 0.114 * src[o + 2];
  }

  const out = ctx.createImageData(w, h);
  const dst = out.data;
  // Sensitivity threshold mapped smoothly: slider 15 (very detailed) .. 95 (strong contours only)
  const edgeCutoff = Math.max(18, Math.min(200, threshold * 1.65));
  const isBlueprint = mode === 'blueprint';

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 4;

      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
        dst[o] = isBlueprint ? 11 : 248;
        dst[o + 1] = isBlueprint ? 37 : 250;
        dst[o + 2] = isBlueprint ? 69 : 252;
        dst[o + 3] = 255;
        continue;
      }

      const tl = gray[(y - 1) * w + (x - 1)];
      const tc = gray[(y - 1) * w + x];
      const tr = gray[(y - 1) * w + (x + 1)];
      const ml = gray[y * w + (x - 1)];
      const mr = gray[y * w + (x + 1)];
      const bl = gray[(y + 1) * w + (x - 1)];
      const bc = gray[(y + 1) * w + x];
      const br = gray[(y + 1) * w + (x + 1)];

      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const mag = Math.abs(gx) + Math.abs(gy);

      const isGrid = x % 48 === 0 || y % 48 === 0;

      if (mag > edgeCutoff) {
        const strength = Math.min(1, (mag - edgeCutoff) / 90);
        if (isBlueprint) {
          dst[o] = Math.round(140 + 115 * strength);
          dst[o + 1] = Math.round(205 + 50 * strength);
          dst[o + 2] = 255;
        } else {
          const ink = Math.round(115 - 102 * strength);
          dst[o] = ink;
          dst[o + 1] = ink + 2;
          dst[o + 2] = ink + 6;
        }
      } else {
        // Light tone hint of mechanical shading + drafting grid
        const shade = gray[idx] / 255;
        if (isBlueprint) {
          dst[o] = isGrid ? 24 : Math.round(10 + shade * 8);
          dst[o + 1] = isGrid ? 58 : Math.round(33 + shade * 12);
          dst[o + 2] = isGrid ? 102 : Math.round(64 + shade * 18);
        } else {
          dst[o] = isGrid ? 226 : Math.round(244 + shade * 10);
          dst[o + 1] = isGrid ? 230 : Math.round(246 + shade * 8);
          dst[o + 2] = isGrid ? 236 : Math.round(249 + shade * 6);
        }
      }
      dst[o + 3] = 255;
    }
  }

  ctx.putImageData(out, 0, 0);
  return canvas.toDataURL('image/png');
}

export function PhotoDiagramEditorPanel({
  activeVehicleLabel,
  diagrams,
  onChangeDiagrams,
  onSaveCustomTorque,
  onNotify,
}: {
  activeVehicleLabel?: string;
  diagrams: CustomPhotoDiagram[];
  onChangeDiagrams: (next: CustomPhotoDiagram[]) => void;
  onSaveCustomTorque?: (entry: Omit<CustomTorqueEntry, 'id' | 'createdAt'>) => void;
  onNotify?: (msg: string) => void;
}) {
  const [current, setCurrent] = useState<CustomPhotoDiagram>(() =>
    diagrams[0] ? diagrams[0] : createEmptyDiagram(activeVehicleLabel)
  );
  const [rawBlobUrl, setRawBlobUrl] = useState<string | null>(null);
  const [processedDataUrl, setProcessedDataUrl] = useState<string | null>(null);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [showLabelsOnDiagram, setShowLabelsOnDiagram] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [draggingPinId, setDraggingPinId] = useState<string | null>(null);
  const [printData, setPrintData] = useState<PrintableSchematicData | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const draggingMovedRef = useRef(false);

  // Load raw image blob whenever diagram switches
  useEffect(() => {
    let cancelled = false;
    let objUrl: string | null = null;
    setProcessedDataUrl(null);
    setSelectedPinId(current.pins[0]?.id ?? null);

    (async () => {
      const blob = await getDiagramImage(current.id);
      if (cancelled) return;
      if (blob) {
        objUrl = URL.createObjectURL(blob);
        setRawBlobUrl(objUrl);
      } else {
        setRawBlobUrl(null);
      }
    })();

    return () => {
      cancelled = true;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [current.id]);

  // Process uploaded photo into sketch / blueprint / original Data URL
  useEffect(() => {
    if (!rawBlobUrl) {
      setProcessedDataUrl(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const outUrl = renderDiagramToDataUrl(img, current.mode, current.edgeThreshold);
      setProcessedDataUrl(outUrl);
    };
    img.src = rawBlobUrl;
    return () => {
      cancelled = true;
    };
  }, [rawBlobUrl, current.mode, current.edgeThreshold]);

  const selectedPin = useMemo(
    () => current.pins.find((p) => p.id === selectedPinId) || null,
    [current.pins, selectedPinId]
  );

  const persistDiagram = (next: CustomPhotoDiagram) => {
    const stamped = { ...next, updatedAt: Date.now() };
    setCurrent(stamped);
    const exists = diagrams.some((d) => d.id === stamped.id);
    const nextList = exists
      ? diagrams.map((d) => (d.id === stamped.id ? stamped : d))
      : [stamped, ...diagrams];
    onChangeDiagrams(nextList);
  };

  const handlePhotoFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      onNotify?.('Selectează o imagine validă (JPG, PNG sau WebP).');
      return;
    }
    const targetId = current.id;
    await putDiagramImage(targetId, file);
    const nextUrl = URL.createObjectURL(file);
    setRawBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
    const updated: CustomPhotoDiagram = {
      ...current,
      title:
        current.title === 'Diagramă piesă / distribuție proprie' && baseName
          ? baseName
          : current.title,
      vehicleTag: current.vehicleTag || activeVehicleLabel || '',
      updatedAt: Date.now(),
    };
    persistDiagram(updated);
    onNotify?.('Poză transformată în diagramă. Dă clic oriunde pe piesă pentru a eticheta!');
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void handlePhotoFile(f);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void handlePhotoFile(f);
  };

  const handleStageClick = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (draggingMovedRef.current) {
      draggingMovedRef.current = false;
      return;
    }
    if (!processedDataUrl || !stageRef.current) return;
    if ((e.target as HTMLElement).closest('[data-pin-marker="true"]')) return;

    const rect = stageRef.current.getBoundingClientRect();
    const xPct = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));
    const nextNum =
      current.pins.length > 0
        ? Math.max(...current.pins.map((p) => p.number)) + 1
        : 1;

    const newPin: DiagramCalloutPin = {
      id: `pin_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      number: nextNum,
      xPct,
      yPct,
      label: '',
      torque: '',
      note: '',
      color: 'amber',
    };

    const nextDiagram = {
      ...current,
      pins: [...current.pins, newPin],
    };
    persistDiagram(nextDiagram);
    setSelectedPinId(newPin.id);
  };

  const handlePinPointerDown = (
    e: ReactPointerEvent<HTMLButtonElement>,
    pinId: string
  ) => {
    e.stopPropagation();
    setSelectedPinId(pinId);
    setDraggingPinId(pinId);
    draggingMovedRef.current = false;
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingPinId || !stageRef.current) return;
    draggingMovedRef.current = true;
    const rect = stageRef.current.getBoundingClientRect();
    const xPct = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));
    setCurrent((prev) => ({
      ...prev,
      pins: prev.pins.map((p) =>
        p.id === draggingPinId ? { ...p, xPct, yPct } : p
      ),
    }));
  };

  const handleStagePointerUp = () => {
    if (draggingPinId) {
      setDraggingPinId(null);
      persistDiagram(current);
    }
  };

  const updateSelectedPin = (patch: Partial<DiagramCalloutPin>) => {
    if (!selectedPin) return;
    const nextDiagram: CustomPhotoDiagram = {
      ...current,
      pins: current.pins.map((p) =>
        p.id === selectedPin.id ? { ...p, ...patch } : p
      ),
    };
    persistDiagram(nextDiagram);
  };

  const removePin = (pinId: string) => {
    const remaining = current.pins
      .filter((p) => p.id !== pinId)
      .map((p, idx) => ({ ...p, number: idx + 1 }));
    persistDiagram({ ...current, pins: remaining });
    if (selectedPinId === pinId) {
      setSelectedPinId(remaining[0]?.id ?? null);
    }
  };

  const handleNewDiagram = () => {
    const fresh = createEmptyDiagram(activeVehicleLabel);
    setCurrent(fresh);
    setRawBlobUrl(null);
    setProcessedDataUrl(null);
    setSelectedPinId(null);
  };

  const handleDeleteDiagram = async (id: string) => {
    await deleteDiagramImage(id);
    const nextList = diagrams.filter((d) => d.id !== id);
    onChangeDiagrams(nextList);
    if (current.id === id) {
      if (nextList[0]) {
        setCurrent(nextList[0]);
      } else {
        handleNewDiagram();
      }
    }
    onNotify?.('Diagrama personalizată a fost ștearsă.');
  };

  const handlePushPinTorqueToGlobal = (pin: DiagramCalloutPin) => {
    if (!pin.label.trim() || !pin.torque?.trim()) {
      onNotify?.('Completează denumirea piesei și cuplul (Nm) înainte de salvare.');
      return;
    }
    onSaveCustomTorque?.({
      category: 'Distribuție & Transmisie',
      component: pin.label.trim(),
      scope:
        [current.vehicleTag, current.engineOrSystem]
          .filter(Boolean)
          .join(' · ') || current.title,
      torqueNm: pin.torque.trim(),
      angleOrNote: pin.note?.trim() || 'Adăugat din diagramă proprie',
    });
    onNotify?.(`Cuplul pentru „${pin.label.trim()}” (${pin.torque.trim()}) a fost salvat în tabel.`);
  };

  const handleDownloadAnnotatedPng = () => {
    if (!processedDataUrl) return;
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, 0, 0, w, h);

      const radius = Math.max(14, Math.round(w * 0.017));
      const fontSize = Math.max(12, Math.round(radius * 0.95));

      current.pins.forEach((pin) => {
        const px = (pin.xPct / 100) * w;
        const py = (pin.yPct / 100) * h;
        const col = PIN_COLORS[pin.color];

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = col.hex;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#0A0B0D';
        ctx.stroke();

        ctx.fillStyle = pin.color === 'red' ? '#FFFFFF' : '#0A0B0D';
        ctx.font = `bold ${fontSize}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(pin.number), px, py + 1);

        if (showLabelsOnDiagram && (pin.label || pin.torque)) {
          const text = pin.torque
            ? `${pin.label || 'Piesă'} (${pin.torque})`
            : pin.label;
          ctx.font = `600 ${Math.max(11, Math.round(fontSize * 0.85))}px sans-serif`;
          const metrics = ctx.measureText(text);
          const padX = 8;
          const boxW = metrics.width + padX * 2;
          const boxH = Math.max(22, Math.round(fontSize * 1.6));
          const bx = Math.min(w - boxW - 6, px + radius + 6);
          const by = Math.max(6, Math.min(h - boxH - 6, py - boxH / 2));

          ctx.fillStyle = 'rgba(10, 11, 13, 0.88)';
          ctx.fillRect(bx, by, boxW, boxH);
          ctx.strokeStyle = col.hex;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx, by, boxW, boxH);

          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, bx + padX, by + boxH / 2 + 1);
        }
      });

      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      const slug = (current.title || 'diagrama').toLowerCase().replace(/[^a-z0-9]+/gi, '-');
      a.download = `${slug}.png`;
      a.click();
    };
    img.src = processedDataUrl;
  };

  const handlePrintDiagram = () => {
    if (!processedDataUrl) return;
    setPrintData({
      title: current.title || 'Diagramă tehnică din poză',
      subtitle:
        [current.vehicleTag, current.engineOrSystem].filter(Boolean).join(' · ') ||
        'Fișă atelier cu repere și cupluri proprii',
      vehicleLabel: current.vehicleTag || activeVehicleLabel || undefined,
      renderGraphic: () => (
        <div className="relative w-full overflow-hidden rounded border border-zinc-200 bg-white">
          <img
            src={processedDataUrl}
            alt={current.title}
            className="w-full h-auto block"
          />
          {current.pins.map((pin) => {
            const c = PIN_COLORS[pin.color];
            return (
              <div
                key={pin.id}
                style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1"
              >
                <span
                  className={`w-6 h-6 rounded-full ${c.bg} ${c.text} border border-black font-mono text-[11px] font-bold flex items-center justify-center shadow`}
                >
                  {pin.number}
                </span>
                {pin.label && (
                  <span className="px-1.5 py-0.5 rounded bg-white/95 border border-zinc-800 text-[10px] font-semibold text-zinc-950 whitespace-nowrap shadow">
                    {pin.label}
                    {pin.torque ? ` · ${pin.torque}` : ''}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      ),
      torqueSummary: current.pins
        .filter((p) => p.label || p.torque)
        .map((p) => ({
          label: `${p.number}. ${p.label || 'Componentă'}`,
          value: p.torque || '—',
        })),
      bulletNotes:
        current.pins.length > 0
          ? current.pins.map(
              (p) =>
                `${p.label || `Reper #${p.number}`}${
                  p.torque ? ` — Cuplu: ${p.torque}` : ''
                }${p.note ? ` (${p.note})` : ''}`
            )
          : ['Diagramă salvată fără repere numerotate.'],
    });
  };

  return (
    <div className="space-y-6">
      {/* Saved Custom Diagrams Strip */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              Transformă poză în diagramă tehnică (piese + cupluri proprii)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Încarcă orice poză cu distribuția, motorul sau puntea, transform-o în schiță tehnică, dă clic pe fiecare piesă ca să scrii denumirea și cuplul, apoi printează A4 sau descarcă PNG.
            </p>
          </div>

          <button
            type="button"
            onClick={handleNewDiagram}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[var(--dmy-inset)] text-white border border-white/15 rounded-md hover:border-[#F59E0B] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Diagramă nouă</span>
          </button>
        </div>

        {diagrams.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {diagrams.map((d) => {
              const isCur = d.id === current.id;
              return (
                <div
                  key={d.id}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs ${
                    isCur
                      ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-white'
                      : 'bg-[var(--dmy-inset)] border-white/10 text-zinc-300 hover:border-white/25'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setCurrent(d)}
                    className="font-medium cursor-pointer text-left"
                  >
                    {d.title || 'Fără titlu'}
                    <span className="ml-1.5 font-mono text-[11px] text-zinc-400">
                      ({d.pins.length} piese)
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteDiagram(d.id)}
                    aria-label="Șterge diagrama"
                    className="text-zinc-500 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Main Editor Workspace */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Photo / Diagram Canvas + Mode Controls */}
        <div className="xl:col-span-8 bg-[var(--dmy-card)] border border-white/10 rounded-xl p-4 sm:p-5 space-y-4">
          {/* Diagram Metadata Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Titlu diagramă</label>
              <input
                type="text"
                value={current.title}
                onChange={(e) => persistDiagram({ ...current, title: e.target.value })}
                placeholder="ex: Distribuție Qashqai 1.6 dCi R9M"
                className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Mașină / Marcă</label>
              <input
                type="text"
                value={current.vehicleTag}
                onChange={(e) => persistDiagram({ ...current, vehicleTag: e.target.value })}
                placeholder="ex: Nissan Qashqai J11 2016"
                className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Cod motor / Sistem</label>
              <input
                type="text"
                value={current.engineOrSystem}
                onChange={(e) => persistDiagram({ ...current, engineOrSystem: e.target.value })}
                placeholder="ex: R9M · VKML 86003"
                className="w-full px-3 py-1.5 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>

          {/* Style Conversion Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'sketch', label: 'Schiță diagramă (Contur)' },
                  { id: 'blueprint', label: 'Blueprint atelier' },
                  { id: 'original', label: 'Foto original' },
                ] as { id: DiagramRenderMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => persistDiagram({ ...current, mode: m.id })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    current.mode === m.id
                      ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {current.mode !== 'original' && (
              <div className="flex items-center gap-2 text-xs text-zinc-300">
                <span className="text-zinc-400">Detaliu linii:</span>
                <input
                  type="range"
                  min={15}
                  max={95}
                  value={current.edgeThreshold}
                  onChange={(e) =>
                    persistDiagram({
                      ...current,
                      edgeThreshold: Number(e.target.value),
                    })
                  }
                  className="w-24 accent-[#F59E0B] cursor-pointer"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLabelsOnDiagram((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-zinc-300 bg-[var(--dmy-card)] border border-white/15 rounded-md hover:border-white/30 cursor-pointer"
              >
                {showLabelsOnDiagram ? (
                  <Eye className="w-3.5 h-3.5 text-[#F59E0B]" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-zinc-500" />
                )}
                <span>{showLabelsOnDiagram ? 'Etichete vizibile' : 'Doar numere'}</span>
              </button>

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[var(--dmy-card)] text-white border border-white/20 rounded-md hover:border-[#F59E0B] cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>{processedDataUrl ? 'Schimbă poza' : 'Încarcă poză'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileInput}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Interactive Diagram Surface */}
          {!processedDataUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors ${
                dragOver
                  ? 'border-[#F59E0B] bg-[#F59E0B]/10'
                  : 'border-white/15 bg-[var(--dmy-inset)]'
              }`}
            >
              <Camera className="w-10 h-10 text-[#F59E0B] mx-auto mb-3" />
              <div className="text-sm font-semibold text-white">
                Încarcă o poză cu kitul, motorul sau piesa pentru a o transforma în diagramă
              </div>
              <p className="text-xs text-zinc-400 mt-1.5 max-w-md mx-auto">
                După încărcare, aplicația convertește automat poza în schiță tehnică / blueprint și poți da clic oriunde pe piese pentru a scrie denumirea și cuplul de strângere.
              </p>
              <label className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-lg hover:bg-[#FBBF24] cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Alege poză din calculator / telefon</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileInput}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                <span>
                  Clic oriunde pe diagramă pentru a pune un număr nou · Trage numerele ca să le muți.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadAnnotatedPng}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--dmy-inset)] text-zinc-200 border border-white/15 rounded-md hover:border-white/30 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#F59E0B]" />
                    <span>Descarcă PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintDiagram}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Printează fișă A4 (PDF)</span>
                  </button>
                </div>
              </div>

              <div
                ref={stageRef}
                onPointerDown={handleStageClick}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                onPointerLeave={handleStagePointerUp}
                className="relative w-full rounded-lg overflow-hidden border border-white/15 bg-[var(--dmy-inset)] select-none cursor-crosshair"
              >
                <img
                  src={processedDataUrl}
                  alt={current.title}
                  draggable={false}
                  className="w-full h-auto block pointer-events-none"
                />

                {current.pins.map((pin) => {
                  const col = PIN_COLORS[pin.color];
                  const isSel = pin.id === selectedPinId;
                  return (
                    <div
                      key={pin.id}
                      data-pin-marker="true"
                      style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 z-10"
                    >
                      <button
                        type="button"
                        onPointerDown={(e) => handlePinPointerDown(e, pin.id)}
                        className={`w-7 h-7 rounded-full ${col.bg} ${col.text} font-mono text-xs font-bold flex items-center justify-center shadow-lg cursor-grab active:cursor-grabbing border-2 ${
                          isSel ? 'border-white ring-2 ring-[#F59E0B]/70' : 'border-[#0A0B0D]'
                        }`}
                        title="Trage pentru a muta poziția"
                      >
                        {pin.number}
                      </button>

                      {showLabelsOnDiagram && (pin.label || pin.torque) && (
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setSelectedPinId(pin.id);
                          }}
                          className={`px-2 py-0.5 rounded bg-[var(--dmy-inset)]/90 border ${col.border} text-left shadow-lg whitespace-nowrap cursor-pointer`}
                        >
                          <div className="text-[11px] font-semibold text-white leading-tight">
                            {pin.label || `Piesă #${pin.number}`}
                          </div>
                          {pin.torque && (
                            <div className="text-[10px] font-mono font-bold text-[#F59E0B] leading-tight">
                              {pin.torque}
                            </div>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Selected Pin Editor + Parts & Torques Legend */}
        <div className="xl:col-span-4 space-y-4">
          {/* Active Pin Form */}
          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-white">
                {selectedPin
                  ? `Editează reperul #${selectedPin.number}`
                  : 'Selectează sau adaugă un reper pe poză'}
              </div>
              {selectedPin && (
                <button
                  type="button"
                  onClick={() => removePin(selectedPin.id)}
                  className="text-xs text-red-400 hover:text-red-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Șterge</span>
                </button>
              )}
            </div>

            {!selectedPin ? (
              <p className="text-xs text-zinc-400 leading-relaxed">
                {processedDataUrl
                  ? 'Dă clic direct pe orice componentă de pe diagramă pentru a pune un marker numerotat și a scrie numele piesei și cuplul.'
                  : 'Încarcă mai întâi o poză în panoul din stânga.'}
              </p>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Ce piesă este? *
                  </label>
                  <input
                    type="text"
                    value={selectedPin.label}
                    onChange={(e) => updateSelectedPin({ label: e.target.value })}
                    placeholder="ex: Pinion ax came evacuare / Patină mobilă"
                    className="w-full px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Cuplu de strângere (trecut de tine, dacă lipsește)
                  </label>
                  <input
                    type="text"
                    value={selectedPin.torque || ''}
                    onChange={(e) => updateSelectedPin({ torque: e.target.value })}
                    placeholder="ex: 25 Nm sau 80 Nm + 90°"
                    className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-[#F59E0B] focus:outline-none focus:border-[#F59E0B]"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {QUICK_TORQUES.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => updateSelectedPin({ torque: q })}
                        className="px-2 py-0.5 text-[10px] font-mono bg-[var(--dmy-inset)] border border-white/10 rounded text-zinc-300 hover:border-[#F59E0B] cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Observație / Notă montaj
                  </label>
                  <input
                    type="text"
                    value={selectedPin.note || ''}
                    onChange={(e) => updateSelectedPin({ note: e.target.value })}
                    placeholder="ex: Aliniază 2 zale arămii · Șurub nou"
                    className="w-full px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Culoare marker
                  </label>
                  <div className="flex gap-2">
                    {(Object.keys(PIN_COLORS) as DiagramCalloutPin['color'][]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateSelectedPin({ color: c })}
                        className={`px-2.5 py-1 text-[11px] rounded border cursor-pointer ${
                          selectedPin.color === c
                            ? 'border-white font-semibold text-white bg-white/10'
                            : 'border-white/10 text-zinc-400'
                        }`}
                      >
                        {PIN_COLORS[c].label}
                      </button>
                    ))}
                  </div>
                </div>

                {onSaveCustomTorque && (
                  <button
                    type="button"
                    onClick={() => handlePushPinTorqueToGlobal(selectedPin)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[var(--dmy-inset)] text-[#F59E0B] border border-[#F59E0B]/40 rounded-md hover:bg-[#F59E0B]/10 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Salvează acest cuplu și în tabelul de cupluri</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* All Numbered Parts List */}
          <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-4 sm:p-5 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
              Legendă piese & cupluri ({current.pins.length})
            </div>

            {current.pins.length === 0 ? (
              <div className="text-xs text-zinc-500">
                Niciun reper adăugat încă pe diagramă.
              </div>
            ) : (
              <div className="divide-y divide-white/10 max-h-[340px] overflow-y-auto">
                {current.pins.map((pin) => {
                  const col = PIN_COLORS[pin.color];
                  const isSel = pin.id === selectedPinId;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => setSelectedPinId(pin.id)}
                      className={`w-full py-2 px-2 text-left flex items-start justify-between gap-2 rounded transition-colors cursor-pointer ${
                        isSel ? 'bg-white/[0.05]' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full ${col.bg} ${col.text} font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5`}
                        >
                          {pin.number}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-white truncate">
                            {pin.label || 'Piesă nedenumită'}
                          </div>
                          {pin.note && (
                            <div className="text-[11px] text-zinc-400 truncate">
                              {pin.note}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#F59E0B] shrink-0">
                        {pin.torque || '—'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      <SchematicPrintModal data={printData} onClose={() => setPrintData(null)} />
    </div>
  );
}
