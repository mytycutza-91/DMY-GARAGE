import { useState } from 'react';
import { Printer } from 'lucide-react';
import {
  SchematicPrintModal,
  type PrintableSchematicData,
} from './SchematicPrintModal';

type TimingFamilyId = 'vag_tdi' | 'renault_k9k' | 'psa_hdi' | 'chain_dohc';
type TransmissionModeId = 'serpentine' | 'clutch_dmf' | 'gearbox_awd';

interface TimingFamily {
  id: TimingFamilyId;
  shortLabel: string;
  title: string;
  driveType: 'Curea dințată' | 'Lanț distribuție';
  pinTools: string;
  tensionNote: string;
  keyTorques: { label: string; value: string }[];
  steps: string[];
}

const TIMING_FAMILIES: TimingFamily[] = [
  {
    id: 'vag_tdi',
    shortLabel: 'VAG 2.0 / 1.9 TDI',
    title: 'Distribuție VAG Common Rail / PD (curea + pompă apă)',
    driveType: 'Curea dințată',
    pinTools: 'Blocator vibrochen T10050 / T10490 + dorn ax came (6 mm) + dorn pompă HPFP (3359)',
    tensionNote: 'Întinzător excentric rotit în sens orar până la alinierea săgeții în centrul ferestrei.',
    keyTorques: [
      { label: 'Șuruburi hub ax cu came (3× M8)', value: '25 Nm (cu dorn montat)' },
      { label: 'Piuliță rolă întinzătoare', value: '20 Nm + 45°' },
      { label: 'Rolă ghidare / Pompă apă', value: '20–50 Nm / 15 Nm' },
      { label: 'Șurub central vibrochen (dacă se desface)', value: '120 Nm + 90° (șurub nou)' },
    ],
    steps: [
      'Adu motorul la PMS (TDC) pe cilindrul 1 și montează blocatorul de vibrochen (T10050/T10490).',
      'Introdu dornurile de calare în pinionul axului cu came și în pinionul pompei de înaltă presiune.',
      'Slăbește cele 3 șuruburi M8 ale butucului axului cu came și ale pompei HPFP (dacă sunt reglabile) pentru distribuție uniformă a tensiunii.',
      'Montează cureaua nouă începând de la vibrochen → rolă ghidare → ax came → pompă înaltă → pompă apă → întinzător.',
      'Tensionează în sens orar, strânge șuruburile M8 la 25 Nm, scoate calele și rotește manual motorul 2 ture complete verificând reintrarea calelor.',
    ],
  },
  {
    id: 'renault_k9k',
    shortLabel: '1.5 dCi (K9K)',
    title: 'Distribuție Renault / Dacia / Nissan 1.5 dCi (K9K)',
    driveType: 'Curea dințată',
    pinTools: 'Dorn calare arbore cotit MOT 1489 (69.5 mm) + șurub M8 pentru ax cu came',
    tensionNote: 'Curea are marcaje albe care se aliniază cu punctele de pe pinioane; întinzător rotit antiorar.',
    keyTorques: [
      { label: 'Șurub fulie vibrochen (K9K fără pană!)', value: '120 Nm + 95° (șurub nou)' },
      { label: 'Piuliță rolă întinzătoare', value: '25 – 27 Nm' },
      { label: 'Șuruburi pompă apă', value: '12 Nm' },
      { label: 'Șurub pinion ax cu came (dacă se desface)', value: '30 Nm + 86° / 3× M6: 14 Nm' },
    ],
    steps: [
      'ATENȚIE K9K: Multe variante 1.5 dCi au pinionul de vibrochen FĂRĂ pană — nu desface șurubul fuliei accesorii înainte de calarea completă cu dornul MOT 1489!',
      'Blochează axul cu came cu șurubul M8 în chiulasă și sprijină vibrochenul pe dornul MOT 1489 în sens orar.',
      'Aliniază marcajele de pe cureaua nouă cu semnele de pe pinionul axului cu came și al pompei de injecție.',
      'Montează întinzătorul, aliniază acul indicator în fereastră rotind cheia imbus în sens antiorar și strânge piulița la 27 Nm.',
      'Rotește 2 ture la mână (cu dornul scos!) și verifică dacă dornul MOT 1489 și șurubul M8 intră la loc fără forțare.',
    ],
  },
  {
    id: 'psa_hdi',
    shortLabel: 'PSA / Ford HDi',
    title: 'Distribuție 1.6 / 2.0 HDi (DV6 / DW10 — PSA / Ford / Volvo)',
    driveType: 'Curea dințată',
    pinTools: 'Dorn volantă/vibrochen (8 mm) + dorn ax came (8 mm) + clemă fixare curea',
    tensionNote: 'La 1.6 HDi 16V (DV6) cele 2 axe cu came sunt legate între ele cu lanț sub capacul superior.',
    keyTorques: [
      { label: 'Piuliță rolă întinzătoare', value: '21 – 25 Nm' },
      { label: 'Rolă ghidare', value: '35 – 45 Nm' },
      { label: 'Șurub fulie vibrochen', value: '70 Nm + 60° (conform cod motor)' },
      { label: 'Șuruburi pompă apă', value: '15 Nm' },
    ],
    steps: [
      'Calează volantă / vibrochenul și pinionul axului cu came cu dornuri calibrate de 8 mm.',
      'Verifică jocul pompei de apă și înlocuiește obligatoriu garnitura / pompa completă.',
      'Așază cureaua menținând partea de tracțiune (spre față/spate opusă întinzătorului) perfect întinsă.',
      'Pretensionează peste semn, rotește 4–6 ture manuale (sau 2 ture minim) și reglează acul întinzătorului exact în fanta nominală.',
    ],
  },
  {
    id: 'chain_dohc',
    shortLabel: 'Lanț DOHC (N47 / TSI)',
    title: 'Distribuție pe lanț dublu ax cu came (ex. BMW N47 / VAG TSI / OM651)',
    driveType: 'Lanț distribuție',
    pinTools: 'Cală blocare axe cu came + dorn volantă + sculă pretensionare lanț',
    tensionNote: 'Înlocuiește întotdeauna patinele, întinzătorul hidraulic și șuruburile de unică folosință.',
    keyTorques: [
      { label: 'Întinzător hidraulic lanț', value: '50 – 65 Nm (inel etanșare nou)' },
      { label: 'Șuruburi patine / ghidaje lanț', value: '20 – 24 Nm' },
      { label: 'Pinioane axe cu came / variatoare VVT', value: 'Conform fișă cod motor (cu contracheie!)' },
    ],
    steps: [
      'Adu vibrochenul la punctul de calare și blochează ambele axe cu came cu rigla/cala dedicată.',
      'Inspectează dinții pinioanelor (uzură „dinte de fierăstrău”), uzura patinelor de plastic și funcționarea supapei întinzătorului.',
      'Aliniază zalele colorate (dacă există) cu semnele de pe pinioane și montează șuruburile patinelor la cuplu.',
      'Deblochează cuiul întinzătorului, rotește motorul manual 2 ture complete și verifică dacă rigla de calare pe axe așază plan fără joc.',
    ],
  },
];

function TimingSvgDiagram({
  familyId,
  forPrintPaper = false,
}: {
  familyId: TimingFamilyId;
  forPrintPaper?: boolean;
}) {
  const bg = forPrintPaper ? '#FFFFFF' : '#0A0B0D';
  const strokeMain = forPrintPaper ? '#18181B' : '#E4E4E7';
  const gearFill = forPrintPaper ? '#E4E4E7' : '#27272A';
  const accent = '#F59E0B';
  const lockPin = '#EF4444';
  const waterColor = '#38BDF8';
  const isDualCam = familyId === 'chain_dohc';

  return (
    <svg
      viewBox="0 0 600 280"
      className={`w-full h-auto rounded-lg border ${
        forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
      }`}
    >
      <rect x="0" y="0" width="600" height="280" fill={bg} />

      {/* Belt or Chain loop */}
      {isDualCam ? (
        <path
          d="M170 40 L310 40 L345 140 L270 232 L222 232 L150 140 Z"
          fill="none"
          stroke={accent}
          strokeWidth="6"
          strokeDasharray="6 4"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M210 38 L292 38 L370 112 L348 190 L268 238 L228 238 L166 155 L176 80 Z"
          fill="none"
          stroke={accent}
          strokeWidth="6"
          strokeLinejoin="round"
        />
      )}

      {/* Camshaft(s) top */}
      {isDualCam ? (
        <>
          <g>
            <circle cx="190" cy="70" r="32" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
            <circle cx="190" cy="70" r="9" fill={lockPin} />
            <text x="190" y="24" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
              Ax came Admisie (Cală)
            </text>
          </g>
          <g>
            <circle cx="290" cy="70" r="32" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
            <circle cx="290" cy="70" r="9" fill={lockPin} />
            <text x="290" y="24" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
              Ax came Evacuare (Cală)
            </text>
          </g>
        </>
      ) : (
        <g>
          <circle cx="248" cy="72" r="36" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
          <circle cx="248" cy="72" r="10" fill={bg} stroke={strokeMain} strokeWidth="2" />
          {/* Locking Pin indicator */}
          <rect x="244" y="42" width="8" height="16" rx="2" fill={lockPin} />
          <text x="248" y="24" textAnchor="middle" fill={strokeMain} fontSize="11.5" fontWeight="700">
            Pinion Ax cu Came (Dorn calare)
          </text>
        </g>
      )}

      {/* High pressure fuel pump / Idler right */}
      {!isDualCam ? (
        <g>
          <circle cx="348" cy="126" r="26" fill={gearFill} stroke={strokeMain} strokeWidth="2" />
          <rect x="344" y="104" width="8" height="13" rx="2" fill={lockPin} />
          <text x="386" y="122" fill={strokeMain} fontSize="11" fontWeight="600">
            Pompă HPFP / Ghidaj
          </text>
          <text x="386" y="137" fill={lockPin} fontSize="10">
            Punct calare aliniat
          </text>
        </g>
      ) : (
        <g>
          <rect x="320" y="108" width="22" height="58" rx="4" fill={waterColor} opacity="0.85" />
          <text x="352" y="134" fill={strokeMain} fontSize="11" fontWeight="600">
            Întinzător hidraulic + Patină mobilă
          </text>
          <text x="352" y="149" fill={waterColor} fontSize="10">
            Verifică cursă piston și uzură ghidaj
          </text>
        </g>
      )}

      {/* Water Pump */}
      {!isDualCam && (
        <g>
          <circle cx="328" cy="186" r="20" fill={gearFill} stroke={waterColor} strokeWidth="2.5" />
          <text x="360" y="185" fill={waterColor} fontSize="11" fontWeight="600">
            Pompă de Apă (12–15 Nm)
          </text>
          <text x="360" y="199" fill={strokeMain} fontSize="10">
            Suprafață curățată + O-ring nou
          </text>
        </g>
      )}

      {/* Tensioner left */}
      {!isDualCam && (
        <g>
          <circle cx="176" cy="138" r="20" fill={gearFill} stroke={accent} strokeWidth="2.5" />
          <path d="M170 138 L184 138 M179 133 L184 138 L179 143" stroke={accent} strokeWidth="2" fill="none" />
          <text x="16" y="134" fill={accent} fontSize="11" fontWeight="700">
            Rolă Întinzătoare
          </text>
          <text x="16" y="149" fill={strokeMain} fontSize="10">
            Acul în fereastră (20–27 Nm)
          </text>
        </g>
      )}

      {/* Left Guide / Fixed Rail */}
      <g>
        {isDualCam ? (
          <>
            <rect x="148" y="110" width="12" height="65" rx="4" fill={gearFill} stroke={strokeMain} strokeWidth="1.5" />
            <text x="16" y="142" fill={strokeMain} fontSize="11" fontWeight="600">
              Patină ghidare fixă
            </text>
          </>
        ) : (
          <>
            <circle cx="188" cy="84" r="13" fill={gearFill} stroke={strokeMain} strokeWidth="1.5" />
            <text x="16" y="88" fill={strokeMain} fontSize="11">
              Rolă ghidare (20–45 Nm)
            </text>
          </>
        )}
      </g>

      {/* Crankshaft bottom */}
      <g>
        <circle cx="248" cy="218" r="24" fill={gearFill} stroke={strokeMain} strokeWidth="2.5" />
        <circle cx="248" cy="218" r="7" fill={lockPin} />
        <text x="248" y="262" textAnchor="middle" fill={strokeMain} fontSize="11.5" fontWeight="700">
          Arbore Cotit / Vibrochen (PMS · TDC + Cală blocare)
        </text>
      </g>

      {/* Legend top-right */}
      <g>
        <circle cx="430" cy="26" r="5" fill={lockPin} />
        <text x="442" y="30" fill={strokeMain} fontSize="10.5">
          Punct / Dorn calare
        </text>
        <circle cx="430" cy="46" r="5" fill={accent} />
        <text x="442" y="50" fill={strokeMain} fontSize="10.5">
          Traseu curea / lanț (sens orar)
        </text>
      </g>
    </svg>
  );
}

function TransmissionSvgDiagram({
  mode,
  forPrintPaper = false,
}: {
  mode: TransmissionModeId;
  forPrintPaper?: boolean;
}) {
  const bg = forPrintPaper ? '#FFFFFF' : '#0A0B0D';
  const strokeMain = forPrintPaper ? '#18181B' : '#E4E4E7';
  const fillMuted = forPrintPaper ? '#E4E4E7' : '#27272A';
  const accent = '#F59E0B';
  const blue = '#38BDF8';
  const green = '#10B981';

  if (mode === 'serpentine') {
    return (
      <svg
        viewBox="0 0 600 250"
        className={`w-full h-auto rounded-lg border ${
          forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
        }`}
      >
        <rect x="0" y="0" width="600" height="250" fill={bg} />
        {/* Ribbed belt path */}
        <path
          d="M150 62 L355 56 L402 128 L345 202 L195 202 L120 132 Z"
          fill="none"
          stroke={accent}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        {/* Crank Damper Pulley */}
        <circle cx="205" cy="176" r="30" fill={fillMuted} stroke={strokeMain} strokeWidth="2.5" />
        <text x="205" y="226" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
          Fulie Vibrochen (Damper cauciuc)
        </text>
        {/* Alternator OAP */}
        <circle cx="350" cy="72" r="22" fill={fillMuted} stroke={blue} strokeWidth="2.5" />
        <text x="382" y="68" fill={blue} fontSize="11" fontWeight="700">
          Alternator (Fulie OAP uni-sens)
        </text>
        <text x="382" y="83" fill={strokeMain} fontSize="10">
          Blochează în sens orar, liber în sens invers
        </text>
        {/* AC Compressor */}
        <circle cx="345" cy="180" r="24" fill={fillMuted} stroke={strokeMain} strokeWidth="2" />
        <text x="380" y="180" fill={strokeMain} fontSize="11" fontWeight="600">
          Compresor AC
        </text>
        {/* Idler / Power steering */}
        <circle cx="152" cy="78" r="20" fill={fillMuted} stroke={strokeMain} strokeWidth="2" />
        <text x="16" y="75" fill={strokeMain} fontSize="11" fontWeight="600">
          Pompă Servo / Ghidaj
        </text>
        {/* Tensioner */}
        <circle cx="242" cy="96" r="17" fill={fillMuted} stroke={accent} strokeWidth="2.5" />
        <text x="242" y="128" textAnchor="middle" fill={accent} fontSize="10.5" fontWeight="700">
          Întinzător automat
        </text>
      </svg>
    );
  }

  if (mode === 'clutch_dmf') {
    return (
      <svg
        viewBox="0 0 600 250"
        className={`w-full h-auto rounded-lg border ${
          forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
        }`}
      >
        <rect x="0" y="0" width="600" height="250" fill={bg} />
        {/* Star Bolt pattern left */}
        <circle cx="135" cy="125" r="78" fill={fillMuted} stroke={strokeMain} strokeWidth="2" />
        <circle cx="135" cy="125" r="28" fill={bg} stroke={accent} strokeWidth="2" />
        {[1, 4, 2, 6, 3, 5].map((order, idx) => {
          const ang = (-Math.PI / 2) + (idx * 2 * Math.PI) / 6;
          const bx = 135 + 60 * Math.cos(ang);
          const by = 125 + 60 * Math.sin(ang);
          return (
            <g key={order}>
              <circle cx={bx} cy={by} r="10" fill={accent} />
              <text
                x={bx}
                y={by + 3.5}
                textAnchor="middle"
                fill="#0A0B0D"
                fontSize="10"
                fontWeight="700"
                fontFamily="monospace"
              >
                {order}
              </text>
            </g>
          );
        })}
        <text x="135" y="226" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
          Ordine strângere placă presiune (22–25 Nm)
        </text>

        {/* Cross-section DMF + Clutch Stack right */}
        <rect x="285" y="45" width="22" height="150" rx="3" fill={fillMuted} stroke={strokeMain} strokeWidth="2" />
        <text x="275" y="34" fill={strokeMain} fontSize="10.5" fontWeight="700">
          Volantă DMF (60 Nm + 90°)
        </text>

        <rect x="320" y="55" width="12" height="130" rx="2" fill={green} />
        <text x="345" y="70" fill={green} fontSize="11" fontWeight="700">
          Disc ambreiaj (Centrat cu dorn!)
        </text>

        <rect x="345" y="85" width="18" height="100" rx="3" fill={accent} />
        <text x="374" y="110" fill={accent} fontSize="11" fontWeight="700">
          Placă presiune (SAC = presă specială)
        </text>

        <rect x="380" y="112" width="38" height="36" rx="4" fill={fillMuted} stroke={blue} strokeWidth="2" />
        <text x="374" y="168" fill={blue} fontSize="11" fontWeight="700">
          Rulment hidraulic presiune (Aerisire)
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
      {/* Transmission Flow: Engine -> Gearbox -> Transfer/Haldex -> Rear Diff */}
      <rect x="30" y="86" width="90" height="66" rx="6" fill={fillMuted} stroke={strokeMain} strokeWidth="2" />
      <text x="75" y="123" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
        Motor
      </text>

      <line x1="120" y1="119" x2="158" y2="119" stroke={accent} strokeWidth="4" />

      <rect x="158" y="72" width="142" height="94" rx="8" fill={fillMuted} stroke={accent} strokeWidth="2.5" />
      <text x="229" y="102" textAnchor="middle" fill={accent} fontSize="12" fontWeight="700">
        Cutie Viteze / DSG
      </text>
      <text x="229" y="122" textAnchor="middle" fill={strokeMain} fontSize="10">
        1. Desfă întâi bușon UMPLERE!
      </text>
      <text x="229" y="138" textAnchor="middle" fill={blue} fontSize="10">
        DSG/ZF: nivel la 35–45 °C
      </text>

      {/* Front Axles */}
      <line x1="229" y1="30" x2="229" y2="72" stroke={green} strokeWidth="4" />
      <line x1="229" y1="166" x2="229" y2="208" stroke={green} strokeWidth="4" />
      <text x="229" y="226" textAnchor="middle" fill={green} fontSize="10.5" fontWeight="600">
        Planetare Față (șurub/piuliță butuc 200 Nm + 180°)
      </text>

      {/* Propshaft to Haldex & Rear Diff */}
      <line x1="300" y1="119" x2="395" y2="119" stroke={blue} strokeWidth="4" strokeDasharray="8 3" />
      <text x="347" y="106" textAnchor="middle" fill={blue} fontSize="10">
        Cardan + Fl. elastică
      </text>

      <rect x="395" y="84" width="84" height="70" rx="6" fill={fillMuted} stroke={blue} strokeWidth="2" />
      <text x="437" y="114" textAnchor="middle" fill={blue} fontSize="11" fontWeight="700">
        Haldex / Cutie Transfer
      </text>
      <text x="437" y="130" textAnchor="middle" fill={strokeMain} fontSize="9.5">
        Curăță sită pompă!
      </text>

      <line x1="479" y1="119" x2="508" y2="119" stroke={blue} strokeWidth="4" />
      <rect x="508" y="88" width="68" height="62" rx="6" fill={fillMuted} stroke={strokeMain} strokeWidth="2" />
      <text x="542" y="122" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
        Grup Spate
      </text>
    </svg>
  );
}

export function TransmissionTimingPanel({
  activeVehicleLabel,
}: {
  activeVehicleLabel?: string;
}) {
  const [timingFamilyId, setTimingFamilyId] = useState<TimingFamilyId>('vag_tdi');
  const [timingView, setTimingView] = useState<'3d' | 'svg'>('3d');
  const [transMode, setTransMode] = useState<TransmissionModeId>('serpentine');
  const [transView, setTransView] = useState<'3d' | 'svg'>('3d');
  const [printData, setPrintData] = useState<PrintableSchematicData | null>(null);

  const family = TIMING_FAMILIES.find((f) => f.id === timingFamilyId) || TIMING_FAMILIES[0];
  const hasTiming3d = family.driveType === 'Curea dințată';
  const showTiming3d = hasTiming3d && timingView === '3d';
  const hasTrans3d = transMode === 'serpentine' || transMode === 'clutch_dmf';
  const showTrans3d = hasTrans3d && transView === '3d';

  const handlePrintTiming = () => {
    setPrintData({
      title: family.title,
      subtitle: `${family.driveType} · ${family.pinTools}`,
      vehicleLabel: activeVehicleLabel || undefined,
      renderGraphic: (forPrint) =>
        showTiming3d ? (
          <div className="space-y-3">
            <div className="aspect-video w-full rounded overflow-hidden border border-zinc-300 bg-zinc-900">
              <img
                src="/src/assets/images/tech_timing_belt_engine_1796814379139.jpg"
                alt="Secțiune tehnică sistem distribuție pe curea, axe cu came, pompă apă, rolă întinzătoare și vibrochen"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <TimingSvgDiagram familyId={family.id} forPrintPaper={forPrint} />
          </div>
        ) : (
          <TimingSvgDiagram familyId={family.id} forPrintPaper={forPrint} />
        ),
      torqueSummary: family.keyTorques,
      bulletNotes: [family.tensionNote, ...family.steps],
    });
  };

  const handlePrintTransmission = () => {
    const meta: Record<
      TransmissionModeId,
      {
        title: string;
        subtitle: string;
        torques: { label: string; value: string }[];
        notes: string[];
      }
    > = {
      serpentine: {
        title: 'Traseu curea accesorii & verificare role',
        subtitle: 'Alternator OAP · Compresor AC · Întinzător automat · Damper vibrochen',
        torques: [
          { label: 'Șurub rolă întinzătoare / ghidare', value: '25 – 45 Nm' },
          { label: 'Fulie alternator uni-sens (OAP)', value: '80 – 85 Nm (cu cheie spline)' },
        ],
        notes: [
          'Desenează sau fotografiază traseul curelei înainte de demontare.',
          'Verifică fulia alternatorului (trebuie să antreneze într-un sens și să alunece liber în sens invers).',
          'Controlează fulia damper de pe arborele cotit pentru crăpături în cauciuc sau pilitură metalică.',
        ],
      },
      clutch_dmf: {
        title: 'Montaj Volantă Dublă Masă (DMF) & Kit Ambreiaj',
        subtitle: 'Ordine strângere în stea · Centrare disc · Rulment hidraulic',
        torques: [
          { label: 'Șuruburi volantă DMF pe vibrochen (NOI)', value: '60 Nm + 90° (în cruce)' },
          { label: 'Șuruburi placă presiune pe volantă (6× M8)', value: '22 – 25 Nm (în stea)' },
        ],
        notes: [
          'Degresează suprafața de fricțiune a volantei și plăcii de presiune cu spray de frâne înainte de montaj.',
          'Verifică jocul volantei DMF (unghi liber max. ~15–20° / 2–4 dinți și joc basculant max. ~1.5–2 mm).',
          'Pentru plăci SAC (LuK/BMW/VAG), folosește presa dedicată de comprimare pentru a nu declanșa inelul de autoreglaj.',
          'Aerisește complet rulmentul hidraulic prin gravitație / pompă de presiune după montaj.',
        ],
      },
      gearbox_awd: {
        title: 'Cutie viteze Manuală / DSG & Transmisie 4x4 (Haldex)',
        subtitle: 'Schimb ulei transmisie · Nivel temperatură DSG/ZF · Întreținere Haldex',
        torques: [
          { label: 'Bușon umplere / golire cutie manuală', value: '25 – 40 Nm' },
          { label: 'Capac filtru / Baie ulei DSG', value: '20 Nm / 8–10 Nm' },
          { label: 'Piuliță / Șurub central planetară', value: '200 Nm + 180° (șurub nou)' },
        ],
        notes: [
          'Desfă ÎNTÂI bușonul de umplere/nivel înainte de a goli uleiul vechi din cutie sau grup.',
          'La cutiile automate (DSG DQ250/DQ500/ZF), nivelul final se reglează cu motorul pornit la 35–45 °C pe tester.',
          'La 4x4 Haldex, uleiul de cuplaj este separat de uleiul grupului spate — curăță sita pompei Haldex la fiecare 60.000 km.',
        ],
      },
    };
    const item = meta[transMode];
    const trans3dSrc =
      transMode === 'serpentine'
        ? '/src/assets/images/tech_serpentine_accessory_belt_1796814380393.jpg'
        : transMode === 'clutch_dmf'
          ? '/src/assets/images/tech_clutch_dmf_transmission_1796814379027.jpg'
          : null;
    setPrintData({
      title: item.title,
      subtitle: item.subtitle,
      vehicleLabel: activeVehicleLabel || undefined,
      renderGraphic: (forPrint) =>
        trans3dSrc ? (
          <div className="space-y-3">
            <div className="aspect-video w-full rounded overflow-hidden border border-zinc-300 bg-zinc-900">
              <img
                src={trans3dSrc}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <TransmissionSvgDiagram mode={transMode} forPrintPaper={forPrint} />
          </div>
        ) : (
          <TransmissionSvgDiagram mode={transMode} forPrintPaper={forPrint} />
        ),
      torqueSummary: item.torques,
      bulletNotes: item.notes,
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Timing Belt / Chain Diagrams */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Scheme distribuție & puncte de calare
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Selectează arhitectura motorului pentru a vedea punctele de blocare, sensul întinzătorului și cuplurile critice.
            </p>
          </div>

          <button
            type="button"
            onClick={handlePrintTiming}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Printează fișa distribuție (PDF)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
            {TIMING_FAMILIES.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTimingFamilyId(f.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  timingFamilyId === f.id
                    ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {f.shortLabel}
              </button>
            ))}
          </div>

          {hasTiming3d && (
            <div className="flex items-center gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
              <button
                type="button"
                onClick={() => setTimingView('3d')}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                  timingView === '3d' ? 'bg-[#F59E0B] text-[#0A0B0D] font-bold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Ilustrație 3D motor
              </button>
              <button
                type="button"
                onClick={() => setTimingView('svg')}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                  timingView === 'svg' ? 'bg-[#F59E0B] text-[#0A0B0D] font-bold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Schemă calare
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            {showTiming3d ? (
              <div className="aspect-video w-full rounded-lg overflow-hidden border border-white/10 bg-[var(--dmy-inset)]">
                <img
                  src="/src/assets/images/tech_timing_belt_engine_1796814379139.jpg"
                  alt="Ilustrație tehnică distribuție pe curea: pinioane axe cu came, pompă apă, rolă întinzătoare, ghidaje și arbore cotit"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <TimingSvgDiagram familyId={family.id} />
            )}
            <div className="text-xs text-zinc-400">
              <span className="font-semibold text-white">Scule calare:</span> {family.pinTools}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 rounded-lg bg-[var(--dmy-inset)] border border-white/10 space-y-2">
              <div className="text-xs font-semibold text-[#F59E0B]">
                Cupluri specifice ({family.shortLabel})
              </div>
              <div className="divide-y divide-white/10">
                {family.keyTorques.map((t) => (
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
              <div className="font-semibold text-white">Procedură montaj și verificare:</div>
              {family.steps.map((s, idx) => (
                <p key={idx}>
                  <span className="font-mono text-[#F59E0B] font-semibold mr-1.5">
                    {idx + 1}.
                  </span>
                  {s}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Transmission, Clutch (DMF), and Serpentine Belt */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Scheme transmisie, ambreiaj (DMF) & curea accesorii
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Ordine de strângere placă presiune, traseu curea transmisie și procedură schimb ulei cutie/4x4.
            </p>
          </div>

          <button
            type="button"
            onClick={handlePrintTransmission}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[var(--dmy-inset)] text-white border border-white/20 rounded-md hover:border-[#F59E0B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Printează schemă transmisie (PDF)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg w-fit">
            {(
              [
                { id: 'serpentine', label: 'Traseu curea accesorii' },
                { id: 'clutch_dmf', label: 'Volantă DMF & Ambreiaj' },
                { id: 'gearbox_awd', label: 'Cutie viteze & 4x4 Haldex' },
              ] as { id: TransmissionModeId; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTransMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  transMode === tab.id
                    ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {hasTrans3d && (
            <div className="flex items-center gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
              <button
                type="button"
                onClick={() => setTransView('3d')}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                  transView === '3d' ? 'bg-[#F59E0B] text-[#0A0B0D] font-bold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Ilustrație 3D
              </button>
              <button
                type="button"
                onClick={() => setTransView('svg')}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                  transView === 'svg' ? 'bg-[#F59E0B] text-[#0A0B0D] font-bold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Schemă repere
              </button>
            </div>
          )}
        </div>

        {showTrans3d ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-7 aspect-video w-full rounded-lg overflow-hidden border border-white/10 bg-[var(--dmy-inset)]">
              <img
                src={
                  transMode === 'serpentine'
                    ? '/src/assets/images/tech_serpentine_accessory_belt_1796814380393.jpg'
                    : '/src/assets/images/tech_clutch_dmf_transmission_1796814379027.jpg'
                }
                alt={
                  transMode === 'serpentine'
                    ? 'Ilustrație tehnică traseu curea accesorii: vibrochen, alternator, compresor AC, servo și întinzător automat'
                    : 'Vedere explodată volantă dublă masă DMF, disc ambreiaj, placă presiune, rulment hidraulic și carcasă cutie'
                }
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-5 space-y-2.5 text-xs text-zinc-300 leading-relaxed">
              {transMode === 'serpentine' ? (
                <>
                  <div className="font-semibold text-white">Reperare traseu curea accesorii:</div>
                  <p><span className="font-mono text-[#F59E0B] font-bold mr-1.5">1.</span>Fulie vibrochen cu damper cauciuc (verifică fisuri)</p>
                  <p><span className="font-mono text-[#F59E0B] font-bold mr-1.5">2.</span>Alternator cu fulie uni-sens OAP (80–85 Nm)</p>
                  <p><span className="font-mono text-[#F59E0B] font-bold mr-1.5">3.</span>Compresor AC cu ambreiaj electromagnetic</p>
                  <p><span className="font-mono text-[#F59E0B] font-bold mr-1.5">4.</span>Întinzător automat cu arc + role ghidare (25–45 Nm)</p>
                </>
              ) : (
                <>
                  <div className="font-semibold text-white">Ordine montaj ambreiaj & volantă DMF:</div>
                  <p><span className="font-mono text-[#F59E0B] font-bold mr-1.5">1.</span>Volantă dublă masă: șuruburi NOI 60 Nm + 90° în cruce</p>
                  <p><span className="font-mono text-[#F59E0B] font-bold mr-1.5">2.</span>Disc ambreiaj: centrat cu dorn, degresat complet</p>
                  <p><span className="font-mono text-[#F59E0B] font-bold mr-1.5">3.</span>Placă presiune: 6× M8 la 22–25 Nm în stea (presă SAC unde e cazul)</p>
                  <p><span className="font-mono text-[#F59E0B] font-bold mr-1.5">4.</span>Rulment presiune hidraulic + priză cutie: aerisire completă</p>
                </>
              )}
            </div>
          </div>
        ) : (
          <TransmissionSvgDiagram mode={transMode} />
        )}
      </section>

      <SchematicPrintModal data={printData} onClose={() => setPrintData(null)} />
    </div>
  );
}
