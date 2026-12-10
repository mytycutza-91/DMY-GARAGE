import type { ComputedAlertRow } from './alerts';

const PREF_KEY = 'dmy_phone_notif_enabled';
const SENT_DAY_KEY = 'dmy_phone_notified_day_v1';
const CHANNEL_ID = 'dmy_alerts';

export type PhoneNotifPermission = 'granted' | 'denied' | 'default' | 'unsupported';

interface CapacitorLocalNotifScheduleItem {
  id: number;
  title: string;
  body: string;
  channelId?: string;
  smallIcon?: string;
  schedule?: {
    at: Date;
    allowWhileIdle?: boolean;
  };
  extra?: Record<string, unknown>;
}

interface CapacitorLocalNotificationsPlugin {
  checkPermissions(): Promise<{ display: string }>;
  requestPermissions(): Promise<{ display: string }>;
  createChannel?(channel: {
    id: string;
    name: string;
    description?: string;
    importance?: number;
    visibility?: number;
  }): Promise<void>;
  schedule(options: { notifications: CapacitorLocalNotifScheduleItem[] }): Promise<void>;
  getPending?(): Promise<{ notifications: { id: number }[] }>;
  cancel?(options: { notifications: { id: number }[] }): Promise<void>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: {
    LocalNotifications?: CapacitorLocalNotificationsPlugin;
  };
}

function getCapacitor(): CapacitorGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

export function getCapacitorLocalNotifications(): CapacitorLocalNotificationsPlugin | null {
  const cap = getCapacitor();
  return cap?.Plugins?.LocalNotifications ?? null;
}

export function isCapacitorNativeAndroid(): boolean {
  const cap = getCapacitor();
  return Boolean(cap?.isNativePlatform?.() && getCapacitorLocalNotifications());
}

export function loadPhoneNotifEnabled(): boolean {
  try {
    return window.localStorage.getItem(PREF_KEY) === '1';
  } catch {
    return false;
  }
}

export function savePhoneNotifEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(PREF_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

export async function getPhoneNotificationStatus(): Promise<PhoneNotifPermission> {
  const nativePlugin = getCapacitorLocalNotifications();
  if (nativePlugin) {
    try {
      const res = await nativePlugin.checkPermissions();
      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
      return 'default';
    } catch {
      return 'default';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission as PhoneNotifPermission;
}

export async function requestPhoneNotificationPermission(): Promise<boolean> {
  const nativePlugin = getCapacitorLocalNotifications();
  if (nativePlugin) {
    try {
      const current = await nativePlugin.checkPermissions();
      if (current.display === 'granted') return true;
      const req = await nativePlugin.requestPermissions();
      return req.display === 'granted';
    } catch {
      return false;
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    const res = await Notification.requestPermission();
    return res === 'granted';
  } catch {
    return false;
  }
}

function hashPositiveInt(input: string, baseOffset = 1000): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (Math.imul(31, h) + input.charCodeAt(i)) | 0;
  }
  return baseOffset + (Math.abs(h) % 90000000);
}

function todayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function loadSentToday(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SENT_DAY_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as { date?: string; ids?: string[] };
    if (parsed.date !== todayKey() || !Array.isArray(parsed.ids)) {
      return new Set();
    }
    return new Set(parsed.ids);
  } catch {
    return new Set();
  }
}

function saveSentToday(ids: Set<string>): void {
  try {
    window.localStorage.setItem(
      SENT_DAY_KEY,
      JSON.stringify({ date: todayKey(), ids: Array.from(ids) })
    );
  } catch {
    // Ignore storage errors
  }
}

async function ensureCapacitorChannel(plugin: CapacitorLocalNotificationsPlugin): Promise<void> {
  if (!plugin.createChannel) return;
  try {
    await plugin.createChannel({
      id: CHANNEL_ID,
      name: 'Alerte DMY Garage',
      description: 'Termene ITP, RCA, Rovinietă, Service și Distribuție',
      importance: 4,
      visibility: 1,
    });
  } catch {
    // Ignore channel errors on Android < 8
  }
}

async function postSingleBrowserNotification(
  title: string,
  body: string,
  tag: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const opts: NotificationOptions & { vibrate?: number[] } = {
    body,
    tag,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    vibrate: [200, 100, 200],
    data: { url: '/?tab=alerter' },
  };

  if ('serviceWorker' in navigator) {
    try {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
      ]);
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, opts);
        return true;
      }
    } catch {
      // Fallback below
    }
  }

  try {
    new Notification(title, opts);
    return true;
  } catch {
    return false;
  }
}

export async function pushAlertsToPhoneBar(
  alerts: ComputedAlertRow[],
  options?: { force?: boolean }
): Promise<{ sent: number; reason?: string }> {
  const force = Boolean(options?.force);
  const status = await getPhoneNotificationStatus();
  if (status === 'unsupported') {
    return { sent: 0, reason: 'unsupported' };
  }
  if (status !== 'granted') {
    return { sent: 0, reason: 'permission' };
  }

  const urgent = alerts.filter(
    (a) => !a.manualItem?.done && (a.severity === 'danger' || a.severity === 'warn')
  );

  const sentSet = loadSentToday();
  const toSend = force ? urgent : urgent.filter((a) => !sentSet.has(a.id));

  const nativePlugin = getCapacitorLocalNotifications();

  if (toSend.length === 0) {
    if (!force) return { sent: 0 };

    const testTitle = 'DMY Garage — Notificări telefon active';
    const testBody =
      urgent.length === 0
        ? 'Nu ai scadențe expirate sau urgente azi. Alertele viitoare vor apărea direct aici.'
        : `Există ${urgent.length} alerte active în Alerter Service.`;

    if (nativePlugin) {
      await ensureCapacitorChannel(nativePlugin);
      await nativePlugin.schedule({
        notifications: [
          {
            id: 9991,
            title: testTitle,
            body: testBody,
            channelId: CHANNEL_ID,
            schedule: { at: new Date(Date.now() + 800), allowWhileIdle: true },
          },
        ],
      });
      return { sent: 1 };
    }

    const ok = await postSingleBrowserNotification(testTitle, testBody, 'dmy-test-active');
    return { sent: ok ? 1 : 0 };
  }

  const maxIndividual = toSend.length > 5 ? 4 : toSend.length;
  const itemsToDeliver = toSend.slice(0, maxIndividual);
  const overflow = toSend.length - itemsToDeliver.length;

  const payloads = itemsToDeliver.map((a) => ({
    id: hashPositiveInt(a.id, 1000),
    tag: `dmy_${a.id}`,
    title: `${a.severity === 'danger' ? 'URGENT' : 'În curând'}: ${a.title}`,
    body: `${a.dueLabel}${a.subtitle ? ` · ${a.subtitle}` : ''}`,
  }));

  if (overflow > 0) {
    payloads.push({
      id: 9992,
      tag: 'dmy_overflow_summary',
      title: `DMY Garage: +${overflow} alte alerte urgente`,
      body: 'Deschide Alerter Service pentru lista completă de scadențe.',
    });
  }

  let sentCount = 0;

  if (nativePlugin) {
    try {
      await ensureCapacitorChannel(nativePlugin);
      const baseTime = Date.now() + 500;
      await nativePlugin.schedule({
        notifications: payloads.map((p, idx) => ({
          id: p.id,
          title: p.title,
          body: p.body,
          channelId: CHANNEL_ID,
          schedule: {
            at: new Date(baseTime + idx * 350),
            allowWhileIdle: true,
          },
        })),
      });
      sentCount = payloads.length;
    } catch {
      sentCount = 0;
    }
  } else {
    for (const p of payloads) {
      const ok = await postSingleBrowserNotification(p.title, p.body, p.tag);
      if (ok) sentCount += 1;
    }
  }

  if (sentCount > 0) {
    toSend.forEach((a) => sentSet.add(a.id));
    saveSentToday(sentSet);
  }

  return { sent: sentCount };
}

export async function syncScheduledPhoneNotifications(
  alerts: ComputedAlertRow[]
): Promise<void> {
  const nativePlugin = getCapacitorLocalNotifications();
  if (!nativePlugin) return;

  const status = await getPhoneNotificationStatus();
  if (status !== 'granted') return;

  await ensureCapacitorChannel(nativePlugin);

  try {
    if (nativePlugin.getPending && nativePlugin.cancel) {
      const pending = await nativePlugin.getPending();
      const futureIds = (pending.notifications || []).filter((n) => n.id >= 100000);
      if (futureIds.length > 0) {
        await nativePlugin.cancel({ notifications: futureIds });
      }
    }

    const nowMs = Date.now();
    const scheduled: CapacitorLocalNotifScheduleItem[] = [];

    for (const row of alerts) {
      if (row.manualItem?.done || !row.dueIsoDate) continue;
      const [yy, mm, dd] = row.dueIsoDate.split('-').map(Number);
      if (!yy || !mm || !dd) continue;

      const dueAt = new Date(yy, mm - 1, dd, 9, 0, 0, 0);
      if (dueAt.getTime() > nowMs + 60000) {
        scheduled.push({
          id: hashPositiveInt(`${row.id}_due`, 100000),
          title: `Scadent AZI: ${row.title}`,
          body: row.subtitle || row.dueLabel,
          channelId: CHANNEL_ID,
          schedule: { at: dueAt, allowWhileIdle: true },
        });
      }

      const preAt = new Date(yy, mm - 1, dd - 7, 9, 0, 0, 0);
      if (preAt.getTime() > nowMs + 60000) {
        scheduled.push({
          id: hashPositiveInt(`${row.id}_pre7`, 200000),
          title: `În 7 zile: ${row.title}`,
          body: `${row.dueLabel}${row.subtitle ? ` · ${row.subtitle}` : ''}`,
          channelId: CHANNEL_ID,
          schedule: { at: preAt, allowWhileIdle: true },
        });
      }
    }

    if (scheduled.length > 0) {
      await nativePlugin.schedule({
        notifications: scheduled.slice(0, 40),
      });
    }
  } catch {
    // Ignore native scheduling failures gracefully
  }
}
