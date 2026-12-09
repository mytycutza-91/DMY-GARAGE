import { useDeferredValue, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { OBD_CODES, OBD_SYSTEMS, type ObdCodeEntry } from '../data/obdCodes';
import { normalizeText } from '../data/catalog';
import type { CustomObdCode, ObdSystem } from '../types/garage';

export function ObdCodesView({
  customCodes,
  onChangeCustomCodes,
  onNotify,
}: {
  customCodes: CustomObdCode[];
  onChangeCustomCodes: (next: CustomObdCode[]) => void;
  onNotify: (msg: string) => void;
}) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [systemFilter, setSystemFilter] = useState<'Toate' | ObdSystem>('Toate');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [newCode, setNewCode] = useState('');
  const [newSystem, setNewSystem] = useState<ObdSystem>('Injecție & Rampă');
  const [newTitle, setNewTitle] = useState('');
  const [newApplies, setNewApplies] = useState('');
  const [newSymptoms, setNewSymptoms] = useState('');
  const [newCauses, setNewCauses] = useState('');
  const [newFixes, setNewFixes] = useState('');

  const allEntries = useMemo(() => {
    const withSearch = <T extends ObdCodeEntry>(item: T, isCustom: boolean) => ({
      ...item,
      isCustom,
      _search: normalizeText(
        [
          item.code,
          item.title,
          item.appliesTo,
          item.symptoms,
          ...item.causes,
          ...item.fixes,
        ].join(' ')
      ),
    });
    return [
      ...customCodes.map((c) => withSearch(c, true)),
      ...OBD_CODES.map((b) => withSearch(b, false)),
    ];
  }, [customCodes]);

  const filtered = useMemo(() => {
    const q = normalizeText(deferredQuery).trim();
    return allEntries.filter((item) => {
      if (systemFilter !== 'Toate' && item.system !== systemFilter) return false;
      if (!q) return true;
      return item._search.includes(q);
    });
  }, [allEntries, deferredQuery, systemFilter]);

  const handleCopyChecklist = async (entry: ObdCodeEntry) => {
    const text = [
      `${entry.code} — ${entry.title}`,
      `Aplicabilitate: ${entry.appliesTo}`,
      `Simptome: ${entry.symptoms}`,
      'Cauze probabile:',
      ...entry.causes.map((c) => `• ${c}`),
      'Pași verificare & rezolvare:',
      ...entry.fixes.map((f, i) => `${i + 1}. ${f}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(entry.id);
      window.setTimeout(() => setCopiedId(null), 2000);
      onNotify(`Fișa de diagnoză pentru ${entry.code} a fost copiată.`);
    } catch {
      onNotify('Nu am putut copia în clipboard.');
    }
  };

  const handleCreateCustom = () => {
    if (!newCode.trim() || !newTitle.trim()) {
      onNotify('Completează cel puțin codul de eroare (ex: P0488) și descrierea.');
      return;
    }
    const created: CustomObdCode = {
      id: `obd_${Date.now()}`,
      code: newCode.trim().toUpperCase(),
      system: newSystem,
      title: newTitle.trim(),
      appliesTo: newApplies.trim() || 'Universal / Atelier',
      symptoms: newSymptoms.trim() || 'Specificate în atelier',
      causes: newCauses
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      fixes: newFixes
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      createdAt: Date.now(),
    };
    if (created.causes.length === 0) created.causes = ['Verificare în atelier'];
    if (created.fixes.length === 0) created.fixes = ['Curățare / verificare cablaj și componentă'];

    onChangeCustomCodes([created, ...customCodes]);
    setNewCode('');
    setNewTitle('');
    setNewApplies('');
    setNewSymptoms('');
    setNewCauses('');
    setNewFixes('');
    setShowAddForm(false);
    onNotify(`Codul ${created.code} a fost salvat în baza ta OBD-II.`);
  };

  const handleDeleteCustom = (id: string) => {
    onChangeCustomCodes(customCodes.filter((c) => c.id !== id));
    onNotify('Codul personalizat a fost șters.');
  };

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Coduri de eroare OBD-II (DTC) & Rezolvări practice în atelier ({filtered.length})
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Caută după cod (ex: P0299, P2002, DF053, U1000), după simptom („nu trage”, „pornire grea”, „DPF”) sau după motor/marcă.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Caută cod, simptom, motor..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddForm ? 'Închide formular' : 'Adaugă cod & rezolvare proprie'}</span>
            </button>
          </div>
        </div>

        {/* System Filter Bar */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg w-fit">
          {OBD_SYSTEMS.map((sys) => (
            <button
              key={sys}
              type="button"
              onClick={() => setSystemFilter(sys)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                systemFilter === sys
                  ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {sys}
            </button>
          ))}
        </div>

        {/* Quick Prefix Decoder Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
          <div className="px-3 py-1.5 rounded bg-[var(--dmy-inset)] border border-white/10 text-zinc-300">
            <span className="font-mono font-bold text-[#F59E0B] mr-1.5">P0/P2</span>
            Motor & Transmisie
          </div>
          <div className="px-3 py-1.5 rounded bg-[var(--dmy-inset)] border border-white/10 text-zinc-300">
            <span className="font-mono font-bold text-[#F59E0B] mr-1.5">C0/C1</span>
            Șasiu, ABS, ESP, Direcție
          </div>
          <div className="px-3 py-1.5 rounded bg-[var(--dmy-inset)] border border-white/10 text-zinc-300">
            <span className="font-mono font-bold text-[#F59E0B] mr-1.5">B0/B1</span>
            Caroserie, Airbag, Climatronic
          </div>
          <div className="px-3 py-1.5 rounded bg-[var(--dmy-inset)] border border-white/10 text-zinc-300">
            <span className="font-mono font-bold text-[#F59E0B] mr-1.5">U0/U1/DF</span>
            Rețea CAN / Renault Clip
          </div>
        </div>
      </section>

      {/* Add Custom Code Form */}
      {showAddForm && (
        <section className="bg-[var(--dmy-card)] border border-[#F59E0B]/40 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="text-sm font-semibold text-[#F59E0B]">
            Salvează o rezolvare descoperită în atelier
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Cod eroare *</label>
              <input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="ex: P0488 sau DF098"
                className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Sistem</label>
              <select
                value={newSystem}
                onChange={(e) => setNewSystem(e.target.value as ObdSystem)}
                className="w-full px-2.5 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
              >
                {OBD_SYSTEMS.filter((s): s is ObdSystem => s !== 'Toate').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Titlu defect *</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="ex: Clapetă EGR / Shut-off valve blocată"
                className="w-full px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Motoare / Modele</label>
              <input
                type="text"
                value={newApplies}
                onChange={(e) => setNewApplies(e.target.value)}
                placeholder="ex: Renault 1.5 dCi · Nissan Qashqai"
                className="w-full px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Simptome observate</label>
              <input
                type="text"
                value={newSymptoms}
                onChange={(e) => setNewSymptoms(e.target.value)}
                placeholder="ex: Tremură la oprire motor, martor aprins"
                className="w-full px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Cauze probabile (câte una pe linie)
              </label>
              <textarea
                rows={3}
                value={newCauses}
                onChange={(e) => setNewCauses(e.target.value)}
                placeholder="Roți dințate plastic rupte&#10;Siguranță arsă în UPC"
                className="w-full px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Rezolvarea exactă (câte un pas pe linie)
              </label>
              <textarea
                rows={3}
                value={newFixes}
                onChange={(e) => setNewFixes(e.target.value)}
                placeholder="Curățat clapeta și verificat siguranța 15A&#10;Resetat auto-adaptări EGR din tester"
                className="w-full px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleCreateCustom}
              className="px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] cursor-pointer"
            >
              Salvează codul în listă
            </button>
          </div>
        </section>
      )}

      {/* Codes Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[var(--dmy-card)] border border-dashed border-white/10 rounded-xl p-10 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-zinc-500 mx-auto" />
          <div className="text-sm text-zinc-300">
            Niciun cod de eroare nu corespunde căutării „{query}”.
          </div>
          <p className="text-xs text-zinc-500">
            Poți folosi butonul „Adaugă cod & rezolvare proprie” de mai sus pentru a-l salva în biblioteca atelierului.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="dmy-perf-card bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 space-y-3.5 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded bg-[#F59E0B] text-[#0A0B0D] font-mono text-xs font-bold">
                        {entry.code}
                      </span>
                      <span className="text-[11px] font-medium text-zinc-400 border border-white/15 rounded px-2 py-0.5">
                        {entry.system}
                      </span>
                      {entry.isCustom && (
                        <span className="text-[10px] font-semibold text-emerald-400 border border-emerald-500/30 rounded px-1.5 py-0.5">
                          Propriu
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-white leading-snug pt-0.5">
                      {entry.title}
                    </h3>
                    <div className="text-[11px] text-zinc-400">{entry.appliesTo}</div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleCopyChecklist(entry)}
                      title="Copiază pașii de verificare"
                      className="p-2 rounded-md bg-[var(--dmy-inset)] border border-white/10 text-zinc-300 hover:border-[#F59E0B] hover:text-white cursor-pointer"
                    >
                      {copiedId === entry.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#F59E0B]" />
                      )}
                    </button>
                    {entry.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustom(entry.id)}
                        aria-label="Șterge cod propriu"
                        className="p-2 rounded-md bg-[var(--dmy-inset)] border border-white/10 text-zinc-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10 text-xs text-zinc-300">
                  <span className="font-semibold text-white">Simptome: </span>
                  {entry.symptoms}
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Cauze frecvente:
                  </div>
                  <ul className="space-y-1 text-xs text-zinc-300">
                    {entry.causes.map((c, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-red-400 font-bold">•</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1 pt-1 border-t border-white/10">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#F59E0B]">
                    <Wrench className="w-3 h-3" />
                    <span>Verificare & Rezolvare în atelier:</span>
                  </div>
                  <ol className="space-y-1 text-xs text-zinc-200 leading-relaxed">
                    {entry.fixes.map((f, idx) => (
                      <li key={idx}>
                        <span className="font-mono font-bold text-[#F59E0B] mr-1.5">
                          {idx + 1}.
                        </span>
                        {f}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
