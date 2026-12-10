import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  FileJson,
  Plus,
  Send,
  Trash2,
  Wrench,
} from 'lucide-react';
import type {
  AlertCategory,
  CustomAlertItem,
  SavedCar,
  SavedOffer,
} from '../types/garage';
import { CarBrandBadge } from './GarageSvgIcons';
import {
  buildWorkshopAlerts,
} from '../utils/alerts';
import {
  getPhoneNotificationStatus,
  isCapacitorNativeAndroid,
  pushAlertsToPhoneBar,
  requestPhoneNotificationPermission,
  syncScheduledPhoneNotifications,
  type PhoneNotifPermission,
} from '../utils/notifications';

export { buildWorkshopAlerts, countUrgentAlerts, type ComputedAlertRow } from '../utils/alerts';

interface BeforeInstallPromptEvt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function AlerterView({
  cars,
  offers,
  manualAlerts,
  phoneNotifEnabled,
  onChangePhoneNotifEnabled,
  onChangeManualAlerts,
  onSelectCar,
  onOpenImport,
  onNotify,
}: {
  cars: SavedCar[];
  offers: SavedOffer[];
  manualAlerts: CustomAlertItem[];
  phoneNotifEnabled: boolean;
  onChangePhoneNotifEnabled: (enabled: boolean) => void;
  onChangeManualAlerts: (next: CustomAlertItem[]) => void;
  onSelectCar: (car: SavedCar) => void;
  onOpenImport: () => void;
  onNotify: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<'active' | 'urgent' | 'manual' | 'done'>('active');
  const [title, setTitle] = useState('');
  const [plateOrCar, setPlateOrCar] = useState('');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<AlertCategory>('Service / Distribuție');
  const [note, setNote] = useState('');
  const [permStatus, setPermStatus] = useState<PhoneNotifPermission>('default');
  const [notifBusy, setNotifBusy] = useState(false);
  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvt | null>(null);

  useEffect(() => {
    void getPhoneNotificationStatus().then(setPermStatus);
  }, [phoneNotifEnabled]);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BeforeInstallPromptEvt);
    };
    const onInstalled = () => setInstallEvt(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const allAlerts = useMemo(
    () => buildWorkshopAlerts(cars, offers, manualAlerts),
    [cars, offers, manualAlerts]
  );

  const counts = useMemo(() => {
    const active = allAlerts.filter((r) => !r.manualItem?.done);
    return {
      danger: active.filter((r) => r.severity === 'danger').length,
      warn: active.filter((r) => r.severity === 'warn').length,
      manualActive: manualAlerts.filter((m) => !m.done).length,
      done: manualAlerts.filter((m) => m.done).length,
    };
  }, [allAlerts, manualAlerts]);

  const visibleRows = useMemo(() => {
    if (filter === 'done') return allAlerts.filter((r) => r.manualItem?.done);
    if (filter === 'manual') return allAlerts.filter((r) => r.source === 'manual' && !r.manualItem?.done);
    if (filter === 'urgent') {
      return allAlerts.filter(
        (r) => !r.manualItem?.done && (r.severity === 'danger' || r.severity === 'warn')
      );
    }
    return allAlerts.filter((r) => !r.manualItem?.done);
  }, [allAlerts, filter]);

  const handleEnablePhoneNotifications = async () => {
    setNotifBusy(true);
    try {
      const granted = await requestPhoneNotificationPermission();
      const nextStatus = await getPhoneNotificationStatus();
      setPermStatus(nextStatus);
      if (!granted) {
        onNotify(
          nextStatus === 'denied'
            ? 'Notificările sunt blocate din setările telefonului sau browserului.'
            : 'Nu s-a acordat permisiunea pentru notificări.'
        );
        return;
      }
      onChangePhoneNotifEnabled(true);
      await syncScheduledPhoneNotifications(allAlerts);
      const res = await pushAlertsToPhoneBar(allAlerts, { force: true });
      if (res.sent > 0) {
        onNotify(`Notificări activate! (${res.sent} trimise în bara telefonului)`);
      } else {
        onNotify('Notificările în bara telefonului au fost activate.');
      }
    } finally {
      setNotifBusy(false);
    }
  };

  const handleSendAlertsNow = async () => {
    setNotifBusy(true);
    try {
      await syncScheduledPhoneNotifications(allAlerts);
      const res = await pushAlertsToPhoneBar(allAlerts, { force: true });
      if (res.sent > 0) {
        onNotify(`Trimis în bara telefonului (${res.sent} notificări).`);
      } else if (res.reason === 'permission') {
        onNotify('Activează mai întâi permisiunea pentru notificări.');
      } else {
        onNotify('Browserul nu a putut afișa notificarea pe acest dispozitiv.');
      }
    } finally {
      setNotifBusy(false);
    }
  };

  const handleInstallPwa = async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    const { outcome } = await installEvt.userChoice;
    if (outcome === 'accepted') {
      setInstallEvt(null);
      onNotify('Aplicația a fost instalată pe ecranul telefonului.');
    }
  };

  const handleAddManualAlert = () => {
    if (!title.trim()) {
      onNotify('Scrie titlul alertei sau programării.');
      return;
    }
    const item: CustomAlertItem = {
      id: `al_${Date.now()}`,
      title: title.trim(),
      plateOrCar: plateOrCar.trim().toUpperCase(),
      dueDate,
      category,
      note: note.trim(),
      done: false,
      createdAt: Date.now(),
    };
    onChangeManualAlerts([item, ...manualAlerts]);
    setTitle('');
    setPlateOrCar('');
    setNote('');
    onNotify('Alertă adăugată în Alerter.');
  };

  const handleToggleDone = (id: string) => {
    onChangeManualAlerts(
      manualAlerts.map((m) => (m.id === id ? { ...m, done: !m.done } : m))
    );
  };

  const handleDeleteManual = (id: string) => {
    onChangeManualAlerts(manualAlerts.filter((m) => m.id !== id));
    onNotify('Alertă ștearsă.');
  };

  const isNative = isCapacitorNativeAndroid();
  const notifActive = phoneNotifEnabled && permStatus === 'granted';

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--dmy-card)] border border-red-500/30 rounded-xl p-4">
          <div className="text-xs text-zinc-400">Expirate / Depășite</div>
          <div className="font-mono text-2xl font-bold text-red-400 mt-1 tabular-nums">
            {counts.danger}
          </div>
        </div>
        <div className="bg-[var(--dmy-card)] border border-amber-500/30 rounded-xl p-4">
          <div className="text-xs text-zinc-400">În curând (≤30 zile / km)</div>
          <div className="font-mono text-2xl font-bold text-amber-400 mt-1 tabular-nums">
            {counts.warn}
          </div>
        </div>
        <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-4">
          <div className="text-xs text-zinc-400">Reminder-e manuale active</div>
          <div className="font-mono text-2xl font-bold text-white mt-1 tabular-nums">
            {counts.manualActive}
          </div>
        </div>
        <div className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-4 flex items-center justify-between gap-2">
          <div>
            <div className="text-xs text-zinc-400">Ai date în aplicația veche?</div>
            <div className="text-xs text-zinc-300 mt-0.5">Importă ITP & mașini</div>
          </div>
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Importă</span>
          </button>
        </div>
      </section>

      {/* Phone Status Bar Notifications Card */}
      <section
        className={`rounded-xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          notifActive
            ? 'bg-emerald-500/10 border-emerald-500/30'
            : 'bg-[var(--dmy-card)] border-amber-500/30'
        }`}
      >
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`p-2.5 rounded-lg shrink-0 ${
              notifActive
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-[#F59E0B]/15 text-[#F59E0B]'
            }`}
          >
            {notifActive ? (
              <BellRing className="w-5 h-5" />
            ) : (
              <Bell className="w-5 h-5" />
            )}
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-white">
                Notificări directe în bara de notificări a telefonului
              </h2>
              {notifActive && (
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded">
                  Activ
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-300">
              {permStatus === 'unsupported'
                ? 'Notificările în bara de sus nu sunt disponibile în această fereastră web/preview. Instalează fișierul APK al aplicației DMY Garage pe telefon pentru notificări native independente.'
                : permStatus === 'denied'
                  ? 'Permisiunea este blocată din setările telefonului. Activeaz-o din Setări → Aplicații → DMY Garage → Notificări.'
                  : notifActive
                    ? isNative
                      ? 'Primești alertele urgente și programările la ora 09:00 direct în bara Android, chiar și când aplicația este închisă.'
                      : 'Alertele urgente ITP, RCA, Rovinietă, Service și Distribuție apar direct în bara de notificări.'
                    : 'Activează notificările pentru a primi termenele ITP, RCA, Rovinietă și Service direct în bara de sus a telefonului.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {installEvt && !isNative && (
            <button
              type="button"
              onClick={handleInstallPwa}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[var(--dmy-inset)] text-zinc-200 border border-white/15 rounded-md hover:border-[#F59E0B] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>Instalează pe telefon</span>
            </button>
          )}

          {!notifActive ? (
            <button
              type="button"
              disabled={notifBusy || permStatus === 'unsupported'}
              onClick={handleEnablePhoneNotifications}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <BellRing className="w-4 h-4" />
              <span>{notifBusy ? 'Se activează...' : 'Activează notificări telefon'}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={notifBusy}
                onClick={handleSendAlertsNow}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-500 text-[#0A0B0D] rounded-md hover:bg-emerald-400 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Trimite alertele acum</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangePhoneNotifEnabled(false);
                  onNotify('Notificările în bara telefonului au fost oprite.');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[var(--dmy-inset)] text-zinc-300 border border-white/15 rounded-md hover:border-red-400 hover:text-red-300 cursor-pointer whitespace-nowrap"
              >
                <BellOff className="w-3.5 h-3.5" />
                <span>Oprește</span>
              </button>
            </>
          )}
        </div>
      </section>

      {/* Add Manual Alert / Programare */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#F59E0B]" />
          <h2 className="text-base font-semibold text-white">
            Adaugă alertă, programare sau termen ITP / revizie
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[11px] text-zinc-400 mb-1">Titlu alertă *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ex: Sună clientul pentru kit distribuție R9M / ITP"
              className="w-full px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Nr. auto / Vehicul</label>
            <input
              type="text"
              value={plateOrCar}
              onChange={(e) => setPlateOrCar(e.target.value)}
              placeholder="ex: B-99-DMY Qashqai"
              className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Data scadenței</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Tip</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AlertCategory)}
              className="w-full px-2.5 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
            >
              <option value="Service / Distribuție">Service / Distribuție</option>
              <option value="ITP / Acte">ITP / Acte</option>
              <option value="Programare">Programare</option>
              <option value="Piese / Client">Piese / Client</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Notă suplimentară (telefon client, cod piesă, observații)..."
            className="flex-1 min-w-[240px] px-3 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded text-white focus:outline-none focus:border-[#F59E0B]"
          />
          <button
            type="button"
            onClick={handleAddManualAlert}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Adaugă alertă</span>
          </button>
        </div>
      </section>

      {/* Active Alerts List */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">
              Panou central scadențe & notificări ({visibleRows.length})
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Include automat termenele ITP, RCA, Rovinietă, Service, Distribuție și ofertele cu valabilitate aproape expirată.
            </p>
          </div>

          <div className="flex flex-wrap gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
            {(
              [
                { id: 'active', label: 'Toate active' },
                { id: 'urgent', label: `Urgente (${counts.danger + counts.warn})` },
                { id: 'manual', label: `Manuale (${counts.manualActive})` },
                { id: 'done', label: `Rezolvate (${counts.done})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  filter === t.id
                    ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {visibleRows.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-white/10 rounded-lg space-y-1.5">
            <CalendarClock className="w-8 h-8 text-zinc-500 mx-auto" />
            <div className="text-sm text-zinc-300">
              Nu există alerte în această categorie.
            </div>
            <p className="text-xs text-zinc-500">
              Completează expirările ITP/Service la „Mașini salvate” sau adaugă o alertă manuală mai sus.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/10 border border-white/10 rounded-lg bg-[var(--dmy-inset)]">
            {visibleRows.map((row) => {
              const badgeColor =
                row.severity === 'danger'
                  ? 'text-red-400 bg-red-500/10 border-red-500/30'
                  : row.severity === 'warn'
                    ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                    : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';

              return (
                <div
                  key={row.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02]"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {row.car ? (
                      <CarBrandBadge
                        brand={
                          row.car.f.brand === '__custom__'
                            ? row.car.f.ownBrand
                            : row.car.f.brand
                        }
                        size="sm"
                      />
                    ) : row.severity === 'danger' || row.severity === 'warn' ? (
                      <AlertTriangle
                        className={`w-5 h-5 shrink-0 mt-0.5 ${
                          row.severity === 'danger' ? 'text-red-400' : 'text-amber-400'
                        }`}
                      />
                    ) : (
                      <Clock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    )}

                    <div className="min-w-0 space-y-0.5">
                      <div className="text-sm font-semibold text-white">
                        {row.title}
                      </div>
                      <div className="text-xs text-zinc-400">{row.subtitle}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <span
                      className={`px-2.5 py-1 text-xs font-mono font-semibold border rounded ${badgeColor}`}
                    >
                      {row.dueLabel}
                    </span>

                    {row.car && (
                      <button
                        type="button"
                        onClick={() => onSelectCar(row.car!)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[var(--dmy-card)] text-[#F59E0B] border border-[#F59E0B]/40 rounded hover:bg-[#F59E0B]/10 cursor-pointer"
                      >
                        <Wrench className="w-3 h-3" />
                        <span>Deschide</span>
                      </button>
                    )}

                    {row.manualItem && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleDone(row.manualItem!.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[var(--dmy-card)] text-zinc-200 border border-white/15 rounded hover:border-emerald-400 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{row.manualItem.done ? 'Reactivează' : 'Rezolvat'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteManual(row.manualItem!.id)}
                          aria-label="Șterge alertă"
                          className="p-1.5 text-zinc-400 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
