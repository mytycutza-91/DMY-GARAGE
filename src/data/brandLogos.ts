import logosRaw from './brandLogos.json';

interface BrandLogosBundle {
  carLogos: Record<string, string>;
  manufacturerLogos: Record<string, string>;
  brandColors: Record<string, [string, string, string]>;
}

const bundle = logosRaw as unknown as BrandLogosBundle;

export const CAR_LOGOS = bundle.carLogos;
export const MANUFACTURER_LOGOS = bundle.manufacturerLogos;
export const BRAND_COLORS = bundle.brandColors;

const BRAND_ALIASES: Record<string, string> = {
  'john deere': 'deere',
  'new holland': 'holland',
  'land rover': 'land',
  'alfa romeo': 'alfa',
  'deutz fahr': 'deutz',
  'massey ferguson': 'massey',
  'caterpillar': 'cat',
  'mercedes benz': 'mercedes',
  'aston martin': 'aston',
  'rolls royce': 'rolls',
  'dacia': 'dacia',
};

function normalizeKey(name: string): string {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getCarLogoUrl(brandName: string): string | null {
  const norm = normalizeKey(brandName);
  if (!norm) return null;
  if (CAR_LOGOS[norm]) return CAR_LOGOS[norm];
  if (BRAND_ALIASES[norm] && CAR_LOGOS[BRAND_ALIASES[norm]]) {
    return CAR_LOGOS[BRAND_ALIASES[norm]];
  }
  const firstWord = norm.split(' ')[0];
  if (CAR_LOGOS[firstWord]) return CAR_LOGOS[firstWord];
  for (const key of Object.keys(CAR_LOGOS)) {
    if (norm.startsWith(key) || key.startsWith(norm)) {
      return CAR_LOGOS[key];
    }
  }
  return null;
}

export function getCarBadgeFallback(
  brandName: string
): { abbr: string; bg: string; fg: string } {
  const norm = normalizeKey(brandName);
  const firstWord = norm.split(' ')[0];
  const alias = BRAND_ALIASES[norm];
  const found = BRAND_COLORS[norm] || (alias && BRAND_COLORS[alias]) || BRAND_COLORS[firstWord];
  if (found) {
    return { abbr: found[0], bg: found[1], fg: found[2] };
  }
  return {
    abbr: brandName.slice(0, 2).toUpperCase() || '?',
    bg: '#27272A',
    fg: '#F4F4F5',
  };
}

export function findManufacturerLogoKey(name: string): string | null {
  const clean = String(name || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]/g, '');
  if (clean.length < 3) return null;

  const keys = Object.keys(MANUFACTURER_LOGOS);
  for (const k of keys) {
    const kn = k
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Z0-9]/g, '');
    if (kn === clean) return k;
  }
  for (const k of keys) {
    const kn = k
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Z0-9]/g, '');
    if (kn.startsWith(clean) || (clean.startsWith(kn) && kn.length >= 3)) {
      return k;
    }
  }
  return null;
}
