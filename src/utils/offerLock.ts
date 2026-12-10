import type { SavedOffer } from '../types/garage';

export const ACCEPTED_EDIT_WINDOW_MS = 72 * 60 * 60 * 1000;

export interface AcceptedLockInfo {
  isAccepted: boolean;
  statusLabel: 'Acceptată' | 'Achitată' | '';
  isLocked: boolean;
  acceptedAt: number;
  remainingMs: number;
  remainingLabel: string;
}

export function formatRemainingHours(ms: number): string {
  if (ms <= 0) return '0m';
  const totalMinutes = Math.ceil(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours >= 24) {
    return `${hours}h`;
  }
  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  return `${mins}m`;
}

export function getAcceptedLockInfo(
  offer: SavedOffer,
  nowMs = Date.now()
): AcceptedLockInfo {
  const isPaidInspection = offer.d.kind === 'co' && Boolean(offer.d.paid);
  const isAcceptedOffer = offer.d.kind !== 'co' && Boolean(offer.acc);

  if (!isPaidInspection && !isAcceptedOffer) {
    return {
      isAccepted: false,
      statusLabel: '',
      isLocked: false,
      acceptedAt: 0,
      remainingMs: 0,
      remainingLabel: '',
    };
  }

  const confirmedAt = isPaidInspection
    ? (offer.paidAt ?? offer.ts ?? 0)
    : (offer.accAt ?? offer.ts ?? 0);
  const elapsed = Math.max(0, nowMs - confirmedAt);
  const remainingMs = Math.max(0, ACCEPTED_EDIT_WINDOW_MS - elapsed);
  const isLocked = elapsed >= ACCEPTED_EDIT_WINDOW_MS;

  return {
    isAccepted: true,
    statusLabel: isPaidInspection ? 'Achitată' : 'Acceptată',
    isLocked,
    acceptedAt: confirmedAt,
    remainingMs,
    remainingLabel: isLocked ? 'Blocat (>72h)' : formatRemainingHours(remainingMs),
  };
}
