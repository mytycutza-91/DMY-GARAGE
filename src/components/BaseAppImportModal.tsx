import { useEffect, useState, type ChangeEvent } from 'react';
import { Check, Copy, FileJson, Terminal, Upload, X } from 'lucide-react';
import { mergeGarageBackup } from '../utils/storage';

const BASE_APP_CONSOLE_SNIPPET = `copy(JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))))`;

interface BaseAppImportModalProps {
  open: boolean;
  onClose: () => void;
  onAfterImport: () => void;
  onNotify: (msg: string) => void;
}

export function BaseAppImportModal({
  open,
  onClose,
  onAfterImport,
  onNotify,
}: BaseAppImportModalProps) {
  const [pastedJson, setPastedJson] = useState('');
  const [overwriteSettings, setOverwriteSettings] = useState(true);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const processRawJson = (raw: string) => {
    try {
      const res = mergeGarageBackup(raw, { overwriteSettings });
      onAfterImport();
      const parts: string[] = [];
      if (res.addedCars) parts.push(`${res.addedCars} mașini`);
      if (res.addedOffers) parts.push(`${res.addedOffers} oferte`);
      if (res.addedWorks) parts.push(`${res.addedWorks} lucrări`);
      if (res.addedModels) parts.push(`${res.addedModels} modele`);
      if (res.addedManufacturers) parts.push(`${res.addedManufacturers} producători`);
      if (res.restoredSettings) parts.push('tarife/setări');

      onNotify(
        parts.length > 0
          ? `Import reușit din aplicația de bază: ${parts.join(', ')}.`
          : 'Datele din fișier existau deja sau nu s-au găsit înregistrări noi.'
      );
      setPastedJson('');
      onClose();
    } catch {
      onNotify(
        'Format JSON invalid. Verifică să fie fișierul de backup sau rezultatul copiat din consola browserului.'
      );
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    e.target.value = '';
    processRawJson(text);
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(BASE_APP_CONSOLE_SNIPPET);
      setCopiedSnippet(true);
      window.setTimeout(() => setCopiedSnippet(false), 2500);
      onNotify('Codul a fost copiat! Lipește-l în Console (F12) în aplicația veche.');
    } catch {
      onNotify('Nu am putut copia automat; selectează manual codul de mai jos.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl bg-[var(--dmy-card)] border border-white/15 rounded-xl p-5 sm:p-6 space-y-5 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <FileJson className="w-5 h-5 text-[#F59E0B]" />
            <div>
              <h3 className="text-base font-bold text-white">
                Importă datele din aplicația de bază (DMY Garage)
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Transferă mașinile salvate, ofertele, lucrările personalizate, modelele, producătorii și tarifele fără să ștergi ce ai lucrat aici.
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

        {/* Method 1: Upload JSON file */}
        <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-2.5">
          <div className="text-xs font-semibold text-white">
            Varianta 1: Încarcă fișierul `.json` exportat din aplicația de bază
          </div>
          <p className="text-xs text-zinc-400">
            Acceptă atât exportul standard (`.json`), cât și chei brute din aplicația veche (`dmy_masini`, `dmy_oferte`, `dmy_lucrari`, `manopera`, `dmy_modele`).
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Alege fișier .json</span>
              <input
                type="file"
                accept=".json,application/json,text/plain"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={overwriteSettings}
                onChange={(e) => setOverwriteSettings(e.target.checked)}
                className="accent-[#F59E0B] w-4 h-4"
              />
              <span>Preia și tarifele (lei/h, TVA) din aplicația veche</span>
            </label>
          </div>
        </div>

        {/* Method 2: Copy from Old Browser Tab via Console + Paste */}
        <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F59E0B]">
              <Terminal className="w-4 h-4" />
              <span>Varianta 2: Transfer direct din browserul unde ai aplicația veche (fără fișier)</span>
            </div>
            <button
              type="button"
              onClick={handleCopySnippet}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold bg-[var(--dmy-card)] text-white border border-white/15 rounded hover:border-[#F59E0B] cursor-pointer"
            >
              {copiedSnippet ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#F59E0B]" />
              )}
              <span>{copiedSnippet ? 'Copiat!' : 'Copiază cod export'}</span>
            </button>
          </div>

          <ol className="text-[11px] text-zinc-400 space-y-1 list-decimal list-inside">
            <li>Deschide aplicația de bază în alt tab și apasă <span className="font-mono text-zinc-200">F12</span> → <span className="font-mono text-zinc-200">Console</span>.</li>
            <li>Lipește codul de mai jos și apasă <span className="font-mono text-zinc-200">Enter</span> (copiază automat toate datele):</li>
          </ol>

          <pre className="p-2.5 rounded bg-[var(--dmy-card)] border border-white/10 text-[11px] font-mono text-zinc-300 overflow-x-auto select-all">
            {BASE_APP_CONSOLE_SNIPPET}
          </pre>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">
              3. Lipește aici textul JSON copiat (Ctrl+V) și apasă „Importă acum”:
            </label>
            <textarea
              rows={3}
              value={pastedJson}
              onChange={(e) => setPastedJson(e.target.value)}
              placeholder='Lipește aici conținutul JSON (ex: {"dmy_masini":...} sau backup .json)...'
              className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-card)] border border-white/15 rounded text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!pastedJson.trim()}
              onClick={() => processRawJson(pastedJson)}
              className="px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] disabled:opacity-40 cursor-pointer"
            >
              Importă datele lipite
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
