import type { ObdSystem } from '../types/garage';

export interface ObdCodeEntry {
  id: string;
  code: string;
  system: ObdSystem;
  title: string;
  appliesTo: string;
  symptoms: string;
  causes: string[];
  fixes: string[];
}

export const OBD_SYSTEMS: ('Toate' | ObdSystem)[] = [
  'Toate',
  'Turbo & Aer',
  'Injecție & Rampă',
  'DPF & Emisii',
  'Distribuție & Motor',
  'Electrică & CAN',
  'ABS / Cutie / Renault DF',
];

export const OBD_CODES: ObdCodeEntry[] = [
  // === TURBO & AER ===
  {
    id: 'p0299',
    code: 'P0299',
    system: 'Turbo & Aer',
    title: 'Presiune turbo sub limită (Boost Underboost)',
    appliesTo: 'Renault / Nissan 1.5 dCi · 1.6 dCi · 2.0 dCi · VW/Audi TDI · Ford TDCi',
    symptoms: 'Lipsă putere peste 2.500 rpm, intră în avarie (Limp Mode) la urcare sau depășire, șuierat sub capotă.',
    causes: [
      'Furtun intercooler fisurat / colier slăbit / intercooler spart.',
      'Electrovalvă comandă turbo (N75 / Pierburg) blocată sau pierdere de vacuum pe furtunașe.',
      'Geometrie variabilă ancrasată ori membrană capsule turbo spartă.',
    ],
    fixes: [
      'Verifică furtunele de presiune cu fum (smoke test) sau vizual după urme de ulei la îmbinări.',
      'Măsoară vacuumul la capsula turbo (-0.65 / -0.8 bar la ralanti); tija actuatorului trebuie să culiseze 10–14 mm fără agățare.',
      'Pe 1.5/1.6 dCi verifică și senzorul MAP de pe galeria de admisie (curăță depunerile de funingine).',
    ],
  },
  {
    id: 'p0234',
    code: 'P0234',
    system: 'Turbo & Aer',
    title: 'Suprapresiune turbo (Turbo Overboost Condition)',
    appliesTo: 'VW/Audi 1.9/2.0 TDI · Renault dCi · Opel CDTI · BMW d',
    symptoms: 'Taie accelerația brusc în sarcină (revine temporar după oprire/pornire motor).',
    causes: [
      'Geometria variabilă a turbinei blocată pe închis din cauza funinginii.',
      'Electrovalva de vacuum nu eliberează depresia sau actuator electric VGT blocat.',
      'Senzor MAP blocat pe o valoare falsă.',
    ],
    fixes: [
      'Mișcă manual tija actuatorului; dacă agață, demontează și curăță geometria turbo sau verifică actuatorul electronic.',
      'Compară presiunea atmosferică pe tester cu motorul oprit (~1000 mbar): MAP și BARO trebuie să fie identice.',
    ],
  },
  {
    id: 'p2263',
    code: 'P2263',
    system: 'Turbo & Aer',
    title: 'Performanță sistem supraalimentare turbo (Turbo Boost Performance)',
    appliesTo: 'Renault 1.5 / 1.6 dCi · Nissan Qashqai · Ford TDCi · BMW',
    symptoms: 'Mesaj „Check Injection”, motor limitat la 3.000 rpm, turbo încarcă cu întârziere mare.',
    causes: [
      'Traductor presiune turbo (N75) obosit sau filtru de aerisire electrovalvă înfundat.',
      'Scurgere mică de aer pe tubulatura din plastic (frecvent la R9M 1.6 dCi în spatele radiatorului).',
      'Senzor presiune gaze evacuare dinaintea turbinei (EBPS) înfundat cu funingine!',
    ],
    fixes: [
      'Pe Renault/Nissan 1.6 dCi R9M și 1.5 dCi Euro 5/6 verifică OBLIGATORIU țeava metalică și senzorul EBPS (presiune eșapament turbo) — se colmatează foarte des!',
      'Verifică furtunele de vacuum de la pompa de vacuum până la capsula turbo.',
    ],
  },
  {
    id: 'p2563',
    code: 'P2563',
    system: 'Turbo & Aer',
    title: 'Senzor poziție actuator geometrie variabilă (VGT) în afara gamei',
    appliesTo: 'VW/Audi 2.0 TDI (actuator cu senzor G581) · Ford · Opel · Mercedes',
    symptoms: 'Spira galbenă clipind intermitent, motor fără turbo, actuatorul nu face cursa completă la punerea contactului.',
    causes: [
      'Membrană actuator pneumatic VGT spartă (nu ține vacuum!).',
      'Senzor poziție de pe capul capsulei defect sau fir ros în mufa capsulei.',
      'Pârghia geometriei gripează și nu ajunge în capătul de cursă.',
    ],
    fixes: [
      'Aplică vacuum cu pompa manuală (Mityvac) pe capsula turbo: dacă scade presiunea, schimbă capsula și reglează cursa cu testerul pe ~0.75V–3.6V.',
      'Verifică cei 3 pini din mufa actuatorului (alimentare 5V, masă, semnal).',
    ],
  },
  {
    id: 'p0101',
    code: 'P0101',
    system: 'Turbo & Aer',
    title: 'Debitmetru aer (MAF) — semnal în afara gamei / aer fals',
    appliesTo: 'Nissan Qashqai/X-Trail · Renault dCi · Mercedes CDI · VW/BMW',
    symptoms: 'Consum crescut, fum negru la diesel, ralanti instabil, limitare putere.',
    causes: [
      'Furtun intercooler fisurat sau tubulatură spartă DUPĂ debitmetru (aer fals nemăsurat!).',
      'Supapă EGR rămasă ușor întredeschisă (scade fluxul de aer proaspăt citit de MAF!).',
      'Filament MAF murdar de vapori de ulei sau carcasă filtru aer neetanșă.',
    ],
    fixes: [
      'Pe Renault/Nissan dCi P0101 apare foarte des de la furtun intercooler fisurat sau EGR blocat, NU neapărat de la debitmetru stricat!',
      'Verifică fluxul MAF pe tester la ralanti (~250–320 mg/cursă la 1.5/1.6 dCi, ~420–500 la 2.0 TDI) și curăță doar cu spray dedicat MAF.',
    ],
  },
  {
    id: 'p0102',
    code: 'P0102 / P0103',
    system: 'Turbo & Aer',
    title: 'Circuit debitmetru MAF semnal slab / prea puternic',
    appliesTo: 'Toate mărcile (benzină și diesel cu MAF)',
    symptoms: 'Engine Check aprins imediat după ștergere, motorul pornește în hartă de avarie.',
    causes: [
      'Siguranță alimentare senzori motor (10A–15A în UPC / IPDM / panou) arsă.',
      'Fir întrerupt lângă mufa debitmetrului sau pini lăsați.',
      'Debitmetru ars intern.',
    ],
    fixes: [
      'Verifică cu multimetrul alimentarea +12V (contact pus) și +5V de referință în mufa MAF înainte de a comanda piesă.',
      'Inspectează cotul cablajului la 5 cm în spatele mufei.',
    ],
  },
  {
    id: 'p0106',
    code: 'P0106 / P0107 / P0108',
    system: 'Turbo & Aer',
    title: 'Senzor presiune galerie admisie (MAP) — semnal greșit / circuit',
    appliesTo: 'Dacia/Renault 1.4/1.6 MPI · K4M · 1.2/0.9 TCe · VAG MPI/TSI',
    symptoms: 'Ralanti oscilant, dă în nas la accelerare bruscă, consum ridicat, uneori se oprește la semafor.',
    causes: [
      'Senzor MAP înfundat cu ulei din carter (frecvent la benzină + GPL și 1.2 TCe).',
      'O-ring senzor MAP copt → trage aer fals pe lângă senzor (clasic la Dacia Logan/Sandero 1.4/1.6!).',
      'Clapetă accelerație foarte murdară sau pierdere de vacuum pe servofrână.',
    ],
    fixes: [
      'Scoate senzorul MAP, curăță-l cu spray de contacte/clapetă (fără presiune directă cu ac!) și schimbă inelele O-ring de etanșare.',
      'Verifică presiunea în admisie la ralanti (~300–380 mbar pe benzină aspirat; ~1000 mbar cu motorul oprit).',
    ],
  },
  {
    id: 'p2279',
    code: 'P2279',
    system: 'Turbo & Aer',
    title: 'Pierdere etanșeitate sistem admisie (Intake Air System Leak)',
    appliesTo: 'VW/Audi TSI/TDI · BMW · Opel · Mercedes · Renault TCe',
    symptoms: 'Fluierat fin la ralanti, amestec sărac, turație ralanti crescută la 1000–1200 rpm.',
    causes: [
      'Membrana supapei PCV (separator ulei capac culbutori) spartă!',
      'Garnitură galerie admisie sau tubulatură epurator crăpată.',
      'Simering arbore cotit față/spate sau capac umplere ulei neînchis etanș.',
    ],
    fixes: [
      'Cu motorul pornit la ralanti, încearcă să ridici ușor bușonul de ulei sau joja: dacă simți vacuum enorm și motorul se bâlbâie, membrana PCV e spartă!',
      'Fă test cu fum sub presiune (0.5–1 bar) în admisie pentru a vedea exact fisura.',
    ],
  },
  {
    id: 'p0113',
    code: 'P0113 / P0112',
    system: 'Turbo & Aer',
    title: 'Senzor temperatură aer admisie (IAT) — semnal maxim (-40°C)',
    appliesTo: 'Universal (integrat în MAF sau în MAP)',
    symptoms: 'Consum crescut, pornire grea, ventilatoare uneori pornite sau limitare boost.',
    causes: [
      'Mufă scoasă / fir rupt pe senzorul MAP/MAF.',
      'Contact imperfect sau senzor temperatură defect.',
    ],
    fixes: [
      'Citește temperatura aerului în valori live: dacă arată fix -40 °C, circuitul este deschis (fir rupt/mufă scoasă).',
    ],
  },

  // === INJECȚIE & RAMPĂ ===
  {
    id: 'p0087',
    code: 'P0087',
    system: 'Injecție & Rampă',
    title: 'Presiune combustibil în rampă prea mică (Rail Pressure Too Low)',
    appliesTo: 'Diesel Common Rail (Delphi 1.5 dCi / Bosch CP4 / Siemens) & Benzină GDI/TSI',
    symptoms: 'Se oprește în sarcină mare, pornire foarte lungă la automat, mesaj „Injection Fault / Stop”.',
    causes: [
      'Filtru de motorină colmatat sau cu apă / trage aer pe tur.',
      'Injector cu retur mare (pierde presiunea pe retur la pornire).',
      'Regulator presiune rampă (IMV / DRV) uzat sau pompă înalte HPFP cu șpan metalic!',
    ],
    fixes: [
      'Primul pas obligatoriu: scoate filtrul de motorină și verifică motorina din pahar cu un magnet după pilitură (șpan)!',
      'Fă testul cu eprubete pe returul injectoarelor la automat (~20 sec).',
      'Verifică presiunea măsurată la automat (trebuie min. 220–250 bar ca să pornească dieselul).',
    ],
  },
  {
    id: 'p0088',
    code: 'P0088',
    system: 'Injecție & Rampă',
    title: 'Presiune în rampă prea mare (Fuel Rail Pressure Too High)',
    appliesTo: 'Common Rail & Benzină injecție directă (TSI / TCe)',
    symptoms: 'Tacănit metalic puternic în injectoare, motorul se oprește brusc imediat după pornire.',
    causes: [
      'Regulatorul de presiune (DRV / IMV) blocat mecanic sau sită colmatată.',
      'Senzor presiune rampă decalibrat sau retur combustibil gâtuit.',
    ],
    fixes: [
      'Citește presiunea pe rampă cu contactul pus și motorul OPRIT (trebuie să fie 0–5 bar).',
      'Curăță/înlocuiește regulatorul IMV/DRV și resetează valorile auto-adaptabile din ECU.',
    ],
  },
  {
    id: 'p0089',
    code: 'P0089',
    system: 'Injecție & Rampă',
    title: 'Performanță regulator presiune combustibil (IMV / SCV)',
    appliesTo: 'Nissan Qashqai/Navara/X-Trail 2.0/2.5 dCi · Renault dCi · Opel',
    symptoms: 'Ralanti oscilant la cald, fluctuații mari de presiune în rampă pe tester, intră în avarie la sarcină constantă.',
    causes: [
      'Supapa de dozaj SCV/IMV de pe pompa de înaltă presiune gripată de depuneri/parafină.',
      'Micro-sită de la intrarea regulatorului colmatată.',
    ],
    fixes: [
      'Înlocuiește regulatorul IMV/SCV (este boală cunoscută la Nissan/Renault dCi și Denso!) și curăță mufa.',
      'După montaj, execută obligatoriu din tester „Resetare adaptări pompă înaltă / SCV learn”!',
    ],
  },
  {
    id: 'p0093',
    code: 'P0093',
    system: 'Injecție & Rampă',
    title: 'Scăpare mare de combustibil detectată (Fuel System Large Leak)',
    appliesTo: 'Common Rail (Nissan/Renault dCi · Toyota D4D · Ford · PSA)',
    symptoms: 'Motorul taie puterea sau se oprește brusc în mers; uneori miros de motorină sub capotă.',
    causes: [
      'Injector rămas blocat pe deschis pe retur / etanșare conductă înaltă presiune.',
      'Supapa limitatoare de presiune de pe capătul rampei (PRV) deschide prematur.',
      'Furtun retur injectoare sărit sau fisurat.',
    ],
    fixes: [
      'Inspectează vizual toate conductele de înaltă presiune și furtunurile de retur (uscat perfect!).',
      'Verifică dacă supapa mecanică de suprapresiune de la capătul rampei scapă motorină pe furtunul ei de retur.',
    ],
  },
  {
    id: 'p0190',
    code: 'P0190 / P0191 / P0193',
    system: 'Injecție & Rampă',
    title: 'Circuit senzor presiune rampă combustibil (FRP)',
    appliesTo: 'Toate motoarele Common Rail și GDI / TCe / TSI',
    symptoms: 'Nu pornește sau pornește cu zgomot dur, mesaj de injecție imediat la punerea contactului.',
    causes: [
      'Mufă senzor rampă oxidată sau pini lărgiți (des pe Renault/Peugeot cu vibrații!).',
      'Alimentare 5V lipsă (un alt senzor de pe magistrala de 5V — ex. MAP/AC — pune 5V în scurt!).',
      'Senzor presiune rampă defect.',
    ],
    fixes: [
      'Verifică mufa de pe rampă: 3 fire (5V referință, masă, semnal ~0.5V cu motorul oprit).',
      'Dacă lipsește 5V pe rampă, scoate pe rând mufele senzorilor de presiune AC, MAP, DPF să vezi care pune magistrala în scurt!',
    ],
  },
  {
    id: 'p0201',
    code: 'P0201 / P0202 / P0203 / P0204',
    system: 'Injecție & Rampă',
    title: 'Circuit deschis / scurt injector cilindru 1, 2, 3 sau 4',
    appliesTo: 'Renault/Dacia/Nissan 1.5 dCi (Siemens/Continental Piezo) · VAG · BMW · Benzină',
    symptoms: 'Motorul merge în 3 cilindri instant, trepidații puternice, uneori nu mai accelerează deloc.',
    causes: [
      'Bobina/elementul piezo din injector străpuns în scurt față de carcasă (foarte frecvent la Siemens/VDO 1.5 dCi!).',
      'Mufă injector slăbită sau fir rupt deasupra capacului motorului.',
      'Driver intern ars în calculatorul ECU (rar, dacă a stat injectorul în scurt).',
    ],
    fixes: [
      'Măsoară rezistența injectorului: piezo Siemens trebuie să aibă ~180–210 kΩ și ZERO continuitate între pini și carcasă (test de izolație la masă!); solenoid Bosch ~0.3–1.0 Ω; injector benzină ~12–16 Ω.',
      'Strânge ușor pinii din mufă sau înlocuiește mufa dacă face contact intermitent.',
    ],
  },
  {
    id: 'p0171',
    code: 'P0171',
    system: 'Injecție & Rampă',
    title: 'Amestec prea sărac Banc 1 (System Too Lean)',
    appliesTo: 'Motoare benzină & GPL (Dacia/Renault K4M/H4M · VW TSI/MPI · Opel · Ford)',
    symptoms: 'Ralanti oscilant, ezitare la plecare, corecții combustibil (LTFT) peste +15%…+25%.',
    causes: [
      'Furtun de vacuum / epurator gaze carter (PCV) spart — trage aer fals după clapetă.',
      'La mașinile cu GPL: instalația GPL dereglată (amestec sărac pe gaz strică harta ECU benzină).',
      'Pompă benzină slabă (< 3.5 bar), injector înfundat sau sondă lambda 1 obosită.',
    ],
    fixes: [
      'Testează etanșeitatea admisiei cu fum; verifică garnitura galeria de admisie și supapa EVAP canistră carbon.',
      'Dacă are GPL, mergi 100 km exclusiv pe benzină după reset adaptări pentru a verifica dacă revine pe benzină.',
    ],
  },
  {
    id: 'p0172',
    code: 'P0172',
    system: 'Injecție & Rampă',
    title: 'Amestec prea bogat Banc 1 (System Too Rich)',
    appliesTo: 'Motoare benzină / GDI / GPL / Diesel',
    symptoms: 'Consum foarte mare, fum negru, bujii afumate, miros puternic de benzină la eșapament, LTFT sub -15%.',
    causes: [
      'Electrovalvă purjare canistră EVAP rămasă blocată pe deschis (bagă vapori continuu în admisie).',
      'Senzor temperatură apă ECT arată fals -20°C (ECU îmbogățește amestecul permanent).',
      'Pompă de înaltă GDI/TSI scapă benzină în baia de ulei sau injector care picură.',
    ],
    fixes: [
      'Scoate furtunul de la supapa EVAP spre galerie și verifică dacă trage aer cu mufa scoasă (trebuie să fie etanșă închisă!).',
      'Miroase joja de ulei la motoarele TCe/TSI/GDI: dacă miroase puternic a benzină și nivelul a crescut, verifică etanșarea pompei de înalte!',
    ],
  },
  {
    id: 'p0300',
    code: 'P0300 / P0301–P0304',
    system: 'Injecție & Rampă',
    title: 'Rateuri de aprindere (Misfire aleatoriu sau pe cilindrul 1–4)',
    appliesTo: 'Toate motoarele benzină (0.9 / 1.2 TCe, K4M, TSI, Ecotec)',
    symptoms: 'Motorul tremură puternic la ralanti, Check Engine clipind intermitent, miros benzină nearsă.',
    causes: [
      'Bobină de inducție străpunsă sau bujie cu electrod uzat / fisură ceramică.',
      'Injector benzină/GPL blocat parțial sau cablaj injector/bobină.',
      'Compresie scăzută (supapă arsă pe GPL sau distribuție sărită — des pe 1.2 TCe H5Ft / TSI!).',
    ],
    fixes: [
      'Mută bobina de pe cilindrul cu eroare (ex. cyl 2) pe alt cilindru (ex. cyl 3): dacă eroarea se mută în P0303, schimbă bobina (și bujiile).',
      'Dacă eroarea rămâne pe același cilindru după schimb de bobină+bujie, verifică compresia și injectorul.',
    ],
  },
  {
    id: 'p0627',
    code: 'P0627 / P008A',
    system: 'Injecție & Rampă',
    title: 'Circuit pompă electrică combustibil rezervor (Joasă presiune)',
    appliesTo: 'Universal benzină & diesel cu pompă în rezervor',
    symptoms: 'Motorul nu pornește deloc (nu se aude bâzâitul pompei 2 secunde la contact) sau se oprește brusc la cald.',
    causes: [
      'Mufă capac rezervor topită (foarte des la Dacia/Renault Logan/Duster și VW/Opel!).',
      'Releu pompă combustibil (în UPC/IPDM/panou) sau siguranță 15A–20A arsă.',
      'Pompă combustibil blocată (lovitură ușoară sub rezervor o pornește temporar ca diagnostic!).',
    ],
    fixes: [
      'Verifică mufa de sub bancheta spate în timpul acționării demarorului: trebuie să primească 12V continuu.',
      'Inspectează pinii mufei de alimentare a pompei — dacă sunt înnegriți/topiți, înlocuiește mufa odată cu pompa!',
    ],
  },

  // === DPF & EMISII ===
  {
    id: 'p2002',
    code: 'P2002 / P2463',
    system: 'DPF & Emisii',
    title: 'Filtru particule DPF colmatat / eficiență sub prag',
    appliesTo: 'Diesel Euro 5 / Euro 6 (Renault/Nissan dCi · VAG TDI · BMW · Ford)',
    symptoms: 'Martor DPF / Check Engine aprins, regenerări dese, ulei crescut în baie (diluat cu motorină!), lipsă putere.',
    causes: [
      'Termostat blocat deschis (apa nu trece de 70–75 °C → ECU nu pornește niciodată regenerarea!).',
      'Bujie incandescentă arsă, clapetă accelerație blocată sau senzor presiune diferențială defect.',
      'Furtunașe cauciuc de la senzorul DPF arse/crăpate sau injector care scoate fum mult.',
    ],
    fixes: [
      'NU da regenerare forțată pe loc dacă nivelul uleiului e peste MAX sau masa de funingine depășește pragul critic (>45–60 g)!',
      'Remediază cauza (termostat, bujii, furtun turbo, furtunașe presiune diferențială), apoi curăță DPF profesional sau regenerează controlat.',
    ],
  },
  {
    id: 'p2452',
    code: 'P2452 / P2453',
    system: 'DPF & Emisii',
    title: 'Senzor presiune diferențială DPF — circuit sau valoare nerezonabilă',
    appliesTo: 'Nissan Qashqai/X-Trail · Renault 1.5/1.6 dCi · VAG · Mercedes',
    symptoms: 'Apare imediat la punerea contactului sau după câțiva km; blochează regenerarea DPF.',
    causes: [
      'Furtun de silicon topit lângă eșapament sau condens înghețat/funingine în țevi.',
      'Senzor presiune diferențială defect (cu motorul oprit trebuie să citească ~0 mbar!).',
    ],
    fixes: [
      'Suflă cu aer comprimat furtunașele până jos la filtru și verifică să nu fie înfundat ștuțul metalic pe DPF.',
      'După înlocuirea senzorului, fă obligatoriu „Inițializare/Adaptare senzor presiune diferențială” din tester.',
    ],
  },
  {
    id: 'p2458',
    code: 'P2458 / P2459',
    system: 'DPF & Emisii',
    title: 'Frecvență / durată regenerare DPF anormală',
    appliesTo: 'VAG TDI · Ford TDCi · Renault/Nissan dCi · Volvo',
    symptoms: 'Ventilatorul merge tare des când oprești motorul, consum instant ridicat la ralanti, ulei diluat.',
    causes: [
      'Regenerări întrerupte repetat în trafic urban.',
      'Al 5-lea injector (vaporizator combustibil în eșapament — Renault 1.5/1.6 dCi & Ford!) înfundat cu calamină!',
      'Pierdere mică turbo sau EGR care generează exces de funingine.',
    ],
    fixes: [
      'Pe Renault/Nissan 1.5/1.6 dCi cu vaporizator pe evacuare: demontează injectorul de DPF de pe țeavă și testează pulverizarea + continuitatea bujiei lui!',
      'Verifică uleiul din baie — dacă miroase a motorină, schimbă-l cu normă Low-SAPS (RN0720 / VW 507.00)!',
    ],
  },
  {
    id: 'p0544',
    code: 'P0544 / P0546 / P2031 / P2033',
    system: 'DPF & Emisii',
    title: 'Senzor temperatură gaze evacuare (EGT 1/2/3 înainte/după turbo sau DPF)',
    appliesTo: 'Toate motoarele diesel DPF (Euro 4/5/6)',
    symptoms: 'Regenerarea DPF este complet blocată, martor Check/Spira aprins, valori de -40°C sau +1000°C fix.',
    causes: [
      'Senzor EGT ars intern sau cablu ros/topit lângă eșapament/scut termic.',
      'Mufă oxidată sus pe peretele antifoc.',
    ],
    fixes: [
      'Verifică în valori live toate temperaturile EGT la rece: trebuie să indice ~temperatura ambiantă (20°C). Cel care arată 900°C sau -40°C e defect/fir rupt.',
      'Măsoară rezistența senzorului PTC (~200–250 Ω la 20°C) sau NTC (kΩ la rece).',
    ],
  },
  {
    id: 'p0401',
    code: 'P0401 / P0402',
    system: 'DPF & Emisii',
    title: 'Debit EGR insuficient (P0401) sau excesiv (P0402)',
    appliesTo: 'Renault K9K/R9M · Nissan Qashqai · Dacia Duster · VAG TDI',
    symptoms: 'Martor Check Engine aprins, regenerare DPF blocată, ușoare smucituri la turații constante (P0401) sau fum negru (P0402).',
    causes: [
      'Supapă EGR blocată cu calamină sau răcitor EGR colmatat.',
      'Țeava de legătură EGR–admisie înfundată (frecvent la 1.5/1.6 dCi și TDI).',
      'Arc supapă slăbit / supapă rămasă deschisă mecanic (P0402).',
    ],
    fixes: [
      'Demontează și curăță complet supapa EGR și cotul de admisie; pe 1.6 dCi R9M verifică și EGR-ul de joasă presiune din spatele motorului.',
      'Efectuează test activ EGR din tester (deschidere 0% ↔ 90%) și adaptează capetele de cursă după montaj.',
    ],
  },
  {
    id: 'p0403',
    code: 'P0403 / P0404 / P0488',
    system: 'DPF & Emisii',
    title: 'Circuit comandă EGR sau clapetă dozaj aer / EGR (P0488)',
    appliesTo: 'Renault/Dacia dCi · Peugeot/Ford HDi/TDCi · VAG · Opel',
    symptoms: 'Motorul tremură tare când îl oprești din cheie (clapeta shut-off blocată!), intră în avarie.',
    causes: [
      'Roți dințate de plastic din actuatorul EGR / clapeta de admisie rupte.',
      'Apă/condens cu ulei intrat în electronica EGR.',
    ],
    fixes: [
      'Desfă capacul negru al clapetei / supapei EGR și verifică integritatea dinților din plastic și dacă motorul culisează lin.',
      'Verifică și siguranța aferentă din cutia compartiment motor (uneori arde siguranța când se blochează actuatorul!).',
    ],
  },
  {
    id: 'p20ee',
    code: 'P20EE / P20E8 / P2200',
    system: 'DPF & Emisii',
    title: 'Sistem AdBlue / SCR — eficiență NOx, presiune uree sau senzor NOx',
    appliesTo: 'Euro 6 Diesel (Renault/Dacia Blue dCi · Peugeot/Citroen BlueHDi · VW · Mercedes)',
    symptoms: 'Mesaj „Pornire imposibilă în XXX km” / „Verificați antipoluare”.',
    causes: [
      'Injector AdBlue cristalizat cu uree albă la intrarea în eșapament.',
      'Pompă AdBlue / modul rezervor defect (P20E8: presiune sub 4.5–5 bar) sau senzor NOx defect (P2200).',
    ],
    fixes: [
      'Demontează injectorul de AdBlue, spală-l în apă caldă de cristale și testează pulverizarea în afara eșapamentului din testul activ.',
      'Verifică presiunea AdBlue din tester (~5 bar constant) și fă resetarea contorului SCR/NOx după reparație!',
    ],
  },
  {
    id: 'p0420',
    code: 'P0420',
    system: 'DPF & Emisii',
    title: 'Eficiență catalizator sub prag (Banc 1)',
    appliesTo: 'Motoare benzină (Euro 4 / 5 / 6)',
    symptoms: 'Fără simptome vizibile la condus; aprinde Check Engine la mers constant extraurban.',
    causes: [
      'Catalizator îmbătrânit/topit (din cauza rateurilor sau consumului de ulei).',
      'Racord flexibil / eșapament fisurat înainte de sonda lambda 2 (trage oxigen).',
      'Sonda lambda 2 defectă — copiază oscilațiile sondei 1.',
    ],
    fixes: [
      'Compară graficele sondelor la 2.500 rpm: Sonda 1 oscilează 0.1–0.9V, iar Sonda 2 trebuie să stea stabilă (~0.65–0.75V).',
      'Verifică etanșeitatea completă a eșapamentului înainte de a schimba catalizatorul.',
    ],
  },
  {
    id: 'p0130',
    code: 'P0130 / P0135 / P0141',
    system: 'DPF & Emisii',
    title: 'Sondă Lambda (Senzor O2) — semnal sau circuit încălzire (P0135 / P0141)',
    appliesTo: 'Toate motoarele benzină și Euro 5/6 diesel (sondă wideband)',
    symptoms: 'Consum mărit la rece, martor Check aprins, ralanti ușor bogat.',
    causes: [
      'Rezistența de încălzire internă a sondei arsă (P0135 = sonda 1, P0141 = sonda 2).',
      'Siguranță încălzire sonde arsă sau fir topit pe eșapament.',
    ],
    fixes: [
      'Măsoară rezistența pe cele 2 fire de aceeași culoare (de regulă albe) ale sondei: trebuie să aibă ~4–14 Ω (la sondă caldă mai mult); dacă e circuit deschis (OL), înlocuiește sonda!',
      'Verifică dacă vine +12V pe încălzire cu motorul pornit.',
    ],
  },
  {
    id: 'p0441',
    code: 'P0441 / P0443',
    system: 'DPF & Emisii',
    title: 'Sistem EVAP recuperare vapori benzină (flux / electrovalvă canistră)',
    appliesTo: 'Motoare benzină (VAG · Dacia/Renault · Ford · Opel)',
    symptoms: 'După alimentare la pompă motorul pornește greu sau dă rateuri 5 secunde; miros ușor de benzină lângă aripă.',
    causes: [
      'Electrovalvă purjare canistră (N80 / EVAP) blocată pe deschis sau arsă electric.',
      'Furtun de la canistra de carbon fisurat sau bușon rezervor neetanș.',
    ],
    fixes: [
      'Suflă cu gura/aer la presiune mică prin supapa EVAP scoasă din circuit (fără mufă): trebuie să fie complet BLOCATĂ (închisă). Dacă trece aer, înlocuiește-o!',
    ],
  },

  // === DISTRIBUȚIE & MOTOR ===
  {
    id: 'p0016',
    code: 'P0016 / P0017',
    system: 'Distribuție & Motor',
    title: 'Corelație greșită Arbore Cotit ↔ Ax cu Came (P0016 admisie / P0017 evac.)',
    appliesTo: 'Nissan / Renault 1.2 TCe & 1.6 dCi R9M · VW TSI · BMW N47 · Opel',
    symptoms: 'Zornăit lanț la pornire la rece, pornire greoaie sau imposibilă, lipsă putere.',
    causes: [
      'Lanț de distribuție alungit sau sărit un dinte (pinion fără pană alunecat pe Renault K9K/K4M!).',
      'Variator / defazor VVT blocat ori presiune mică de ulei.',
    ],
    fixes: [
      'Verifică imediat calarea mecanică cu dornurile MOT înainte de a mai porni motorul!',
      'La 1.2 TCe (H5Ft) și 1.6 dCi (R9M), măsoară extinderea pistonului întinzătorului hidraulic; dacă depășește limita, înlocuiește kitul complet de lanț + pinioane.',
    ],
  },
  {
    id: 'p0011',
    code: 'P0011 / P0014',
    system: 'Distribuție & Motor',
    title: 'Ax came avansat excesiv / Defazor VVT nu răspunde la comandă',
    appliesTo: 'Renault K4M 1.6 16V (defazor!) · Nissan 1.2/1.6 · BMW Valvetronic/VANOS · VW TSI',
    symptoms: 'Zgomot de „diesel” 2–3 secunde la pornire pe motor benzină (clasic Renault K4M!), motorul se oprește la ralanti la cald.',
    causes: [
      'Electrovalvă / solenoid VVT colmatată cu pilitură / ulei ars (sita din capăt înfundată!).',
      'Presiune de ulei scăzută (filtru ulei prost/colmatat sau nivel minim).',
      'Pinion defazor cu pană internă uzată (Renault 1.6 16V K4M).',
    ],
    fixes: [
      'Scoate electrovalva VVT (1 șurub), curăță sita fină și alimentează-o la 12V ca să vezi dacă pistonul culisează rapid și ferm.',
      'Verifică nivelul/starea uleiului! Pe Renault K4M, dacă face zgomot 2 sec la pornire la cald, schimbă defazorul odată cu kitul de distribuție.',
    ],
  },
  {
    id: 'p0340',
    code: 'P0335 / P0340 / P0341',
    system: 'Distribuție & Motor',
    title: 'Senzor arbore cotit (CKP - P0335) sau ax cu came (CMP - P0340)',
    appliesTo: 'Toate mărcile (Renault, Nissan, Dacia, VAG, Opel)',
    symptoms: 'Motorul dă la automat dar NU pornește la cald (sau pornește după 5–8 secunde și turometrul stă la 0).',
    causes: [
      'Senzor vibrochen / ax came defect intern (se întrerupe când se încălzește!).',
      'Mufă oxidată pe volantă (clasic Renault K9K/K4M!), cablaj ros, pilitură magnetică pe capul senzorului.',
    ],
    fixes: [
      'Urmărește turația motorului pe tester când dai la automat: dacă arată 0 rpm, verifică senzorul CKP de pe volantă/bloc.',
      'Curăță pilitura de fier de pe vârful magnetic și verifică distanța față de coroană.',
    ],
  },
  {
    id: 'p0380',
    code: 'P0380 / P0670 / P0671–P0674',
    system: 'Distribuție & Motor',
    title: 'Circuit bujii incandescente / Modul releu preîncălzire (Cyl 1–4)',
    appliesTo: 'Diesel (Dacia/Renault 1.5 dCi · Nissan Qashqai · Opel · VAG)',
    symptoms: 'Pornire grea și fum alb dimineața la rece; blochează regenerarea DPF pe multe modele Euro 5/6!',
    causes: [
      'Una sau mai multe bujii arse (P0671 = cyl 1 ... P0674 = cyl 4) ori voltaj greșit (4.4V vs 11V!).',
      'Releu bujii / modul preîncălzire defect sau mufă topită.',
    ],
    fixes: [
      'Măsoară fiecare bujie față de masă: trebuie să aibă 0.5 – 1.5 Ω.',
      'ATENȚIE la demontare: motor cald + spray degripant + cheie dinamometrică limitată la max 15–20 Nm ca să nu rupi bujia în chiulasă!',
    ],
  },
  {
    id: 'p0128',
    code: 'P0115 / P0128',
    system: 'Distribuție & Motor',
    title: 'Temperatură lichid răcire sub prag / Termostat blocat (sau ECT P0115)',
    appliesTo: 'Toate mărcile (benzină și diesel)',
    symptoms: 'Acul apei scade la drum întins, căldură slabă în mașină, consum mărit, regenerare DPF blocată.',
    causes: [
      'Termostat blocat pe deschis (P0128).',
      'Senzor temperatură antigel ECT defect sau mufă oxidată (P0115 — ventilatorul pornește la maximum!).',
    ],
    fixes: [
      'Atinge furtunul gros de sus de la radiator când motorul abia s-a încălzit (45°C): dacă e deja cald, termostatul nu închide!',
      'Verifică pe tester temperatura antigelului dimineața cu motorul rece: trebuie să fie egală cu temperatura exterioară.',
    ],
  },
  {
    id: 'p0520',
    code: 'P0520 / P0524',
    system: 'Distribuție & Motor',
    title: 'Senzor sau presiune scăzută de ulei motor (Oil Pressure Low)',
    appliesTo: 'Opel 2.0 CDTI A20DTH (garnitură sorb!) · VW/Audi · BMW · Renault',
    symptoms: 'Mesaj „Low Oil Pressure — Stop Engine” la pornirea la rece dimineața, apoi dispare după 3 secunde (sau la ralanti cald!).',
    causes: [
      'La Opel 2.0 CDTI (Insignia/Astra/Zafira): O-ringul de cauciuc dintre sorb și pompa de ulei s-a întărit și trage aer dimineața!',
      'Filtru de ulei colmatat/strivit, sorb înfundat cu resturi de curea în ulei (1.0 EcoBoost / 1.2 PureTech!).',
      'Sondă presiune ulei care curge pe la pini.',
    ],
    fixes: [
      'Măsoară OBLIGATORIU presiunea reală cu manometru mecanic în locul sondei înainte de a mai rula motorul!',
      'Pe Opel 2.0 CDTI înlocuiește imediat O-ringul sorbului din baie (sau folosește kit cu bucșă metalică); la EcoBoost/PureTech curăță sorbul dacă cureaua a început să se fărâmițeze!',
    ],
  },

  // === ELECTRICĂ & CAN ===
  {
    id: 'u0100',
    code: 'U0100 / U0121 / U1000',
    system: 'Electrică & CAN',
    title: 'Pierdere comunicare rețea CAN (ECU motor / ABS / IPDM)',
    appliesTo: 'Nissan IPDM E/R · Renault UPC/UCH · Toate vehiculele CAN',
    symptoms: 'Turometrul cade la 0, bord aprins ca pomul de Crăciun, uneori electromotorul nu învârte.',
    causes: [
      'Siguranță arsă / oxidată în blocul UPC (Renault) sau IPDM E/R (Nissan) din cauza apei sub capac.',
      'Masă slabă pe caroserie / cutie / ECU (foarte frecvent U1000 la Nissan Qashqai/Navara/X-Trail!).',
      'Fir CAN High / CAN Low întrerupt sau în scurt la masă în mufa ABS sau sub radiator.',
    ],
    fixes: [
      'Cu BATERIA DECONECTATĂ, măsoară rezistența în mufa OBD între Pin 6 (CAN-H) și Pin 14 (CAN-L): trebuie să ai ~60 Ω.',
      'Curăță punctele de masă ale ECU/IPDM pe șasiu și verifică siguranțele de alimentare și bornele CAL1/CAL2.',
    ],
  },
  {
    id: 'u0140',
    code: 'U0140 / U0155',
    system: 'Electrică & CAN',
    title: 'Pierdere comunicare cu BCM/UCH (U0140) sau Ceasuri Bord (U0155)',
    appliesTo: 'Renault UCH · Nissan BCM · Ford Focus/Fiesta (lipituri reci bord!) · Opel',
    symptoms: 'Imobilizator blocat, mașina nu pornește sau luminile/ștergătoarele o iau razna.',
    causes: [
      'Baterie descărcată (< 11.5V la pornire generează erori U-code în cascadă!).',
      'Pe Ford Focus 2 / C-Max: lipituri crăpate pe mufa ceasurilor de bord (IPC — U0155 / U1900).',
      'Apă infiltrată la mufa BCM/UCH pe stâlpul stânga.',
    ],
    fixes: [
      'Încarcă/verifică bateria cu tester de sarcină și șterge erorile: multe coduri U01xx apar doar din cădere de tensiune la automat.',
      'Verifică alimentările +30, +15 și masa pe mufa UCH/BCM.',
    ],
  },
  {
    id: 'p0562',
    code: 'P0562 / P0563',
    system: 'Electrică & CAN',
    title: 'Tensiune alimentare sistem prea mică (P0562) sau prea mare (P0563)',
    appliesTo: 'Universal toate mărcile',
    symptoms: 'Servodirecție electrică grea/dezactivată, ABS aprins, becuri care pâlpâie (P0563).',
    causes: [
      'Alternator nu încarcă (< 13.5V) sau regulator tensiune supraincarcă (> 15.2V → P0563!).',
      'Cablul gros de masă între caroserie și cutie/motor oxidat sau slăbit!',
      'Baterie cu element în scurt.',
    ],
    fixes: [
      'Măsoară cu multimetrul între + baterie și bloc motor vs între + baterie și – baterie: dacă diferă cu >0.3V, cablul de masă motor are cădere de tensiune!',
      'Tensiunea normală cu motorul pornit este 13.8V – 14.7V (la sisteme Smart Charge / BMS până la 14.9V în frână de motor).',
    ],
  },
  {
    id: 'p0685',
    code: 'P0685 / P068A',
    system: 'Electrică & CAN',
    title: 'Releu principal alimentare ECM/PCM (deschis / decuplat devreme)',
    appliesTo: 'VAG · Opel · Renault UPC · Nissan IPDM E/R',
    symptoms: 'Testerul nu se conectează la ECU motor, Check Engine nu se aprinde deloc la contact!',
    causes: [
      'Releu principal (J271 / ECM Relay) cu contactele perlate/arse sau blocat.',
      'Siguranță ECU arsă sau fir de alimentare rupt sub cutia bateriei (boală cunoscută la Golf 5/Passat/Megane!).',
    ],
    fixes: [
      'Când pui contactul verifică dacă martorul Check Engine se aprinde în bord: dacă NU se aprinde, ECU nu are alimentare (+15 / releu principal).',
      'Inversează releul cu unul identic de probă (ex. claxon/proiectoare) și verifică continuitatea cablajului de sub cutia bateriei.',
    ],
  },
  {
    id: 'b0001',
    code: 'B0001 / B0010 / B1000',
    system: 'Electrică & CAN',
    title: 'Circuit Airbag șofer / pasager / pretensionare centură',
    appliesTo: 'Renault Megane/Clio · Dacia · Nissan Qashqai · Toate mărcile',
    symptoms: 'Martor Airbag + Service aprinse în bord; uneori nu mai merge claxonul sau pilotul automat.',
    causes: [
      'Mufă de sub scaunul față oxidată/deconectată când s-a mutat scaunul!',
      'Bandă/spiră volan (Clockspring) ruptă în interior (când dă eroare pe airbag șofer + lipsă claxon!).',
    ],
    fixes: [
      'Deconectează bateria și așteaptă 10 minute înainte să atingi mufele galbene de Airbag!',
      'Pe Renault/Nissan verifică întâi mufa de sub scaunul șofer/pasager; dacă e pe volan și se aude un fâșâit la virare, înlocuiește spira de volan.',
    ],
  },

  // === ABS / CUTIE / RENAULT DF / VAG ===
  {
    id: 'c0035',
    code: 'C0035 / C0040 / DF017',
    system: 'ABS / Cutie / Renault DF',
    title: 'Senzor viteză roată ABS (față / spate)',
    appliesTo: 'Universal (Nissan, Renault, Dacia, VAG, BMW, Ford)',
    symptoms: 'Martor ABS + ESP + Frână de mână aprinse; pedala vibrează fals la viteză mică.',
    causes: [
      'Firul senzorului rupt din îndoirea cablajului la fuzetă/amortizor.',
      'Rulment roată cu inel magnetic montat INVERS la ultimul schimb, sau inel ruginit/fisurat.',
    ],
    fixes: [
      'Intră pe valori live ABS și învârte roata: dacă rămâne 0 km/h, verifică cu o folie tester magnetică dacă rulmentul are banda magnetică spre senzor!',
      'Măsoară alimentarea (~11–12V pe 1 fir la senzorii activi Hall) și continuitatea cablajului până în modulul ABS.',
    ],
  },
  {
    id: 'c0051',
    code: 'C0051 / G85',
    system: 'ABS / Cutie / Renault DF',
    title: 'Senzor unghi volan (SAS) necalibrat / defect',
    appliesTo: 'Universal după geometrie roți, schimb spiră volan sau baterie scoasă',
    symptoms: 'Martor ESP / Antiderapaj aprins permanent după înlocuire casetă direcție sau spiră volan.',
    causes: [
      'Senzorul nu a fost calibrat la 0° după reglarea geometriei sau schimbarea spirei.',
      'Volanul stă strâmb în linie dreaptă (> ±5° diferență față de senzorii de roată).',
    ],
    fixes: [
      'Verifică pe tester cu roțile perfect drepte: unghiul trebuie să arate 0.0°. Dacă arată ex. -18°, fă recalibrarea „Steering Angle Sensor Calibration” pe plan orizontal.',
    ],
  },
  {
    id: 'p0841',
    code: 'P0841 / P17F0',
    system: 'ABS / Cutie / Renault DF',
    title: 'Cutie automată CVT / EDC — Presiune ulei cutie / Judder',
    appliesTo: 'Nissan Xtronic CVT (Qashqai, X-Trail, Juke) · Renault EDC Getrag',
    symptoms: 'Smucituri la plecare, turație care patinează, limitare viteză în avarie.',
    causes: [
      'Ulei CVT / EDC degradat sau nivel greșit (verificarea NU s-a făcut la 35–45 °C pe tester!).',
      'Filtru exterior colmatat / electrovalvă blocată cu șpan.',
    ],
    fixes: [
      'Verifică temperatura și nivelul de ulei NS-2 / NS-3 (CVT) sau DW5/DCTF (EDC) cu testerul la 35–45 °C.',
      'P17F0 la Nissan CVT indică uzură mecanică a curelei/conurilor — verifică magnetul din baia cutiei înainte să schimbi doar uleiul!',
    ],
  },
  {
    id: 'p1814',
    code: 'P1814 / DF117',
    system: 'ABS / Cutie / Renault DF',
    title: 'Sistem 4x4 ALL-MODE / Electrocuplaj punte spate (Duster / Qashqai / X-Trail)',
    appliesTo: 'Dacia Duster 4x4 · Nissan Qashqai / X-Trail · Renault Koleos',
    symptoms: 'Martor 4WD Check / ESP aprins în bord, selectorul 4x4 trece forțat în 2WD, nu mai cuplează spatele.',
    causes: [
      'Cablajul cu 2 fire al cuplajului electromagnetic EMCD rupt sau oxidat sub puntea spate!',
      'Bobina cuplajului arsă/scurtcircuitată sau supraîncălzirea grupului după patinare prelungită.',
      'Diferență mare de uzură / presiune între anvelopele față și spate!',
    ],
    fixes: [
      'Măsoară rezistența mufei cu 2 pini de pe diferențialul spate: trebuie să aibă ~2 – 4 Ω și să nu dea la masă.',
      'Inspectează firul chiar lângă intrarea în corpul cuplajului spate — se rupe foarte des din vibrații/noroi.',
    ],
  },
  {
    id: 'renault_df',
    code: 'DF053 / DF004 / DF1012',
    system: 'ABS / Cutie / Renault DF',
    title: 'Coduri uzuale Renault / Dacia / Nissan (Presiune rampă · MAP · Cruise)',
    appliesTo: 'Renault Megane / Clio / Scenic · Dacia Logan / Sandero / Duster · Nissan dCi',
    symptoms: 'Mesaj „Verify Injection” / „Check Anti-Pollution” sau nu cuplează pilotul automat (DF1012).',
    causes: [
      'DF053: Presiune rampă în afara toleranței (filtru motorină, regulator IMV sau aer pe tur).',
      'DF004: Senzor presiune turbo MAP — murdar sau pierdere aer intercooler.',
      'DF1012: Incoerență viteză / întrerupător pedală frână sau eroare injecție care blochează automat Cruise Control-ul.',
    ],
    fixes: [
      'Pentru DF053 pe 1.5 dCi: verifică bulele de aer pe furtunul transparent spre pompă și fă testul de retur la injectoare.',
      'Pentru DF1012: remediază ÎNTÂI eroarea principală de motor/pedală; ECU dezactivează automat tempomatul ca protecție.',
    ],
  },
  {
    id: 'renault_df2',
    code: 'DF025 / DF056 / DF297',
    system: 'ABS / Cutie / Renault DF',
    title: 'Coduri Renault Clip: Preîncălzire (DF025) · Debitmetru (DF056) · DPF (DF297)',
    appliesTo: 'Renault Megane 2/3/4 · Scenic · Laguna · Trafic · Dacia dCi',
    symptoms: 'DF025 = pornire grea iarna; DF056 = fum/lipsă putere; DF297 = filtru particule saturat.',
    causes: [
      'DF025: Una sau mai multe bujii incandescente arse sau releu bujii ars.',
      'DF056: Debitmetru aer deconectat/ars sau furtun admisie spart.',
      'DF297: Regenerare DPF eșuată repetat sau senzor presiune diferențială blocat.',
    ],
    fixes: [
      'La DF025 măsoară toate 4 bujiile (~0.8 Ω) și alimentarea releului de sub aripa/baterie.',
      'La DF297 verifică furtunașele senzorului diferențial și termostatul înainte de a porni regenerarea din Clip.',
    ],
  },
  {
    id: 'vag_5digit',
    code: '17965 / 16485 / 17552',
    system: 'ABS / Cutie / Renault DF',
    title: 'Coduri VAG 5 cifre: Boost Overboost (17965) · MAF (16485 / 17552)',
    appliesTo: 'VW Golf 4/5/Passat · Audi A3/A4/A6 · Skoda Octavia · Seat TDI',
    symptoms: '17965 (= P1557) intră în limp mode la 120 km/h; 16485/17552 lipsă putere constantă.',
    causes: [
      '17965 (P1557): Geometrie variabilă blocată cu calamină sau N75 defect.',
      '16485 (P0101) / 17552 (P1144): Debitmetru MAF (Pierburg/Bosch) uzat sau siguranța #S234 arsă.',
    ],
    fixes: [
      'La 17965 verifică cursa actuatorului de vacuum și starea furtunurilor subtiri textile de sub capotă.',
      'La 17552 verifică mufa MAF (5V/12V) înainte de înlocuirea debitmetrului.',
    ],
  },
];
