import { normalizePlateOrVin } from '../data/catalog';
import type { SavedOffer } from '../types/garage';

export interface PaidInspectionOption {
  key: string;
  offerId: string;
  label: string;
  date: string;
  price: number;
}

export interface VehiclePaidInspectionMatch {
  available: PaidInspectionOption[];
  alreadyUsed: PaidInspectionOption[];
}

export function getPayableKeysForInspection(o: SavedOffer): PaidInspectionOption[] {
  if (o.d.kind !== 'co') return [];
  const factor = o.d.t?.dsc && o.d.t.dp ? 1 - o.d.t.dp / 100 : 1;
  const out: PaidInspectionOption[] = [];

  const pricedChecks = (o.d.chkp || []).filter((chk) => chk.p > 0);
  if ((o.d.price || 0) > 0 || pricedChecks.length === 0) {
    const price = Math.round((o.d.price || 0) * factor);
    if (price > 0) {
      out.push({
        key: o.id,
        offerId: o.id,
        label: 'Constatare de bază',
        date: o.d.date,
        price,
      });
    }
  }

  pricedChecks.forEach((chk) => {
    const price = Math.round(chk.p * factor);
    if (price > 0) {
      out.push({
        key: `${o.id}|${chk.n}`,
        offerId: o.id,
        label: chk.n,
        date: o.d.date,
        price,
      });
    }
  });

  return out;
}

export function getVehiclePaidInspections(
  savedOffers: SavedOffer[],
  plate: string,
  vin: string,
  activeCarId?: string | null
): VehiclePaidInspectionMatch {
  const p = normalizePlateOrVin(plate);
  const v = normalizePlateOrVin(vin);
  if (!p && !v && !activeCarId) {
    return { available: [], alreadyUsed: [] };
  }

  // Build set of inspection keys already referenced by any existing labor offer
  const usedInSavedLabor = new Set<string>();
  savedOffers.forEach((of) => {
    if (of.d.kind === 'of' && Array.isArray(of.d.dedKeys)) {
      of.d.dedKeys.forEach((k) => usedInSavedLabor.add(k));
    }
  });

  const available: PaidInspectionOption[] = [];
  const alreadyUsed: PaidInspectionOption[] = [];

  savedOffers
    .filter((o) => {
      if (o.d.kind !== 'co' || !o.d.paid || o.freeNoCost || o.d.freeNoCost) return false;
      const plateMatch = p && normalizePlateOrVin(o.d.plate) === p;
      const vinMatch = v && normalizePlateOrVin(o.d.vin) === v;
      const carMatch = Boolean(activeCarId && o.carId && o.carId === activeCarId);
      return plateMatch || vinMatch || carMatch;
    })
    .forEach((o) => {
      const usedK = new Set(o.usedK || []);
      const options = getPayableKeysForInspection(o);
      options.forEach((opt) => {
        const isUsed =
          Boolean(o.used) || usedK.has(opt.key) || usedInSavedLabor.has(opt.key);
        if (isUsed) {
          alreadyUsed.push(opt);
        } else {
          available.push(opt);
        }
      });
    });

  return { available, alreadyUsed };
}
