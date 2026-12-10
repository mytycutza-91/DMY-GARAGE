import {
  DEFAULT_VEHICLE,
  LABOR_CATALOG,
  detectWheelPositions,
  getBrandsCatalogByKind,
  normalizePlateOrVin,
  normalizeText,
  guessCatalogIndex,
} from '../data/catalog';
import type {
  OfferDocPartLine,
  OfferDocument,
  PartLine,
  SavedCar,
  SavedCustomWork,
  VehicleForm,
  WorkItem,
} from '../types/garage';

export interface GenericPartInput {
  name: string;
  qty: number;
  zones: string[];
}

const EXTRA_PART_ALIASES: [RegExp, number][] = [
  [/suport.*trapez|bucsa.*trapez|suport.*brat/, 25],
  [/caren[aă]|semiarip/, -1],
  [/surub.*golire|buson.*baie|saiba.*buson|inel.*etansare.*buson/, -2],
  [/bielet[aă].*(antiruliu|stab)|antiruliu/, 4],
  [/cap.*(de )?bar[aă]/, 5],
  [/articulat.*axial|bielet[aă].*direct/, 18],
  [/bujii.*incand|incandesc/, 51],
  [/filtru.*(motorin|benzin|combustibil)/, 10],
  [/filtru.*(polen|habitaclu)/, 15],
  [/filtru.*aer/, 9],
  [/filtru.*ulei|ulei.*motor|ulei.*5w|ulei.*0w|ulei.*10w/, 7],
];

function normalizeZonesAndName(name: string, zones: string[]): string {
  const joined = `${name} ${zones.join(' ')}`;
  return joined
    .replace(/\bstg\b/gi, 'stanga')
    .replace(/\bst\./gi, 'stanga ')
    .replace(/\bdr\b/gi, 'dreapta')
    .replace(/\bdr\./gi, 'dreapta ')
    .replace(/\baxa\s+fata\b/gi, 'fata')
    .replace(/\baxa\s+spate\b/gi, 'spate');
}

function cleanPartLabel(rawName: string): string {
  // Remove trailing OEM code in parentheses added from Excel catalog, e.g. "Plăcuțe frână (GDB1957)"
  return rawName.replace(/\s*\([^)]{2,24}\)\s*$/, '').trim() || rawName.trim();
}

export function fromPartLines(parts: PartLine[]): GenericPartInput[] {
  return parts.map((p) => ({
    name: p.name,
    qty: p.qty || 1,
    zones: p.zones || [],
  }));
}

export function fromOfferPartLines(lines: OfferDocPartLine[]): GenericPartInput[] {
  return lines.map((l) => ({
    name: l.n,
    qty: l.q || 1,
    zones: l.z || [],
  }));
}

export function convertPartsToLaborItems(
  inputParts: GenericPartInput[],
  customWorks: Record<string, SavedCustomWork> = {},
  options?: { existingItems?: WorkItem[] }
): {
  items: WorkItem[];
  matchedCount: number;
  customCount: number;
  skippedHardwareCount: number;
} {
  const result: WorkItem[] = [];
  let matchedCount = 0;
  let customCount = 0;
  let skippedHardwareCount = 0;

  const hasExistingOilChange = (options?.existingItems || []).some(
    (x) => x.ci === 7 || /ulei/i.test(x.part)
  );
  const hasOilChangePart =
    hasExistingOilChange ||
    inputParts.some((p) =>
      /ulei.*motor|ulei.*5w|ulei.*0w|ulei.*10w|filtru.*ulei/.test(
        normalizeText(p.name)
      )
    );

  const upsertCatalogEntry = (
    ci: number,
    wheels: [number, number, number, number]
  ) => {
    const entry = LABOR_CATALOG[ci];
    if (!entry) return;
    const existingIdx = result.findIndex((x) => x.ci === ci);
    if (existingIdx >= 0) {
      if (result[existingIdx].pos === 'c') {
        result[existingIdx] = {
          ...result[existingIdx],
          c: result[existingIdx].c.map((v, k) => (v || wheels[k] ? 1 : 0)) as [
            number,
            number,
            number,
            number,
          ],
        };
      }
      return;
    }

    result.push({
      uid: `w_${Date.now()}_${result.length}_${Math.random().toString(36).slice(2, 6)}`,
      ci: entry.ci,
      part: entry.name,
      h: entry.hours,
      pos: entry.pos,
      grp: entry.grp,
      c: wheels,
      note: entry.note,
      cx: 0,
      ai: 0,
    });
    matchedCount += 1;
  };

  for (const part of inputParts) {
    const cleanName = cleanPartLabel(part.name);
    const norm = normalizeText(cleanName);
    const detectionSource = normalizeZonesAndName(cleanName, part.zones);

    // 1. Check extra aliases first
    let ci = -1;
    let forceCustom = false;
    for (const [regex, mappedCi] of EXTRA_PART_ALIASES) {
      if (regex.test(norm)) {
        if (mappedCi === -2 && hasOilChangePart) {
          // Drain plug / washer already included in "Ulei + filtru ulei"
          skippedHardwareCount += 1;
          ci = -2;
          break;
        }
        if (mappedCi === -1) {
          forceCustom = true;
          break;
        }
        ci = mappedCi;
        break;
      }
    }

    if (ci === -2) continue;

    // 2. Fall back to main catalog keyword matcher
    if (!forceCustom && ci < 0) {
      ci = guessCatalogIndex(cleanName);
    }

    if (ci >= 0 && LABOR_CATALOG[ci]) {
      const entry = LABOR_CATALOG[ci];
      const defaultAxle: [number, number, number, number] =
        entry.defaultAxle === 's' ? [0, 0, 1, 1] : [1, 1, 0, 0];
      let detectedWheels = detectWheelPositions(detectionSource, defaultAxle);

      if (part.qty >= 2 && detectedWheels.reduce((a, b) => a + b, 0) === 1) {
        if (detectedWheels[0] || detectedWheels[1]) detectedWheels = [1, 1, 0, 0];
        else if (detectedWheels[2] || detectedWheels[3]) detectedWheels = [0, 0, 1, 1];
      }

      upsertCatalogEntry(ci, detectedWheels);
      continue;
    }

    // 3. Check customWorks saved by user
    const customKey = Object.keys(customWorks).find(
      (k) => normalizeText(k).trim() === norm.trim() || normalizeText(customWorks[k].part).includes(norm.trim())
    );
    if (customKey) {
      const cw = customWorks[customKey];
      const existingCustom = result.find((x) => x.cu === customKey);
      if (!existingCustom) {
        result.push({
          uid: `cu_${Date.now()}_${result.length}_${Math.random().toString(36).slice(2, 6)}`,
          cu: customKey,
          part: cw.part,
          h: cw.h,
          pos: cw.pos,
          grp: cw.grp,
          c: detectWheelPositions(detectionSource, [1, 1, 0, 0]),
          note: cw.note,
          cx: 0,
          ai: 1,
        });
        matchedCount += 1;
      }
      continue;
    }

    // 4. Create clean custom labor line so no part is lost
    const isWheelZone = part.zones.some((z) =>
      /axa|fata|față|spate|stanga|stânga|dreapta/i.test(z)
    );
    const isMotorZone = part.zones.some((z) => /motor/i.test(z));
    const isSubZone = part.zones.some((z) => /jos|cutie/i.test(z));

    const label = `Înlocuire ${cleanName}`;
    if (!result.some((x) => normalizeText(x.part) === normalizeText(label))) {
      result.push({
        uid: `pt_w_${Date.now()}_${result.length}_${Math.random().toString(36).slice(2, 6)}`,
        part: label,
        h: 0.5,
        pos: isWheelZone ? 'c' : 'o',
        grp: isWheelZone ? 'roata' : isMotorZone ? 'capota' : isSubZone ? 'sub' : 'nimic',
        c: isWheelZone
          ? detectWheelPositions(detectionSource, [1, 1, 0, 0])
          : [1, 1, 0, 0],
        note: 'Generat automat din oferta de piese',
        cx: 0,
        ai: 1,
      });
      customCount += 1;
    }
  }

  reconcileDiscsAndPads(result);

  return {
    items: result,
    matchedCount,
    customCount,
    skippedHardwareCount,
  };
}

function reconcileDiscsAndPads(list: WorkItem[]): void {
  // Merge "Plăcuțe frână" (ci: 0) into "Discuri + plăcuțe frână" (ci: 1) on overlapping wheels
  const discsIdx = list.findIndex((x) => x.ci === 1);
  const padsIdx = list.findIndex((x) => x.ci === 0);
  if (discsIdx >= 0 && padsIdx >= 0) {
    const discsWheels = list[discsIdx].c;
    const remainingPads = list[padsIdx].c.map((v, k) =>
      v && !discsWheels[k] ? 1 : 0
    ) as [number, number, number, number];
    if (remainingPads.some((v) => v === 1)) {
      list[padsIdx] = { ...list[padsIdx], c: remainingPads };
    } else {
      list.splice(padsIdx, 1);
    }
  }
}

export function mergeLaborItems(
  existingItems: WorkItem[],
  incomingItems: WorkItem[]
): {
  items: WorkItem[];
  addedCount: number;
  mergedCount: number;
} {
  const merged: WorkItem[] = existingItems.map((it) => ({
    ...it,
    c: [...it.c] as [number, number, number, number],
  }));
  let addedCount = 0;
  let mergedCount = 0;

  for (const inc of incomingItems) {
    const matchIdx = merged.findIndex((cur) => {
      if (inc.ci !== undefined && inc.ci >= 0) return cur.ci === inc.ci;
      if (inc.cu) return cur.cu === inc.cu;
      return normalizeText(cur.part) === normalizeText(inc.part);
    });

    if (matchIdx >= 0) {
      if (merged[matchIdx].pos === 'c') {
        merged[matchIdx] = {
          ...merged[matchIdx],
          c: merged[matchIdx].c.map((v, k) => (v || inc.c[k] ? 1 : 0)) as [
            number,
            number,
            number,
            number,
          ],
        };
      }
      mergedCount += 1;
    } else {
      merged.push({
        ...inc,
        uid: `${inc.uid}_${merged.length}`,
        c: [...inc.c] as [number, number, number, number],
      });
      addedCount += 1;
    }
  }

  reconcileDiscsAndPads(merged);

  return {
    items: merged,
    addedCount,
    mergedCount,
  };
}

export function buildVehicleFormFromOffer(
  doc: OfferDocument,
  savedCars: SavedCar[],
  carId?: string | null
): { vehicle: VehicleForm; carId: string | null } {
  const plateN = normalizePlateOrVin(doc.plate);
  const vinN = normalizePlateOrVin(doc.vin);

  const matchedCar =
    (carId ? savedCars.find((c) => c.id === carId) : undefined) ||
    savedCars.find(
      (c) =>
        (plateN && normalizePlateOrVin(c.f.plate) === plateN) ||
        (vinN && normalizePlateOrVin(c.f.vin) === vinN)
    );

  if (matchedCar) {
    return {
      vehicle: {
        ...DEFAULT_VEHICLE,
        ...matchedCar.f,
        mileage: doc.odo || matchedCar.f.mileage || '',
        clientName: doc.cli || matchedCar.f.clientName || '',
      },
      carId: matchedCar.id,
    };
  }

  const vk = doc.vk === 'camion' || doc.vk === 'utilaj' ? doc.vk : 'auto';
  const catalog = getBrandsCatalogByKind(vk);
  const bm = (doc.bm || doc.car || '').trim();

  let detectedBrand = '__custom__';
  let detectedModel = '';
  let ownBrand = '';
  let ownModel = '';

  const brandCandidate = Object.keys(catalog).find((b) =>
    bm.toLowerCase().startsWith(b.toLowerCase())
  );

  if (brandCandidate) {
    detectedBrand = brandCandidate;
    const rest = bm.slice(brandCandidate.length).trim();
    const models = catalog[brandCandidate] || [];
    const modelCandidate = models.find((m) =>
      rest.toLowerCase().startsWith(m.toLowerCase())
    );
    if (modelCandidate) {
      detectedModel = modelCandidate;
    } else if (rest) {
      detectedModel = rest;
    }
  } else if (bm) {
    const parts = bm.split(/\s+/);
    ownBrand = parts[0] || '';
    ownModel = parts.slice(1).join(' ');
  }

  return {
    vehicle: {
      ...DEFAULT_VEHICLE,
      vk,
      brand: detectedBrand,
      model: detectedModel,
      ownBrand,
      ownModel,
      engine: doc.eng || '',
      year: doc.yr || '',
      drivetrain: doc.dt === '4x4' ? '4x4' : '4x2',
      plate: doc.plate || '',
      vin: doc.vin || '',
      gearbox: doc.gb === 'Manuală' || doc.gb === 'Automată' ? doc.gb : '',
      doors: doc.dr === '2/3' || doc.dr === '4/5' ? doc.dr : '',
      fuel:
        doc.fuel === 'Benzină' ||
        doc.fuel === 'Diesel' ||
        doc.fuel === 'Hybrid' ||
        doc.fuel === 'Electric'
          ? doc.fuel
          : '',
      bodyType: doc.bt || '',
      clientName: doc.cli || '',
      mileage: doc.odo || '',
      validUntil: doc.exp || '',
    },
    carId: null,
  };
}
