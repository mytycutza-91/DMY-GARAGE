import * as XLSX from 'xlsx';
import { MOUNT_ZONES_AUTO } from '../data/catalog';
import type { ImportedCatalogPart } from '../types/garage';

export interface ExcelColumnSpec {
  key: keyof ExcelColumnMapping;
  header: string;
  required: boolean;
  example: string;
  description: string;
}

export interface ExcelColumnMapping {
  name: number;
  code: number;
  manufacturer: number;
  unitNet: number;
  defaultQty: number;
  zones: number;
  note: number;
}

export const EXCEL_TEMPLATE_COLUMNS: ExcelColumnSpec[] = [
  {
    key: 'name',
    header: 'Denumire piesă',
    required: true,
    example: 'Plăcuțe frână față',
    description: 'Numele piesei (coloană obligatorie)',
  },
  {
    key: 'code',
    header: 'Cod piesă',
    required: false,
    example: 'GDB1957',
    description: 'Cod OEM sau cod furnizor',
  },
  {
    key: 'manufacturer',
    header: 'Producător',
    required: false,
    example: 'TRW',
    description: 'Marca piesei (ex: Bosch, TRW, ATE, Mann)',
  },
  {
    key: 'unitNet',
    header: 'Preț achiziție fără TVA',
    required: false,
    example: '145.50',
    description: 'Preț unitar în lei fără TVA (ex: 145.50)',
  },
  {
    key: 'defaultQty',
    header: 'Cantitate',
    required: false,
    example: '1',
    description: 'Cantitate implicită (implicit 1)',
  },
  {
    key: 'zones',
    header: 'Zonă montaj',
    required: false,
    example: 'Axa față, Față',
    description: 'Opțional, separate prin virgulă (ex: Față, Spate, Motor, Cutie)',
  },
  {
    key: 'note',
    header: 'Observații',
    required: false,
    example: 'Set 4 bucăți cu senzor uzură',
    description: 'Detalii interne opționale',
  },
];

const ALL_KNOWN_ZONES = Array.from(
  new Set([
    ...MOUNT_ZONES_AUTO,
    'Axa motrică',
    'Remorcă axa 1',
    'Remorcă axa 2',
    'Remorcă axa 3',
    'Șenilă stânga',
    'Șenilă dreapta',
    'Cabină',
  ])
);

function normText(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const KNOWN_ZONE_MAP = new Map<string, string>(
  ALL_KNOWN_ZONES.map((z) => [normText(z), z])
);

function parseZonesCell(raw: unknown): string[] {
  const str = String(raw ?? '').trim();
  if (!str) return [];
  const parts = str
    .split(/[,;|/]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const part of parts) {
    const matched = KNOWN_ZONE_MAP.get(normText(part));
    const val = matched || part;
    if (val && !out.includes(val)) out.push(val);
  }
  return out;
}

function parsePriceOrQty(raw: unknown, fallback: number): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw >= 0 ? raw : fallback;
  }
  const str = String(raw ?? '').trim();
  if (!str) return fallback;
  // Strip currency words like "lei", "ron", spaces
  let cleaned = str.replace(/[^\d.,-]/g, '');
  if (!cleaned) return fallback;
  // Handle both "1.250,50" and "145,50" and "145.50"
  if (cleaned.includes(',') && cleaned.includes('.')) {
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (cleaned.includes(',')) {
    cleaned = cleaned.replace(',', '.');
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) / 100 : fallback;
}

function detectColumnMapping(headers: string[]): ExcelColumnMapping {
  const mapping: ExcelColumnMapping = {
    name: -1,
    code: -1,
    manufacturer: -1,
    unitNet: -1,
    defaultQty: -1,
    zones: -1,
    note: -1,
  };

  headers.forEach((rawH, idx) => {
    const h = normText(rawH);
    if (!h) return;

    if (
      mapping.name === -1 &&
      (h === 'denumire piesa' ||
        h === 'denumire' ||
        h === 'piesa' ||
        h === 'articol' ||
        h === 'produs' ||
        h === 'descriere' ||
        h === 'name' ||
        h === 'part' ||
        h.includes('denumire'))
    ) {
      mapping.name = idx;
      return;
    }

    if (
      mapping.code === -1 &&
      (h === 'cod piesa' ||
        h === 'cod' ||
        h === 'cod oem' ||
        h === 'oem' ||
        h === 'sku' ||
        h === 'reper' ||
        h === 'referinta' ||
        h === 'code' ||
        h.includes('cod '))
    ) {
      mapping.code = idx;
      return;
    }

    if (
      mapping.manufacturer === -1 &&
      (h === 'producator' ||
        h === 'marca' ||
        h === 'brand' ||
        h === 'manufacturer' ||
        h === 'furnizor' ||
        h.includes('producat'))
    ) {
      mapping.manufacturer = idx;
      return;
    }

    if (
      mapping.unitNet === -1 &&
      (h.includes('pret') ||
        h.includes('cost') ||
        h.includes('valoare') ||
        h.includes('price') ||
        h === 'achizitie' ||
        h === 'net')
    ) {
      mapping.unitNet = idx;
      return;
    }

    if (
      mapping.defaultQty === -1 &&
      (h === 'cantitate' ||
        h === 'cant' ||
        h === 'buc' ||
        h === 'bucati' ||
        h === 'stoc' ||
        h === 'qty' ||
        h.includes('cantit'))
    ) {
      mapping.defaultQty = idx;
      return;
    }

    if (
      mapping.zones === -1 &&
      (h.includes('zona') ||
        h.includes('pozitie') ||
        h.includes('montaj') ||
        h === 'loc' ||
        h === 'zone')
    ) {
      mapping.zones = idx;
      return;
    }

    if (
      mapping.note === -1 &&
      (h.includes('observat') ||
        h === 'note' ||
        h === 'nota' ||
        h === 'detalii' ||
        h === 'mentiuni')
    ) {
      mapping.note = idx;
    }
  });

  return mapping;
}

export interface ParsedExcelSheetResult {
  sheetName: string;
  items: ImportedCatalogPart[];
  skippedRows: number;
  headerRowIndex: number;
  detectedHeaders: string[];
  mapping: ExcelColumnMapping;
}

export interface ParsedExcelWorkbook {
  workbook: XLSX.WorkBook;
  sheetNames: string[];
  initialResult: ParsedExcelSheetResult;
}

export function parseWorkbookSheet(
  workbook: XLSX.WorkBook,
  sheetName: string
): ParsedExcelSheetResult {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    return {
      sheetName,
      items: [],
      skippedRows: 0,
      headerRowIndex: 0,
      detectedHeaders: [],
      mapping: {
        name: -1,
        code: -1,
        manufacturer: -1,
        unitNet: -1,
        defaultQty: -1,
        zones: -1,
        note: -1,
      },
    };
  }

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (rows.length === 0) {
    return {
      sheetName,
      items: [],
      skippedRows: 0,
      headerRowIndex: 0,
      detectedHeaders: [],
      mapping: {
        name: -1,
        code: -1,
        manufacturer: -1,
        unitNet: -1,
        defaultQty: -1,
        zones: -1,
        note: -1,
      },
    };
  }

  // Scan the first 8 rows to locate the header row (handles title rows above headers)
  let headerRowIndex = 0;
  let bestMapping = detectColumnMapping(rows[0].map((c) => String(c ?? '')));
  let bestScore = Object.values(bestMapping).filter((v) => v >= 0).length;

  for (let i = 1; i < Math.min(8, rows.length); i++) {
    const candidate = detectColumnMapping(rows[i].map((c) => String(c ?? '')));
    const score = Object.values(candidate).filter((v) => v >= 0).length;
    if (score > bestScore) {
      bestScore = score;
      bestMapping = candidate;
      headerRowIndex = i;
    }
  }

  // Fallback if Excel has no recognizable header row: assume standard column order
  const hasExplicitHeaders = bestMapping.name >= 0 || bestScore >= 2;
  const mapping: ExcelColumnMapping = hasExplicitHeaders
    ? bestMapping
    : {
        name: 0,
        code: 1,
        manufacturer: 2,
        unitNet: 3,
        defaultQty: 4,
        zones: 5,
        note: 6,
      };

  const detectedHeaders = (rows[headerRowIndex] || []).map((c) => String(c ?? '').trim());
  const dataStartIndex = hasExplicitHeaders ? headerRowIndex + 1 : 0;

  const items: ImportedCatalogPart[] = [];
  let skippedRows = 0;
  const now = Date.now();

  for (let r = dataStartIndex; r < rows.length; r++) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;
    const cell = (idx: number) => (idx >= 0 && idx < row.length ? row[idx] : '');

    const rawName = String(cell(mapping.name) ?? '').trim();
    if (!rawName) {
      const hasAnyValue = row.some((v) => String(v ?? '').trim() !== '');
      if (hasAnyValue) skippedRows += 1;
      continue;
    }

    const code = String(cell(mapping.code) ?? '').trim();
    const manufacturer = String(cell(mapping.manufacturer) ?? '').trim();
    const unitNet = parsePriceOrQty(cell(mapping.unitNet), 0);
    const qtyRaw = parsePriceOrQty(cell(mapping.defaultQty), 1);
    const defaultQty = qtyRaw > 0 ? qtyRaw : 1;
    const zones = parseZonesCell(cell(mapping.zones));
    const note = String(cell(mapping.note) ?? '').trim();

    items.push({
      id: `cat_${now}_${r}_${Math.random().toString(36).slice(2, 6)}`,
      name: rawName,
      code,
      manufacturer,
      unitNet,
      defaultQty,
      zones,
      note: note || undefined,
      updatedAt: now,
    });
  }

  return {
    sheetName,
    items,
    skippedRows,
    headerRowIndex,
    detectedHeaders,
    mapping,
  };
}

export async function parsePartsExcelFile(file: File): Promise<ParsedExcelWorkbook> {
  const buf = await file.arrayBuffer();
  const workbook = XLSX.read(buf, { type: 'array' });
  const sheetNames = workbook.SheetNames || [];
  const firstSheet = sheetNames[0] || '';
  const initialResult = parseWorkbookSheet(workbook, firstSheet);

  return {
    workbook,
    sheetNames,
    initialResult,
  };
}

export function downloadPartsExcelTemplate(): void {
  const headers = EXCEL_TEMPLATE_COLUMNS.map((c) => c.header);
  const sampleRows = [
    [
      'Plăcuțe frână față',
      'GDB1957',
      'TRW',
      145.5,
      1,
      'Axa față, Față',
      'Set 4 bucăți cu senzor uzură',
    ],
    [
      'Discuri frână față ventilate',
      '24.0128-0254.1',
      'ATE',
      210,
      2,
      'Axa față',
      'Preț pe bucată',
    ],
    ['Filtru ulei motor', 'HU 7008 z', 'Mann', 42, 1, 'Motor', 'Cu garnitură'],
    ['Kit distribuție + pompă apă', 'CT1139WP1', 'Contitech', 485, 1, 'Motor', ''],
    ['Baterie auto 12V 74Ah', 'E11', 'Varta', 390, 1, 'Electric', 'Garanție 24 luni'],
  ];

  const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
  ws['!cols'] = [
    { wch: 30 },
    { wch: 18 },
    { wch: 16 },
    { wch: 24 },
    { wch: 12 },
    { wch: 22 },
    { wch: 30 },
  ];

  const guideRows = [
    ['Coloană Excel', 'Obligatorie?', 'Exemplu', 'Explicație'],
    ...EXCEL_TEMPLATE_COLUMNS.map((c) => [
      c.header,
      c.required ? 'DA' : 'Opțional',
      c.example,
      c.description,
    ]),
  ];
  const guideWs = XLSX.utils.aoa_to_sheet(guideRows);
  guideWs['!cols'] = [{ wch: 26 }, { wch: 14 }, { wch: 26 }, { wch: 48 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Piese');
  XLSX.utils.book_append_sheet(wb, guideWs, 'Instructiuni format');

  XLSX.writeFile(wb, 'model-piese-dmy-garage.xlsx');
}
