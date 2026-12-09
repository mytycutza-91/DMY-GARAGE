export type TorqueCategory =
  | 'Roți & Butuci'
  | 'Frâne & Suspensie'
  | 'Motor & Revizie'
  | 'Distribuție & Transmisie'
  | 'Camioane & Utilitare';

export interface TorqueSpec {
  id: string;
  category: TorqueCategory;
  component: string;
  scope: string;
  torqueNm: string;
  angleOrNote: string;
  thread?: string;
}

export const TORQUE_SPECS: TorqueSpec[] = [
  // Roți & Butuci
  {
    id: 'wheel-dacia-renault',
    category: 'Roți & Butuci',
    component: 'Prezoane roți (Dacia / Renault)',
    scope: 'Logan, Sandero, Duster, Clio, Megane (M12×1.5)',
    torqueNm: '105 – 110 Nm',
    angleOrNote: 'Strângere în stea, roata coborâtă pe sol',
    thread: 'M12×1.5',
  },
  {
    id: 'wheel-vag-car',
    category: 'Roți & Butuci',
    component: 'Prezoane roți (VW / Audi / Skoda / Seat)',
    scope: 'Autoturisme compacte și berline (M14×1.5)',
    torqueNm: '120 Nm',
    angleOrNote: 'Pentru SUV (Tiguan, Q5, Kodiaq): 140 Nm; Q7/Touareg: 160 Nm',
    thread: 'M14×1.5',
  },
  {
    id: 'wheel-bmw',
    category: 'Roți & Butuci',
    component: 'Prezoane roți (BMW / Mini)',
    scope: 'Seria 1–7, X1–X6 (M14×1.25 F/G-series)',
    torqueNm: '140 Nm',
    angleOrNote: 'Modele mai vechi E-series (M12×1.5): 120 Nm',
    thread: 'M14×1.25',
  },
  {
    id: 'wheel-mercedes',
    category: 'Roți & Butuci',
    component: 'Prezoane roți (Mercedes-Benz)',
    scope: 'A/C/E-Class: 130 Nm · S-Class / SUV / Vito: 150 Nm',
    torqueNm: '130 – 150 Nm',
    angleOrNote: 'Sprinter punte dublă: 180 – 200 Nm',
    thread: 'M14×1.5',
  },
  {
    id: 'wheel-ford-opel',
    category: 'Roți & Butuci',
    component: 'Piulițe / Prezoane roți (Ford / Opel)',
    scope: 'Focus, Mondeo, Astra, Insignia (M12×1.5)',
    torqueNm: '110 – 130 Nm',
    angleOrNote: 'Ford Transit / Kuga: 135 – 170 Nm în funcție de jantă',
    thread: 'M12×1.5',
  },
  {
    id: 'hub-nut-front',
    category: 'Roți & Butuci',
    component: 'Piuliță / Șurub central planetară & rulment roată',
    scope: 'VAG / BMW / Renault (șurub nou obligatoriu)',
    torqueNm: '200 Nm',
    angleOrNote: '+ 180° (1/2 tură) la VAG; strângere finală cu roata pe sol sau cu blocator',
  },

  // Frâne & Suspensie
  {
    id: 'caliper-pins',
    category: 'Frâne & Suspensie',
    component: 'Culise etrier frână (șuruburi ghidaj)',
    scope: 'Etrier flotant față/spate (hex 7 / cheie 13–14)',
    torqueNm: '25 – 35 Nm',
    angleOrNote: 'Curăță culisele și folosește vaselină siliconică, NU cupru pe cauciuc',
  },
  {
    id: 'caliper-carrier',
    category: 'Frâne & Suspensie',
    component: 'Suport etrier (portetrier) pe fuzetă',
    scope: 'Față și spate (cu șuruburi microîncapsulate / Loctite)',
    torqueNm: '110 – 190 Nm',
    angleOrNote: 'VAG față tipic 190 Nm (M14) · spate 90 Nm + 90°',
  },
  {
    id: 'disc-screw',
    category: 'Frâne & Suspensie',
    component: 'Șurub fixare disc frână pe butuc',
    scope: 'Torx T30 / cruce',
    torqueNm: '8 – 12 Nm',
    angleOrNote: 'Rol doar de poziționare; nu forța peste 12 Nm',
  },
  {
    id: 'bleeder-nipple',
    category: 'Frâne & Suspensie',
    component: 'Aerisitor etrier frână',
    scope: 'Cheie tubulară 6 laturi (8–11 mm)',
    torqueNm: '8 – 12 Nm',
    angleOrNote: 'Încălzește ușor sau aplică degripant dacă e blocat înainte de desfacere',
  },
  {
    id: 'tie-rod-end',
    category: 'Frâne & Suspensie',
    component: 'Piuliță cap bară direcție / pivot / bieletă antiruliu',
    scope: 'Con cu autoblocare',
    torqueNm: '45 – 65 Nm',
    angleOrNote: 'Contrafixare cu imbus/Torx pe ax; geometrie recomandată după cap bară',
  },
  {
    id: 'control-arm-bush',
    category: 'Frâne & Suspensie',
    component: 'Șuruburi bucșe braț oscilant & amortizor inferior',
    scope: 'Toate mărcile',
    torqueNm: '70 – 110 Nm',
    angleOrNote: 'OBLIGATORIU strâns cu suspensia în poziție de mers (roata încărcată)!',
  },
  {
    id: 'strut-top',
    category: 'Frâne & Suspensie',
    component: 'Flanșă superioară amortizor (3 șuruburi oală)',
    scope: 'Șuruburi M8 pe caroserie',
    torqueNm: '20 – 30 Nm',
    angleOrNote: 'Piuliță centrală tijă amortizor: 50 – 60 Nm (fără pistol de impact!)',
  },

  // Motor & Revizie
  {
    id: 'oil-drain-alu',
    category: 'Motor & Revizie',
    component: 'Bușon baie ulei (baie aluminiu)',
    scope: 'Șaibă nouă de cupru sau aluminiu obligatorie',
    torqueNm: '25 – 30 Nm',
    angleOrNote: 'Atenție: filetul din aluminiu cedează peste 35 Nm!',
  },
  {
    id: 'oil-drain-steel',
    category: 'Motor & Revizie',
    component: 'Bușon baie ulei (baie tablă oțel)',
    scope: 'Dacia/Renault pătrat 8 mm, VAG M14',
    torqueNm: '35 – 45 Nm',
    angleOrNote: 'Nu strânge excesiv dacă baia are șaibă cu garnitură cauciuc',
  },
  {
    id: 'oil-filter-cap',
    category: 'Motor & Revizie',
    component: 'Capac filtru ulei (carcasă plastic)',
    scope: 'Motoare TDI / TSI / dCi / BMW / Mercedes',
    torqueNm: '25 Nm',
    angleOrNote: 'Unge garnitura O-ring cu ulei curat înainte de strângere',
  },
  {
    id: 'spark-plugs',
    category: 'Motor & Revizie',
    component: 'Bujii aprindere (Benzină)',
    scope: 'M14 cu șaibă: 25–30 Nm · M12 subțire (TSI/BMW): 18–22 Nm',
    torqueNm: '18 – 28 Nm',
    angleOrNote: 'Se montează exclusiv pe motor rece, fără vaselină pe filet (NGK/Bosch)',
  },
  {
    id: 'glow-plugs',
    category: 'Motor & Revizie',
    component: 'Bujii incandescente (Diesel)',
    scope: 'M8 / M10 (atenție cuplu de rupere ~20–35 Nm)',
    torqueNm: '10 – 15 Nm',
    angleOrNote: 'Desfacere pe motor cald cu cheie dinamometrică limitată sub cuplul de rupere!',
  },
  {
    id: 'valve-cover',
    category: 'Motor & Revizie',
    component: 'Capac culbutori / tacheți',
    scope: 'Șuruburi M6',
    torqueNm: '8 – 10 Nm',
    angleOrNote: 'Strângere în spirală din centru spre exterior în 2 treceri',
  },
  {
    id: 'injector-clamp',
    category: 'Motor & Revizie',
    component: 'Șurub bridă injector Common Rail (1.5 dCi / 2.0 TDI / 1.6 HDi)',
    scope: 'Șurub nou + șaibă de foc din cupru nouă',
    torqueNm: '18 – 25 Nm',
    angleOrNote: '+ 90° până la 180° conform fișei motorului; curăță perfect locașul șaibei',
  },
  {
    id: 'head-bolts-sample',
    category: 'Motor & Revizie',
    component: 'Chiulasă (referință tipică 2.0 TDI / 1.5 dCi)',
    scope: '10 șuruburi noi, în ordine spirală din centru',
    torqueNm: '30–40 Nm',
    angleOrNote: 'Pas 1: 30 Nm · Pas 2: 60 Nm · Pas 3: +90° · Pas 4: +90° (verifică cod motor)',
  },

  // Camioane & Utilitare
  {
    id: 'truck-wheels',
    category: 'Camioane & Utilitare',
    component: 'Piulițe roți camion (M22×1.5)',
    scope: 'Scania, MAN, DAF, Volvo FH, Mercedes Actros, Iveco',
    torqueNm: '550 – 650 Nm',
    angleOrNote: 'Reverificare obligatorie după primii 50–100 km parcurși',
    thread: 'M22×1.5',
  },
  {
    id: 'truck-caliper',
    category: 'Camioane & Utilitare',
    component: 'Etrier frână camion (Knorr-Bremse / Wabco)',
    scope: 'Șuruburi fixare pe punte M18 / M20',
    torqueNm: '290 – 360 Nm',
    angleOrNote: 'Verifică jocul culiselor și etanșeitatea burdufurilor',
  },

  // Distribuție & Transmisie
  {
    id: 'timing-tensioner',
    category: 'Distribuție & Transmisie',
    component: 'Piuliță / Șurub rolă întinzătoare distribuție',
    scope: 'VAG TDI / 1.5 dCi / 1.6 HDi (M8 / M10)',
    torqueNm: '20 – 25 Nm',
    angleOrNote: '+ 45° la motoarele VAG TDI CR; aliniază indicatorul exact în fereastră după 2 rotații arbore',
    thread: 'M8 / M10',
  },
  {
    id: 'timing-idler',
    category: 'Distribuție & Transmisie',
    component: 'Șurub / Piuliță rolă ghidare distribuție',
    scope: 'Role ghidare mici M8 (20 Nm) · Role mari M10 (45–50 Nm)',
    torqueNm: '20 – 50 Nm',
    angleOrNote: 'Respectă cuplul în bloc de aluminiu ca să nu smulgi filetul',
  },
  {
    id: 'timing-cam-gear',
    category: 'Distribuție & Transmisie',
    component: 'Pinion ax cu came (butuc reglabil / șurub central)',
    scope: 'VAG TDI (3 șuruburi M8: 25 Nm · central: 100 Nm)',
    torqueNm: '25 Nm / 100 Nm',
    angleOrNote: 'Strânge cu cala de blocare montată și contracheie pe pinion, NU pe cureaua de distribuție',
  },
  {
    id: 'timing-crank-pulley',
    category: 'Distribuție & Transmisie',
    component: 'Șurub central fulie arbore cotit (vibrochen)',
    scope: '1.5 dCi / 2.0 TDI / BMW N47 (șurub nou obligatoriu!)',
    torqueNm: '120 – 180 Nm',
    angleOrNote: 'VAG 2.0 TDI: 120 Nm + 90° · Renault 1.5 dCi (K9K): 120 Nm + 95° (blocat din volantă)',
  },
  {
    id: 'timing-water-pump',
    category: 'Distribuție & Transmisie',
    component: 'Șuruburi pompă de apă (antrenată pe distribuție)',
    scope: 'Șuruburi M6 / M7',
    torqueNm: '12 – 15 Nm',
    angleOrNote: 'Curăță suprafața blocului și strânge în cruce pentru comprimare uniformă O-ring/garnitură',
  },
  {
    id: 'flywheel-dmf',
    category: 'Distribuție & Transmisie',
    component: 'Șuruburi volantă dublă masă (DMF) pe arbore cotit',
    scope: 'Șuruburi stretch NOI obligatoriu (M10 / M12)',
    torqueNm: '60 Nm',
    angleOrNote: '+ 90° în ordine diagonală (în cruce); curăță filetele din arbore de ulei/reziduuri Loctite',
  },
  {
    id: 'clutch-pressure-plate',
    category: 'Distribuție & Transmisie',
    component: 'Șuruburi placă presiune ambreiaj pe volantă',
    scope: '6 șuruburi M8 (Kit LuK / Sachs / Valeo)',
    torqueNm: '22 – 25 Nm',
    angleOrNote: 'Strângere progresivă în stea (1-2 ture fiecare) pentru a nu strâmba diafragma; centrează discul cu dorn',
    thread: 'M8',
  },
  {
    id: 'gearbox-plugs',
    category: 'Distribuție & Transmisie',
    component: 'Bușoane golire / umplere ulei cutie viteze manuală & grup',
    scope: 'Filet conic sau cu șaibă etanșare',
    torqueNm: '25 – 40 Nm',
    angleOrNote: 'DESFĂ ÎNTÂI bușonul de umplere/nivel înainte de a goli uleiul vechi!',
  },
  {
    id: 'dsg-filter-pan',
    category: 'Distribuție & Transmisie',
    component: 'Carcasă filtru & baie ulei cutie automată (DSG / ZF)',
    scope: 'Capac plastic filtru (20 Nm) · Șuruburi baie M6 (8–10 Nm)',
    torqueNm: '10 – 20 Nm',
    angleOrNote: 'Nivelul la DSG/ZF se verifică cu motorul pornit la temperatura de 35–45 °C pe tester',
  },
];
