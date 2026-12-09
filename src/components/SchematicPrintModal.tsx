import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';

export interface PrintableSchematicData {
  title: string;
  subtitle: string;
  vehicleLabel?: string;
  renderGraphic: (forPrintPaper: boolean) => ReactNode;
  bulletNotes: string[];
  torqueSummary?: { label: string; value: string }[];
}

interface SchematicPrintModalProps {
  data: PrintableSchematicData | null;
  onClose: () => void;
}

export function SchematicPrintModal({ data, onClose }: SchematicPrintModalProps) {
  useEffect(() => {
    if (!data) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [data, onClose]);

  if (!data) return null;

  const today = new Date().toLocaleDateString('ro-RO');

  return createPortal(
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
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[var(--dmy-card)] text-white border-b border-white/10">
          <div className="text-sm font-semibold">Previzualizare schemă tehnică A4</div>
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
              onClick={onClose}
              aria-label="Închide previzualizarea"
              className="p-2 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-10 space-y-6">
          <div className="flex items-start justify-between gap-6 border-b-2 border-[#F59E0B] pb-4">
            <div>
              <div className="font-display text-2xl font-bold tracking-tight text-zinc-950">
                DMY GARAGE · FIȘĂ TEHNICĂ ATELIER
              </div>
              <div className="text-xs text-zinc-600 mt-0.5">{data.subtitle}</div>
            </div>
            <div className="text-right text-xs">
              <div className="font-bold text-zinc-900">{data.title}</div>
              <div className="font-mono text-zinc-500 mt-1">{today}</div>
              {data.vehicleLabel && (
                <div className="text-zinc-700 font-medium mt-0.5">{data.vehicleLabel}</div>
              )}
            </div>
          </div>

          <div className="border border-zinc-200 rounded-lg p-4 bg-zinc-50">
            {data.renderGraphic(true)}
          </div>

          {data.torqueSummary && data.torqueSummary.length > 0 && (
            <div className="border border-zinc-200 rounded-lg overflow-hidden">
              <div className="bg-zinc-100 px-4 py-2 text-xs font-bold uppercase tracking-wide text-zinc-700">
                Cupluri și repere cheie
              </div>
              <div className="divide-y divide-zinc-200">
                {data.torqueSummary.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 px-4 py-2 text-xs"
                  >
                    <span className="text-zinc-700">{row.label}</span>
                    <span className="font-mono font-bold text-zinc-950">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wide text-zinc-500">
              Pași și verificări obligatorii
            </div>
            <ul className="space-y-1.5 text-xs text-zinc-800 leading-relaxed">
              {data.bulletNotes.map((note, idx) => (
                <li key={idx}>
                  <span className="font-mono font-bold text-zinc-900 mr-1.5">{idx + 1}.</span>
                  {note}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
