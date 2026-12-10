import { useEffect, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { formatMoney } from '../data/catalog';
import type { ImportedCatalogPart } from '../types/garage';
import {
  EXCEL_TEMPLATE_COLUMNS,
  downloadPartsExcelTemplate,
  parsePartsExcelFile,
  parseWorkbookSheet,
  type ParsedExcelSheetResult,
  type ParsedExcelWorkbook,
} from '../utils/partsExcel';

interface PartsExcelImportModalProps {
  open: boolean;
  existingCount: number;
  onClose: () => void;
  onConfirmImport: (
    items: ImportedCatalogPart[],
    mode: 'merge' | 'replace'
  ) => void;
  onNotify: (msg: string) => void;
}

export function PartsExcelImportModal({
  open,
  existingCount,
  onClose,
  onConfirmImport,
  onNotify,
}: PartsExcelImportModalProps) {
  const [parsedWb, setParsedWb] = useState<ParsedExcelWorkbook | null>(null);
  const [sheetResult, setSheetResult] = useState<ParsedExcelSheetResult | null>(null);
  const [fileName, setFileName] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [parseError, setParseError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const resetFileState = () => {
    setParsedWb(null);
    setSheetResult(null);
    setFileName('');
    setParseError('');
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setLoading(true);
    setParseError('');
    try {
      const wbResult = await parsePartsExcelFile(file);
      setParsedWb(wbResult);
      setSheetResult(wbResult.initialResult);
      setFileName(file.name);
      if (wbResult.initialResult.items.length === 0) {
        setParseError(
          'Nu am găsit rânduri valide cu „Denumire piesă” în această foaie. Verifică formatul coloanelor sau alege altă foaie Excel.'
        );
      }
    } catch {
      setParsedWb(null);
      setSheetResult(null);
      setFileName(file.name);
      setParseError(
        'Fișierul nu a putut fi citit. Încarcă un fișier Excel valid (.xlsx, .xls) sau .csv.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSheetChange = (nextSheet: string) => {
    if (!parsedWb) return;
    const res = parseWorkbookSheet(parsedWb.workbook, nextSheet);
    setSheetResult(res);
    setParseError(
      res.items.length === 0
        ? 'Nu am găsit rânduri valide cu „Denumire piesă” în foaia selectată.'
        : ''
    );
  };

  const handleDownloadTemplate = () => {
    downloadPartsExcelTemplate();
    onNotify('Modelul Excel (model-piese-dmy-garage.xlsx) a fost descărcat.');
  };

  const handleSaveImported = () => {
    if (!sheetResult || sheetResult.items.length === 0) return;
    onConfirmImport(sheetResult.items, importMode);
    resetFileState();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-3xl bg-[var(--dmy-card)] border border-white/15 rounded-xl p-5 sm:p-6 space-y-5 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-[#F59E0B] shrink-0" />
            <div>
              <h3 className="text-base font-bold text-white">
                Importă piese din Excel (.xlsx / .xls / .csv)
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Încarcă lista de piese în catalogul atelierului, apoi pune-le rapid pe orice mașină din ofertă.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="p-2 rounded-md border border-white/15 text-zinc-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Format Guide + Downloadable Excel Model */}
        <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">
                Format coloane Excel (primul rând = cap de tabel)
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Poți descărca modelul gata pregătit sau poți folosi propriul Excel dacă are coloane similare (Denumire, Cod, Producător, Preț, Cantitate).
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[var(--dmy-card)] text-[#F59E0B] border border-[#F59E0B]/40 rounded-md hover:bg-[#F59E0B]/10 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descarcă model Excel (.xlsx)</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-white/10 rounded-lg">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-[var(--dmy-card)] text-zinc-300 border-b border-white/10">
                <tr>
                  <th className="px-2.5 py-1.5 font-semibold">Coloană</th>
                  <th className="px-2.5 py-1.5 font-semibold">Exemplu</th>
                  <th className="px-2.5 py-1.5 font-semibold hidden sm:table-cell">Detalii</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-300">
                {EXCEL_TEMPLATE_COLUMNS.map((col) => (
                  <tr key={col.key}>
                    <td className="px-2.5 py-1.5 font-medium text-white whitespace-nowrap">
                      {col.header}
                      {col.required && (
                        <span className="ml-1 text-[#F59E0B]">*</span>
                      )}
                    </td>
                    <td className="px-2.5 py-1.5 font-mono text-zinc-300 whitespace-nowrap">
                      {col.example}
                    </td>
                    <td className="px-2.5 py-1.5 text-zinc-400 hidden sm:table-cell">
                      {col.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* File Picker + Import Options */}
        <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{loading ? 'Se citește fișierul...' : 'Alege fișier Excel / CSV'}</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.tsv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {existingCount > 0 && (
              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="excel-import-mode"
                    checked={importMode === 'merge'}
                    onChange={() => setImportMode('merge')}
                    className="accent-[#F59E0B]"
                  />
                  <span>Adaugă / actualizează ({existingCount} existente)</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="excel-import-mode"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                    className="accent-[#F59E0B]"
                  />
                  <span>Înlocuiește tot catalogul</span>
                </label>
              </div>
            )}
          </div>

          {fileName && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-zinc-300">
                Fișier: <span className="font-mono text-white">{fileName}</span>
              </span>
              {parsedWb && parsedWb.sheetNames.length > 1 && (
                <label className="inline-flex items-center gap-2 text-zinc-400">
                  <span>Foaie Excel:</span>
                  <select
                    value={sheetResult?.sheetName || ''}
                    onChange={(e) => handleSheetChange(e.target.value)}
                    className="px-2 py-1 text-xs bg-[var(--dmy-card)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
                  >
                    {parsedWb.sheetNames.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}

          {parseError && (
            <div className="flex items-start gap-2 p-3 rounded-md bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{parseError}</span>
            </div>
          )}

          {sheetResult && sheetResult.items.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {sheetResult.items.length} piese pregătite pentru import
                    {sheetResult.skippedRows > 0
                      ? ` (${sheetResult.skippedRows} rânduri fără denumire sărite)`
                      : ''}
                  </span>
                </span>
                <span className="text-[11px] text-zinc-400">
                  Previzualizare primele {Math.min(6, sheetResult.items.length)} rânduri
                </span>
              </div>

              <div className="overflow-x-auto border border-white/10 rounded-lg max-h-56 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--dmy-card)] text-zinc-400 border-b border-white/10 sticky top-0">
                    <tr>
                      <th className="px-2.5 py-1.5 font-medium">Denumire</th>
                      <th className="px-2.5 py-1.5 font-medium">Cod</th>
                      <th className="px-2.5 py-1.5 font-medium">Producător</th>
                      <th className="px-2.5 py-1.5 font-medium text-right">Preț fără TVA</th>
                      <th className="px-2.5 py-1.5 font-medium text-right">Cant.</th>
                      <th className="px-2.5 py-1.5 font-medium">Zonă</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-zinc-200">
                    {sheetResult.items.slice(0, 6).map((item) => (
                      <tr key={item.id}>
                        <td className="px-2.5 py-1.5 font-medium text-white">
                          {item.name}
                        </td>
                        <td className="px-2.5 py-1.5 font-mono text-zinc-400">
                          {item.code || '—'}
                        </td>
                        <td className="px-2.5 py-1.5 text-zinc-300">
                          {item.manufacturer || '—'}
                        </td>
                        <td className="px-2.5 py-1.5 font-mono text-right text-[#F59E0B]">
                          {formatMoney(item.unitNet)} lei
                        </td>
                        <td className="px-2.5 py-1.5 font-mono text-right">
                          {item.defaultQty}
                        </td>
                        <td className="px-2.5 py-1.5 text-zinc-400">
                          {item.zones.join(', ') || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium bg-[var(--dmy-inset)] border border-white/15 rounded-md text-zinc-300 hover:text-white cursor-pointer"
          >
            Anulează
          </button>
          <button
            type="button"
            disabled={!sheetResult || sheetResult.items.length === 0}
            onClick={handleSaveImported}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {sheetResult && sheetResult.items.length > 0
                ? `Importă ${sheetResult.items.length} piese în catalog`
                : 'Alege un fișier Excel valid'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
