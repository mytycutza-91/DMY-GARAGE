import { useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  Edit3,
  FileText,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { normalizeText } from '../data/catalog';
import type { CarTracking, SavedCar } from '../types/garage';
import { deleteCarPdf, getCarPdf, putCarPdf } from '../utils/storage';
import { CarBrandBadge } from './GarageSvgIcons';

interface SavedCarsViewProps {
  cars: SavedCar[];
  activeCarId: string | null;
  onSelectCar: (car: SavedCar) => void;
  onSelectCarForParts?: (car: SavedCar) => void;
  onUpdateCar: (car: SavedCar) => void;
  onDeleteCar: (id: string) => void;
  onOpenImport?: () => void;
  onNotify: (msg: string) => void;
}

interface AlertBadge {
  label: string;
  severity: 'danger' | 'warn' | 'ok';
}

function daysUntil(isoDate?: string): number | null {
  if (!isoDate) return null;
  const target = new Date(`${isoDate}T00:00:00`).getTime();
  const today = new Date(new Date().toDateString()).getTime();
  if (Number.isNaN(target)) return null;
  return Math.round((target - today) / 864e5);
}

function getCarAlerts(car: SavedCar): AlertBadge[] {
  if (!car.mine) return [];
  const x = car.x || {};
  const odo = Number(car.f.mileage) || 0;
  const alerts: AlertBadge[] = [];

  const checkDate = (name: string, date?: string) => {
    const d = daysUntil(date);
    if (d === null) return;
    alerts.push({
      label: d < 0 ? `${name} expirat de ${-d} zile` : `${name} în ${d} zile`,
      severity: d < 0 ? 'danger' : d <= 30 ? 'warn' : 'ok',
    });
  };

  const checkKm = (name: string, lastKm?: string, interval?: string) => {
    const k = Number(lastKm);
    const i = Number(interval);
    if (!k || !i) return;
    const rem = k + i - odo;
    alerts.push({
      label: rem < 0 ? `${name} depășit cu ${-rem} km` : `${name} în ${rem} km`,
      severity: rem < 0 ? 'danger' : rem <= 1500 ? 'warn' : 'ok',
    });
  };

  const checkTimeInterval = (name: string, lastDate?: string, monthsStr?: string) => {
    if (!lastDate || !/^\d{4}-\d{2}-\d{2}$/.test(lastDate)) return;
    const months = Number(monthsStr);
    if (!Number.isFinite(months) || months <= 0) return;
    const [y, m, d] = lastDate.split('-').map(Number);
    const target = new Date(y, m - 1 + Math.round(months), 1);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    const dueIso = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
    const days = daysUntil(dueIso);
    if (days === null) return;
    alerts.push({
      label:
        days < 0
          ? `${name} (timp) depășit de ${-days} zile`
          : `${name} (timp) în ${days} zile`,
      severity: days < 0 ? 'danger' : days <= 30 ? 'warn' : 'ok',
    });
  };

  checkDate('ITP', x.itp);
  checkDate('RCA', x.rca);
  checkDate('Rovinietă', x.rov);
  checkKm('Service', x.svcK, x.svcI);
  checkTimeInterval('Service', x.svcD, x.svcM);
  checkKm('Distribuție', x.disK, x.disI);
  checkTimeInterval('Distribuție', x.disD, x.disM);
  return alerts;
}

export function SavedCarsView({
  cars,
  activeCarId,
  onSelectCar,
  onSelectCarForParts,
  onUpdateCar,
  onDeleteCar,
  onOpenImport,
  onNotify,
}: SavedCarsViewProps) {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [armedDeleteId, setArmedDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = normalizeText(query).trim();
    if (!q) return cars;
    return cars.filter((c) =>
      normalizeText([c.f.plate, c.f.vin, c.f.clientName, c.name].join(' ')).includes(q)
    );
  }, [cars, query]);

  const editingCar = useMemo(
    () => cars.find((c) => c.id === editingId) || null,
    [cars, editingId]
  );

  const handleTrackingChange = (field: keyof CarTracking, value: string) => {
    if (!editingCar) return;
    onUpdateCar({
      ...editingCar,
      x: { ...editingCar.x, [field]: value },
    });
  };

  const handlePdfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!editingCar || !e.target.files?.length) return;
    const files = Array.from(e.target.files);
    const nextPdfs = [...(editingCar.pdfs || [])];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const id = `pdf_${Date.now()}_${i}`;
      await putCarPdf(id, f);
      nextPdfs.push({ id, name: f.name });
    }
    onUpdateCar({ ...editingCar, pdfs: nextPdfs });
    e.target.value = '';
    onNotify(`${files.length} document(e) PDF atașate.`);
  };

  const handleOpenPdf = async (pdfId: string) => {
    const blob = await getCarPdf(pdfId);
    if (!blob) {
      onNotify('Fișierul PDF nu mai există în memoria locală.');
      return;
    }
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDeletePdf = async (pdfId: string) => {
    if (!editingCar) return;
    await deleteCarPdf(pdfId);
    onUpdateCar({
      ...editingCar,
      pdfs: (editingCar.pdfs || []).filter((p) => p.id !== pdfId),
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Mașini salvate & evidență ITP / Service ({cars.length})
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Apasă pe o mașină pentru a o încărca în calculatorul de deviz sau editează expirările și documentele PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {onOpenImport && (
              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[var(--dmy-inset)] text-[#F59E0B] border border-[#F59E0B]/40 rounded-md hover:bg-[#F59E0B]/10 cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Importă din aplicația veche</span>
              </button>
            )}

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Caută număr, VIN, client, marcă..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-white/10 rounded-lg space-y-2">
            <CarFront className="w-8 h-8 text-zinc-500 mx-auto" />
            <div className="text-sm text-zinc-300">
              {cars.length === 0
                ? 'Nicio mașină salvată încă.'
                : 'Niciun vehicul nu corespunde căutării.'}
            </div>
            <p className="text-xs text-zinc-500">
              Completează datele vehiculului în secțiunea de sus și apasă „Salvează mașina”.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((car) => {
              const alerts = getCarAlerts(car);
              const isActive = car.id === activeCarId;

              return (
                <div
                  key={car.id}
                  className={`flex flex-col justify-between gap-4 p-4 rounded-xl border transition-colors ${
                    isActive
                      ? 'bg-[#171A20] border-[#F59E0B]/70'
                      : 'bg-[var(--dmy-inset)] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectCar(car)}
                      className="text-left space-y-1 flex-1 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <CarBrandBadge
                          brand={car.f.brand === '__custom__' ? car.f.ownBrand : car.f.brand}
                          size="sm"
                        />
                        <span className="font-mono text-sm font-bold text-white">
                          {car.f.plate || car.f.vin || 'Fără număr'}
                        </span>
                        <span className="text-xs text-zinc-400">·</span>
                        <span className="text-sm font-medium text-zinc-200">{car.name}</span>
                      </div>

                      <div className="text-xs text-zinc-400">
                        {car.f.clientName || 'Client nespecificat'}
                        {car.f.mileage
                          ? ` · ${Number(car.f.mileage).toLocaleString('ro-RO')} km`
                          : ''}
                        {car.pdfs?.length ? ` · ${car.pdfs.length} PDF` : ''}
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingId(car.id)}
                        aria-label={`Editează urmărire pentru ${car.name}`}
                        className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (armedDeleteId === car.id) {
                            onDeleteCar(car.id);
                            setArmedDeleteId(null);
                          } else {
                            setArmedDeleteId(car.id);
                            window.setTimeout(() => setArmedDeleteId(null), 3000);
                          }
                        }}
                        aria-label={`Șterge ${car.name}`}
                        className={`px-2 py-1.5 text-xs rounded-md transition-colors cursor-pointer ${
                          armedDeleteId === car.id
                            ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                            : 'text-zinc-400 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {armedDeleteId === car.id ? 'Șterge?' : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {alerts.length > 0 && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-2 border-t border-white/10 text-xs">
                      {alerts.map((al) => (
                        <span
                          key={al.label}
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            al.severity === 'danger'
                              ? 'text-red-400'
                              : al.severity === 'warn'
                                ? 'text-amber-400'
                                : 'text-emerald-400'
                          }`}
                        >
                          {al.severity === 'ok' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{al.label}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectCar(car)}
                        className="text-xs font-medium text-[#F59E0B] hover:underline cursor-pointer"
                      >
                        {isActive ? 'Încărcată în deviz ✓' : 'Încarcă în manoperă →'}
                      </button>
                      {onSelectCarForParts && (
                        <button
                          type="button"
                          onClick={() => onSelectCarForParts(car)}
                          className="text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
                        >
                          Pune piese →
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingId(car.id)}
                      className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                    >
                      ITP / Service / PDF
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Modal for Tracking & PDFs */}
      {editingCar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
          onClick={() => setEditingId(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-2xl bg-[var(--dmy-card)] border border-white/15 rounded-xl p-6 space-y-6 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {editingCar.f.plate || editingCar.f.vin || 'Vehicul'} · {editingCar.name}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Client: {editingCar.f.clientName || 'Nespecificat'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="p-2 rounded-md border border-white/15 text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-white cursor-pointer">
              <input
                type="checkbox"
                checked={editingCar.mine}
                onChange={(e) =>
                  onUpdateCar({ ...editingCar, mine: e.target.checked })
                }
                className="accent-[#F59E0B] w-4 h-4"
              />
              <span>Urmăresc termene service, distribuție și expirări ITP/RCA/Rovinietă</span>
            </label>

            {editingCar.mine && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Data ultimului service</label>
                    <input
                      type="date"
                      value={editingCar.x.svcD || ''}
                      onChange={(e) => handleTrackingChange('svcD', e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Km ultimul service</label>
                    <input
                      type="number"
                      value={editingCar.x.svcK || ''}
                      onChange={(e) => handleTrackingChange('svcK', e.target.value)}
                      placeholder="180000"
                      className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Interval service (km)</label>
                    <input
                      type="number"
                      value={editingCar.x.svcI || ''}
                      onChange={(e) => handleTrackingChange('svcI', e.target.value)}
                      placeholder="15000"
                      className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Interval service (luni)</label>
                    <input
                      type="number"
                      min={1}
                      value={editingCar.x.svcM || ''}
                      onChange={(e) => handleTrackingChange('svcM', e.target.value)}
                      placeholder="12"
                      title="Ex: 12 luni = 1 an, 24 luni = 2 ani"
                      className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Data montare distribuție</label>
                    <input
                      type="date"
                      value={editingCar.x.disD || ''}
                      onChange={(e) => handleTrackingChange('disD', e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Km montare distribuție</label>
                    <input
                      type="number"
                      value={editingCar.x.disK || ''}
                      onChange={(e) => handleTrackingChange('disK', e.target.value)}
                      placeholder="160000"
                      className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Interval distribuție (km)</label>
                    <input
                      type="number"
                      value={editingCar.x.disI || ''}
                      onChange={(e) => handleTrackingChange('disI', e.target.value)}
                      placeholder="120000"
                      className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Interval distribuție (luni)</label>
                    <input
                      type="number"
                      min={1}
                      value={editingCar.x.disM || ''}
                      onChange={(e) => handleTrackingChange('disM', e.target.value)}
                      placeholder="60"
                      title="Ex: 60 luni = 5 ani, 48 luni = 4 ani"
                      className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Expirare ITP</label>
                    <input
                      type="date"
                      value={editingCar.x.itp || ''}
                      onChange={(e) => handleTrackingChange('itp', e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Expirare RCA</label>
                    <input
                      type="date"
                      value={editingCar.x.rca || ''}
                      onChange={(e) => handleTrackingChange('rca', e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Expirare Rovinietă</label>
                    <input
                      type="date"
                      value={editingCar.x.rov || ''}
                      onChange={(e) => handleTrackingChange('rov', e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Documente PDF atașate</span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--dmy-inset)] border border-white/15 rounded-md text-zinc-200 hover:border-[#F59E0B] cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#F59E0B]" />
                  <span>Încarcă PDF</span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple
                    onChange={handlePdfUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {(editingCar.pdfs || []).length === 0 ? (
                <p className="text-xs text-zinc-500">Niciun document PDF atașat încă.</p>
              ) : (
                <div className="space-y-2">
                  {editingCar.pdfs.map((pdf) => (
                    <div
                      key={pdf.id}
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded bg-[var(--dmy-inset)] border border-white/10 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenPdf(pdf.id)}
                        className="inline-flex items-center gap-2 text-zinc-200 hover:text-[#F59E0B] truncate cursor-pointer"
                      >
                        <FileText className="w-4 h-4 text-[#F59E0B] shrink-0" />
                        <span className="truncate">{pdf.name}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePdf(pdf.id)}
                        className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
