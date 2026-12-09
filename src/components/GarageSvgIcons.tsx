import { useId } from 'react';
import {
  AUTO_ZONE_RECTS,
  BODY_TYPE_PATHS,
  TRUCK_AXLE_X,
  TRUCK_ZONE_RECTS,
} from '../data/catalog';
import { getCarBadgeFallback, getCarLogoUrl } from '../data/brandLogos';
import type { VehicleCategory } from '../types/garage';

// Crisp geometric vector emblems for common brands absent from webp logo bundle
function renderCustomVectorLogo(brandNorm: string) {
  if (brandNorm === 'dacia') {
    return (
      <svg viewBox="0 0 32 32" className="w-full h-full" aria-hidden="true">
        <rect width="32" height="32" rx="4" fill="#182B1E" />
        {/* Dacia Link Emblem */}
        <path
          d="M5 10 H12 L16 15 L20 10 H27 M5 22 H12 L16 17 L20 22 H27"
          fill="none"
          stroke="#E5E7EB"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (brandNorm === 'nissan') {
    return (
      <svg viewBox="0 0 32 32" className="w-full h-full" aria-hidden="true">
        <circle cx="16" cy="16" r="11" fill="none" stroke="#18181B" strokeWidth="2.4" />
        <rect x="3" y="13" width="26" height="6" rx="1" fill="#FFFFFF" />
        <text
          x="16"
          y="18"
          textAnchor="middle"
          fill="#18181B"
          fontSize="5.2"
          fontWeight="800"
          fontFamily="sans-serif"
        >
          NISSAN
        </text>
      </svg>
    );
  }
  if (brandNorm === 'daewoo') {
    return (
      <svg viewBox="0 0 32 32" className="w-full h-full" aria-hidden="true">
        <rect width="32" height="32" rx="4" fill="#0F2A5E" />
        <path
          d="M16 6 C12 10 8 15 8 19 C8 23 11.5 25 16 25 C20.5 25 24 23 24 19 C24 15 20 10 16 6 Z"
          fill="none"
          stroke="#E5E7EB"
          strokeWidth="2"
        />
        <path d="M16 7 V25 M11 16 L16 21 L21 16" stroke="#E5E7EB" strokeWidth="1.8" fill="none" />
      </svg>
    );
  }
  if (brandNorm === 'lada') {
    return (
      <svg viewBox="0 0 32 32" className="w-full h-full" aria-hidden="true">
        <ellipse cx="16" cy="16" rx="13" ry="8" fill="#1E3A8A" stroke="#D4D4D8" strokeWidth="1.5" />
        <path d="M9 19 L16 11 L23 19 Z" fill="#F4F4F5" />
      </svg>
    );
  }
  return null;
}

export function CarBrandBadge({
  brand,
  size = 'sm',
}: {
  brand: string;
  size?: 'sm' | 'md';
}) {
  const url = getCarLogoUrl(brand);
  const norm = String(brand || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  const vectorLogo = !url ? renderCustomVectorLogo(norm) : null;
  const fb = getCarBadgeFallback(brand);
  const dim = size === 'md' ? 'w-9 h-9' : 'w-6 h-6';

  if (url) {
    return (
      <span
        className={`${dim} inline-flex items-center justify-center rounded bg-white p-0.5 shrink-0 overflow-hidden`}
      >
        <img
          src={url}
          alt={brand}
          className="w-full h-full object-contain"
          loading="lazy"
        />
      </span>
    );
  }

  if (vectorLogo) {
    return (
      <span
        className={`${dim} inline-flex items-center justify-center rounded bg-white p-0.5 shrink-0 overflow-hidden`}
      >
        {vectorLogo}
      </span>
    );
  }

  return (
    <span
      className={`${dim} inline-flex items-center justify-center rounded text-[10px] font-bold tracking-tight shrink-0`}
      style={{ backgroundColor: fb.bg, color: fb.fg }}
    >
      {fb.abbr}
    </span>
  );
}

// Detailed window/glass cutout paths per body type for unmistakable automotive silhouettes
const BODY_WINDOWS: Record<string, string> = {
  Hatchback: 'M32 19 L43 11 H64 L71 19 Z',
  'Berlină': 'M29 19 L41 11 H65 L75 19 Z',
  Break: 'M24 19 L34 11 H66 L76 19 Z',
  SUV: 'M24 18 L34 9 H67 L76 18 Z',
  Pickup: 'M42 18 L48 10 H67 L75 18 Z',
  Monovolum: 'M22 18 L32 8 H68 L79 18 Z',
  Coupe: 'M34 19 L45 12 H64 L73 19 Z',
  Cabrio: 'M36 20 L44 13 H62 L69 20 Z',
  'Utilitară': 'M55 17 L60 9 H77 L84 17 Z',
};

export function BodyTypeSvg({
  type,
  width = 52,
  className = '',
}: {
  type: string;
  width?: number;
  className?: string;
}) {
  const path = BODY_TYPE_PATHS[type];
  if (!path) return null;
  const win = BODY_WINDOWS[type] || BODY_WINDOWS.Hatchback;
  const height = Math.round((width * 40) / 100);
  return (
    <svg
      viewBox="0 0 100 40"
      width={width}
      height={height}
      aria-hidden="true"
      className={className}
    >
      {/* Body shell */}
      <path d={path} fill="currentColor" opacity="0.92" />
      {/* Side window greenhouse */}
      <path d={win} fill="#0A0B0D" opacity="0.65" />
      {/* Beltline & Headlight accent */}
      <circle cx="89" cy="23" r="1.8" fill="#F59E0B" />
      <circle cx="9" cy="22" r="1.5" fill="#EF4444" />
      {/* Detailed wheels with alloy rims */}
      {[24, 76].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="31" r="7" fill="#09090B" stroke="currentColor" strokeWidth="1.8" />
          <circle cx={cx} cy="31" r="3.2" fill="#A1A1AA" />
          <circle cx={cx} cy="31" r="1.1" fill="#09090B" />
        </g>
      ))}
    </svg>
  );
}

export function MountZoneSvg({
  zone,
  vehicleKind,
  active = false,
}: {
  zone: string;
  vehicleKind: VehicleCategory;
  active?: boolean;
}) {
  const clipId = useId();
  const baseColor = active ? '#1F242D' : '#3F3F46';
  const accentColor = '#EF4444';

  if (vehicleKind !== 'auto') {
    const truckPath = 'M2 5H66V12H86L96 22V29H2Z';
    const axleX = zone.startsWith('Axa în plus') ? 50 : TRUCK_AXLE_X[zone];
    const rect = TRUCK_ZONE_RECTS[zone];
    const isTrack = zone.startsWith('Șenilă');
    const axles = [88, 66, 50, 34, 22, 10];

    return (
      <svg viewBox="0 0 100 40" width="58" height="23" aria-hidden="true" className="shrink-0">
        <path d={truckPath} fill={baseColor} />
        {/* Cab windshield */}
        <path d="M72 14 H84 L92 21 H72 Z" fill="#0A0B0D" opacity="0.65" />
        {axleX !== undefined && (
          <rect x={axleX - 7} y="0" width="14" height="40" rx="4" fill={accentColor} opacity="0.88" />
        )}
        {isTrack && (
          <rect x="4" y="22" width="92" height="15" rx="7" fill="none" stroke={accentColor} strokeWidth="3" />
        )}
        {rect && (
          <>
            <clipPath id={clipId}>
              <path d={truckPath} />
            </clipPath>
            <rect
              clipPath={`url(#${clipId})`}
              x={rect[0]}
              y={rect[1]}
              width={rect[2]}
              height={rect[3]}
              fill={accentColor}
              opacity="0.88"
            />
          </>
        )}
        {zone === 'Exterior' && (
          <path d={truckPath} fill="none" stroke={accentColor} strokeWidth="2.5" />
        )}
        {axleX === undefined && !isTrack && !rect && zone !== 'Exterior' && (
          <text
            x="40"
            y="21"
            textAnchor="middle"
            fill={accentColor}
            fontSize="14"
            fontWeight="800"
          >
            {zone === 'Stânga' ? '◀' : zone === 'Dreapta' ? '▶' : '⚡'}
          </text>
        )}
        {axles.map((cx) => (
          <g key={cx}>
            <circle
              cx={cx}
              cy="32"
              r="5"
              fill="#0A0B0D"
              stroke={active ? '#0A0B0D' : '#A1A1AA'}
              strokeWidth="1.8"
            />
            <circle cx={cx} cy="32" r="1.8" fill="#71717A" />
          </g>
        ))}
      </svg>
    );
  }

  const carPath = BODY_TYPE_PATHS.Hatchback;
  const rect = AUTO_ZONE_RECTS[zone];

  return (
    <svg viewBox="0 0 100 40" width="58" height="23" aria-hidden="true" className="shrink-0">
      <path d={carPath} fill={baseColor} />
      <path d={BODY_WINDOWS.Hatchback} fill="#0A0B0D" opacity="0.55" />
      {rect && (
        <>
          <clipPath id={clipId}>
            <path d={carPath} />
          </clipPath>
          <rect
            clipPath={`url(#${clipId})`}
            x={rect[0]}
            y={rect[1]}
            width={rect[2]}
            height={rect[3]}
            fill={accentColor}
            opacity="0.88"
          />
        </>
      )}
      {zone === 'Exterior' && (
        <path d={carPath} fill="none" stroke={accentColor} strokeWidth="2.5" />
      )}
      {!rect && zone !== 'Exterior' && (
        <text
          x="50"
          y="24"
          textAnchor="middle"
          fill={accentColor}
          fontSize="15"
          fontWeight="800"
        >
          {zone === 'Stânga' ? '◀' : zone === 'Dreapta' ? '▶' : '⚡'}
        </text>
      )}
      {[24, 76].map((cx) => (
        <g key={cx}>
          <circle
            cx={cx}
            cy="31"
            r="6.5"
            fill="#0A0B0D"
            stroke={active ? '#0A0B0D' : '#A1A1AA'}
            strokeWidth="1.8"
          />
          <circle cx={cx} cy="31" r="2.4" fill="#A1A1AA" />
        </g>
      ))}
    </svg>
  );
}

export function WheelChassisSvg({
  wheels,
}: {
  wheels: [number, number, number, number]; // [FS, FD, SS, SD]
}) {
  return (
    <svg
      viewBox="0 0 72 44"
      width="54"
      height="33"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Subtle car planform silhouette */}
      <rect x="10" y="9" width="50" height="26" rx="7" fill="#18181B" stroke="#3F3F46" strokeWidth="1" />
      {/* Axles & Driveshaft */}
      <line x1="20" y1="11" x2="20" y2="33" stroke="#71717A" strokeWidth="2" />
      <line x1="50" y1="11" x2="50" y2="33" stroke="#71717A" strokeWidth="2" />
      <line x1="20" y1="22" x2="50" y2="22" stroke="#71717A" strokeWidth="1.8" />
      {/* Direction arrow pointing right = Față */}
      <path d="M55 22 L65 22 M61 18.5 L65 22 L61 25.5" stroke="#F59E0B" strokeWidth="1.6" fill="none" />
      {/* FS */}
      <rect x="44" y="2" width="13" height="8" rx="2.5" fill={wheels[0] ? '#F59E0B' : '#27272A'} stroke={wheels[0] ? '#FBBF24' : '#52525B'} strokeWidth="1" />
      {/* FD */}
      <rect x="44" y="34" width="13" height="8" rx="2.5" fill={wheels[1] ? '#F59E0B' : '#27272A'} stroke={wheels[1] ? '#FBBF24' : '#52525B'} strokeWidth="1" />
      {/* SS */}
      <rect x="13" y="2" width="13" height="8" rx="2.5" fill={wheels[2] ? '#F59E0B' : '#27272A'} stroke={wheels[2] ? '#FBBF24' : '#52525B'} strokeWidth="1" />
      {/* SD */}
      <rect x="13" y="34" width="13" height="8" rx="2.5" fill={wheels[3] ? '#F59E0B' : '#27272A'} stroke={wheels[3] ? '#FBBF24' : '#52525B'} strokeWidth="1" />
    </svg>
  );
}
