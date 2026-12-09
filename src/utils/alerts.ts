import type { CustomAlertItem, SavedCar, SavedOffer } from '../types/garage';

export interface ComputedAlertRow {
  id: string;
  source: 'auto_car' | 'auto_offer' | 'manual';
  severity: 'danger' | 'warn' | 'ok';
  title: string;
  subtitle: string;
  dueLabel: string;
  sortScore: number; // smaller = more urgent
  car?: SavedCar;
  manualItem?: CustomAlertItem;
}

function daysUntilDate(isoDate?: string): number | null {
  if (!isoDate) return null;
  let targetMs = NaN;
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    targetMs = new Date(`${isoDate}T00:00:00`).getTime();
  } else if (/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(isoDate)) {
    const [d, m, y] = isoDate.split('.');
    targetMs = new Date(`${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}T00:00:00`).getTime();
  }
  if (Number.isNaN(targetMs)) return null;
  const todayMs = new Date(new Date().toDateString()).getTime();
  return Math.round((targetMs - todayMs) / 864e5);
}

export function buildWorkshopAlerts(
  cars: SavedCar[],
  offers: SavedOffer[],
  manualAlerts: CustomAlertItem[]
): ComputedAlertRow[] {
  const rows: ComputedAlertRow[] = [];

  cars.forEach((car) => {
    const x = car.x || {};
    const odo = Number(car.f.mileage) || 0;
    const carTag = `${car.f.plate || car.f.vin || 'Fără nr.'} · ${car.name}`;

    const pushDateAlert = (label: string, dateVal?: string) => {
      const days = daysUntilDate(dateVal);
      if (days === null) return;
      const severity: 'danger' | 'warn' | 'ok' =
        days < 0 ? 'danger' : days <= 30 ? 'warn' : 'ok';
      rows.push({
        id: `car_d_${car.id}_${label}`,
        source: 'auto_car',
        severity,
        title: `${label} — ${carTag}`,
        subtitle: car.f.clientName ? `Client: ${car.f.clientName}` : 'Vehicul salvat în garaj',
        dueLabel:
          days < 0
            ? `Expirat de ${-days} zile (${dateVal})`
            : days === 0
              ? `Expiră AZI (${dateVal})`
              : `În ${days} zile (${dateVal})`,
        sortScore: days,
        car,
      });
    };

    const pushKmAlert = (label: string, lastKm?: string, interval?: string) => {
      const k = Number(lastKm);
      const i = Number(interval);
      if (!k || !i) return;
      const rem = k + i - odo;
      const severity: 'danger' | 'warn' | 'ok' =
        rem < 0 ? 'danger' : rem <= 2000 ? 'warn' : 'ok';
      rows.push({
        id: `car_km_${car.id}_${label}`,
        source: 'auto_car',
        severity,
        title: `${label} (km) — ${carTag}`,
        subtitle: `Ultimul la ${k.toLocaleString('ro-RO')} km · Interval ${i.toLocaleString('ro-RO')} km`,
        dueLabel:
          rem < 0
            ? `Depășit cu ${(-rem).toLocaleString('ro-RO')} km`
            : `Mai are ${rem.toLocaleString('ro-RO')} km`,
        sortScore: Math.round(rem / 250),
        car,
      });
    };

    pushDateAlert('ITP', x.itp);
    pushDateAlert('RCA', x.rca);
    pushDateAlert('Rovinietă', x.rov);
    pushKmAlert('Revizie service', x.svcK, x.svcI);
    pushKmAlert('Distribuție', x.disK, x.disI);
  });

  offers
    .filter((o) => o.d.kind === 'of' && !o.acc)
    .slice(0, 15)
    .forEach((of) => {
      const dExp = daysUntilDate(of.d.exp);
      if (dExp !== null && dExp <= 14) {
        rows.push({
          id: `offer_${of.id}`,
          source: 'auto_offer',
          severity: dExp < 0 ? 'danger' : 'warn',
          title: `Ofertă neconfirmată — ${of.d.plate || of.d.bm}`,
          subtitle: `${of.d.cli || 'Client'} · Total ${of.d.t.tot.toLocaleString('ro-RO')} lei`,
          dueLabel:
            dExp < 0
              ? `Valabilitate expirată de ${-dExp} zile`
              : `Expiră în ${dExp} zile`,
          sortScore: dExp,
        });
      }
    });

  manualAlerts.forEach((m) => {
    const days = daysUntilDate(m.dueDate);
    const severity: 'danger' | 'warn' | 'ok' = m.done
      ? 'ok'
      : days !== null && days < 0
        ? 'danger'
        : days !== null && days <= 7
          ? 'warn'
          : 'ok';
    rows.push({
      id: `manual_${m.id}`,
      source: 'manual',
      severity,
      title: m.title,
      subtitle: [m.category, m.plateOrCar, m.note].filter(Boolean).join(' · '),
      dueLabel: m.done
        ? 'Rezolvat'
        : days !== null
          ? days < 0
            ? `Depășit cu ${-days} zile (${m.dueDate})`
            : days === 0
              ? `Termen AZI (${m.dueDate})`
              : `În ${days} zile (${m.dueDate})`
          : m.dueDate || 'Fără termen fix',
      sortScore: m.done ? 99999 : days ?? 60,
      manualItem: m,
    });
  });

  return rows.sort((a, b) => a.sortScore - b.sortScore);
}

export function countUrgentAlerts(
  cars: SavedCar[],
  offers: SavedOffer[],
  manualAlerts: CustomAlertItem[]
): number {
  return buildWorkshopAlerts(cars, offers, manualAlerts).filter(
    (r) => !r.manualItem?.done && (r.severity === 'danger' || r.severity === 'warn')
  ).length;
}
