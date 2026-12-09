import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Printer,
  Search,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { normalizeText } from '../data/catalog';
import type { SchematicPdfCategory, SchematicPdfEntry } from '../types/garage';
import {
  deleteSchematicPdf,
  getSchematicPdf,
  loadSchematicPdfs,
  putSchematicPdf,
  saveSchematicPdfs,
} from '../utils/storage';
import {
  SchematicPrintModal,
  type PrintableSchematicData,
} from './SchematicPrintModal';

type ElectricalDiagramId = 'relay' | 'charging' | 'obd_can' | 'din_fuses';

const PDF_CATEGORY_LABELS: Record<SchematicPdfCategory, string> = {
  electric: 'Schemă electrică',
  distributie: 'Distribuție',
  transmisie: 'Transmisie',
  pinout: 'Pinout / Siguranțe',
  altele: 'Altele',
};

const DIN_TERMINALS = [
  { code: '30', desc: '+12V permanent (direct de la baterie, prin siguranță)' },
  { code: '15', desc: '+12V după contact (Ignition ON)' },
  { code: '31', desc: 'Masă permanentă / Caroserie (GND −)' },
  { code: '50', desc: 'Semnal comandă demaror / electromotor (poziția Start)' },
  { code: '85 / 86', desc: 'Bobină releu auto (86 = alimentare +12V, 85 = masă / comandă ECU)' },
  { code: '87 / 87a', desc: 'Contact putere releu (87 = Normal Deschis NO, 87a = Normal Închis NC)' },
  { code: '58', desc: 'Poziții / Iluminare bord' },
  { code: 'D+ / L', desc: 'Excitație & martor alternator bord' },
];

const FUSE_CODES = [
  { amp: '5 A', color: 'Portocaliu / Bej', hex: '#D97706', use: 'Senzori, airbag, memorie ECU' },
  { amp: '7.5 A', color: 'Maro', hex: '#78350F', use: 'Module confort, comenzi climatronic' },
  { amp: '10 A', color: 'Roșu', hex: '#DC2626', use: 'Lumini poziție, injectoare, diagnoză OBD2' },
  { amp: '15 A', color: 'Albastru', hex: '#2563EB', use: 'Pompă combustibil, bobine aprindere, brichetă' },
  { amp: '20 A', color: 'Galben', hex: '#EAB308', use: 'Fază scurtă/lungă, ștergătoare parbriz' },
  { amp: '25 A', color: 'Transparent / Alb', hex: '#D4D4D8', use: 'Geamuri electrice, încălzire scaune' },
  { amp: '30 A', color: 'Verde', hex: '#16A34A', use: 'Ventilator radiator, pompă ABS, dezaburire' },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ElectricalSvgDiagram({
  diagramId,
  relayEnergized,
  forPrintPaper = false,
}: {
  diagramId: ElectricalDiagramId;
  relayEnergized: boolean;
  forPrintPaper?: boolean;
}) {
  const bg = forPrintPaper ? '#FFFFFF' : '#0A0B0D';
  const strokeMain = forPrintPaper ? '#18181B' : '#E4E4E7';
  const boxFill = forPrintPaper ? '#F4F4F5' : '#18181B';
  const red = '#EF4444';
  const amber = '#F59E0B';
  const blue = '#38BDF8';
  const green = '#10B981';

  if (diagramId === 'relay') {
    return (
      <svg
        viewBox="0 0 600 260"
        className={`w-full h-auto rounded-lg border ${
          forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
        }`}
      >
        <rect x="0" y="0" width="600" height="260" fill={bg} />

        {/* Battery + Fuse 30 */}
        <rect x="24" y="34" width="110" height="44" rx="5" fill={boxFill} stroke={red} strokeWidth="2" />
        <text x="79" y="54" textAnchor="middle" fill={red} fontSize="11" fontWeight="700">
          Baterie +12V (30)
        </text>
        <text x="79" y="69" textAnchor="middle" fill={strokeMain} fontSize="9.5">
          Siguranță putere 20–30A
        </text>

        {/* Control Switch 15 */}
        <rect x="24" y="148" width="110" height="44" rx="5" fill={boxFill} stroke={amber} strokeWidth="2" />
        <text x="79" y="168" textAnchor="middle" fill={amber} fontSize="11" fontWeight="700">
          Comandă (+15 / ECU)
        </text>
        <text x="79" y="183" textAnchor="middle" fill={strokeMain} fontSize="9.5">
          Siguranță comandă 5–10A
        </text>

        {/* Relay Body */}
        <rect x="205" y="28" width="185" height="196" rx="8" fill={boxFill} stroke={strokeMain} strokeWidth="2" />
        <text x="297" y="48" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
          RELEU AUTO 4 / 5 PINI
        </text>

        {/* Wires Battery -> Pin 30 */}
        <line x1="134" y1="56" x2="245" y2="56" stroke={red} strokeWidth="3" />
        <line x1="245" y1="56" x2="245" y2="90" stroke={red} strokeWidth="3" />
        <circle cx="245" cy="90" r="5" fill={red} />
        <text x="225" y="94" fill={red} fontSize="11" fontWeight="700" fontFamily="monospace">
          30
        </text>

        {/* Switch armature 30 -> 87 / 87a */}
        {relayEnergized ? (
          <line x1="245" y1="90" x2="345" y2="75" stroke={green} strokeWidth="3.5" />
        ) : (
          <line x1="245" y1="90" x2="345" y2="115" stroke={blue} strokeWidth="3.5" />
        )}

        {/* Pin 87 (NO) */}
        <circle cx="345" cy="75" r="5" fill={relayEnergized ? green : strokeMain} />
        <text x="358" y="79" fill={green} fontSize="11" fontWeight="700" fontFamily="monospace">
          87 (NO)
        </text>
        <line x1="390" y1="75" x2="445" y2="75" stroke={relayEnergized ? green : strokeMain} strokeWidth="3" />

        {/* Pin 87a (NC) */}
        <circle cx="345" cy="115" r="5" fill={!relayEnergized ? blue : strokeMain} />
        <text x="358" y="119" fill={blue} fontSize="11" fontWeight="700" fontFamily="monospace">
          87a (NC)
        </text>

        {/* Coil 86 -> 85 */}
        <line x1="134" y1="170" x2="242" y2="170" stroke={amber} strokeWidth="3" />
        <circle cx="242" cy="170" r="5" fill={amber} />
        <text x="222" y="174" fill={amber} fontSize="11" fontWeight="700" fontFamily="monospace">
          86
        </text>
        <rect x="262" y="156" width="52" height="28" rx="3" fill={bg} stroke={amber} strokeWidth="2" />
        <text x="288" y="174" textAnchor="middle" fill={amber} fontSize="9.5" fontWeight="700">
          BOBINĂ
        </text>
        <line x1="314" y1="170" x2="345" y2="170" stroke={strokeMain} strokeWidth="2.5" />
        <circle cx="345" cy="170" r="5" fill={strokeMain} />
        <text x="358" y="174" fill={strokeMain} fontSize="11" fontWeight="700" fontFamily="monospace">
          85
        </text>
        <line x1="390" y1="170" x2="445" y2="170" stroke={strokeMain} strokeWidth="2.5" />
        <text x="454" y="174" fill={strokeMain} fontSize="11" fontWeight="700">
          GND (−) Masă (Pin 31)
        </text>

        {/* Load (Consumator) */}
        <rect
          x="445"
          y="48"
          width="132"
          height="58"
          rx="6"
          fill={boxFill}
          stroke={relayEnergized ? green : strokeMain}
          strokeWidth="2"
        />
        <text x="511" y="72" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="700">
          Consumator (87)
        </text>
        <text x="511" y="90" textAnchor="middle" fill={relayEnergized ? green : amber} fontSize="10" fontWeight="600">
          {relayEnergized ? 'ACTIVAT (+12V pe 87)' : 'OPRIT (contact pe 87a)'}
        </text>
      </svg>
    );
  }

  if (diagramId === 'charging') {
    return (
      <svg
        viewBox="0 0 600 260"
        className={`w-full h-auto rounded-lg border ${
          forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
        }`}
      >
        <rect x="0" y="0" width="600" height="260" fill={bg} />

        {/* Battery */}
        <rect x="24" y="72" width="130" height="90" rx="6" fill={boxFill} stroke={red} strokeWidth="2" />
        <text x="89" y="100" textAnchor="middle" fill={strokeMain} fontSize="12" fontWeight="700">
          BATERIE 12V
        </text>
        <text x="89" y="120" textAnchor="middle" fill={green} fontSize="10.5" fontFamily="monospace">
          Repaus: 12.5–12.7 V
        </text>
        <text x="89" y="138" textAnchor="middle" fill={amber} fontSize="10.5" fontFamily="monospace">
          La automat: &gt; 10.2 V
        </text>

        {/* B+ main cable */}
        <line x1="154" y1="92" x2="265" y2="92" stroke={red} strokeWidth="4" />
        <text x="208" y="83" textAnchor="middle" fill={red} fontSize="10" fontWeight="700">
          Cablu grosu (30)
        </text>

        {/* Starter */}
        <rect x="265" y="42" width="150" height="72" rx="6" fill={boxFill} stroke={strokeMain} strokeWidth="2" />
        <text x="340" y="68" textAnchor="middle" fill={strokeMain} fontSize="11.5" fontWeight="700">
          ELECTROMOTOR
        </text>
        <text x="340" y="86" textAnchor="middle" fill={amber} fontSize="10">
          Pin 50 (+12V doar la cheie)
        </text>
        <text x="340" y="102" textAnchor="middle" fill={strokeMain} fontSize="9.5">
          Cădere max. pe cablu: 0.4 V
        </text>

        {/* Alternator */}
        <rect x="265" y="142" width="150" height="82" rx="6" fill={boxFill} stroke={green} strokeWidth="2" />
        <text x="340" y="168" textAnchor="middle" fill={green} fontSize="11.5" fontWeight="700">
          ALTERNATOR (B+ / LIN)
        </text>
        <text x="340" y="186" textAnchor="middle" fill={strokeMain} fontSize="10" fontFamily="monospace">
          Încărcare: 13.8 – 14.4 V
        </text>
        <text x="340" y="204" textAnchor="middle" fill={blue} fontSize="9.5">
          Smart charge (LIN/BSS) până la 14.9V
        </text>

        {/* Alternator -> Battery B+ */}
        <line x1="210" y1="92" x2="210" y2="176" stroke={red} strokeWidth="3.5" />
        <line x1="210" y1="176" x2="265" y2="176" stroke={red} strokeWidth="3.5" />

        {/* Ground Strap */}
        <line x1="89" y1="162" x2="89" y2="220" stroke={strokeMain} strokeWidth="3" />
        <line x1="89" y1="220" x2="480" y2="220" stroke={strokeMain} strokeWidth="3" />
        <text x="480" y="212" textAnchor="end" fill={strokeMain} fontSize="10.5" fontWeight="600">
          Tresa Masă Motor ↔ Șasiu (cădere max. 0.25 V)
        </text>

        {/* Ignition 50 & ECU LIN */}
        <rect x="450" y="54" width="126" height="52" rx="5" fill={boxFill} stroke={amber} strokeWidth="1.5" />
        <text x="513" y="76" textAnchor="middle" fill={amber} fontSize="10.5" fontWeight="700">
          Contact / Releu 50
        </text>
        <text x="513" y="92" textAnchor="middle" fill={strokeMain} fontSize="9.5">
          Test lampă/voltmetru pe 50
        </text>
        <line x1="415" y1="80" x2="450" y2="80" stroke={amber} strokeWidth="2.5" />

        <rect x="450" y="142" width="126" height="52" rx="5" fill={boxFill} stroke={blue} strokeWidth="1.5" />
        <text x="513" y="164" textAnchor="middle" fill={blue} fontSize="10.5" fontWeight="700">
          ECU Motor / BSS
        </text>
        <text x="513" y="180" textAnchor="middle" fill={strokeMain} fontSize="9.5">
          Excitație D+ / Semnal LIN
        </text>
        <line x1="415" y1="168" x2="450" y2="168" stroke={blue} strokeWidth="2.5" />
      </svg>
    );
  }

  // OBD2 16-pin + CAN-Bus diagram
  return (
    <svg
      viewBox="0 0 600 260"
      className={`w-full h-auto rounded-lg border ${
        forPrintPaper ? 'border-zinc-200 bg-white' : 'border-white/10 bg-[var(--dmy-inset)]'
      }`}
    >
      <rect x="0" y="0" width="600" height="260" fill={bg} />

      {/* Trapezoid OBD2 Connector */}
      <polygon
        points="40,54 320,54 295,154 65,154"
        fill={boxFill}
        stroke={strokeMain}
        strokeWidth="2.5"
      />
      <text x="180" y="36" textAnchor="middle" fill={strokeMain} fontSize="12" fontWeight="700">
        MUFĂ DIAGNOZĂ OBD2 (J1962 · 16 PINI)
      </text>

      {/* Top row pins 1..8 */}
      {Array.from({ length: 8 }, (_, i) => {
        const pin = i + 1;
        const x = 68 + i * 32;
        const isGnd = pin === 4 || pin === 5;
        const isCanH = pin === 6;
        const isK = pin === 7;
        const fill = isGnd ? strokeMain : isCanH ? amber : isK ? blue : '#52525B';
        return (
          <g key={pin}>
            <rect x={x - 10} y="74" width="20" height="20" rx="3" fill={fill} />
            <text
              x={x}
              y="88"
              textAnchor="middle"
              fill={isCanH || isGnd ? '#0A0B0D' : '#FFFFFF'}
              fontSize="10"
              fontWeight="700"
              fontFamily="monospace"
            >
              {pin}
            </text>
          </g>
        );
      })}

      {/* Bottom row pins 9..16 */}
      {Array.from({ length: 8 }, (_, i) => {
        const pin = i + 9;
        const x = 68 + i * 32;
        const isCanL = pin === 14;
        const isBat = pin === 16;
        const fill = isBat ? red : isCanL ? green : '#52525B';
        return (
          <g key={pin}>
            <rect x={x - 10} y="114" width="20" height="20" rx="3" fill={fill} />
            <text
              x={x}
              y="128"
              textAnchor="middle"
              fill={isCanL ? '#0A0B0D' : '#FFFFFF'}
              fontSize="10"
              fontWeight="700"
              fontFamily="monospace"
            >
              {pin}
            </text>
          </g>
        );
      })}

      {/* Pinout Legend right */}
      <g>
        <text x="348" y="64" fill={red} fontSize="11" fontWeight="700">
          Pin 16: +12V Permanent (Baterie 30)
        </text>
        <text x="348" y="86" fill={strokeMain} fontSize="11" fontWeight="700">
          Pin 4 & 5: Masă șasiu & Masă semnal (GND)
        </text>
        <text x="348" y="108" fill={amber} fontSize="11" fontWeight="700">
          Pin 6: CAN High (2.5 V → ~3.5 V în activitate)
        </text>
        <text x="348" y="130" fill={green} fontSize="11" fontWeight="700">
          Pin 14: CAN Low (2.5 V → ~1.5 V în activitate)
        </text>
        <text x="348" y="152" fill={blue} fontSize="11" fontWeight="700">
          Pin 7: K-Line (ISO 9141 / KWP2000)
        </text>
      </g>

      {/* Multimeter Check Box */}
      <rect x="40" y="176" width="520" height="62" rx="6" fill={boxFill} stroke={amber} strokeWidth="1.5" />
      <text x="56" y="198" fill={amber} fontSize="11" fontWeight="700">
        Verificare rapidă rețea CAN cu multimetrul (BORNA BATERIE DECONECTATĂ!):
      </text>
      <text x="56" y="218" fill={strokeMain} fontSize="10.5">
        Rezistența între Pin 6 (CAN-H) și Pin 14 (CAN-L) trebuie să fie ~60 Ω (două rezistențe de 120 Ω în paralel).
      </text>
    </svg>
  );
}

export function ElectricalPdfLibraryPanel({
  activeVehicleLabel,
  onNotify,
  viewSection = 'all',
  externalPdfs,
  onChangeExternalPdfs,
  initialSelectedPdfId,
}: {
  activeVehicleLabel?: string;
  onNotify?: (msg: string) => void;
  viewSection?: 'all' | 'electrical' | 'pdf';
  externalPdfs?: SchematicPdfEntry[];
  onChangeExternalPdfs?: (next: SchematicPdfEntry[]) => void;
  initialSelectedPdfId?: string | null;
}) {
  const [diagramId, setDiagramId] = useState<ElectricalDiagramId>('relay');
  const [elecView, setElecView] = useState<'svg' | '3d'>('svg');
  const [relayEnergized, setRelayEnergized] = useState(true);
  const [printData, setPrintData] = useState<PrintableSchematicData | null>(null);

  // Uploaded PDF library state (synced with parent if provided)
  const [localPdfs, setLocalPdfs] = useState<SchematicPdfEntry[]>(loadSchematicPdfs);
  const pdfs = externalPdfs ?? localPdfs;
  const updatePdfsList = (next: SchematicPdfEntry[]) => {
    setLocalPdfs(next);
    saveSchematicPdfs(next);
    onChangeExternalPdfs?.(next);
  };

  const [uploadCat, setUploadCat] = useState<SchematicPdfCategory>('electric');
  const [uploadVehicleTag, setUploadVehicleTag] = useState('');
  const [uploadNotes, setUploadNotes] = useState('');
  const [filterCat, setFilterCat] = useState<'all' | SchematicPdfCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // Embedded PDF viewer state
  const [activePdfId, setActivePdfId] = useState<string | null>(initialSelectedPdfId || null);
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);
  const [armedDeleteId, setArmedDeleteId] = useState<string | null>(null);
  const pdfIframeRef = useRef<HTMLIFrameElement | null>(null);

  // Sync vehicle tag default when user hasn't typed a custom one
  useEffect(() => {
    if (!uploadVehicleTag && activeVehicleLabel) {
      setUploadVehicleTag(activeVehicleLabel);
    }
  }, [activeVehicleLabel, uploadVehicleTag]);

  // Open newly uploaded PDF from another panel automatically
  useEffect(() => {
    if (!initialSelectedPdfId) return;
    const match = pdfs.find((p) => p.id === initialSelectedPdfId);
    if (match && match.id !== activePdfId) {
      void openPdfInViewer(match);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSelectedPdfId]);

  // Clean up object URLs on change/unmount
  useEffect(() => {
    return () => {
      if (activePdfUrl) URL.revokeObjectURL(activePdfUrl);
    };
  }, [activePdfUrl]);

  const activePdfEntry = useMemo(
    () => pdfs.find((p) => p.id === activePdfId) || null,
    [pdfs, activePdfId]
  );

  const filteredPdfs = useMemo(() => {
    const q = normalizeText(searchQuery).trim();
    return pdfs.filter((item) => {
      if (filterCat !== 'all' && item.category !== filterCat) return false;
      if (!q) return true;
      return normalizeText(
        `${item.name} ${item.vehicleTag || ''} ${item.notes || ''} ${PDF_CATEGORY_LABELS[item.category]}`
      ).includes(q);
    });
  }, [pdfs, filterCat, searchQuery]);

  const openPdfInViewer = async (entry: SchematicPdfEntry) => {
    const blob = await getSchematicPdf(entry.id);
    if (!blob) {
      onNotify?.('Fișierul PDF nu a mai fost găsit în memoria locală.');
      return;
    }
    if (activePdfUrl) URL.revokeObjectURL(activePdfUrl);
    const url = URL.createObjectURL(blob);
    setActivePdfId(entry.id);
    setActivePdfUrl(url);
  };

  const ingestPdfFiles = async (fileList: FileList | File[]) => {
    const validFiles = Array.from(fileList).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (validFiles.length === 0) {
      onNotify?.('Selectează fișiere PDF valide (.pdf).');
      return;
    }

    const added: SchematicPdfEntry[] = [];
    for (let i = 0; i < validFiles.length; i++) {
      const f = validFiles[i];
      const id = `${Date.now()}_${i}`;
      await putSchematicPdf(id, f);
      added.push({
        id,
        name: f.name,
        category: uploadCat,
        vehicleTag: uploadVehicleTag.trim(),
        notes: uploadNotes.trim(),
        sizeBytes: f.size,
        addedAt: Date.now(),
      });
    }

    const next = [...added, ...pdfs];
    updatePdfsList(next);
    setUploadNotes('');
    onNotify?.(`${added.length} schemă PDF salvată în bibliotecă.`);

    if (added[0]) {
      await openPdfInViewer(added[0]);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    await ingestPdfFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      await ingestPdfFiles(e.dataTransfer.files);
    }
  };

  const handleDeletePdf = async (id: string) => {
    await deleteSchematicPdf(id);
    const next = pdfs.filter((p) => p.id !== id);
    updatePdfsList(next);
    if (activePdfId === id) {
      if (activePdfUrl) URL.revokeObjectURL(activePdfUrl);
      setActivePdfId(null);
      setActivePdfUrl(null);
    }
    onNotify?.('Schemă PDF ștearsă.');
  };

  const handlePrintEmbeddedPdf = () => {
    if (!pdfIframeRef.current?.contentWindow) {
      onNotify?.('Deschide sau încarcă mai întâi un PDF.');
      return;
    }
    try {
      pdfIframeRef.current.contentWindow.focus();
      pdfIframeRef.current.contentWindow.print();
    } catch {
      onNotify?.('Folosește butonul „Deschide separat” pentru a printa acest PDF din browser.');
    }
  };

  const handlePrintBuiltInElectrical = () => {
    const info: Record<
      Exclude<ElectricalDiagramId, 'din_fuses'>,
      { title: string; subtitle: string; notes: string[]; torques: { label: string; value: string }[] }
    > = {
      relay: {
        title: 'Schemă electrică Releu Auto 4/5 Pini (DIN 85-86-30-87-87a)',
        subtitle: 'Circuit putere +12V · Comandă bobină ECU / contact',
        torques: [
          { label: 'Pin 30 / 87 (Putere)', value: '+12V Baterie → Consumator' },
          { label: 'Pin 87a (NC)', value: 'Conectat cu 30 când bobina e oprită' },
          { label: 'Pin 85 / 86 (Bobină)', value: 'Rezistență tipică 60 – 100 Ω' },
        ],
        notes: [
          'Verifică alimentarea permanentă pe Pin 30 cu lampa de control (bec halogen, nu doar LED).',
          'Măsoară căderea de tensiune pe contactul 30→87 sub sarcină (peste 0.3V indică contacte oxidate).',
          'Nu înlocui releele cu diodă/rezistență internă de protecție cu relee simple pe circuite comandate de ECU.',
        ],
      },
      charging: {
        title: 'Schemă Circuit Pornire & Încărcare (Alternator / Electromotor)',
        subtitle: 'Verificare tensiuni baterie, căderi pe cabluri și semnal LIN/BSS',
        torques: [
          { label: 'Tensiune repaus baterie 12V', value: '12.5 – 12.7 V' },
          { label: 'Tensiune încărcare ralanti + faza scurtă', value: '13.8 – 14.4 V' },
          { label: 'Cădere max. cablu masă / B+', value: '≤ 0.25 V / ≤ 0.40 V' },
        ],
        notes: [
          'Dacă alternatorul nu încarcă dar bateria e bună, verifică semnalul D+/LIN și siguranța de pe alternator.',
          'Verifică tresa de masă dintre blocul motor și lonjeron măsurând tensiunea direct între minus baterie și carcasă alternator cu faza aprinsă.',
          'Verifică fulia uni-sens (OAP) a alternatorului la zgomot sau vibrații ale curelei de accesorii.',
        ],
      },
      obd_can: {
        title: 'Pinout Mufă OBD2 (16 Pini) & Diagnostic Rețea CAN-Bus',
        subtitle: 'Verificare alimentare diagnoză și rezistență terminală CAN 60 Ω',
        torques: [
          { label: 'Pin 16 / Pin 4-5', value: '+12V Permanent / Masă (GND)' },
          { label: 'Pin 6 (CAN-H) / Pin 14 (CAN-L)', value: '~2.5V ± 1.0V diferențial' },
          { label: 'Rezistență CAN-H ↔ CAN-L (baterie scoasă)', value: '60 Ω (± 5 Ω)' },
        ],
        notes: [
          'Dacă testerul nu pornește, verifică întâi siguranța de brichetă/OBD2 pe Pin 16 (+12V) și masa pe Pin 4/5.',
          'Cu borna scoasă, ~120 Ω între Pin 6 și 14 indică fir întrerupt sau modul terminator defect; ~0 Ω indică scurtcircuit CAN-H la CAN-L.',
        ],
      },
    };

    const selected =
      diagramId === 'din_fuses' ? info.obd_can : info[diagramId];

    setPrintData({
      title: selected.title,
      subtitle: selected.subtitle,
      vehicleLabel: activeVehicleLabel || undefined,
      renderGraphic: (forPrint) => (
        <ElectricalSvgDiagram
          diagramId={diagramId === 'din_fuses' ? 'obd_can' : diagramId}
          relayEnergized={relayEnergized}
          forPrintPaper={forPrint}
        />
      ),
      torqueSummary: selected.torques,
      bulletNotes: selected.notes,
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Built-in Interactive Electrical Schematics */}
      {viewSection !== 'pdf' && (
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Scheme electrice de atelier & repere diagnoză
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Relee auto 4/5 pini, circuit pornire/încărcare, mufă OBD2/CAN-Bus și coduri borne DIN.
            </p>
          </div>

          <button
            type="button"
            onClick={handlePrintBuiltInElectrical}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[var(--dmy-inset)] text-white border border-white/20 rounded-md hover:border-[#F59E0B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Printează schemă (PDF)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
            {(
              [
                { id: 'relay', label: 'Releu 4/5 pini' },
                { id: 'charging', label: 'Pornire & Încărcare' },
                { id: 'obd_can', label: 'OBD2 & CAN-Bus' },
                { id: 'din_fuses', label: 'Borne DIN & Siguranțe' },
              ] as { id: ElectricalDiagramId; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDiagramId(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  diagramId === t.id
                    ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {diagramId !== 'din_fuses' && (
              <div className="flex items-center gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
                <button
                  type="button"
                  onClick={() => setElecView('svg')}
                  className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                    elecView === 'svg' ? 'bg-[#F59E0B] text-[#0A0B0D] font-bold' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Schemă circuit
                </button>
                <button
                  type="button"
                  onClick={() => setElecView('3d')}
                  className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                    elecView === '3d' ? 'bg-[#F59E0B] text-[#0A0B0D] font-bold' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Componente reale
                </button>
              </div>
            )}

            {diagramId === 'relay' && elecView === 'svg' && (
              <button
                type="button"
                onClick={() => setRelayEnergized((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  relayEnergized
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-[var(--dmy-inset)] text-zinc-300 border-white/15'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {relayEnergized ? 'Bobină alimentată (87 activ)' : 'Bobină oprită (87a activ)'}
                </span>
              </button>
            )}
          </div>
        </div>

        {diagramId === 'din_fuses' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="border border-white/10 rounded-lg bg-[var(--dmy-inset)] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 text-xs font-semibold text-[#F59E0B]">
                Coduri standard borne auto (DIN 72552)
              </div>
              <div className="divide-y divide-white/10">
                {DIN_TERMINALS.map((d) => (
                  <div key={d.code} className="px-4 py-2 flex items-baseline gap-4 text-xs">
                    <span className="font-mono font-bold text-white w-16 shrink-0">
                      {d.code}
                    </span>
                    <span className="text-zinc-300">{d.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-white/10 rounded-lg bg-[var(--dmy-inset)] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 text-xs font-semibold text-[#F59E0B]">
                Cod culori siguranțe auto lamă (ATO / Mini / Micro)
              </div>
              <div className="divide-y divide-white/10">
                {FUSE_CODES.map((f) => (
                  <div key={f.amp} className="px-4 py-2 flex items-center gap-3 text-xs">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: f.hex }}
                      aria-hidden="true"
                    />
                    <span className="font-mono font-bold text-white w-14 shrink-0">
                      {f.amp}
                    </span>
                    <span className="text-zinc-400 w-32 shrink-0">{f.color}</span>
                    <span className="text-zinc-300">{f.use}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : elecView === '3d' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-7 aspect-video w-full rounded-lg overflow-hidden border border-white/10 bg-[var(--dmy-inset)]">
              <img
                src="/src/assets/images/tech_automotive_wiring_relay_1796814380123.jpg"
                alt="Secțiune releu auto cu 5 pini, bloc siguranțe lamă, conector diagnoză OBD2 și borne baterie"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-5 space-y-2.5 text-xs text-zinc-300 leading-relaxed">
              <div className="font-semibold text-white">Identificare exactă pini & componente:</div>
              <p><span className="font-mono text-[#F59E0B] font-bold mr-1.5">Releu:</span>85 & 86 = bobină comandă (60–100 Ω) · 30 = +12V putere · 87a = NC · 87 = NO</p>
              <p><span className="font-mono text-[#F59E0B] font-bold mr-1.5">Siguranțe:</span>Verifică căderea de tensiune pe ambele puncte metalice superioare</p>
              <p><span className="font-mono text-[#F59E0B] font-bold mr-1.5">OBD2 (1–16):</span>Pin 4/5 = Masă · Pin 6 = CAN-H · Pin 14 = CAN-L · Pin 7 = K-Line · Pin 16 = +12V</p>
              <p><span className="font-mono text-[#F59E0B] font-bold mr-1.5">Borne:</span>Cădere maximă admisă pe cablu B+ sau tresă masă ≤ 0.25 – 0.40 V în sarcină</p>
            </div>
          </div>
        ) : (
          <ElectricalSvgDiagram diagramId={diagramId} relayEnergized={relayEnergized} />
        )}
      </section>
      )}

      {/* 2. PDF Library (Upload, Preview & Print PDF) */}
      {viewSection !== 'electrical' && (
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-white">
            Bibliotecă scheme PDF (încărcare, vizualizare & printare)
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Încarcă scheme electrice, manuale de distribuție sau diagrame pinout în format PDF — rămân salvate local în atelier pentru consultare și printare rapidă.
          </p>
        </div>

        {/* Upload Dropzone + Metadata */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`p-4 rounded-xl border border-dashed transition-colors space-y-4 ${
            isDragging
              ? 'border-[#F59E0B] bg-[#F59E0B]/10'
              : 'border-white/15 bg-[var(--dmy-inset)]'
          }`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Categorie schemă</label>
              <select
                value={uploadCat}
                onChange={(e) => setUploadCat(e.target.value as SchematicPdfCategory)}
                className="w-full px-3 py-2 text-xs bg-[var(--dmy-card)] border border-white/15 rounded-md text-white focus:outline-none focus:border-[#F59E0B]"
              >
                {(Object.keys(PDF_CATEGORY_LABELS) as SchematicPdfCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {PDF_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Vehicul / Cod motor (opțional)
              </label>
              <input
                type="text"
                value={uploadVehicleTag}
                onChange={(e) => setUploadVehicleTag(e.target.value)}
                placeholder="ex. VW Passat B8 · CRLB"
                className="w-full px-3 py-2 text-xs bg-[var(--dmy-card)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Notă scurtă (opțional)</label>
              <input
                type="text"
                value={uploadNotes}
                onChange={(e) => setUploadNotes(e.target.value)}
                placeholder="ex. Tablou siguranțe & ECU pini"
                className="w-full px-3 py-2 text-xs bg-[var(--dmy-card)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-zinc-400">
              Trage fișierele PDF aici sau apasă butonul pentru încărcare multiplă.
            </span>
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-md hover:bg-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              <span>Încarcă schemă PDF</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Caută PDF după nume, mașină, cod..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[var(--dmy-inset)] border border-white/15 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F59E0B]"
            />
          </div>

          <div className="flex flex-wrap gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg">
            <button
              type="button"
              onClick={() => setFilterCat('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                filterCat === 'all'
                  ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Toate ({pdfs.length})
            </button>
            {(Object.keys(PDF_CATEGORY_LABELS) as SchematicPdfCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                  filterCat === cat
                    ? 'bg-[#F59E0B] text-[#0A0B0D] font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {PDF_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        {/* List + Embedded Viewer Split */}
        {filteredPdfs.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-white/10 rounded-lg space-y-1.5">
            <FileText className="w-7 h-7 text-zinc-500 mx-auto" />
            <div className="text-sm text-zinc-300">
              {pdfs.length === 0
                ? 'Nu ai încărcat încă nicio schemă PDF.'
                : 'Niciun PDF nu corespunde filtrării.'}
            </div>
            <p className="text-xs text-zinc-500">
              Poți încărca scheme din Autodata, ElsaWin, HaynesPro sau manuale PDF pentru acces rapid pe elevator.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* PDF List */}
            <div className="lg:col-span-5 space-y-2 max-h-[580px] overflow-y-auto pr-1">
              {filteredPdfs.map((entry) => {
                const isSelected = entry.id === activePdfId;
                return (
                  <div
                    key={entry.id}
                    className={`flex items-start justify-between gap-3 p-3 rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-[#171A20] border-[#F59E0B]'
                        : 'bg-[var(--dmy-inset)] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openPdfInViewer(entry)}
                      className="text-left flex-1 min-w-0 space-y-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-[#F59E0B] shrink-0" />
                        <span className="text-xs font-semibold text-white truncate">
                          {entry.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {PDF_CATEGORY_LABELS[entry.category]}
                        {entry.vehicleTag ? ` · ${entry.vehicleTag}` : ''}
                        {` · ${formatBytes(entry.sizeBytes)}`}
                      </div>
                      {entry.notes && (
                        <div className="text-[11px] text-zinc-500 truncate">{entry.notes}</div>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (armedDeleteId === entry.id) {
                          handleDeletePdf(entry.id);
                          setArmedDeleteId(null);
                        } else {
                          setArmedDeleteId(entry.id);
                          window.setTimeout(() => setArmedDeleteId(null), 3000);
                        }
                      }}
                      aria-label={`Șterge ${entry.name}`}
                      className={`px-2 py-1 text-xs rounded transition-colors cursor-pointer shrink-0 ${
                        armedDeleteId === entry.id
                          ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                          : 'text-zinc-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {armedDeleteId === entry.id ? 'Șterge?' : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Embedded PDF Viewer */}
            <div className="lg:col-span-7 border border-white/10 rounded-lg bg-[var(--dmy-inset)] p-3 space-y-3">
              {activePdfEntry && activePdfUrl ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {activePdfEntry.name}
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {PDF_CATEGORY_LABELS[activePdfEntry.category]}
                        {activePdfEntry.vehicleTag ? ` · ${activePdfEntry.vehicleTag}` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handlePrintEmbeddedPdf}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Printează PDF</span>
                      </button>

                      <a
                        href={activePdfUrl}
                        download={activePdfEntry.name}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[var(--dmy-card)] text-zinc-200 border border-white/15 rounded hover:border-white/30 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descarcă</span>
                      </a>

                      <a
                        href={activePdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[var(--dmy-card)] text-zinc-200 border border-white/15 rounded hover:border-white/30 whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Tab nou</span>
                      </a>
                    </div>
                  </div>

                  <iframe
                    ref={pdfIframeRef}
                    title={activePdfEntry.name}
                    src={activePdfUrl}
                    className="w-full h-[520px] rounded border border-white/10 bg-white"
                  />
                </>
              ) : (
                <div className="h-[320px] flex flex-col items-center justify-center text-center px-4 space-y-2">
                  <FileText className="w-8 h-8 text-zinc-500" />
                  <div className="text-xs text-zinc-300 font-medium">
                    Selectează un fișier PDF din listă pentru vizualizare și printare.
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
      )}

      <SchematicPrintModal data={printData} onClose={() => setPrintData(null)} />
    </div>
  );
}
