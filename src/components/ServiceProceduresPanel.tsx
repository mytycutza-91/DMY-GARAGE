import { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ListChecks,
  Printer,
  Wrench,
} from 'lucide-react';
import {
  SERVICE_PROCEDURES,
  type ServiceProcedureId,
} from '../data/fluidsAndProcedures';
import {
  SchematicPrintModal,
  type PrintableSchematicData,
} from './SchematicPrintModal';

function ProcedureSvgDiagram({
  procedureId,
  forPrintPaper,
}: {
  procedureId: ServiceProcedureId;
  forPrintPaper?: boolean;
}) {
  const bg = forPrintPaper ? '#FFFFFF' : '#0A0B0D';
  const card = forPrintPaper ? '#F4F4F5' : '#121418';
  const stroke = forPrintPaper ? '#18181B' : '#E4E4E7';
  const muted = forPrintPaper ? '#52525B' : '#A1A1AA';
  const accent = forPrintPaper ? '#B45309' : '#F59E0B';
  const blue = forPrintPaper ? '#0369A1' : '#38BDF8';
  const green = forPrintPaper ? '#047857' : '#10B981';
  const red = forPrintPaper ? '#B91C1C' : '#F87171';

  switch (procedureId) {
    case 'turbo_prime':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          <rect x="30" y="180" width="210" height="46" rx="6" fill={card} stroke={muted} strokeWidth="1.5" />
          <text x="135" y="207" textAnchor="middle" fill={stroke} fontSize="11" fontWeight="700">
            BAIE ULEI + SORB + POMPĂ
          </text>
          <path d="M 85 180 L 85 52 L 265 52" fill="none" stroke={accent} strokeWidth="4" />
          <circle cx="85" cy="110" r="11" fill={card} stroke={red} strokeWidth="2" />
          <text x="85" y="114" textAnchor="middle" fill={red} fontSize="10" fontWeight="700">!</text>
          <text x="104" y="106" fill={red} fontSize="10" fontWeight="700">
            CURĂȚĂ / SCOATE SITA BANJO!
          </text>
          <text x="104" y="120" fill={muted} fontSize="9.5">
            Conductă tur nouă + ulei proaspăt cu seringa
          </text>
          <circle cx="285" cy="52" r="14" fill={accent} />
          <text x="285" y="56" textAnchor="middle" fill="#0A0B0D" fontSize="9" fontWeight="700">TUR</text>
          <text x="285" y="28" textAnchor="middle" fill={accent} fontSize="10" fontWeight="700">
            Banjo 22–28 Nm (șaibe Cu NOI)
          </text>
          <circle cx="330" cy="110" r="36" fill={card} stroke={blue} strokeWidth="2.5" />
          <rect x="275" y="96" width="110" height="28" rx="4" fill={card} stroke={stroke} strokeWidth="2" />
          <circle cx="395" cy="110" r="34" fill={card} stroke={red} strokeWidth="2.5" />
          <line x1="280" y1="110" x2="395" y2="110" stroke={accent} strokeWidth="3" />
          <text x="330" y="114" textAnchor="middle" fill={stroke} fontSize="10" fontWeight="700">CHRA LAGĂR</text>
          <text x="242" y="114" textAnchor="end" fill={blue} fontSize="10" fontWeight="700">ADMISIE</text>
          <text x="442" y="114" fill={red} fontSize="10" fontWeight="700">EVACUARE → DPF</text>
          <path d="M 330 126 L 330 202 L 240 202" fill="none" stroke={green} strokeWidth="4" />
          <text x="342" y="168" fill={green} fontSize="10" fontWeight="700">RETUR GRAVITAȚIONAL (10–12 Nm)</text>
          <text x="342" y="182" fill={muted} fontSize="9.5">FĂRĂ SILICON pe garnitură · furtun liber</text>
          <rect x="445" y="145" width="215" height="82" rx="6" fill={card} stroke={accent} strokeWidth="1.5" />
          <text x="457" y="165" fill={accent} fontSize="10.5" fontWeight="700">AMORSARE OBLIGATORIE:</text>
          <text x="457" y="182" fill={stroke} fontSize="9.5">1. Seringă ulei nou direct în gaura TUR</text>
          <text x="457" y="197" fill={stroke} fontSize="9.5">2. Automată 10s cu mufe injectoare scoase</text>
          <text x="457" y="212" fill={stroke} fontSize="9.5">3. Ralanti 2–3 min fără turație!</text>
        </svg>
      );

    case 'injectors_cr':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          <rect x="130" y="95" width="230" height="120" rx="4" fill={card} stroke={muted} strokeWidth="1.5" />
          <rect x="215" y="95" width="60" height="96" fill={bg} stroke={stroke} strokeWidth="1.2" />
          <path d="M 165 215 L 185 198 L 305 198 L 325 215 Z" fill={bg} stroke={red} strokeWidth="1.5" />
          <text x="245" y="212" textAnchor="middle" fill={red} fontSize="9" fontWeight="700">
            CAMERĂ ARDERE (Dop protecție la frezare!)
          </text>
          <rect x="35" y="34" width="140" height="24" rx="5" fill={card} stroke={accent} strokeWidth="2" />
          <text x="105" y="50" textAnchor="middle" fill={accent} fontSize="10" fontWeight="700">RAMPĂ COMMON RAIL</text>
          <path d="M 175 46 L 228 46 L 228 60" fill="none" stroke={accent} strokeWidth="3" />
          <text x="195" y="32" fill={stroke} fontSize="9.5" fontWeight="700">Piuliță 22–28 Nm</text>
          <rect x="226" y="45" width="38" height="125" rx="4" fill={card} stroke={blue} strokeWidth="2" />
          <rect x="240" y="170" width="10" height="24" fill={blue} />
          <rect x="222" y="176" width="46" height="8" rx="2" fill={accent} />
          <line x1="272" y1="180" x2="385" y2="180" stroke={accent} strokeWidth="1.5" strokeDasharray="3 3" />
          <text x="392" y="176" fill={accent} fontSize="10.5" fontWeight="700">Șaibă cupru NOUĂ + Scaun frezat plan</text>
          <text x="392" y="191" fill={muted} fontSize="9.5">Aspirator pornit + dop vaselină în gaură la frezare!</text>
          <rect x="175" y="75" width="105" height="12" rx="3" fill={stroke} />
          <line x1="190" y1="62" x2="190" y2="128" stroke={green} strokeWidth="4" />
          <text x="392" y="84" fill={green} fontSize="10.5" fontWeight="700">
            Bridă + Șurub NOU (K9K: 28 Nm · VAG: 8 Nm + 180°)
          </text>
          <rect x="392" y="108" width="260" height="46" rx="6" fill={card} stroke={blue} strokeWidth="1.5" />
          <text x="404" y="127" fill={blue} fontSize="10" fontWeight="700">CODARE IMA / C2I ÎN TESTER:</text>
          <text x="404" y="143" fill={stroke} fontSize="9.5">Scrie codul de 6–7 caractere de pe fiecare injector nou!</text>
          <text x="392" y="50" fill={muted} fontSize="9.5">Vaselină ceramică DOAR pe corp (NICIO picătură pe duză!)</text>
        </svg>
      );

    case 'egr_cooler':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          <rect x="28" y="95" width="120" height="58" rx="6" fill={card} stroke={red} strokeWidth="2" />
          <text x="88" y="121" textAnchor="middle" fill={red} fontSize="10.5" fontWeight="700">EVACUARE</text>
          <text x="88" y="137" textAnchor="middle" fill={muted} fontSize="9">Gaze fierbinți</text>
          <rect x="185" y="78" width="165" height="90" rx="8" fill={card} stroke={blue} strokeWidth="2" />
          <text x="267" y="102" textAnchor="middle" fill={blue} fontSize="11" fontWeight="700">RĂCITOR EGR</text>
          <text x="267" y="120" textAnchor="middle" fill={stroke} fontSize="9.5">Test etanșeitate internă +</text>
          <text x="267" y="134" textAnchor="middle" fill={stroke} fontSize="9.5">capsulă vacuum bypass</text>
          <line x1="148" y1="124" x2="185" y2="124" stroke={red} strokeWidth="4" />
          <path d="M 225 78 L 225 36 L 310 36 L 310 78" fill="none" stroke={blue} strokeWidth="3" />
          <text x="267" y="25" textAnchor="middle" fill={blue} fontSize="10" fontWeight="700">
            ANTIGEL (Golește 2–3 L înainte de demontare!)
          </text>
          <path d="M 350 124 L 420 124" fill="none" stroke={accent} strokeWidth="6" strokeDasharray="6 3" />
          <text x="385" y="108" textAnchor="middle" fill={accent} fontSize="9.5" fontWeight="700">20–25 Nm</text>
          <rect x="420" y="84" width="115" height="80" rx="6" fill={card} stroke={accent} strokeWidth="2" />
          <text x="477" y="110" textAnchor="middle" fill={accent} fontSize="10.5" fontWeight="700">SUPAPĂ EGR</text>
          <text x="477" y="127" textAnchor="middle" fill={stroke} fontSize="9.5">M6: max 9–12 Nm!</text>
          <text x="477" y="143" textAnchor="middle" fill={green} fontSize="9">Adaptare tester</text>
          <rect x="558" y="84" width="95" height="80" rx="6" fill={card} stroke={green} strokeWidth="2" />
          <text x="605" y="112" textAnchor="middle" fill={green} fontSize="10" fontWeight="700">ADMISIE</text>
          <text x="605" y="128" textAnchor="middle" fill={stroke} fontSize="9">Clapetă 10 Nm</text>
          <line x1="535" y1="124" x2="558" y2="124" stroke={green} strokeWidth="4" />
          <rect x="185" y="188" width="468" height="42" rx="6" fill={card} stroke={muted} strokeWidth="1" />
          <text x="200" y="213" fill={stroke} fontSize="10">
            Curăță obligatoriu cotul de intrare în galeria de admisie (calamina + vapori de ulei blochează 80% din debit!).
          </text>
        </svg>
      );

    case 'dpf_egt':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          <rect x="26" y="102" width="84" height="56" rx="6" fill={card} stroke={muted} strokeWidth="1.5" />
          <text x="68" y="134" textAnchor="middle" fill={stroke} fontSize="10" fontWeight="700">TURBO</text>
          <line x1="110" y1="130" x2="155" y2="130" stroke={accent} strokeWidth="6" />
          <rect x="128" y="112" width="12" height="36" rx="2" fill={accent} />
          <text x="134" y="100" textAnchor="middle" fill={accent} fontSize="9.5" fontWeight="700">V-Band 12–18 Nm</text>
          <rect x="155" y="86" width="320" height="88" rx="14" fill={card} stroke={stroke} strokeWidth="2" />
          <rect x="175" y="96" width="90" height="68" rx="4" fill={bg} stroke={blue} strokeWidth="1.5" />
          <text x="220" y="134" textAnchor="middle" fill={blue} fontSize="10" fontWeight="700">OXI-CAT</text>
          <rect x="285" y="96" width="170" height="68" rx="4" fill={bg} stroke={accent} strokeWidth="1.5" />
          <text x="370" y="128" textAnchor="middle" fill={accent} fontSize="11" fontWeight="700">FILTRU DPF</text>
          <text x="370" y="144" textAnchor="middle" fill={muted} fontSize="9">Resetare cenușă din tester!</text>
          <line x1="220" y1="86" x2="220" y2="48" stroke={red} strokeWidth="3" />
          <text x="220" y="38" textAnchor="middle" fill={red} fontSize="9.5" fontWeight="700">EGT 1 / Lambda (35–45 Nm)</text>
          <line x1="435" y1="86" x2="435" y2="48" stroke={red} strokeWidth="3" />
          <text x="435" y="38" textAnchor="middle" fill={red} fontSize="9.5" fontWeight="700">EGT 2 Ieșire (pastă DOAR pe filet!)</text>
          <rect x="515" y="36" width="140" height="58" rx="6" fill={card} stroke={green} strokeWidth="2" />
          <text x="585" y="60" textAnchor="middle" fill={green} fontSize="10" fontWeight="700">SENZOR ΔP (8–10 Nm)</text>
          <text x="585" y="76" textAnchor="middle" fill={muted} fontSize="9">Furtune silicon + ștuț curat</text>
          <path d="M 275 174 L 275 205 L 555 205 L 555 94" fill="none" stroke={green} strokeWidth="2" />
          <path d="M 465 174 L 465 193 L 610 193 L 610 94" fill="none" stroke={blue} strokeWidth="2" />
          <text x="30" y="232" fill={accent} fontSize="10" fontWeight="700">
            SFAT: Încălzește ușor bosajul (piulița sudată) înainte să desfaci sondele cu cheie despicată 6-lat!
          </text>
        </svg>
      );

    case 'cylinder_head':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          {/* 10-bolt spiral unbolt vs tighten diagram */}
          <rect x="30" y="24" width="330" height="160" rx="8" fill={card} stroke={stroke} strokeWidth="1.8" />
          <text x="195" y="46" textAnchor="middle" fill={accent} fontSize="10.5" fontWeight="700">
            ORDINE STRÂNGERE CHIULASĂ (1 → 10 din centru)
          </text>
          {[
            { x: 68, y: 84, n: 8 },
            { x: 132, y: 84, n: 4 },
            { x: 195, y: 84, n: 1 },
            { x: 258, y: 84, n: 5 },
            { x: 322, y: 84, n: 9 },
            { x: 68, y: 142, n: 10 },
            { x: 132, y: 142, n: 6 },
            { x: 195, y: 142, n: 2 },
            { x: 258, y: 142, n: 3 },
            { x: 322, y: 142, n: 7 },
          ].map((b) => (
            <g key={b.n}>
              <circle cx={b.x} cy={b.y} r="14" fill={b.n <= 2 ? accent : bg} stroke={accent} strokeWidth="1.6" />
              <text x={b.x} y={b.y + 4} textAnchor="middle" fill={b.n <= 2 ? '#0A0B0D' : stroke} fontSize="11" fontWeight="700" fontFamily="monospace">
                {b.n}
              </text>
            </g>
          ))}
          <text x="195" y="172" textAnchor="middle" fill={red} fontSize="9.5" fontWeight="700">
            DESFACERE INVERSĂ: 10 → 9 → 8 → ... → 1 (din exterior spre centru!)
          </text>

          {/* MLS Gasket & Bolt hole liquid warning */}
          <rect x="385" y="24" width="265" height="202" rx="8" fill={card} stroke={blue} strokeWidth="1.6" />
          <text x="402" y="48" fill={blue} fontSize="10.5" fontWeight="700">VERIFICĂRI OBLIGATORII:</text>
          <text x="402" y="72" fill={stroke} fontSize="9.5">• Planitate cu riglă + leră max 0.05 mm</text>
          <text x="402" y="92" fill={stroke} fontSize="9.5">• Test presiune chiulasă + rectificare</text>
          <text x="402" y="112" fill={stroke} fontSize="9.5">• Șuruburi NOI (întinse din fabrică)</text>
          <text x="402" y="132" fill={stroke} fontSize="9.5">• Proeminență pistoane → găuri MLS (1/2/3)</text>
          <rect x="402" y="148" width="230" height="62" rx="6" fill={bg} stroke={red} strokeWidth="1.5" />
          <text x="414" y="168" fill={red} fontSize="10" fontWeight="700">PERICOL BLOC FISURAT:</text>
          <text x="414" y="184" fill={stroke} fontSize="9">Suflă cu aer comprimat găurile șuruburilor</text>
          <text x="414" y="198" fill={stroke} fontSize="9">din bloc (uleiul rămas sparge filetul!)</text>

          <rect x="30" y="198" width="330" height="28" rx="5" fill={card} stroke={green} strokeWidth="1.2" />
          <text x="195" y="216" textAnchor="middle" fill={green} fontSize="9.5" fontWeight="700">
            Exemplu strângere TDI: 40 Nm → 60 Nm → +90° → +90°
          </text>
        </svg>
      );

    case 'timing_belt_kit':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          {/* Camshaft pulley */}
          <circle cx="155" cy="70" r="42" fill={card} stroke={accent} strokeWidth="3" />
          <text x="155" y="66" textAnchor="middle" fill={accent} fontSize="10" fontWeight="700">AX CAME</text>
          <text x="155" y="82" textAnchor="middle" fill={green} fontSize="9" fontWeight="700">Cală blocare</text>

          {/* HP Pump pulley */}
          <circle cx="310" cy="115" r="34" fill={card} stroke={blue} strokeWidth="2.5" />
          <text x="310" y="112" textAnchor="middle" fill={blue} fontSize="9.5" fontWeight="700">POMPĂ ÎP</text>
          <text x="310" y="126" textAnchor="middle" fill={muted} fontSize="8.5">(semn dCi/TDI)</text>

          {/* Water pump + tensioner */}
          <circle cx="235" cy="148" r="24" fill={card} stroke={muted} strokeWidth="2" />
          <text x="235" y="152" textAnchor="middle" fill={stroke} fontSize="8.5" fontWeight="700">POMPĂ</text>

          <circle cx="95" cy="140" r="22" fill={card} stroke={red} strokeWidth="2.5" />
          <text x="95" y="143" textAnchor="middle" fill={red} fontSize="8.5" fontWeight="700">ÎNTINZ.</text>

          {/* Crankshaft pulley */}
          <circle cx="170" cy="202" r="28" fill={card} stroke={accent} strokeWidth="3" />
          <text x="170" y="200" textAnchor="middle" fill={accent} fontSize="9.5" fontWeight="700">VIBROCHEN</text>
          <text x="170" y="213" textAnchor="middle" fill={green} fontSize="8.5">Pin PMS</text>

          {/* Timing belt path */}
          <path d="M 116 54 L 315 82 L 336 135 L 185 228 L 142 204 L 74 140 Z" fill="none" stroke={stroke} strokeWidth="2.5" strokeDasharray="5 3" />

          {/* Tensioner window & verification steps */}
          <rect x="385" y="26" width="265" height="200" rx="8" fill={card} stroke={accent} strokeWidth="1.6" />
          <text x="402" y="50" fill={accent} fontSize="10.5" fontWeight="700">CONTROL ÎNTINZĂTOR & PUNCT:</text>
          <text x="402" y="74" fill={stroke} fontSize="9.5">1. Blochează vibrochen (pin) + ax came</text>
          <text x="402" y="94" fill={stroke} fontSize="9.5">2. Slăbește pinion ax came (unde e reglabil)</text>
          <text x="402" y="114" fill={stroke} fontSize="9.5">3. Întinde rola până acul e în fereastra „V”</text>
          <text x="402" y="134" fill={green} fontSize="9.5" fontWeight="700">4. Scoate calele + rotește 2 ture (720°)</text>
          <text x="402" y="154" fill={green} fontSize="9.5" fontWeight="700">5. Reintrodu calele → verificare perfectă!</text>
          <text x="402" y="182" fill={red} fontSize="9.5" fontWeight="700">NU roti motorul invers acelor de ceas!</text>
          <text x="402" y="204" fill={muted} fontSize="9">Întinzător: 20–27 Nm · Fulie damper: cuplu nou</text>
        </svg>
      );

    case 'glowplugs_cr':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          {/* Torque danger meter */}
          <rect x="30" y="28" width="300" height="196" rx="8" fill={card} stroke={red} strokeWidth="1.6" />
          <text x="180" y="52" textAnchor="middle" fill={red} fontSize="11" fontWeight="700">
            ZONE CUPLU DE RUPERE BUJII DIESEL!
          </text>
          <rect x="52" y="72" width="256" height="28" rx="4" fill={bg} stroke={green} strokeWidth="1.5" />
          <text x="64" y="90" fill={green} fontSize="10" fontWeight="700">Strângere M8: 8–10 Nm · M10: 12–15 Nm</text>
          <rect x="52" y="112" width="256" height="28" rx="4" fill={bg} stroke={accent} strokeWidth="1.5" />
          <text x="64" y="130" fill={accent} fontSize="10" fontWeight="700">Desfacere maximă sigură: ~18 Nm (M8) / 28 Nm</text>
          <rect x="52" y="152" width="256" height="28" rx="4" fill={bg} stroke={red} strokeWidth="1.5" />
          <text x="64" y="170" fill={red} fontSize="10" fontWeight="700">RUPERE CAP/FILET: ~20 Nm (M8) / 35 Nm (M10)!</text>
          <text x="180" y="206" textAnchor="middle" fill={stroke} fontSize="9.5">
            Setează cheia dinamometrică sub pragul roșu la desfacere!
          </text>

          {/* Voltage & procedure */}
          <rect x="355" y="28" width="295" height="196" rx="8" fill={card} stroke={blue} strokeWidth="1.6" />
          <text x="372" y="52" fill={blue} fontSize="10.5" fontWeight="700">VOLTAJ & EXTRACȚIE FĂRĂ RUPERE:</text>
          <text x="372" y="76" fill={stroke} fontSize="9.5">1. Măsoară Ω (normal 0.4–1.2 Ω, ∞ = arsă)</text>
          <text x="372" y="96" fill={red} fontSize="9.5" fontWeight="700">2. NU testa cu 12V bujii de 4.4V/5V/7V!</text>
          <text x="372" y="116" fill={stroke} fontSize="9.5">3. Încălzește motorul la 75–80 °C + degripant</text>
          <text x="372" y="136" fill={stroke} fontSize="9.5">4. Lucrează ¼ tură înainte-înapoi dacă scârțâie</text>
          <text x="372" y="156" fill={stroke} fontSize="9.5">5. Alezează puțul + pastă ceramică pe filet</text>
          <text x="372" y="184" fill={accent} fontSize="9.5" fontWeight="700">Bujie cu senzor PSG: 10–12 Nm (fragilă!)</text>
        </svg>
      );

    case 'alternator_starter':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          <rect x="30" y="36" width="130" height="72" rx="6" fill={card} stroke={red} strokeWidth="2" />
          <text x="95" y="64" textAnchor="middle" fill={stroke} fontSize="11" fontWeight="700">BATERIE 12V</text>
          <text x="95" y="84" textAnchor="middle" fill={red} fontSize="10" fontWeight="700">DECONECTEAZĂ (−)!</text>
          <path d="M 160 66 L 340 66" fill="none" stroke={red} strokeWidth="4" />
          <path d="M 245 66 L 245 162 L 340 162" fill="none" stroke={red} strokeWidth="4" />
          <text x="245" y="54" textAnchor="middle" fill={red} fontSize="9.5" fontWeight="700">
            Cablu gros B+ (direct pe baterie, FĂRĂ siguranță!)
          </text>
          <rect x="340" y="34" width="180" height="82" rx="8" fill={card} stroke={accent} strokeWidth="2" />
          <text x="430" y="60" textAnchor="middle" fill={accent} fontSize="11" fontWeight="700">ALTERNATOR (B+: 10–14 Nm)</text>
          <text x="430" y="78" textAnchor="middle" fill={stroke} fontSize="9.5">Fixare: 35–48 Nm · 13.8–14.8V</text>
          <text x="430" y="96" textAnchor="middle" fill={blue} fontSize="9.5">LIN / BSS comandă ECU</text>
          <circle cx="575" cy="75" r="32" fill={card} stroke={blue} strokeWidth="2.5" />
          <text x="575" y="72" textAnchor="middle" fill={blue} fontSize="10" fontWeight="700">FULIE OAP</text>
          <text x="575" y="86" textAnchor="middle" fill={stroke} fontSize="8.5">65–85 Nm</text>
          <text x="575" y="125" textAnchor="middle" fill={accent} fontSize="9.5" fontWeight="700">Unisens · Sculă 33 dinți</text>
          <rect x="340" y="138" width="210" height="84" rx="8" fill={card} stroke={green} strokeWidth="2" />
          <text x="445" y="164" textAnchor="middle" fill={green} fontSize="11" fontWeight="700">ELECTROMOTOR (DEMAROR)</text>
          <text x="445" y="182" textAnchor="middle" fill={stroke} fontSize="9.5">Borna 50 (contact) + B+ (10–14 Nm)</text>
          <text x="445" y="200" textAnchor="middle" fill={muted} fontSize="9.5">Curăță contactul carcasei pe cutie (MASĂ!)</text>
          <rect x="30" y="142" width="180" height="72" rx="6" fill={card} stroke={muted} strokeWidth="1" />
          <text x="42" y="164" fill={accent} fontSize="10" fontWeight="700">TEST FULIE OAP:</text>
          <text x="42" y="181" fill={stroke} fontSize="9.5">1 sens blochează rotorul</text>
          <text x="42" y="197" fill={stroke} fontSize="9.5">Sens opus scapă lin!</text>
        </svg>
      );

    case 'cooling_bleed':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          <rect x="30" y="34" width="130" height="74" rx="8" fill={card} stroke={blue} strokeWidth="2" />
          <text x="95" y="60" textAnchor="middle" fill={blue} fontSize="10.5" fontWeight="700">VAS EXPANSIUNE</text>
          <text x="95" y="78" textAnchor="middle" fill={stroke} fontSize="9.5">Nivel MIN–MAX la rece</text>
          <text x="95" y="94" textAnchor="middle" fill={accent} fontSize="9">NU amesteca Type D cu G12!</text>
          <rect x="30" y="138" width="130" height="84" rx="6" fill={card} stroke={stroke} strokeWidth="2" />
          <text x="95" y="176" textAnchor="middle" fill={stroke} fontSize="10.5" fontWeight="700">RADIATOR + VENTILATOR</text>
          <text x="95" y="194" textAnchor="middle" fill={muted} fontSize="9">Așteaptă pornire ventilator</text>
          <rect x="235" y="128" width="185" height="94" rx="8" fill={card} stroke={accent} strokeWidth="2" />
          <text x="327" y="152" textAnchor="middle" fill={accent} fontSize="10.5" fontWeight="700">POMPĂ APĂ (10–15 Nm cruce)</text>
          <text x="327" y="172" textAnchor="middle" fill={stroke} fontSize="9.5">Carcasă termostat: 8–10 Nm</text>
          <text x="327" y="190" textAnchor="middle" fill={muted} fontSize="9">Garnitură uscată (fără exces silicon!)</text>
          <rect x="475" y="34" width="175" height="82" rx="8" fill={card} stroke={red} strokeWidth="2" />
          <text x="562" y="58" textAnchor="middle" fill={red} fontSize="10.5" fontWeight="700">CALORIFER BORD (Căldură MAX)</text>
          <text x="562" y="76" textAnchor="middle" fill={stroke} fontSize="9.5">Aerisitor furtun + carcasă: 2–3 Nm</text>
          <text x="562" y="94" textAnchor="middle" fill={green} fontSize="9">Flux continuu fără bule!</text>
          <path d="M 160 165 L 235 165" fill="none" stroke={blue} strokeWidth="3.5" />
          <path d="M 420 158 L 562 158 L 562 116" fill="none" stroke={red} strokeWidth="3.5" />
          <path d="M 475 72 L 160 72" fill="none" stroke={accent} strokeWidth="3" />
          <rect x="475" y="146" width="175" height="76" rx="6" fill={card} stroke={green} strokeWidth="1.5" />
          <text x="488" y="170" fill={green} fontSize="10" fontWeight="700">AERISIRE PROFESIONALĂ:</text>
          <text x="488" y="187" fill={stroke} fontSize="9.5">1. Trusă vacuum AirLift (ideal)</text>
          <text x="488" y="203" fill={stroke} fontSize="9.5">2. Activare pompă electrică tester</text>
        </svg>
      );

    case 'steering_subframe':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          {/* Subframe */}
          <rect x="180" y="26" width="320" height="44" rx="8" fill={card} stroke={accent} strokeWidth="2" />
          <text x="340" y="52" textAnchor="middle" fill={accent} fontSize="11" fontWeight="700">
            CADRU MOTOR / SUBFRAME (100–130 Nm + 90°)
          </text>
          {/* Steering Rack */}
          <rect x="155" y="96" width="370" height="36" rx="6" fill={card} stroke={blue} strokeWidth="2" />
          <text x="340" y="118" textAnchor="middle" fill={blue} fontSize="10.5" fontWeight="700">
            CASETĂ DIRECȚIE EPS + CRUCE CARDAN (22–30 Nm)
          </text>
          {/* Tie rods left & right */}
          <line x1="60" y1="114" x2="155" y2="114" stroke={green} strokeWidth="4" />
          <circle cx="60" cy="114" r="10" fill={accent} />
          <text x="32" y="146" fill={green} fontSize="9.5" fontWeight="700">Cap bară (45–60 Nm)</text>
          <line x1="525" y1="114" x2="620" y2="114" stroke={green} strokeWidth="4" />
          <circle cx="620" cy="114" r="10" fill={accent} />
          <text x="530" y="146" fill={green} fontSize="9.5" fontWeight="700">Axială: 70–90 Nm</text>

          {/* Critical warnings */}
          <rect x="30" y="168" width="620" height="58" rx="8" fill={card} stroke={red} strokeWidth="1.5" />
          <text x="48" y="191" fill={red} fontSize="10" fontWeight="700">
            1. BLOCHEAZĂ VOLANUL DREPT înainte să scoți cardanul casetei — altfel rupi spira airbag (clockspring)!
          </text>
          <text x="48" y="211" fill={stroke} fontSize="9.5">
            2. După montaj: strânge bucșele basculelor PE ROȚI, calibrează senzorul G85 în tester și fă geometria!
          </text>
        </svg>
      );

    case 'epb_brakes':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          {/* Disc & Hub */}
          <circle cx="155" cy="125" r="82" fill={card} stroke={stroke} strokeWidth="2.5" />
          <circle cx="155" cy="125" r="32" fill={bg} stroke={accent} strokeWidth="2" />
          <text x="155" y="122" textAnchor="middle" fill={accent} fontSize="9.5" fontWeight="700">BUTUC</text>
          <text x="155" y="135" textAnchor="middle" fill={muted} fontSize="8.5">Curăță rugina!</text>

          {/* EPB Caliper + Bracket */}
          <rect x="200" y="64" width="120" height="122" rx="10" fill={card} stroke={red} strokeWidth="2.5" />
          <text x="260" y="96" textAnchor="middle" fill={red} fontSize="10.5" fontWeight="700">ETRIER EPB</text>
          <text x="260" y="116" textAnchor="middle" fill={stroke} fontSize="9.5">Culise: 25–35 Nm</text>
          <text x="260" y="134" textAnchor="middle" fill={stroke} fontSize="9.5">Port-etrier: 90–120 Nm</text>
          <text x="260" y="156" textAnchor="middle" fill={blue} fontSize="9" fontWeight="700">Mufă motor EPB</text>

          {/* Service steps */}
          <rect x="355" y="34" width="295" height="182" rx="8" fill={card} stroke={blue} strokeWidth="1.6" />
          <text x="372" y="58" fill={blue} fontSize="10.5" fontWeight="700">PAȘI OBLIGATORII ETRIER ELECTRIC EPB:</text>
          <text x="372" y="82" fill={red} fontSize="9.5" fontWeight="700">1. Retrage pistonul DIN TESTER (Service Mode)!</text>
          <text x="372" y="102" fill={stroke} fontSize="9.5">2. Nu lăsa etrierul atârnat în furtun (cârlig S)</text>
          <text x="372" y="122" fill={stroke} fontSize="9.5">3. Unge culisele DOAR cu vaselină siliconică</text>
          <text x="372" y="142" fill={stroke} fontSize="9.5">4. Fără vaselină de cupru între butuc și disc</text>
          <text x="372" y="162" fill={green} fontSize="9.5" fontWeight="700">5. Închide EPB în tester + pompează pedala!</text>
          <text x="372" y="192" fill={accent} fontSize="9">Disc șurub Torx: 8–12 Nm · Aerisitor: 8–12 Nm</text>
        </svg>
      );

    case 'bearing_macpherson':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          <rect x="85" y="22" width="110" height="18" rx="4" fill={accent} />
          <text x="210" y="35" fill={accent} fontSize="10" fontWeight="700">Flanșă sus (3× M8: 20–30 Nm)</text>
          <rect x="128" y="40" width="24" height="105" rx="3" fill={card} stroke={stroke} strokeWidth="1.5" />
          <path d="M 110 52 L 170 64 L 110 76 L 170 88 L 110 100 L 170 112" fill="none" stroke={muted} strokeWidth="3.5" />
          <text x="210" y="84" fill={stroke} fontSize="10">Arc comprimat simetric + capăt în opritor</text>
          <line x1="55" y1="215" x2="225" y2="205" stroke={green} strokeWidth="7" strokeLinecap="round" />
          <circle cx="65" cy="215" r="9" fill={card} stroke={green} strokeWidth="2.5" />
          <text x="210" y="222" fill={green} fontSize="10.5" fontWeight="700">
            Bucșe basculă (70–110 Nm DOAR CU MAȘINA PE ROȚI!)
          </text>
          <rect x="405" y="55" width="240" height="130" rx="8" fill={card} stroke={blue} strokeWidth="2" />
          <text x="525" y="80" textAnchor="middle" fill={blue} fontSize="11" fontWeight="700">RULMENT CU INEL MAGNETIC ABS</text>
          <rect x="445" y="96" width="55" height="58" rx="4" fill={bg} stroke={stroke} strokeWidth="2" />
          <rect x="435" y="96" width="10" height="58" rx="2" fill={red} />
          <text x="415" y="128" textAnchor="end" fill={red} fontSize="9.5" fontWeight="700">ABS →</text>
          <text x="515" y="114" fill={red} fontSize="10" fontWeight="700">Fața magnetică SPRE senzor!</text>
          <text x="515" y="132" fill={stroke} fontSize="9.5">Verifică cu folia tester magnetică!</text>
          <text x="515" y="150" fill={accent} fontSize="9.5" fontWeight="700">Presează pe inel ext. / int. corect!</text>
          <text x="525" y="174" textAnchor="middle" fill={stroke} fontSize="10" fontWeight="700">
            Piuliță planetară: 200–280 Nm (pe roți!)
          </text>
        </svg>
      );

    case 'cv_axle_seal':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          {/* Gearbox differential & seal */}
          <rect x="30" y="64" width="140" height="122" rx="8" fill={card} stroke={blue} strokeWidth="2" />
          <text x="100" y="96" textAnchor="middle" fill={blue} fontSize="10.5" fontWeight="700">CUTIE VITEZE</text>
          <rect x="160" y="96" width="18" height="58" rx="3" fill={red} />
          <text x="100" y="128" textAnchor="middle" fill={red} fontSize="9.5" fontWeight="700">Simering /</text>
          <text x="100" y="142" textAnchor="middle" fill={red} fontSize="9.5" fontWeight="700">Burduf 3 șurub.</text>

          {/* Inner CV + Intermediate bearing + Shaft + Outer CV */}
          <rect x="184" y="102" width="48" height="46" rx="6" fill={card} stroke={accent} strokeWidth="2" />
          <text x="208" y="128" textAnchor="middle" fill={accent} fontSize="9" fontWeight="700">Tripodă</text>
          <line x1="232" y1="125" x2="495" y2="125" stroke={stroke} strokeWidth="7" />
          <rect x="315" y="96" width="38" height="58" rx="4" fill={card} stroke={green} strokeWidth="2" />
          <text x="334" y="84" textAnchor="middle" fill={green} fontSize="9.5" fontWeight="700">
            Rulment intermediar (22–28 Nm)
          </text>
          <rect x="495" y="100" width="55" height="50" rx="8" fill={card} stroke={accent} strokeWidth="2" />
          <text x="522" y="128" textAnchor="middle" fill={accent} fontSize="9" fontWeight="700">Cap ext.</text>
          <rect x="550" y="114" width="60" height="22" rx="3" fill={accent} />
          <text x="580" y="94" textAnchor="middle" fill={accent} fontSize="9.5" fontWeight="700">
            200–280 Nm!
          </text>

          <rect x="30" y="198" width="620" height="34" rx="6" fill={card} stroke={muted} strokeWidth="1" />
          <text x="46" y="219" fill={stroke} fontSize="9.5">
            La Renault JR5/TL4 stânga golește uleiul înainte (burduful ține uleiul)! Coliere Oetiker strânse cu cleștele dedicat.
          </text>
        </svg>
      );

    case 'dmf_clutch':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          <rect x="30" y="88" width="90" height="74" rx="4" fill={card} stroke={muted} strokeWidth="2" />
          <text x="75" y="122" textAnchor="middle" fill={stroke} fontSize="10" fontWeight="700">VIBROCHEN</text>
          <text x="75" y="138" textAnchor="middle" fill={red} fontSize="9">Simering palier!</text>
          <rect x="135" y="42" width="52" height="166" rx="6" fill={card} stroke={accent} strokeWidth="2.5" />
          <text x="161" y="128" textAnchor="middle" fill={accent} fontSize="10" fontWeight="700" transform="rotate(-90 161 128)">
            VOLANTĂ DMF (60 Nm + 90°)
          </text>
          <text x="161" y="28" textAnchor="middle" fill={accent} fontSize="9.5" fontWeight="700">
            Șuruburi NOI + Loctite 243!
          </text>
          <rect x="202" y="54" width="20" height="142" rx="3" fill={blue} />
          <rect x="234" y="46" width="38" height="158" rx="6" fill={card} stroke={green} strokeWidth="2" />
          <text x="253" y="28" textAnchor="middle" fill={green} fontSize="9.5" fontWeight="700">
            Placă SAC (22–28 Nm în stea)
          </text>
          <rect x="292" y="92" width="58" height="66" rx="5" fill={card} stroke={red} strokeWidth="2" />
          <text x="321" y="121" textAnchor="middle" fill={red} fontSize="10" fontWeight="700">CSC</text>
          <text x="321" y="136" textAnchor="middle" fill={stroke} fontSize="8.5">Rulment</text>
          <rect x="375" y="42" width="275" height="168" rx="8" fill={card} stroke={stroke} strokeWidth="1.5" />
          <text x="392" y="68" fill={accent} fontSize="10.5" fontWeight="700">VERIFICARE JOC VOLANTĂ DMF:</text>
          <text x="392" y="88" fill={stroke} fontSize="9.5">• Joc unghiular (rotație): max 15–20 mm (3–4 dinți)</text>
          <text x="392" y="106" fill={stroke} fontSize="9.5">• Joc axial (basculare): max 1.5–2.0 mm</text>
          <text x="392" y="124" fill={red} fontSize="9.5">• Scurgeri vaselină / zgomot metalic → ÎNLOCUIRE!</text>
          <text x="392" y="152" fill={blue} fontSize="10" fontWeight="700">MONTAJ & AERISIRE:</text>
          <text x="392" y="170" fill={stroke} fontSize="9.5">• Dorn centrare + presă SAC obligatorie la diesel</text>
          <text x="392" y="188" fill={stroke} fontSize="9.5">• Aerisește CSC înainte de a apăsa pedala!</text>
        </svg>
      );

    case 'automatic_atf':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          <rect x="35" y="42" width="290" height="150" rx="8" fill={card} stroke={blue} strokeWidth="2" />
          <text x="180" y="66" textAnchor="middle" fill={blue} fontSize="11" fontWeight="700">
            BAIE ULEI CUTIE AUTOMATĂ (DSG / ZF)
          </text>
          <rect x="65" y="148" width="230" height="44" rx="4" fill={bg} stroke={accent} strokeWidth="1.5" />
          <text x="180" y="174" textAnchor="middle" fill={accent} fontSize="9.5" fontWeight="700">
            Șuruburi baie: 8–10 Nm în spirală!
          </text>
          <rect x="200" y="106" width="16" height="42" fill={green} />
          <text x="225" y="122" fill={green} fontSize="9.5" fontWeight="700">Tub nivel preaplin</text>
          <text x="225" y="136" fill={muted} fontSize="8.5">(Deschide la 35–45 °C!)</text>
          <rect x="60" y="88" width="105" height="36" rx="4" fill={card} stroke={red} strokeWidth="1.5" />
          <text x="112" y="108" textAnchor="middle" fill={red} fontSize="9" fontWeight="700">Filtru + O-ring NOU</text>

          <rect x="355" y="42" width="295" height="176" rx="8" fill={card} stroke={accent} strokeWidth="1.8" />
          <text x="372" y="68" fill={accent} fontSize="10.5" fontWeight="700">PROCEDURĂ NIVEL EXACT:</text>
          <text x="372" y="90" fill={stroke} fontSize="9.5">1. Montează filtrul nou (verifică O-ring vechi!)</text>
          <text x="372" y="110" fill={stroke} fontSize="9.5">2. Bagă ulei nou (+0.5 L peste cât ai scos)</text>
          <text x="372" y="130" fill={stroke} fontSize="9.5">3. Motor PORNIT · treci prin P-R-N-D (câte 5s)</text>
          <text x="372" y="150" fill={green} fontSize="9.5" fontWeight="700">4. Tester 35–45 °C → scoate bușon nivel</text>
          <text x="372" y="170" fill={red} fontSize="9.5" fontWeight="700">5. Strânge bușonul ÎNAINTE să oprești motorul!</text>
          <text x="372" y="198" fill={muted} fontSize="9">Chei: Hex 8/10/14 · T27/T40 · 24 mm (DSG)</text>
        </svg>
      );

    case 'steering_rack_tie_rod':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          <rect x="40" y="96" width="250" height="44" rx="6" fill={card} stroke={stroke} strokeWidth="2" />
          <text x="165" y="122" textAnchor="middle" fill={stroke} fontSize="10.5" fontWeight="700">CASETĂ DIRECȚIE</text>
          <rect x="135" y="42" width="44" height="54" rx="4" fill={card} stroke={red} strokeWidth="2" />
          <text x="157" y="30" textAnchor="middle" fill={red} fontSize="9.5" fontWeight="700">BLOCHEAZĂ VOLANUL DREPT!</text>
          <rect x="290" y="98" width="76" height="40" rx="5" fill={bg} stroke={blue} strokeWidth="2" />
          <text x="328" y="121" textAnchor="middle" fill={blue} fontSize="9" fontWeight="700">Burduf</text>
          <line x1="366" y1="118" x2="500" y2="118" stroke={accent} strokeWidth="6" />
          <rect x="435" y="106" width="14" height="24" fill={green} />
          <text x="442" y="94" textAnchor="middle" fill={green} fontSize="9" fontWeight="700">Contrapiuliță 50 Nm</text>
          <rect x="500" y="102" width="78" height="32" rx="6" fill={card} stroke={accent} strokeWidth="2" />
          <text x="539" y="122" textAnchor="middle" fill={accent} fontSize="9" fontWeight="700">Cap bară</text>
          <text x="539" y="154" textAnchor="middle" fill={stroke} fontSize="9.5">Fuzetă: 45–60 Nm</text>
          <rect x="40" y="176" width="600" height="50" rx="6" fill={card} stroke={accent} strokeWidth="1.2" />
          <text x="56" y="198" fill={accent} fontSize="10" fontWeight="700">
            Cheie axială lungă 32–42 mm (70–95 Nm) · Numără spirele capului de bară înainte de desfacere!
          </text>
          <text x="56" y="216" fill={red} fontSize="9.5">
            Dacă se învârte volanul cu axul casetei scos → se rupe panglica airbag (clockspring)! Geometrie obligatorie la final.
          </text>
        </svg>
      );

    case 'diesel_fuel_prime':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          <rect x="35" y="64" width="120" height="100" rx="8" fill={card} stroke={blue} strokeWidth="2" />
          <text x="95" y="108" textAnchor="middle" fill={blue} fontSize="10" fontWeight="700">POMPĂ</text>
          <text x="95" y="124" textAnchor="middle" fill={blue} fontSize="10" fontWeight="700">REZERVOR</text>
          <line x1="155" y1="114" x2="215" y2="114" stroke={accent} strokeWidth="4" />
          <rect x="215" y="52" width="140" height="126" rx="8" fill={card} stroke={accent} strokeWidth="2.5" />
          <text x="285" y="84" textAnchor="middle" fill={accent} fontSize="10.5" fontWeight="700">FILTRU MOTORINĂ</text>
          <text x="285" y="104" textAnchor="middle" fill={stroke} fontSize="9">T20/T25: 4–6 Nm</text>
          <text x="285" y="122" textAnchor="middle" fill={stroke} fontSize="9">Capac 27 mm: 25 Nm</text>
          <text x="285" y="152" textAnchor="middle" fill={red} fontSize="9.5" fontWeight="700">Verifică fundul pt. ȘPAN!</text>
          <line x1="355" y1="114" x2="415" y2="114" stroke={green} strokeWidth="4" />
          <rect x="415" y="64" width="225" height="100" rx="8" fill={card} stroke={red} strokeWidth="2" />
          <text x="527" y="94" textAnchor="middle" fill={red} fontSize="10.5" fontWeight="700">POMPĂ CP4 / DELPHI</text>
          <text x="527" y="116" textAnchor="middle" fill={stroke} fontSize="9.5">AMORSEAZĂ DIN TESTER / PARĂ</text>
          <text x="527" y="134" textAnchor="middle" fill={stroke} fontSize="9.5">ÎNAINTE DE PORNIRE!</text>
          <rect x="35" y="192" width="605" height="38" rx="6" fill={card} stroke={red} strokeWidth="1.5" />
          <text x="50" y="215" fill={red} fontSize="10" fontWeight="700">
            PERICOL: Dacă dai la automat cu filtrul gol pe pompe CP4 (VAG/BMW), pompa merge pe uscat și produce șpan în tot sistemul!
          </text>
        </svg>
      );

    case 'ac_compressor_flush':
      return (
        <svg viewBox="0 0 680 250" className="w-full h-auto rounded-lg" style={{ background: bg }}>
          <rect x="35" y="54" width="180" height="122" rx="8" fill={card} stroke={blue} strokeWidth="2" />
          <text x="125" y="90" textAnchor="middle" fill={blue} fontSize="10.5" fontWeight="700">COMPRESOR A/C</text>
          <text x="125" y="112" textAnchor="middle" fill={stroke} fontSize="9.5">Prindere: 22–45 Nm</text>
          <text x="125" y="130" textAnchor="middle" fill={stroke} fontSize="9.5">Conducte: 10–20 Nm</text>
          <text x="125" y="152" textAnchor="middle" fill={accent} fontSize="9.5" fontWeight="700">O-ringuri HNBR NOI!</text>
          <line x1="215" y1="88" x2="345" y2="88" stroke={red} strokeWidth="4" />
          <text x="280" y="76" textAnchor="middle" fill={red} fontSize="9" fontWeight="700">HP (Înaltă)</text>
          <line x1="215" y1="140" x2="345" y2="140" stroke={blue} strokeWidth="4" />
          <text x="280" y="158" textAnchor="middle" fill={blue} fontSize="9" fontWeight="700">LP (Joasă)</text>
          <rect x="345" y="46" width="300" height="136" rx="8" fill={card} stroke={accent} strokeWidth="1.8" />
          <text x="362" y="72" fill={accent} fontSize="10.5" fontWeight="700">PAȘI OBLIGATORII DUPĂ GRIPARE:</text>
          <text x="362" y="94" fill={stroke} fontSize="9.5">• Schimbă Condensator + Filtru Uscător + TXV</text>
          <text x="362" y="114" fill={stroke} fontSize="9.5">• Spală conductele & vaporizatorul cu azot</text>
          <text x="362" y="134" fill={green} fontSize="9.5" fontWeight="700">• Test azot 12 bar + VACUUM 30 min!</text>
          <text x="362" y="156" fill={red} fontSize="9.5" fontWeight="700">• HIBRID/EV: STRICT ulei POE (NU PAG!)</text>
          <rect x="35" y="196" width="610" height="34" rx="6" fill={card} stroke={muted} strokeWidth="1" />
          <text x="50" y="217" fill={stroke} fontSize="9.5">
            Recuperează freonul înainte de demontare; măsoară exact cantitatea de ulei PAG 46/100 din compresorul nou.
          </text>
        </svg>
      );
  }
}

export function ServiceProceduresPanel({
  activeVehicleLabel,
}: {
  activeVehicleLabel?: string;
}) {
  const [selectedId, setSelectedId] = useState<ServiceProcedureId>('turbo_prime');
  const [visualMode, setVisualMode] = useState<'photo' | 'diagram'>('photo');
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const [printData, setPrintData] = useState<PrintableSchematicData | null>(null);

  const proc =
    SERVICE_PROCEDURES.find((p) => p.id === selectedId) || SERVICE_PROCEDURES[0];

  const handleOpenPrint = () => {
    setPrintData({
      title: proc.tabLabel,
      subtitle: proc.title,
      vehicleLabel: activeVehicleLabel,
      renderGraphic: (forPrint) => (
        <ProcedureSvgDiagram procedureId={proc.id} forPrintPaper={forPrint} />
      ),
      torqueSummary: proc.torques,
      bulletNotes: [
        `Ce ai de desfăcut: ${proc.unboltChecklist.join(' · ')}`,
        `Scule necesare: ${proc.tools}`,
        ...proc.steps,
        ...proc.warnings.map((w) => `ATENȚIE: ${w}`),
      ],
    });
  };

  const photoBroken = Boolean(imgFailed[proc.id]);

  return (
    <div className="space-y-6">
      {/* Procedure Selector Bar */}
      <section className="bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-[var(--dmy-inset)] border border-white/10 text-[#F59E0B] shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Diagrame service & pași demontare / montare ({SERVICE_PROCEDURES.length} proceduri)
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Poze concrete cu piesele și șuruburile de desfăcut, cupluri oficiale și schemă tehnică printabilă A4.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenPrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F59E0B] text-[#0A0B0D] rounded-lg hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Printează procedură A4 (PDF)</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {SERVICE_PROCEDURES.map((item) => {
            const active = item.id === proc.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F59E0B] text-[#0A0B0D]'
                    : 'bg-[var(--dmy-inset)] text-zinc-300 border border-white/10 hover:border-white/25 hover:text-white'
                }`}
              >
                {item.tabLabel}
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Procedure Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Concrete Photo / Diagram + Unbolt Checklist + Torques */}
        <div className="lg:col-span-7 bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white">{proc.title}</h3>
              <p className="text-xs text-zinc-400 mt-1">
                <span className="font-semibold text-[#F59E0B]">Scule necesare:</span> {proc.tools}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[var(--dmy-inset)] border border-white/10 rounded-lg shrink-0 self-start">
              <button
                type="button"
                onClick={() => setVisualMode('photo')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  visualMode === 'photo'
                    ? 'bg-[#F59E0B] text-[#0A0B0D]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Poză concretă</span>
              </button>
              <button
                type="button"
                onClick={() => setVisualMode('diagram')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  visualMode === 'diagram'
                    ? 'bg-[#F59E0B] text-[#0A0B0D]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Schemă cupluri</span>
              </button>
            </div>
          </div>

          {visualMode === 'photo' ? (
            <div className="space-y-2.5">
              <div className="aspect-video w-full rounded-xl overflow-hidden border border-white/10 bg-[var(--dmy-inset)] relative">
                {!photoBroken ? (
                  <img
                    src={proc.imageUrl}
                    alt={proc.imageAlt}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setImgFailed((prev) => ({ ...prev, [proc.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[var(--dmy-inset)]">
                    <Wrench className="w-8 h-8 text-[#F59E0B] mb-2" />
                    <div className="text-xs font-semibold text-white">{proc.tabLabel}</div>
                    <p className="text-[11px] text-zinc-400 mt-1 max-w-md">{proc.imageCaption}</p>
                  </div>
                )}
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed bg-[var(--dmy-inset)] border border-white/10 rounded-lg px-3.5 py-2.5">
                {proc.imageCaption}
              </p>
            </div>
          ) : (
            <div className="border border-white/10 rounded-xl overflow-hidden bg-[var(--dmy-inset)] p-2">
              <ProcedureSvgDiagram procedureId={proc.id} />
            </div>
          )}

          {/* Concrete Unbolt Checklist */}
          <div className="border border-[#F59E0B]/30 rounded-lg overflow-hidden bg-[var(--dmy-inset)]">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-[#F59E0B]/10 border-b border-[#F59E0B]/20 text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              <ListChecks className="w-4 h-4 shrink-0" />
              <span>Ce ai de desfăcut exact (șuruburi, coliere & mufe)</span>
            </div>
            <ul className="divide-y divide-white/10">
              {proc.unboltChecklist.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 px-4 py-2 text-xs text-zinc-200 leading-relaxed"
                >
                  <span className="font-mono font-bold text-[#F59E0B] shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border border-white/10 rounded-lg overflow-hidden bg-[var(--dmy-inset)]">
            <div className="px-4 py-2.5 bg-[var(--dmy-card)] border-b border-white/10 text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              Cupluri de strângere & repere cheie
            </div>
            <div className="divide-y divide-white/10">
              {proc.torques.map((t) => (
                <div
                  key={t.label}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-4 py-2.5 text-xs"
                >
                  <span className="text-zinc-300">{t.label}</span>
                  <span className="font-mono font-bold text-[#F59E0B]">{t.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Step-by-Step Instructions + Warnings */}
        <div className="lg:col-span-5 bg-[var(--dmy-card)] border border-white/10 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#F59E0B]" />
            <h3 className="text-sm font-semibold uppercase tracking-wide text-white">
              Pași de execuție în atelier
            </h3>
          </div>

          <ol className="space-y-3">
            {proc.steps.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 p-3 rounded-lg bg-[var(--dmy-inset)] border border-white/10 text-xs text-zinc-200 leading-relaxed"
              >
                <span className="w-6 h-6 rounded-md bg-[#F59E0B]/15 border border-[#F59E0B]/40 text-[#F59E0B] font-mono font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          {proc.warnings.length > 0 && (
            <div className="space-y-2 pt-1">
              {proc.warnings.map((warning, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200 leading-relaxed"
                >
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{warning}</span>
                </div>
              ))}
            </div>
          )}

          {/* Quick secondary diagram preview when viewing photo */}
          {visualMode === 'photo' && (
            <div className="pt-2 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Schemă tehnică de montaj
              </div>
              <div className="border border-white/10 rounded-lg overflow-hidden bg-[var(--dmy-inset)] p-1.5">
                <ProcedureSvgDiagram procedureId={proc.id} />
              </div>
            </div>
          )}
        </div>
      </section>

      <SchematicPrintModal data={printData} onClose={() => setPrintData(null)} />
    </div>
  );
}
