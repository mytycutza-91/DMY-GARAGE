import { useState, type ChangeEvent } from 'react';
import { Camera, FileText, Printer, Upload } from 'lucide-react';
import type { SchematicPdfCategory, SchematicPdfEntry } from '../types/garage';
import { putSchematicPdf } from '../utils/storage';
import { CarBrandBadge } from './GarageSvgIcons';
import {
  SchematicPrintModal,
  type PrintableSchematicData,
} from './SchematicPrintModal';

type RnEngineId = 'r9m' | 'k9k' | 'm9r' | 'k4m' | 'h5ft';
type RnSysMode = 'upc_ipdm' | 'allmode_trans';

interface RnEngineSpec {
  id: RnEngineId;
  tabLabel: string;
  title: string;
  models: string;
  tools: string;
  torques: { label: string; value: string }[];
  steps: string[];
}

const RN_ENGINES: RnEngineSpec[] = [
  {
    id: 'r9m',
    tabLabel: '1.6 dCi (R9M · VKML 86003)',
    title: 'Distribuție pe lanț Nissan / Renault 1.6 dCi (R9M · Kit VKML 86003)',
    models: 'Nissan Qashqai J11 / X-Trail T32 · Renault Megane / Kadjar / Scenic / Talisman / Trafic III · Mercedes OM622',
    tools: 'Riglă axe came MOT 1969 + Dorn PMS arbore cotit MOT 1970 + Cală pinion despicat admisie MOT 1773',
    torques: [
      { label: 'Fulie vibrochen (șurub NOU! cu blocator)', value: '80 Nm + 85° – 150° (conform cutie)' },
      { label: 'Pinion ax came evacuare (pe lanț)', value: '10 Nm + 40° (±6°)' },
      { label: 'Pinion despicat ax admisie (MOT 1773)', value: '20 Nm + 35° (±6°)' },
      { label: 'Șuruburi patine ghidaj / întinzător', value: '5 Nm → 25 Nm / 10 Nm (întinzător)' },
    ],
    steps: [
      'Arhitectură specifică R9M (kit SKF VKML 86003, 106 zale): pe lanțul principal există UN singur pinion mare sus (evacuare) și UN singur pinion jos (vibrochen); al doilea ax cu came (admisia) este antrenat intern prin roți dințate cu arc!',
      'Calează vibrochenul la PMS cu dornul MOT 1970 și aliniază cele două axe cu came în spate cu rigla MOT 1969. Dacă demontezi pinionul despicat de pe admisie, pretensionază cele două jumătăți în menghină cu MOT 1773.',
      'Montează lanțul nou aliniind cele 2 zale arămii de sus exact pe punctul de pe pinionul mare superior (ora 2–3) și zala arămie de jos pe semnul pinionului de arbore cotit (canalul de pană sus).',
      'Montează patina mobilă (stânga) și patina fixă (dreapta) la 5 Nm apoi 25 Nm, fixează întinzătorul hidraulic la 10 Nm și scoate siguranța.',
      'Verifică și lanțul inferior al pompei de ulei; degresează perfect capacul de aluminiu și aplică cordon continuu de silicon etanșant (etanșare uscată la simering PTFE).',
    ],
  },
  {
    id: 'k9k',
    tabLabel: '1.5 dCi (K9K)',
    title: 'Distribuție Renault / Dacia / Nissan 1.5 dCi (K9K)',
    models: 'Dacia Logan/Sandero/Duster · Renault Clio/Megane/Kangoo · Nissan Qashqai/Juke/Note',
    tools: 'Dorn arbore cotit MOT 1489 (69.5 mm) + șurub blocare ax cu came M8',
    torques: [
      { label: 'Șurub fulie vibrochen (NOI! fără pană)', value: '120 Nm + 95°' },
      { label: 'Piuliță rolă întinzătoare', value: '25 – 27 Nm' },
      { label: 'Pinion ax came (3× M6 / central)', value: '14 Nm / 30 Nm + 86°' },
      { label: 'Pompă apă (8× M6)', value: '12 Nm' },
    ],
    steps: [
      'Atenție critică: majoritatea motoarelor K9K au pinionul de vibrochen FĂRĂ pană — calează cu MOT 1489 și blochează volanta cu levier înainte de a desface fulia accesoriilor!',
      'Adu motorul la PMS (ax came blocat cu șurubul M8 în chiulasă, brațul vibrochenului sprijinit pe dornul MOT 1489).',
      'Aliniază cele 2 marcaje albe de pe cureaua nouă cu punctele de pe pinionul axului cu came și pinionul pompei de injecție HPFP.',
      'Întinde rola excentrică în sens ANTIORAR până când acul ajunge în mijlocul ferestrei, apoi strânge piulița la 27 Nm.',
      'Scoate dornurile, rotește 2 ture manual și verifică reintrarea lină a dornului MOT 1489 și a șurubului M8.',
    ],
  },
  {
    id: 'm9r',
    tabLabel: '2.0 dCi (M9R)',
    title: 'Distribuție pe lanț Nissan / Renault 2.0 dCi (M9R)',
    models: 'Nissan Qashqai / X-Trail / Primastar · Renault Laguna / Espace / Koleos / Trafic II',
    tools: 'Riglă axe cu came MOT 1769 + Dorn PMS arbore cotit MOT 1770 + Cală pinion admisie MOT 1773',
    torques: [
      { label: 'Șurub central fulie vibrochen (M9R)', value: '150 Nm + 115° (șurub nou)' },
      { label: 'Șuruburi patine / ghidaje lanț', value: '22 – 25 Nm' },
      { label: 'Capac distribuție lateral (M6 / M8)', value: '12 Nm / 25 Nm (silicon Loctite)' },
    ],
    steps: [
      'Arhitectură hibridă M9R: lanțul principal antrenează arborele cotit → roata intermediară HPFP → UN singur pinion de ax came (evacuare). Axul de admisie este angrenat direct prin roți dințate cu joc compensat (MOT 1773)!',
      'Adu cilindrul 1 la PMS: canalul de pană al arborelui cotit la ora 12, dorn MOT 1770 introdus complet; fantele axelor aliniate cu rigla MOT 1769.',
      'Aliniază zalele colorate (cupru / negru) ale lanțului nou pe semnul pinionului axului de evacuare, pe roata intermediară HPFP și pe semnul de jos al vibrochenului.',
      'Verifică și lanțul inferior al pompei de ulei + arborii de echilibrare (unde există), apoi eliberează siguranța întinzătorului hidraulic.',
    ],
  },
  {
    id: 'k4m',
    tabLabel: '1.6 16V (K4M)',
    title: 'Distribuție pe curea Renault / Dacia 1.6 16V (K4M) — 2 axe fără pană',
    models: 'Dacia Duster / Logan / Sandero · Renault Megane 2/3 / Clio / Scenic / Fluence',
    tools: 'Dorn vibrochen MOT 1489 + Riglă spate axe came MOT 1496 + Blocator pinioane MOT 1490-01',
    torques: [
      { label: 'Șurub fulie vibrochen (NOI!)', value: '40 Nm + 110° (±10°)' },
      { label: 'Șuruburi pinioane axe came / Defazor', value: '30 Nm + 84° (evac.) / 100 Nm (defazor)' },
      { label: 'Rolă întinzătoare / Rolă ghidare', value: '27 Nm / 50 Nm' },
    ],
    steps: [
      'Scoate cele două dopuri de cauciuc din dreapta chiulasei și rotește motorul până fantele EXCENTRICE ale axelor sunt orizontale și decalate ÎN JOS (sub axa centrală!).',
      'Introdu rigla MOT 1496 în fantele din spatele axelor cu came și dornul MOT 1489 în bloc (vibrochen).',
      'Pinioanele din față ale axelor și cel de vibrochen sunt LIBERE (fără pană): folosește obligatoriu blocatorul MOT 1490-01 când strângi șuruburile fuliilor!',
      'Tensionează cureaua, rotește 2 ture complete, verifică reintrarea riglei MOT 1496 fără rezistență.',
    ],
  },
  {
    id: 'h5ft',
    tabLabel: '1.2 / 0.9 TCe (H5Ft / H4Bt)',
    title: 'Distribuție pe lanț Nissan HRA2DDT / Renault 1.2 TCe (H5Ft) & 0.9 TCe',
    models: 'Nissan Qashqai J11 / Juke / Pulsar · Renault Megane / Kadjar / Captur / Clio 4',
    tools: 'Riglă calare axe came MOT 1970 + Știft întinzător + Comparare întindere lanț',
    torques: [
      { label: 'Pinioane defazoare VVT (șurub central)', value: '60 Nm (contracheie pe ax, NU pe lanț!)' },
      { label: 'Șuruburi întinzător & patine', value: '10 – 12 Nm (M6) / 21 Nm (M8)' },
      { label: 'Fulie vibrochen', value: '120 Nm + 90°' },
    ],
    steps: [
      'Diagnostic rapid uzură lanț: dacă pistonul întinzătorului hidraulic este ieșit peste 11–13 mm (sau zornăit la pornire), kitul complet de lanț trebuie înlocuit.',
      'Calează axele cu came la semne, aliniază zalele marcate ale lanțului pe semnele VVT admisie/evacuare și pe semnul de pe vibrochen.',
      'Înlocuiește obligatoriu duza de ungere a lanțului dacă kitul o conține și verifică sita solenoizilor VVT.',
    ],
  },
];

function RnTimingSvg({
  engineId,
  forPrintPaper = false,
}: {
  engineId: RnEngineId;
  forPrintPaper?: boolean;
}) {
  const bg = forPrintPaper ? '#FFFFFF' : '#0A0B0D';
  const strokeMain = forPrintPaper ? '#18181B' : '#E4E4E7';
  const muted = forPrintPaper ? '#52525B' : '#A1A1AA';
  const gearFill = forPrintPaper ? '#E4E4E7' : '#27272A';
  const accent = '#F59E0B';
  const copper = '#EA580C';
  const lockRed = '#EF4444';
  const blue = '#2563EB';
  const guideBlue = '#38BDF8';

  if (engineId === 'r9m') {
    return (
      <svg
        viewBox="0 0 600 280"
        className={`w-full h-auto rounded-lg border ${
          forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
        }`}
      >
        <rect x="0" y="0" width="600" height="280" fill={bg} />

        {/* Vertical V-Chain Path matching SKF VKML 86003 */}
        <path
          d="M214 68 A46 46 0 1 1 306 68 L280 232 A22 22 0 1 1 240 232 Z"
          fill="none"
          stroke={strokeMain}
          strokeWidth="6.5"
          strokeDasharray="5 3"
          strokeLinejoin="round"
        />

        {/* Top Single Large Sprocket (with lightening cutouts matching VKML 86003) */}
        <circle cx="260" cy="68" r="42" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
        <circle cx="260" cy="68" r="10" fill={bg} stroke={strokeMain} strokeWidth="1.8" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <circle
              key={deg}
              cx={260 + Math.cos(rad) * 29}
              cy={68 + Math.sin(rad) * 29}
              r="4.5"
              fill={bg}
            />
          );
        })}

        {/* Top 2 Copper Links aligned at ~2 o'clock dot mark */}
        <circle cx="297" cy="52" r="4.5" fill={lockRed} />
        <line x1="304" y1="45" x2="306" y2="57" stroke={copper} strokeWidth="7" strokeLinecap="round" />
        <line x1="305" y1="60" x2="304" y2="71" stroke={copper} strokeWidth="7" strokeLinecap="round" />

        {/* Top Labels */}
        <text x="260" y="16" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
          UN singur pinion mare sus (Ax came evacuare · kit SKF VKML 86003)
        </text>
        <text x="320" y="54" fill={copper} fontSize="10.5" fontWeight="700">
          2 zale arămii pe punct!
        </text>
        <text x="320" y="69" fill={muted} fontSize="9.5">
          (Al 2-lea ax e angrenat intern
        </text>
        <text x="320" y="81" fill={muted} fontSize="9.5">
          cu roți dințate MOT 1773)
        </text>

        {/* Left Curved Mobile Guide Rail (black frame + blue friction strip) */}
        <path
          d="M196 108 Q226 155 218 214"
          fill="none"
          stroke={forPrintPaper ? '#18181B' : '#3F3F46'}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M201 108 Q230 155 222 214"
          fill="none"
          stroke={blue}
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Left Hydraulic Tensioner pushing on left rail */}
        <polygon
          points="135,146 184,132 190,148 145,166"
          fill={gearFill}
          stroke={accent}
          strokeWidth="2"
        />
        <line x1="184" y1="140" x2="205" y2="146" stroke={accent} strokeWidth="5" />
        <text x="16" y="136" fill={accent} fontSize="10.5" fontWeight="700">
          Întinzător hidraulic
        </text>
        <text x="16" y="150" fill={strokeMain} fontSize="9.5">
          2× șuruburi 10 Nm + pin
        </text>
        <text x="16" y="178" fill={guideBlue} fontSize="10" fontWeight="600">
          Patină mobilă stânga
        </text>
        <text x="16" y="191" fill={muted} fontSize="9.5">
          5 Nm → 25 Nm
        </text>

        {/* Right Curved Fixed Guide Rail (black frame + blue friction strip) */}
        <path
          d="M322 106 Q296 155 298 212"
          fill="none"
          stroke={forPrintPaper ? '#18181B' : '#3F3F46'}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M317 106 Q292 155 294 212"
          fill="none"
          stroke={blue}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <text x="336" y="150" fill={guideBlue} fontSize="10.5" fontWeight="700">
          Patină fixă dreapta
        </text>
        <text x="336" y="164" fill={muted} fontSize="9.5">
          5 Nm → 25 Nm (106 zale lanț)
        </text>

        {/* Bottom Crankshaft Sprocket + Woodruff keyway at 12 + 1 Copper link at 7-8 */}
        <circle cx="260" cy="232" r="20" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
        <circle cx="260" cy="232" r="10" fill={bg} stroke={strokeMain} strokeWidth="1.5" />
        <rect x="257.5" y="218" width="5" height="6" fill={lockRed} />
        <line x1="238" y1="224" x2="238" y2="235" stroke={copper} strokeWidth="7" strokeLinecap="round" />
        <text x="16" y="232" fill={copper} fontSize="10.5" fontWeight="700">
          1 zală arămie pe semn jos
        </text>
        <text x="260" y="270" textAnchor="middle" fill={lockRed} fontSize="10.5" fontWeight="700">
          Pinion vibrochen (pană la ora 12) + Dorn PMS MOT 1970 · Fulie 80 Nm + 85°–150°
        </text>
      </svg>
    );
  }

  if (engineId === 'k9k') {
    return (
      <svg
        viewBox="0 0 600 265"
        className={`w-full h-auto rounded-lg border ${
          forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
        }`}
      >
        <rect x="0" y="0" width="600" height="265" fill={bg} />
        <path
          d="M208 42 L292 42 L372 115 L350 190 L272 225 L228 225 L168 140 Z"
          fill="none"
          stroke={accent}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <circle cx="250" cy="74" r="34" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
        <rect x="246" y="46" width="8" height="14" rx="2" fill={lockRed} />
        <line x1="250" y1="36" x2="250" y2="48" stroke="#FFFFFF" strokeWidth="3" />
        <text x="250" y="24" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
          Ax came (Șurub M8 + Semn curea)
        </text>

        <circle cx="348" cy="128" r="24" fill={gearFill} stroke={strokeMain} strokeWidth="2" />
        <circle cx="348" cy="109" r="4.5" fill={lockRed} />
        <text x="382" y="125" fill={strokeMain} fontSize="11" fontWeight="600">
          Pompă înaltă HPFP
        </text>
        <text x="382" y="140" fill={accent} fontSize="10">
          Aliniază dunga albă curea
        </text>

        <circle cx="332" cy="182" r="18" fill={gearFill} stroke={guideBlue} strokeWidth="2.5" />
        <text x="360" y="185" fill={guideBlue} fontSize="11" fontWeight="600">
          Pompă apă (12 Nm)
        </text>

        <circle cx="176" cy="136" r="19" fill={gearFill} stroke={accent} strokeWidth="2.5" />
        <text x="16" y="132" fill={accent} fontSize="11" fontWeight="700">
          Întinzător (Antiorar ↺)
        </text>
        <text x="16" y="147" fill={strokeMain} fontSize="10">
          Piuliță 27 Nm
        </text>

        <circle cx="250" cy="206" r="22" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
        <circle cx="250" cy="206" r="7" fill={lockRed} />
        <text x="250" y="248" textAnchor="middle" fill={lockRed} fontSize="11" fontWeight="700">
          Vibrochen FĂRĂ pană · Sprijinit pe MOT 1489 (120 Nm + 95° șurub nou)
        </text>
      </svg>
    );
  }

  if (engineId === 'k4m') {
    return (
      <svg
        viewBox="0 0 600 265"
        className={`w-full h-auto rounded-lg border ${
          forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
        }`}
      >
        <rect x="0" y="0" width="600" height="265" fill={bg} />
        <path
          d="M172 44 L318 44 L350 140 L272 225 L228 225 L156 140 Z"
          fill="none"
          stroke={accent}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <circle cx="195" cy="74" r="30" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
        <circle cx="295" cy="74" r="30" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
        <rect x="180" y="76" width="30" height="5" fill={lockRed} />
        <rect x="280" y="76" width="30" height="5" fill={lockRed} />
        <text x="245" y="26" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
          2× Pinioane FĂRĂ pană · Riglă spate MOT 1496 (fante decalate JOS!)
        </text>

        <circle cx="332" cy="144" r="18" fill={gearFill} stroke={guideBlue} strokeWidth="2.5" />
        <text x="360" y="148" fill={guideBlue} fontSize="11" fontWeight="600">
          Pompă apă + Rolă ghidare (50 Nm)
        </text>

        <circle cx="164" cy="136" r="18" fill={gearFill} stroke={accent} strokeWidth="2.5" />
        <text x="16" y="140" fill={accent} fontSize="11" fontWeight="700">
          Întinzător (27 Nm)
        </text>

        <circle cx="245" cy="206" r="22" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
        <circle cx="245" cy="206" r="7" fill={lockRed} />
        <text x="245" y="248" textAnchor="middle" fill={lockRed} fontSize="11" fontWeight="700">
          Vibrochen MOT 1489 · Blochează fuliile cu MOT 1490-01 la strângere!
        </text>
      </svg>
    );
  }

  if (engineId === 'm9r') {
    return (
      <svg
        viewBox="0 0 600 265"
        className={`w-full h-auto rounded-lg border ${
          forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
        }`}
      >
        <rect x="0" y="0" width="600" height="265" fill={bg} />
        {/* Single Exhaust cam on chain + intermediate HPFP + Crankshaft */}
        <path
          d="M210 56 L264 56 L326 130 L272 222 L228 222 L192 132 Z"
          fill="none"
          stroke={accent}
          strokeWidth="6"
          strokeDasharray="6 4"
          strokeLinejoin="round"
        />
        {/* Exhaust Cam Sprocket (Chain driven) */}
        <circle cx="236" cy="68" r="28" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
        <circle cx="256" cy="48" r="4.5" fill={copper} />
        {/* Intake Cam Gear (Internal Gear Driven via MOT 1773) */}
        <circle cx="302" cy="68" r="26" fill="none" stroke={guideBlue} strokeWidth="2.5" strokeDasharray="5 3" />
        <text x="268" y="24" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
          Ax evacuare pe lanț + Ax admisie angrenat intern prin pinioane (MOT 1773)
        </text>

        {/* Intermediate HPFP gear */}
        <circle cx="316" cy="136" r="20" fill={gearFill} stroke={strokeMain} strokeWidth="2" />
        <circle cx="332" cy="126" r="4" fill={copper} />
        <text x="346" y="134" fill={strokeMain} fontSize="10.5" fontWeight="600">
          Roată HPFP (zală colorată)
        </text>
        <text x="346" y="149" fill={muted} fontSize="9.5">
          Riglă spate axe MOT 1769
        </text>

        <rect x="172" y="102" width="14" height="72" rx="4" fill={blue} opacity="0.9" />
        <text x="16" y="136" fill={accent} fontSize="10.5" fontWeight="700">
          Patină + Întinzător
        </text>

        <circle cx="250" cy="206" r="21" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
        <circle cx="250" cy="206" r="6" fill={lockRed} />
        <text x="250" y="248" textAnchor="middle" fill={lockRed} fontSize="11" fontWeight="700">
          Vibrochen MOT 1770 (zală colorată jos + verificare lanț pompă ulei)
        </text>
      </svg>
    );
  }

  // H5Ft 1.2 TCe / H4Bt 0.9 TCe (DOHC chain with twin VVT cam gears)
  return (
    <svg
      viewBox="0 0 600 265"
      className={`w-full h-auto rounded-lg border ${
        forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
      }`}
    >
      <rect x="0" y="0" width="600" height="265" fill={bg} />
      <path
        d="M172 44 L318 44 L344 136 L272 225 L228 225 L154 136 Z"
        fill="none"
        stroke={accent}
        strokeWidth="6"
        strokeDasharray="6 4"
        strokeLinejoin="round"
      />
      <circle cx="195" cy="74" r="30" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
      <circle cx="195" cy="48" r="5" fill={copper} />
      <circle cx="295" cy="74" r="30" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
      <circle cx="295" cy="48" r="5" fill={copper} />
      <text x="245" y="26" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
        2× Defazoare VVT (Zale colorate aliniate cu semnele + riglă MOT)
      </text>

      <rect x="322" y="108" width="22" height="58" rx="4" fill={guideBlue} opacity="0.85" />
      <text x="354" y="132" fill={guideBlue} fontSize="11" fontWeight="700">
        Întinzător hidraulic + Patină mobilă
      </text>
      <text x="354" y="148" fill={strokeMain} fontSize="10">
        Cursă piston &gt; 11–13 mm = lanț alungit!
      </text>

      <rect x="148" y="108" width="12" height="62" rx="4" fill={gearFill} stroke={strokeMain} strokeWidth="1.5" />
      <text x="16" y="140" fill={strokeMain} fontSize="11">
        Patină fixă (21 Nm)
      </text>

      <circle cx="245" cy="206" r="22" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
      <circle cx="245" cy="206" r="7" fill={lockRed} />
      <text x="245" y="248" textAnchor="middle" fill={lockRed} fontSize="11" fontWeight="700">
        Vibrochen (Zală colorată pe semn pinion + verificare duză ungere)
      </text>
    </svg>
  );
}

function RnElectricalOrTransSvg({
  mode,
  forPrintPaper = false,
}: {
  mode: RnSysMode;
  forPrintPaper?: boolean;
}) {
  const bg = forPrintPaper ? '#FFFFFF' : '#0A0B0D';
  const strokeMain = forPrintPaper ? '#18181B' : '#E4E4E7';
  const boxFill = forPrintPaper ? '#F4F4F5' : '#18181B';
  const red = '#EF4444';
  const amber = '#F59E0B';
  const blue = '#38BDF8';
  const green = '#10B981';

  if (mode === 'upc_ipdm') {
    return (
      <svg
        viewBox="0 0 600 265"
        className={`w-full h-auto rounded-lg border ${
          forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
        }`}
      >
        <rect x="0" y="0" width="600" height="265" fill={bg} />

        {/* Battery + CAL1/CAL2 */}
        <rect x="20" y="34" width="125" height="68" rx="6" fill={boxFill} stroke={red} strokeWidth="2" />
        <text x="82" y="58" textAnchor="middle" fill={red} fontSize="11" fontWeight="700">
          Baterie + Bornă CAL
        </text>
        <text x="82" y="75" textAnchor="middle" fill={strokeMain} fontSize="9.5">
          CAL1 (Alternator/Demaror 400A)
        </text>
        <text x="82" y="90" textAnchor="middle" fill={amber} fontSize="9.5">
          CAL2 (30–40A spre UPC/IPDM)
        </text>

        <line x1="145" y1="68" x2="195" y2="68" stroke={red} strokeWidth="3.5" />

        {/* UPC / IPDM Engine Bay */}
        <rect x="195" y="26" width="190" height="92" rx="6" fill={boxFill} stroke={amber} strokeWidth="2" />
        <text x="290" y="48" textAnchor="middle" fill={amber} fontSize="11.5" fontWeight="700">
          UPC (Renault) / IPDM E/R (Nissan)
        </text>
        <text x="290" y="66" textAnchor="middle" fill={strokeMain} fontSize="9.5">
          Compartiment motor · Relee integrate:
        </text>
        <text x="290" y="82" textAnchor="middle" fill={green} fontSize="9.5">
          Demaror (Sig. 25A) · Pompă · Ventilator · AC
        </text>
        <text x="290" y="98" textAnchor="middle" fill={red} fontSize="9.5">
          Atenție: oxidare mufe / apă sub capac!
        </text>

        {/* CAN + APC Lines to UCH & ECM */}
        <line x1="250" y1="118" x2="250" y2="162" stroke={blue} strokeWidth="2.5" />
        <line x1="335" y1="118" x2="335" y2="162" stroke={green} strokeWidth="2.5" />

        {/* UCH / BCM */}
        <rect x="195" y="162" width="170" height="74" rx="6" fill={boxFill} stroke={blue} strokeWidth="2" />
        <text x="280" y="186" textAnchor="middle" fill={blue} fontSize="11" fontWeight="700">
          UCH / BCM (Habitaclu)
        </text>
        <text x="280" y="204" textAnchor="middle" fill={strokeMain} fontSize="9.5">
          Cartelă/Imobilizator · Comandă +APC (15)
        </text>
        <text x="280" y="220" textAnchor="middle" fill={strokeMain} fontSize="9.5">
          Ștergătoare · Semnalizare · Geamuri
        </text>

        {/* ECM Motor */}
        <rect x="422" y="42" width="154" height="76" rx="6" fill={boxFill} stroke={green} strokeWidth="2" />
        <text x="499" y="66" textAnchor="middle" fill={green} fontSize="11" fontWeight="700">
          ECM / Calculator Motor
        </text>
        <text x="499" y="84" textAnchor="middle" fill={strokeMain} fontSize="9.5">
          Senzori 5V (Rampă, MAF, MAP)
        </text>
        <text x="499" y="100" textAnchor="middle" fill={amber} fontSize="9.5">
          Masă ECU direct pe bloc/baterie
        </text>
        <line x1="385" y1="74" x2="422" y2="74" stroke={green} strokeWidth="3" />

        {/* Wire Colors Box */}
        <rect x="405" y="148" width="172" height="88" rx="6" fill={boxFill} stroke={strokeMain} strokeWidth="1.2" />
        <text x="418" y="168" fill={amber} fontSize="10" fontWeight="700">
          Cod culori Renault / Dacia:
        </text>
        <text x="418" y="184" fill={red} fontSize="9.5">
          • Roșu = +12V Permanent (30)
        </text>
        <text x="418" y="198" fill={amber} fontSize="9.5">
          • Galben = +12V Contact APC (15)
        </text>
        <text x="418" y="212" fill={strokeMain} fontSize="9.5">
          • Negru = Masă (31) · Albastru = 58
        </text>
        <text x="418" y="226" fill={blue} fontSize="9.5">
          • CAN: Pin 6 (H) / Pin 14 (L) ~60 Ω
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 600 250"
      className={`w-full h-auto rounded-lg border ${
        forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
      }`}
    >
      <rect x="0" y="0" width="600" height="250" fill={bg} />

      <rect x="24" y="76" width="136" height="82" rx="6" fill={boxFill} stroke={amber} strokeWidth="2" />
      <text x="92" y="102" textAnchor="middle" fill={amber} fontSize="11.5" fontWeight="700">
        Cutie JR5 / TL4 / EDC
      </text>
      <text x="92" y="120" textAnchor="middle" fill={strokeMain} fontSize="9.5">
        JR5/TL4: nivel la bușon fluture
      </text>
      <text x="92" y="136" textAnchor="middle" fill={blue} fontSize="9.5">
        CVT / EDC: 35–45 °C pe tester
      </text>

      <line x1="160" y1="117" x2="196" y2="117" stroke={amber} strokeWidth="3.5" />

      <rect x="196" y="76" width="122" height="82" rx="6" fill={boxFill} stroke={green} strokeWidth="2" />
      <text x="257" y="104" textAnchor="middle" fill={green} fontSize="11" fontWeight="700">
        Cutie Transfer PTU
      </text>
      <text x="257" y="122" textAnchor="middle" fill={strokeMain} fontSize="9.5">
        75W-90 GL-5 (~0.38 L)
      </text>
      <text x="257" y="138" textAnchor="middle" fill={strokeMain} fontSize="9.5">
        Verifică simering ieșire!
      </text>

      <line x1="318" y1="117" x2="404" y2="117" stroke={blue} strokeWidth="4" strokeDasharray="8 3" />
      <text x="361" y="103" textAnchor="middle" fill={blue} fontSize="9.5">
        Cardan ALL-MODE
      </text>

      <rect x="404" y="76" width="172" height="82" rx="6" fill={boxFill} stroke={blue} strokeWidth="2" />
      <text x="490" y="102" textAnchor="middle" fill={blue} fontSize="11" fontWeight="700">
        Cuplaj EMCD + Grup Spate
      </text>
      <text x="490" y="120" textAnchor="middle" fill={strokeMain} fontSize="9.5">
        Moduri: 2WD · AUTO · LOCK
      </text>
      <text x="490" y="136" textAnchor="middle" fill={amber} fontSize="9.5">
        80W-90 GL-5 (~0.55 L) · Mufă 2 pini
      </text>

      <text x="300" y="212" textAnchor="middle" fill={strokeMain} fontSize="10.5">
        Duster 4x4 / Qashqai / X-Trail ALL-MODE: verifică rezistența bobinei cuplajului (~2–4 Ω) și cablajul de sub puntea spate.
      </text>
    </svg>
  );
}

export function NissanRenaultPanel({
  activeVehicleLabel,
  onUploadedPdf,
  onOpenPdfLibrary,
  onOpenPhotoDiagram,
  onNotify,
}: {
  activeVehicleLabel?: string;
  onUploadedPdf?: (entry: SchematicPdfEntry) => void;
  onOpenPdfLibrary?: () => void;
  onOpenPhotoDiagram?: () => void;
  onNotify?: (msg: string) => void;
}) {
  const [engineId, setEngineId] = useState<RnEngineId>('r9m');
  const [sysMode, setSysMode] = useState<RnSysMode>('upc_ipdm');
  const [uploadCat, setUploadCat] = useState<SchematicPdfCategory>('electric');
  const [printData, setPrintData] = useState<PrintableSchematicData | null>(null);

  const engine = RN_ENGINES.find((e) => e.id === engineId) || RN_ENGINES[0];

  const handleDirectPdfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (files.length === 0) {
      onNotify?.('Selectează un fișier PDF valid.');
      return;
    }
    let lastEntry: SchematicPdfEntry | null = null;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const id = `${Date.now()}_${i}`;
      await putSchematicPdf(id, f);
      lastEntry = {
        id,
        name: f.name,
        category: uploadCat,
        vehicleTag: activeVehicleLabel || 'Nissan / Renault',
        notes: 'Încărcat din secțiunea Nissan & Renault',
        sizeBytes: f.size,
        addedAt: Date.now(),
      };
      onUploadedPdf?.(lastEntry);
    }
    e.target.value = '';
    onNotify?.(`${files.length} schemă PDF salvată — deschid vizualizatorul PDF.`);
    onOpenPdfLibrary?.();
  };

  const handlePrintEngine = () => {
    setPrintData({
      title: engine.title,
      subtitle: `${engine.models} · ${engine.tools}`,
      vehicleLabel: activeVehicleLabel || undefined,
      renderGraphic: (forPrint) => (
        <RnTimingSvg engineId={engine.id} forPrintPaper={forPrint} />
      ),
      torqueSummary: engine.torques,
      bulletNotes: engine.steps,
    });
  };

  const handlePrintSys = () => {
    if (sysMode === 'upc_ipdm') {
      setPrintData({
        title: 'Arhitectură electrică Renault / Nissan (UPC · UCH · IPDM E/R)',
        subtitle: 'Coduri culori fire, borne CAL1/CAL2, rețea CAN și siguranțe compartiment motor',
        vehicleLabel: activeVehicleLabel || undefined,
        renderGraphic: (forPrint) => (
          <RnElectricalOrTransSvg mode="upc_ipdm" forPrintPaper={forPrint} />
        ),
        torqueSummary: [
          { label: 'Siguranță demaror pe UPC / IPDM', value: '25 A' },
          { label: 'Rezistență rețea CAN (Pin 6 ↔ 14)', value: '60 Ω (baterie scoasă)' },
          { label: 'Cod culori Renault/Dacia', value: 'Roșu +30 · Galben +15 · Negru 31' },
        ],
        bulletNotes: [
          'La lipsă pornire (fără clic electromotor pe Megane/Qashqai), verifică siguranța de 25A din UPC/IPDM și comanda pe pinul 50.',
          'IPDM E/R pe Nissan (Qashqai/X-Trail) permite test activ din modul de diagnoză (releu ventilator, pompe, faruri) apăsând contactorul ușii de 10 ori conform procedurii de service.',
          'Verifică bornele CAL1/CAL2 de pe plusul bateriei dacă lipsește alimentarea completă a bordului sau a servodirecției electrice.',
        ],
      });
      return;
    }

    setPrintData({
      title: 'Transmisie Renault / Nissan · Cutii JR5 / TL4 / EDC & 4x4 ALL-MODE',
      subtitle: 'Dacia Duster 4x4 · Nissan Qashqai / X-Trail · Cutii manuale și automate',
      vehicleLabel: activeVehicleLabel || undefined,
      renderGraphic: (forPrint) => (
        <RnElectricalOrTransSvg mode="allmode_trans" forPrintPaper={forPrint} />
      ),
      torqueSummary: [
        { label: 'Cutie JR5 / TL4 (ELF 75W NFP/NFX)', value: '2.1 – 2.5 L (până la preaplin)' },
        { label: 'Cutie transfer PTU (75W-90 GL-5)', value: '~0.38 L' },
        { label: 'Grup spate 4x4 (80W-90 GL-5)', value: '~0.55 L' },
      ],
      bulletNotes: [
        'La cutiile manuale Renault/Dacia (JR5/TL4), nivelul se verifică la bușonul lateral cu aripioare (fluture), cu mașina pe plan orizontal.',
        'La Dacia Duster / Qashqai 4x4 ALL-MODE, dacă apare eroare 4WD Check, verifică rezistența bobinei cuplajului electromagnetic spate (~2–4 Ω) și mufa de sub puntea spate.',
        'La cutiile CVT Nissan Xtronic și EDC Renault (Getrag), nivelul se face la cald (35–45 °C pe tester) cu schimb obligatoriu al filtrului exterior de pe răcitor.',
      ],
    });
  };

  return (
    <div className="space-y-6">
      {/* Direct PDF Upload Banner specifically accessible inside Nissan/Renault */}
      <section className="bg-[var(--dmy-card)] border border-[#F59E0B]/40 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 shrink-0">
            <CarBrandBadge brand="Nissan" size="sm" />
            <CarBrandBadge brand="Renault" size="sm" />
            <CarBrandBadge brand="Dacia" size="sm" />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">
              Ai o schemă PDF proprie pentru Nissan / Renault / Dacia?
            </div>
            <div className="text-xs text-zinc-400">
              Încarcă orice diagramă electrică, pinout ECU sau fișă de distribuție PDF și printeaz-o direct din aplicație.
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={uploadCat}
            onChange={(e) => setUploadCat(e.target.value as SchematicPdfCategory)}
            aria-label="Categorie schemă PDF"
            className="px-2.5 py-2 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
          >
            <option value="electric">Schemă electrică</option>
            <option value="distributie">Distribuție</option>
            <option value="transmisie">Transmisie</option>
            <option value="pinout">Pinout / Siguranțe</option>
          </select>

          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            <span>Încarcă PDF acum</span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              multiple
              onChange={handleDirectPdfUpload}
              className="hidden"
            />
          </label>

          {onOpenPdfLibrary && (
            <button
              type="button"
              onClick={onOpenPdfLibrary}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[var(--dmy-inset)] text-zinc-200 border border-white/15 rounded-md hover:border-white/30 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>Bibliotecă PDF</span>
            </button>
          )}

          {onOpenPhotoDiagram && (
            <button
              type="button"
              onClick={onOpenPhotoDiagram}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[var(--dmy-inset)] text-zinc-200 border border-[#F59E0B]/40 rounded-md hover:border-[#F59E0B] cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>Poză → Diagramă</span>
            </button>
          )}
        </div>
      </section>

      {/* 1. Nissan / Renault Timing Diagrams */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Diagrame distribuție Renault / Nissan / Dacia (K9K · M9R · R9M · K4M · TCe)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Puncte exacte de calare MOT, avertismente pentru pinioane fără pană și cupluri de strângere.
            </p>
          </div>

          <button
            type="button"
            onClick={handlePrintEngine}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[var(--dmy-inset)] text-white border border-white/20 rounded-md hover:border-[#F59E0B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Printează fișa {engine.tabLabel} (PDF)</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg w-fit">
          {RN_ENGINES.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => setEngineId(e.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                engineId === e.id
                  ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {e.tabLabel}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-2.5">
            <RnTimingSvg engineId={engine.id} />

            <div className="text-xs text-zinc-400 space-y-1">
              <div>
                <span className="font-semibold text-white">Modele:</span> {engine.models}
              </div>
              <div>
                <span className="font-semibold text-white">Scule calare:</span> {engine.tools}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-2">
              <div className="text-xs font-semibold text-[#F59E0B]">
                Cupluri oficiale {engine.tabLabel}
              </div>
              <div className="divide-y divide-white/10">
                {engine.torques.map((t) => (
                  <div key={t.label} className="py-1.5 flex items-baseline justify-between gap-3 text-xs">
                    <span className="text-zinc-300">{t.label}</span>
                    <span className="font-mono font-bold text-white shrink-0 tabular-nums">
                      {t.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-zinc-300 leading-relaxed">
              <div className="font-semibold text-white">Pași de calare & verificare:</div>
              {engine.steps.map((s, idx) => (
                <p key={idx}>
                  <span className="font-mono text-[#F59E0B] font-semibold mr-1.5">{idx + 1}.</span>
                  {s}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Renault/Nissan Electrical Architecture & ALL-MODE 4x4 Transmission */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Electrice (UPC / UCH / IPDM E/R) & Transmisie 4x4 ALL-MODE
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Arhitectura modulelor de compartiment motor Renault/Nissan, coduri culori cablaj și schema transmisiilor JR5/EDC/4WD.
            </p>
          </div>

          <button
            type="button"
            onClick={handlePrintSys}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[var(--dmy-inset)] text-white border border-white/20 rounded-md hover:border-[#F59E0B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Printează schemă (PDF)</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setSysMode('upc_ipdm')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              sysMode === 'upc_ipdm'
                ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Electrice UPC / UCH / IPDM E/R
          </button>
          <button
            type="button"
            onClick={() => setSysMode('allmode_trans')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              sysMode === 'allmode_trans'
                ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Transmisie JR5 / EDC & 4x4 ALL-MODE
          </button>
        </div>

        <RnElectricalOrTransSvg mode={sysMode} />
      </section>

      <SchematicPrintModal data={printData} onClose={() => setPrintData(null)} />
    </div>
  );
}
