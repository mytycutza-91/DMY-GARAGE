export interface DashboardWarningEntry {
  id: string;
  name: string;
  severity: 'danger' | 'warn' | 'info';
  badge: string;
  meaning: string;
  action: string;
  checks: string[];
}

export const DASHBOARD_WARNINGS: DashboardWarningEntry[] = [
  {
    id: 'oil_pressure',
    name: 'Presiune Ulei Roșu (Stropitoare / STOP)',
    severity: 'danger',
    badge: 'OPREȘTE MOTORUL IMEDIAT',
    meaning: 'Presiune ulei critică (< 0.5–0.8 bar) sau senzor/cablaj defect.',
    action: 'Nu rula motorul! Tractează sau verifică mecanic cu manometrul.',
    checks: [
      'Verifică nivelul pe jojă (ulei lipsă sau diluat sever cu motorină).',
      'Montează manometru mecanic în locul sondei presiune (minim 0.8 bar ralanti cald, 2.5–4 bar la 2000 rpm).',
      'Verifică sorb baia de ulei înfundat (pilitură / șpan / resturi curea umedă PureTech/EcoBoost) și supapa bypass pompă.',
    ],
  },
  {
    id: 'coolant_temp',
    name: 'Supratemperatură Antigel Roșu (> 105–115°C)',
    severity: 'danger',
    badge: 'OPREȘTE MOTORUL IMEDIAT',
    meaning: 'Motor supraîncălzit — risc major de deformare chiulasă / garnitură arsă.',
    action: 'Oprește motorul, NU deschide bușonul vasului de expansiune cât timp fierbe!',
    checks: [
      'Verifică dacă pornește electroventilatorul (siguranță mare 40–60A / modul PWM / releu).',
      'Pipăie furtunul superior vs inferior radiator (dacă inferiorul e rece = termostat blocat închis sau pompă apă cu paleți rupți).',
      'Verifică nivelul antigel, scurgeri la pompă/flanșă și test CO₂ în vas (garnitură chiulasă).',
    ],
  },
  {
    id: 'battery_alt',
    name: 'Martor Baterie Roșu (În mers)',
    severity: 'danger',
    badge: 'NU ÎNCARCĂ',
    meaning: 'Alternatorul nu produce curent (< 12.6V) — mașina merge doar pe baterie.',
    action: 'Oprește consumatorii mari (A/C, dezaburire, scaune) și adu mașina în atelier.',
    checks: [
      'Verifică cureaua de accesorii + fulia cu ambreiaj (OAP) a alternatorului.',
      'Măsoară tensiunea la borne cu motorul pornit (normal 13.8–14.6V) și căderea de tensiune pe cablul B+ și masa motorului.',
      'Verifică firul de excitație / LIN / DF și periile regulatorului.',
    ],
  },
  {
    id: 'brake_red',
    name: 'Martor Frână Roșu (!) / Nivel Lichid / EPB',
    severity: 'danger',
    badge: 'RISC SIGURANȚĂ',
    meaning: 'Frână de mână trasă, nivel scăzut lichid frână (pierdere/plăcuțe tocite) sau defect frână parcare electrică.',
    action: 'Verifică nivelul în vas și etanșeitatea înainte de orice deplasare.',
    checks: [
      'Inspectează plăcuțele (pe măsură ce se uzează, nivelul lichidului scade în vas) + conducte/etrieri pentru scurgeri.',
      'Verifică micro-întrerupătorul frânei de mână sau motorașele etrierilor EPB.',
    ],
  },
  {
    id: 'airbag_srs',
    name: 'Airbag / SRS Roșu',
    severity: 'warn',
    badge: 'RESPINS ITP · SISTEM INACTIV',
    meaning: 'Defecțiune pe circuit airbag, pretensionator centură sau panglică volan (clockspring).',
    action: 'Airbagurile NU se declanșează în caz de accident. Diagnoză OBD pe modul SRS.',
    checks: [
      'Cea mai frecventă cauză: mufa galbenă de sub scaunul față (contact imperfect la mișcarea scaunului).',
      'Verifică panglica volan (dacă nici claxonul / comenzile volan nu merg) și senzorul de prezență pasager.',
    ],
  },
  {
    id: 'check_engine',
    name: 'Check Engine Galben (Fix vs Intermitent)',
    severity: 'warn',
    badge: 'INTERMITENT = STOP RAPID',
    meaning: 'Fix = defect emisii/senzori. Intermitent = rateuri grave (misfire) care distrug catalizatorul!',
    action: 'Citește codurile DTC; dacă clipește intermitent, redu turația și oprește cât mai repede.',
    checks: [
      'La clipire intermitentă: verifică bobinele de inducție, bujiile sau injector blocat.',
      'La aprindere fixă: verifică EGR, debitmetru, sonde Lambda, presiune turbo sau etanșeitate furtune vacuum/admisie.',
    ],
  },
  {
    id: 'dpf_warning',
    name: 'Martor Filtru Particule (DPF Galben / Clipitor)',
    severity: 'warn',
    badge: 'NECESITĂ REGENERARE / CURĂȚARE',
    meaning: 'DPF încărcat peste pragul de regenerare automată (drumuri scurte sau defect auxiliar).',
    action: 'Nu opri regenerările și verifică întâi cauza înainte de regenerare forțată!',
    checks: [
      'Verifică pe tester nivelul de funingine (g), presiunea diferențială ΔP (ralanti < 15–20 mbar) și dacă termostatul ajunge la 85–90°C!',
      'Verifică bujiile incandescente (multe motoare nu pornesc regenerarea dacă au eroare pe bujii sau EGR!).',
      'Verifică nivelul de ulei (dacă a crescut peste MAX din regenerări ratate, schimbă uleiul OBLIGATORIU înainte de regenerare!).',
    ],
  },
  {
    id: 'glow_coil',
    name: 'Spiră Bujii Clipitoare (Diesel VAG / Renault / Ford)',
    severity: 'warn',
    badge: 'LIMP MODE / PUTERE LIMITATĂ',
    meaning: 'Pe lângă bujii, la diesel clipirea spirei indică defect de management motor (turbo, rail, EGR, switch frână).',
    action: 'Citește codurile DTC motor.',
    checks: [
      'Verifică actuatorul VNT turbo, senzorul de presiune rampă/turbo, supapa EGR sau întrerupătorul pedalei de frână.',
    ],
  },
  {
    id: 'adblue',
    name: 'AdBlue / SCR (Galben cu numărătoare km)',
    severity: 'warn',
    badge: 'BLOCARE PORNIRE LA 0 KM',
    meaning: 'Nivel scăzut AdBlue, cristalizare injector SCR, pompă presiune AdBlue sau senzor NOx defect.',
    action: 'Completează cu AdBlue certificat ISO 22241 și resetează / verifică presiunea pompei.',
    checks: [
      'Curăță injectorul de AdBlue de depunerile albe cristalizate și verifică încălzitorul rezervorului.',
      'Atenție: după reparație poate fi necesară procedură de resetare SCR din tester pentru a șterge numărătoarea inversă!',
    ],
  },
  {
    id: 'abs_esp',
    name: 'ABS + ESP / ASR Galben Aprins',
    severity: 'warn',
    badge: 'FĂRĂ ABS / ESP · VERIFICĂ SENZORII',
    meaning: 'Senzor viteză roată defect, inel magnetic / reluctor spart, cablu rupt sau senzor unghi volan necalibrat.',
    action: 'Frânele funcționează clasic, dar fără asistență la blocare sau derapaj.',
    checks: [
      'Citește pe diagnoză vitezele celor 4 roți în mers (1–5 km/h) — roata cu 0 km/h arată imediat senzorul/inelul defect.',
      'Verifică și tensiunea bateriei (sub 10V la pornire aprinde fals ABS/ESP).',
    ],
  },
  {
    id: 'epc',
    name: 'EPC Galben (VW / Audi / Skoda / Seat Benzină)',
    severity: 'warn',
    badge: 'CONTROL ELECTRONIC ACCELERAȚIE',
    meaning: 'Defect la clapeta de accelerație, pedala de accelerație, switch frână sau presiune turbină TSI.',
    action: 'Motorul poate intra în regim limitat.',
    checks: [
      'Verifică stopurile de frână (switch pedală frână), curăță și adaptează clapeta de accelerație.',
      'La TSI: verifică tija actuatorului wastegate și senzorii G28 / MAP.',
    ],
  },
  {
    id: 'tpms',
    name: 'TPMS Galben (Presiune Anvelope)',
    severity: 'info',
    badge: 'VERIFICĂ PRESIUNEA LA RECE',
    meaning: 'Diferență de presiune/rulare între roți sau baterie descărcată în senzorul din valvă (la TPMS direct).',
    action: 'Refă presiunea la rece conform etichetei de pe stâlpul ușii și resetează TPMS.',
    checks: [
      'Dacă clipește 60–90 secunde la pornire apoi rămâne fix = senzor TPMS din roată cu baterie moartă sau lipsă.',
    ],
  },
  {
    id: 'steering',
    name: 'Volan cu Semn Exclamare (Galben vs Roșu)',
    severity: 'danger',
    badge: 'SERVODIRECȚIE ELECTRICĂ (EPS)',
    meaning: 'Galben = necesită calibrare senzor unghi G85 (după deconectare baterie) sau tensiune slabă. Roșu = defecțiune casetă/motor EPS.',
    action: 'Dacă e roșu, volanul devine foarte greu — verifică bateria și alternatorul prima dată.',
    checks: [
      'Încearcă calibrarea de bază: pornește motorul, virează maxim stânga (țiii 2s), maxim dreapta (2s), revino la centru și rulează 20m drept.',
    ],
  },
  {
    id: 'oil_min',
    name: 'Ulei Nivel Galben (Oil Min / Check Level)',
    severity: 'warn',
    badge: 'COMPLETEAZĂ ULEI',
    meaning: 'Nivelul uleiului a scăzut spre minim (nu presiune zero, dar necesită completare).',
    action: 'Verifică pe jojă pe loc drept după 5 min de la oprire și completează cu norma corectă.',
    checks: [
      'Dacă scade des: verifică scurgeri la garnitură capac/baie, turbină sau valvă PCV / epurator gaze.',
    ],
  },
  {
    id: 'washer',
    name: 'Lichid Parbriz / Bec Ars (Galben)',
    severity: 'info',
    badge: 'ÎNTREȚINERE UȘOARĂ',
    meaning: 'Nivel scăzut lichid parbriz sau bec exterior cu consum anormal / soclu oxidat.',
    action: 'Completează lichidul sezonier sau verifică becurile (inclusiv lampa număr și al 3-lea stop).',
    checks: [
      'La mașini cu CAN-Bus: LED-urile aftermarket fără rezistență (CANBUS) aprind eroarea de bec ars.',
    ],
  },
];

export interface SymptomGuide {
  symptom: string;
  likelyCauses: string[];
}

export const SYMPTOM_QUICK_GUIDE: SymptomGuide[] = [
  {
    symptom: 'Fum ALB gros la eșapament (cu miros dulceag / scade antigelul)',
    likelyCauses: [
      'Garnitură de chiulasă arsă sau chiulasă fisurată (antigel în cilindri)',
      'Răcitor EGR spart intern (foarte frecvent la TDI / dCi / BMW N47/B47 — scoate furtunul și verifică umezeala)',
      'Atenție iarna: aburul ușor la pornire rece care dispare după 5 min este condens normal',
    ],
  },
  {
    symptom: 'Fum ALBASTRU (cu miros de ulei ars)',
    likelyCauses: [
      'Lagăre turbină uzate (joc axial/radial mare sau retur ulei înfundat)',
      'Simeringuri supape întărite (fum mai ales la pornirea dimineața sau după frână de motor lungă)',
      'Segmenți uzați / lipiți sau membrană PCV spartă (trage vapori de ulei direct în admisie)',
    ],
  },
  {
    symptom: 'Fum NEGRU (motorină nearsă / lipsă aer)',
    likelyCauses: [
      'Furtun intercooler fisurat / colier sărit (se aude și șuierat la accelerare)',
      'Supapă EGR blocată pe deschis (sufocă motorul cu gaze arse)',
      'Injectoare care „curg” (corecții mari) sau filtru aer colmatat complet',
    ],
  },
  {
    symptom: 'Vibrație în volan / mașină DOAR la 80–120 km/h',
    likelyCauses: [
      'Roți neechilibrate, noroi/gheață pe interiorul jantei, anvelopă cu galmă sau jantă strâmbă',
      'Lipsă inel de centrare la jante aftermarket (eroare clasică!)',
      'Dacă vibrează DOAR când accelerezi (dispare când iei piciorul): cap planetară interior (tripodă)!',
    ],
  },
  {
    symptom: 'Vibrație / pulsație în volan și pedală DOAR la frânare',
    likelyCauses: [
      'Discuri de frână ovalizate (decalite termic sau montate pe butuc necurățat de rugină!)',
      'Culise etrier blocate (presează inegal discul)',
      'Bucșe mari basculă rupte (lasă roata să joace înainte-înapoi la frânare)',
    ],
  },
  {
    symptom: 'Bătaie ritmică „clac-clac-clac” la viraj maxim în accelerare',
    likelyCauses: [
      'Cap planetară exterior (articulația homocinetică dinspre roată) — verifică burduful spart și vaselina scursă',
    ],
  },
  {
    symptom: 'Huruit continuu care crește cu viteza și se schimbă la viraj stânga/dreapta',
    likelyCauses: [
      'Rulment roată uzat: dacă huruie mai tare la viraj DREAPTA, este rulmentul STÂNGA (se încarcă partea exterioară virajului)!',
      'Anvelope uzate în „dinți de fierăstrău” (zgomot asemănător cu rulmentul)',
    ],
  },
  {
    symptom: 'Pornește greu la CALD (la rece pornește la sfert)',
    likelyCauses: [
      'Electromotor obosit / baterie slabă (la VAG TDI sub ~250 rpm la automat ECU taie injecția la cald)',
      'Senzor ax came (CMP) sau vibrochen (CKP) sensibil termic (își pierde semnalul când se încinge)',
      'Retur mare pe injectoare Common Rail (pierde presiunea în rampă când motorina e subțire la cald)',
    ],
  },
];

export interface ServiceResetGuide {
  brand: string;
  title: string;
  steps: string[];
  note: string;
}

export const SERVICE_RESET_GUIDES: ServiceResetGuide[] = [
  {
    brand: 'Dacia / Renault (Logan, Sandero, Duster, Megane, Clio)',
    title: 'Resetare cheie service & revizie din manetă / bord',
    steps: [
      'Pune contactul (fără a porni motorul; la cartelă ține apăsat butonul Start 5 sec fără pedală).',
      'Apasă butonul din capătul manetei ștergătoarelor (sau săgețile de pe volan) până ajungi la mesajul „Autonomie revizie / Service în ... km”.',
      'Ține apăsat continuu butonul OK / capăt manetă ~10–15 secunde până când noul interval (ex. 15.000 km / 12 luni) clipește și apoi rămâne fix.',
      'Ia contactul și pornește pentru confirmare. (La modelele 2021+ cu mesaj „Revizie de efectuat” trebuie uneori confirmat separat și „Oil Reset”).',
    ],
    note: 'Atenție: la unele modele Renault noi (2022+) cu Gateway blocat, resetarea merge direct din bord dacă toate ușile sunt închise.',
  },
  {
    brand: 'VW / Audi / Skoda / Seat (Grup VAG)',
    title: 'Resetare interval ulei „Service Oil” fără tester (până ~2020)',
    steps: [
      'Cu contactul luat, ține apăsat butonul „0.0 / SET” de pe ceasurile de bord.',
      'Pune contactul în timp ce ții apăsat butonul SET.',
      'Eliberează butonul SET când apare „Reset Oil Service?” și apasă scurt butonul SET încă o dată (sau OK pe volan) pentru confirmare.',
      'Pentru „Inspection Reset” (revizie mare): aprinde luminile de avarie, ține SET, pune contactul și confirmă din SET.',
    ],
    note: 'Important: resetarea manuală din bord trece mașina pe interval FIX (15.000 km / 1 an). Pentru LongLife (30.000 km) se face doar din VCDS / OBD11 / tester.',
  },
  {
    brand: 'BMW (Seria 1, 3, 5, X1, X3, X5 — CBS)',
    title: 'Resetare CBS (Oil, Brake Pads, Brake Fluid, Inspection)',
    steps: [
      'Închide toate ușile, pune contactul (apasă Start O DATĂ fără frână/ambreiaj; la modele Gxx apasă rapid de 3 ori butonul Start).',
      'Ține apăsat butonul de resetare kilometri (stânga jos pe ceasuri) ~10 secunde până apare meniul ascuns de service (Ulei, Frâne față/spate, Lichid frână).',
      'Apasă scurt pentru a naviga la operațiunea dorită, apoi ține apăsat lung până scrie „Reset?”, mai apasă lung o dată pentru „Reset in progress / Reset OK”.',
    ],
    note: 'Senzorii de uzură plăcuțe trebuie schimbați fizic cu unii noi neîntrerupți înainte de resetare, altfel resetarea va eșua („Reset unsuccessful”).',
  },
  {
    brand: 'Mercedes-Benz (ASSYST PLUS)',
    title: 'Meniu ascuns Workshop pentru confirmare Service A / B',
    steps: [
      'Pune contactul în poziția 1 (o singură apăsare Start fără frână).',
      'Asigură-te că afișajul este pe kilometrajul total (Trip).',
      'Ține apăsat butonul „Răspuns Apel (Telefon)” + „OK” pe volan simultan ~5 secunde (sau Home + OK Touch pe volanul nou) până apare meniul „Vehicle Data / ASSYST PLUS”.',
      'Intră la ASSYST PLUS → Full Service → Confirm Full Service → alege norma de ulei folosită (ex. 229.51) → Yes → Confirm.',
    ],
    note: 'Dacă ai resetat din greșeală, meniul permite și „Take back service”.',
  },
  {
    brand: 'Ford (Focus, Fiesta, Kuga, Mondeo, Transit)',
    title: 'Resetare mesaj „Oil Change Required” cu pedalele',
    steps: [
      'Închide toate ușile și pune contactul (motor oprit).',
      'Apasă SIMULTAN până la podea pedala de ACCELERAȚIE și pedala de FRÂNĂ.',
      'Ține ambele pedale apăsate ~20–25 de secunde până apare mesajul „Service: Oil Reset in progress” și apoi „Oil Reset Complete”.',
      'Eliberează pedalele și ia contactul.',
    ],
    note: 'La modelele Ford cu ceas digital Sync 3/4 fără procedură de pedale, intră din Settings → Vehicle → Oil Life Reset (ține OK până la 100%).',
  },
  {
    brand: 'Opel (Astra H/J/K, Corsa D/E, Insignia, Mokka)',
    title: 'Resetare procentaj ulei „Code 82 / Oil Life 100%”',
    steps: [
      'Pune contactul fără a porni motorul.',
      'Din maneta stângă (Menu / roata rotativă), selectează pagina „Remaining Oil Life” (Viața uleiului %).',
      'Apasă și ține apăsat butonul SET/CLR din capătul manetei ~5 secunde, confirmă „Yes” și valoarea sare la 100%.',
      'La Astra H / Corsa D: cu contactul luat, ține apăsat butonul de trip de pe ceasuri, calcă frâna, pune contactul și ține 10 sec până apare „----”.',
    ],
    note: 'La modelele Opel noi (platformă PSA: Crossland, Grandland, Corsa F), folosește procedura Peugeot/Citroën de mai jos.',
  },
  {
    brand: 'Peugeot / Citroën (208, 308, 3008, C3, C4, Partner)',
    title: 'Resetare cheie service PSA (numărătoare 10 → 0)',
    steps: [
      'Cu contactul luat, ține apăsat butonul de resetare kilometri / „000” / „CHECK” de pe bord (sau butonul din capătul manetei de lumini la modele 2018+).',
      'Pune contactul în timp ce ții butonul apăsat.',
      'Pe ecran începe o numărătoare inversă de 10 secunde (`=10 ... =0`).',
      'Când afișează `=0` (sau cheia dispare), eliberează butonul și ia contactul.',
    ],
    note: 'La anumite modele 1.5/1.6 BlueHDi, resetarea contorului de ulei trebuie făcută și cu testerul pentru a preveni avertizarea prematură.',
  },
  {
    brand: 'Toyota / Lexus (Corolla, RAV4, Yaris, Auris)',
    title: 'Resetare „Oil Maintenance Required” din buton Trip A',
    steps: [
      'Pune contactul, selectează afișajul pe „TRIP A” (la unele modele ODO), apoi ia contactul.',
      'Ține apăsat butonul ODO/TRIP de pe ceasuri și pune contactul (fără să pornești motorul).',
      'Ține apăsat ~5–10 secunde până când liniuțele `------` dispar și afișează `000000`.',
      'Pe modelele mai noi cu ecran TFT: Settings (roată dințată volan) → Vehicle Settings → Scheduled Maintenance → Reset Data → Yes.',
    ],
    note: 'Sfat: la modelele hibride, asigură-te că butonul Power este în modul IG-ON (2 apăsări fără frână).',
  },
  {
    brand: 'Nissan (Qashqai, Juke, X-Trail, Navara)',
    title: 'Resetare interval ulei din volan / buton bord',
    steps: [
      'Pune contactul și intră din săgețile de pe volan la meniul „Settings” → „Maintenance” → „Engine Oil” / „Oil Control”.',
      'Selectează „Reset” și confirmă „Yes” (sau setează manual distanța la 15.000 km).',
      'La modelele mai vechi fără ecran color: pune contactul și în primele 3 secunde rotește/apasă tija dreaptă de pe ceasuri până clipește cheia, apoi ține apăsat.',
    ],
    note: 'Verifică în meniul Maintenance și sub-meniurile „Oil Filter” și „Tire” ca să nu apară alertă dublă clientului.',
  },
  {
    brand: 'Hyundai / Kia (i30, Tucson, Sportage, Ceed)',
    title: 'Resetare interval din ecranul instrumentarului',
    steps: [
      'Pune contactul, apasă butonul Meniu (foaie) de pe volan până la „User Settings” → „Service Interval”.',
      'Selectează „Reset” și confirmă „Yes”.',
      'Dacă e blocat sau lipsă pe modele 2021+: se resetează din navigația centrală (Setup → Vehicle → Cluster → Service Interval) sau cu testerul.',
    ],
    note: 'Intervalul din fabrică la unele modele Hyundai/Kia este setat pe 15.000 km / 12 luni sau 10.000 km pentru turbo benzină T-GDi.',
  },
];

export interface AcPressureRow {
  ambientC: string;
  lowSideBar: string;
  highSideBar: string;
  notes: string;
}

export const AC_PRESSURE_TABLE: AcPressureRow[] = [
  { ambientC: '15 – 20 °C', lowSideBar: '1.8 – 2.5 bar (26–36 psi)', highSideBar: '9 – 12 bar (130–175 psi)', notes: 'Verifică cu ventilator habitaclu la maxim și A/C pe LO' },
  { ambientC: '25 °C', lowSideBar: '2.0 – 2.8 bar (29–40 psi)', highSideBar: '12 – 15 bar (175–220 psi)', notes: 'Zona optimă de verificare în atelier (~1500 rpm)' },
  { ambientC: '30 °C', lowSideBar: '2.3 – 3.1 bar (33–45 psi)', highSideBar: '14 – 18 bar (205–260 psi)', notes: 'Ventilatorul condensatorului trebuie să treacă în treapta 2' },
  { ambientC: '35 – 40 °C', lowSideBar: '2.6 – 3.5 bar (38–50 psi)', highSideBar: '17 – 22 bar (245–320 psi)', notes: 'Peste 26–28 bar comută decuplarea de protecție (presostat)' },
];

export const AC_DIAGNOSIS_PATTERNS = [
  {
    pattern: 'LP mic (< 1.5 bar) + HP mic (< 8 bar)',
    diagnosis: 'Cantitate insuficientă de freon (scurgere în instalație: condensator ciuruit, O-ring, ventil încărcare).',
  },
  {
    pattern: 'LP mare (> 3.5 bar) + HP foarte mare (> 24 bar)',
    diagnosis: 'Răcire slabă a condensatorului (ventilator radiator mort, faguri înfundați cu insecte/noroi) sau supraîncărcare cu freon/aer în circuit.',
  },
  {
    pattern: 'LP mare (~4–5 bar) + HP mic (~6–8 bar) (egale sau apropiate)',
    diagnosis: 'Compresor uzat (nu mai comprimă) SAU electrovalvă de control compresor blocată pe bypass / ambreiaj decuplat.',
  },
  {
    pattern: 'LP trage spre VACUUM (< 0.5 bar) + HP mic/normal',
    diagnosis: 'Supapă de expansiune (TXV) blocată închis, orificiu calibrat colmatat sau filtru uscător saturat cu gheață/umiditate.',
  },
];

export interface SensorReferenceItem {
  sensor: string;
  normalValues: string;
  tip: string;
}

export const SENSOR_VALUES_GUIDE: SensorReferenceItem[] = [
  {
    sensor: 'Presiune Rampă Common Rail (CR)',
    normalValues: 'Contact: ~0–5 bar · La automat (crank): MIN 250–300 bar · Ralanti: 250–360 bar · Sarcină maximă: 1400–2000+ bar',
    tip: 'Dacă la automat NU trece de 180–200 bar, ECU NU dă comandă la injectoare! Fă testul cu eprubete pe retur injectoare și verifică regulatorul DRV/IMV.',
  },
  {
    sensor: 'Bujii incandescente (Diesel)',
    normalValues: 'Rezistență: 0.5 – 1.5 Ω (către masa motorului). ATENȚIE la tensiunea nominală: 4.4V / 5V / 7V (PWM) vs 11V clasic!',
    tip: 'NICODATĂ nu proba cu fir direct de pe baterie 12V o bujie de 4.4V / 5V — o arzi instant în 2 secunde!',
  },
  {
    sensor: 'Senzor Temperatură Lichid Răcire (ECT / NTC)',
    normalValues: 'La 20°C (rece): ~2.2 – 3.0 kΩ · La 50°C: ~800 Ω · La 90°C (cald): ~200 – 300 Ω',
    tip: 'Dacă arată -40°C pe tester = circuit întrerupt / mufă scoasă. Dacă arată +130°C la rece = scurtcircuit.',
  },
  {
    sensor: 'Senzor Turație Vibrochen (CKP) & Ax Came (CMP)',
    normalValues: 'Inductiv (2 pini): 400 – 1200 Ω + tensiune AC 0.5–3V la automat. Hall (3 pini): alimentare 5V sau 12V, masă, semnal 0 ↔ 5V.',
    tip: 'Dacă acul turometrului NU se mișcă deloc când dai la automat, CKP (G28) e suspectul #1.',
  },
  {
    sensor: 'Debitmetru Aer (MAF) & Senzor Presiune Admisie (MAP)',
    normalValues: 'MAF ralanti: ~2–4 g/s (benzină) / ~8–15 g/s (diesel cu EGR închis). MAP contact pus (motor oprit): ~98–102 kPa (presiune atmosferică!).',
    tip: 'La motor oprit, presiunea MAP și senzorul barometric trebuie să arate identic (~100 kPa). Dacă MAP arată 130 kPa cu motorul oprit = senzor decalibrat!',
  },
  {
    sensor: 'Sondă Lambda (Zirconiu clasică vs Bandă largă)',
    normalValues: 'Zirconiu (4 fire): oscilează rapid 0.1V ↔ 0.9V la cald (rezistența de încălzire: 3 – 12 Ω).',
    tip: 'Blocat jos (~0.1V) = amestec sărac (aer fals / debitmetru / injector blocat). Blocat sus (~0.9V) = amestec bogat.',
  },
  {
    sensor: 'Vacuum motor & Pompă tandem / vacuum',
    normalValues: 'Benzină aspirat ralanti: -0.60 ... -0.75 bar (18–22 inHg). Diesel (la ieșire pompă vacuum): -0.75 ... -0.95 bar constant!',
    tip: 'La diesel, dacă vacuumul scade sub -0.5 bar când apeși frâna de 2 ori, nu mai trage nici actuatorul turbo și nici EGR!',
  },
];

export interface MetricBoltRow {
  thread: string;
  pitch: string;
  wrenchMm: string;
  tapDrillMm: string;
  torque88: string;
  torque109: string;
  torque129: string;
}

export const METRIC_BOLT_TABLE: MetricBoltRow[] = [
  { thread: 'M5', pitch: '0.8', wrenchMm: '8 mm', tapDrillMm: 'Ø 4.2 mm', torque88: '5.5 – 6 Nm', torque109: '8 – 8.5 Nm', torque129: '9.5 – 10 Nm' },
  { thread: 'M6', pitch: '1.0', wrenchMm: '10 mm', tapDrillMm: 'Ø 5.0 mm', torque88: '9 – 10 Nm', torque109: '13 – 14 Nm', torque129: '16 – 17 Nm' },
  { thread: 'M8', pitch: '1.25', wrenchMm: '13 mm (12/13)', tapDrillMm: 'Ø 6.8 mm', torque88: '22 – 25 Nm', torque109: '32 – 35 Nm', torque129: '39 – 42 Nm' },
  { thread: 'M10', pitch: '1.5 (1.25 fin)', wrenchMm: '16 / 17 mm', tapDrillMm: 'Ø 8.5 mm (8.8)', torque88: '45 – 50 Nm', torque109: '65 – 70 Nm', torque129: '78 – 85 Nm' },
  { thread: 'M12', pitch: '1.75 (1.5 fin)', wrenchMm: '18 / 19 mm', tapDrillMm: 'Ø 10.2 mm (10.5)', torque88: '80 – 88 Nm', torque109: '115 – 125 Nm', torque129: '135 – 145 Nm' },
  { thread: 'M14', pitch: '2.0 (1.5 fin)', wrenchMm: '21 / 22 mm', tapDrillMm: 'Ø 12.0 mm (12.5)', torque88: '125 – 140 Nm', torque109: '180 – 200 Nm', torque129: '215 – 235 Nm' },
  { thread: 'M16', pitch: '2.0', wrenchMm: '24 mm', tapDrillMm: 'Ø 14.0 mm', torque88: '195 – 215 Nm', torque109: '280 – 310 Nm', torque129: '335 – 365 Nm' },
  { thread: 'M18', pitch: '2.5', wrenchMm: '27 mm', tapDrillMm: 'Ø 15.5 mm', torque88: '275 – 300 Nm', torque109: '390 – 430 Nm', torque129: '465 – 510 Nm' },
  { thread: 'M20', pitch: '2.5', wrenchMm: '30 mm', tapDrillMm: 'Ø 17.5 mm', torque88: '385 – 420 Nm', torque109: '550 – 600 Nm', torque129: '660 – 720 Nm' },
];

export interface OilPlugKeyRow {
  brandGroup: string;
  sumpPlugKey: string;
  oilFilterCapKey: string;
  gearboxPlugKey: string;
  note: string;
}

export const OIL_PLUG_KEYS: OilPlugKeyRow[] = [
  {
    brandGroup: 'Dacia / Renault / Nissan',
    sumpPlugKey: 'Pătrat 8×8 mm (clasic Renault) · Nissan: 14 mm',
    oilFilterCapKey: 'Cartuș 27 mm / 32 mm sau cheie pahar 76 mm (12/14 laturi)',
    gearboxPlugKey: 'Pătrat 8×8 mm (nivel lateral fluture plastic) · Nissan: Hex 10 mm',
    note: 'La Dacia/Renault folosește obligatoriu șaibă de cupru cu burduf (zdrobită) sau garnitură cauciuc-metal nouă; strângere max 20–25 Nm!',
  },
  {
    brandGroup: 'VW / Audi / Skoda / Seat (VAG)',
    sumpPlugKey: 'Hex 19 mm / Torx T45 · Băi plastic noi: cheie T-slot plastic!',
    oilFilterCapKey: '32 mm (TSI) · 36 mm (1.6/2.0 TDI) · 74 mm / 14 laturi',
    gearboxPlugKey: 'Manuală: XZN M16 cu gaură (tamper) sau Hex 17 mm · DSG: Hex 14 mm + T45/tub nivel Hex 8',
    note: 'Bușoanele de plastic de pe 1.8/2.0 TSI și 1.6/2.0 TDI (după 2014) sunt de UNICĂ FOLOSINȚĂ și se desfac la 1/2 tură!',
  },
  {
    brandGroup: 'BMW / Mini',
    sumpPlugKey: '17 mm (clasic) · B47/B48/B58 (băi plastic/aluminiu): 17 mm / Hex 8 mm',
    oilFilterCapKey: '27 mm / 32 mm · N20/N55/B48: pahar 86 mm 16-laturi!',
    gearboxPlugKey: 'ZF 6HP/8HP: Hex 8 mm (umplere) + Hex 10 mm / Torx T40 (golire baia plastic)',
    note: 'La baia de aluminiu BMW (strângere doar 25 Nm!) verifică atent filetul; pe M12×1.5 strângerea cu pistolul smulge filetul instant!',
  },
  {
    brandGroup: 'Mercedes-Benz',
    sumpPlugKey: '13 mm (clasic M14×1.5) · Motoare noi (OM654): Hex 8 mm / T-slot plastic',
    oilFilterCapKey: '27 mm (OM651) · 74 mm 14-laturi (motoare V6 / benzină)',
    gearboxPlugKey: '7G-Tronic / 9G-Tronic: Torx T45 / Hex 6 mm + adaptor special ATF M12×1.5',
    note: 'Pe 7G/9G-Tronic țeava de preaplin interioară este verde/albă/neagră în funcție de cutie — măsoară la 45°C!',
  },
  {
    brandGroup: 'Peugeot / Citroën / Opel (PSA)',
    sumpPlugKey: 'Pătrat 8×8 mm + 21 mm combinat · 1.5 BlueHDi: Hex 8 mm · Opel vechi: Torx T45 / 13 mm',
    oilFilterCapKey: '27 mm (1.6 / 2.0 HDi) · 24 mm (1.2 PureTech) · 32 mm (Opel CDTi)',
    gearboxPlugKey: 'PSA BE4 / ML6C: Pătrat 8×8 mm + 19/21 mm · Aisin EAT6/EAT8: Hex 17 mm + Torx T40/T55 dublu-tub',
    note: 'La 1.2 PureTech și 1.6 HDi, strânge capacul filtrului exact la 25 Nm (scrie pe capac) altfel fisurează garnitura sau carcasa!',
  },
  {
    brandGroup: 'Ford / Volvo',
    sumpPlugKey: '13 mm / 15 mm · EcoBoost / EcoBlue: 13 mm sau bușon plastic 3/8"',
    oilFilterCapKey: '27 mm (TDCi) · 32 mm / 36 mm (Volvo D5 / 2.0D)',
    gearboxPlugKey: 'PowerShift: Hex 8 / Hex 14 mm · Manuală MTX75 / MMT6: Hex 8 mm',
    note: 'La Ford 1.0 EcoBoost / 2.0 EcoBlue cu curea în ulei: verifică la fiecare schimb să nu existe resturi de cauciuc pe bușon/sorb!',
  },
];

export interface SpecialtyToolCase {
  id: string;
  job: string;
  brands: string;
  exactKeys: string;
  trapWarning: string;
}

export const SPECIALTY_TOOL_CASES: SpecialtyToolCase[] = [
  {
    id: 'caliper_rear_vw',
    job: 'Etrieri spate & Culise frână',
    brands: 'VW / Audi / Skoda / Seat / BMW / Ford / Opel',
    exactKeys: 'Inbus LUNG 7 mm (culise Ate) · XZN M14 (portetrier spate VAG) · E-Torx E14/E16 (BMW) · Cheie 13 + 15 mm subțire (culise clasice)',
    trapWarning: 'Nu bate în șurubul XZN M14 de pe portetrier dacă ai bit uzat; la etrierii mecanici spate rotește ȘI presează pistonașul cu presa rotativă (dreapta/stânga)!',
  },
  {
    id: 'axle_hub_nuts',
    job: 'Planetare, Butuci & Rulmenți roată',
    brands: 'VAG / Renault / Dacia / BMW / Mercedes / Ford',
    exactKeys: 'Tubulară 12-lat (bi-hex) 24 / 27 / 30 / 32 / 36 mm lungă · XZN M8 / M10 (flanșă cutie VAG) · XZN M12 (rulment spate Golf 5/6/7)',
    trapWarning: 'Piulița de planetară la VAG/BMW/Renault este adesea 12-lat (bi-hex) — o tubulară normală cu 6 laturi NU intră! Pentru șurubul rulmentului spate VAG (M12/M14 XZN) ai nevoie de braț de forță lung.',
  },
  {
    id: 'alternator_oap',
    job: 'Fulie Alternator cu Ambreiaj (OAP) & Curea Accesorii',
    brands: 'Toate mărcile (Bosch / Valeo / Denso)',
    exactKeys: 'Cheie combinată SPLINE M10 (33 dinți) + bit lung T50 sau XZN M10 prin mijloc · Întinzător: 15/16 mm sau pătrat 3/8" / 1/2" / T60',
    trapWarning: 'Nu încerca să desfaci fulia cu ambreiaj blocând rotorul cu șurubelnița — spargi bobinajul! Folosește kitul dublu Spline 33-dinți + T50/XZN.',
  },
  {
    id: 'cyl_head_bolts',
    job: 'Șuruburi Chiulasă & Capac Culbutori',
    brands: 'VAG TDI/TSI · BMW · Mercedes · Renault dCi',
    exactKeys: 'VAG: Polydrive M10 (Ribe 6-lobi lung, NU e Torx T55!) · BMW/Mercedes/Renault: E-Torx E10 / E12 / E14 lung (pereți subțiri!) · Capac culbutori: T30 / E8 / 10 mm',
    trapWarning: 'Capcana clasică la VAG: băgând bit Torx T55 în șurubul Polydrive (Ribe) de chiulasă îi rotunjești capul pe loc! Folosește STRICT capul special Polydrive 10 mm lung.',
  },
  {
    id: 'spark_glow_plugs',
    job: 'Bujii Aprindere & Bujii Incandescente',
    brands: 'Renault TCe · BMW · PSA THP · TDI / dCi / CDI',
    exactKeys: 'Bujii benzină noi (TCe/BMW/THP/TSI): Tubulară lungă 14 mm 12-lat PEREȚI SUBȚIRI (cu magnet/arc) · Clasic: 16 mm · Bujii incandescente: 8 / 9 / 10 / 12 mm lungă cu articulat 1/4"',
    trapWarning: 'La bujiile incandescente gripat-blocate folosește cheie dinamometrică setată la limita de rupere (max 20–25 Nm pe M8 / 30–35 Nm pe M10) și motorul CALD — peste limită se forfecă în chiulasă!',
  },
  {
    id: 'sensors_lines',
    job: 'Sonde Lambda, Senzori EGT/DPF & Conducte Common Rail',
    brands: 'Toate mărcile Diesel & Benzină',
    exactKeys: 'Cheie despicată 6-lat 22 mm (Lambda / NOx) · Cheie despicată 14 / 17 mm (conducte DPF / EGT / Common Rail) · Tubulară lungă 27/29 mm (injectoare piezo)',
    trapWarning: 'Cheile fixe deschise obișnuite deschid fălcile și strică piulița de alamă/inox a conductei sau a sondei! Folosește cheie inelară despicată (flare nut) cu 6 laturi.',
  },
  {
    id: 'steering_balljoints',
    job: 'Bielete Axiale, Capete Bară & Pivoți',
    brands: 'Universal / MacPherson / Multilink',
    exactKeys: 'Cheie tubulară lungă axială (32–42 mm sau tip „cioc” excentric) · Inbus 5/6 mm sau T30/T40 contra-blocare ax pivot · Furcă / extractor cu șurub (NU ciocan în fuzetă aluminiu!)',
    trapWarning: 'Pe fuzetele de aluminiu (Audi, BMW, Mercedes, VW Passat B6/B7/Golf 7) NU lovi fuzeta cu barosul — fisurezi urechea! Folosește extractorul cu șurub.',
  },
  {
    id: 'doors_interior',
    job: 'Broaște Uși, Macara Geam, Airbag & Scaune',
    brands: 'VW / Audi / BMW / Mercedes / Renault',
    exactKeys: 'Broaște uși VAG: XZN M8 scurt · Balamale uși / șine scaune: XZN M10 sau Torx T45 / T50 · Volan central: XZN M12 (VAG) / 16 mm (BMW) / T50 (Renault)',
    trapWarning: 'Înainte de a scoate mufa galbenă de airbag volan/scaun, deconectează borna minus și așteaptă 10 minute să se descarce condensatorii modulului SRS!',
  },
];

export const CRITICAL_WORKSHOP_RULES: { title: string; detail: string }[] = [
  {
    title: 'Unde NU ai voie să folosești pistolul de impact (pneumatic / electric)',
    detail: 'Prezoane roți la strângerea finală (folosește dinamometrica!), bușoane baie de ulei din aluminiu/plastic, șuruburi chiulasă, întinzătoare distribuție (bloc aluminiu), bujii aprindere/incandescente și șuruburi M6/M8 de capac culbutori.',
  },
  {
    title: 'Deconectare baterie pe mașini moderne (Start-Stop / AGM / Gateway)',
    detail: 'Oprește contactul, deschide capota, încuie sau așteaptă 10–15 minute până adorm calculatoarele (se stinge LED-ul de la avarie/schimbător), apoi scoate ÎNTÂI borna MINUS (-). La reconectare, borna PLUS prima, apoi MINUS; pe BMW/VAG/Mercedes codifică bateria nouă (BEM/BMS)!',
  },
  {
    title: 'Curățarea suprafețelor de așezare (Regula de aur a garanției)',
    detail: 'Butucul roții periat la luciu înainte de discul de frână (altfel discul se ovalizează în 2000 km!), scaunul șaibei de injector frezat curat, blocul curățat fără resturi de silicon înaintea garniturii noi, și găurile șuruburilor de chiulasă suflate de ulei/antigel!',
  },
];

