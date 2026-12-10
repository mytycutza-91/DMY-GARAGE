import type {
  ConsumableItem,
  GarageSettings,
  PartLine,
  VehicleForm,
  WorkGroup,
  WorkItem,
} from '../types/garage';

export const BRANDS_MODELS: Record<string, string[]> = {
  'Alfa Romeo': ['147', '156', '159', 'Giulietta', 'MiTo', 'Giulia', 'Stelvio'],
  Audi: ['A1', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q2', 'Q3', 'Q5', 'Q7', 'Q8', 'TT', '80', '100'],
  BMW: ['Seria 1', 'Seria 2', 'Seria 3', 'Seria 4', 'Seria 5', 'Seria 6', 'Seria 7', 'X1', 'X3', 'X5', 'X6', 'Z4'],
  Chevrolet: ['Spark', 'Aveo', 'Cruze', 'Captiva', 'Lacetti'],
  Citroën: ['C1', 'C2', 'C3', 'C4', 'C4 Picasso', 'C5', 'Berlingo', 'Jumpy', 'Xsara', 'Saxo', 'Nemo', 'DS3'],
  Dacia: ['Logan', 'Sandero', 'Duster', 'Dokker', 'Lodgy', 'Jogger', 'Spring', '1310', 'Solenza', 'Nova'],
  Daewoo: ['Matiz', 'Nexia', 'Tico', 'Lanos'],
  Fiat: ['Panda', '500', 'Punto', 'Grande Punto', 'Bravo', 'Stilo', 'Tipo', 'Doblo', 'Ducato', 'Fiorino', 'Scudo', 'Qubo', 'Albea', 'Uno', 'Tempra'],
  Ford: ['Fiesta', 'Focus', 'Fusion', 'Mondeo', 'Ka', 'C-Max', 'S-Max', 'Galaxy', 'Kuga', 'EcoSport', 'Puma', 'Transit', 'Transit Connect', 'Escort'],
  Honda: ['Civic', 'Accord', 'Jazz', 'CR-V', 'HR-V'],
  Hyundai: ['i10', 'i20', 'i30', 'i40', 'ix35', 'Tucson', 'Santa Fe', 'Accent', 'Getz', 'Elantra', 'Kona', 'Matrix'],
  Jaguar: ['X-Type', 'XF', 'XE', 'F-Pace'],
  Jeep: ['Renegade', 'Compass', 'Cherokee', 'Grand Cherokee', 'Wrangler'],
  Kia: ['Picanto', 'Rio', 'Ceed', 'Sportage', 'Sorento', 'Stonic', 'Niro', 'Venga', 'Carens', 'Soul'],
  Lada: ['Niva', 'Samara', '1300'],
  'Land Rover': ['Freelander', 'Discovery', 'Defender', 'Range Rover', 'Evoque'],
  Lexus: ['IS', 'RX', 'NX'],
  Mazda: ['2', '3', '5', '6', 'CX-3', 'CX-5', 'MX-5'],
  'Mercedes-Benz': ['A-Class', 'B-Class', 'C-Class', 'E-Class', 'S-Class', 'CLA', 'GLA', 'GLC', 'GLE', 'ML', 'Vito', 'Viano', 'Sprinter'],
  Mini: ['Cooper', 'One', 'Countryman'],
  Mitsubishi: ['Colt', 'Lancer', 'Outlander', 'ASX', 'L200', 'Pajero'],
  Nissan: ['Micra', 'Note', 'Juke', 'Qashqai', 'X-Trail', 'Almera', 'Primera', 'Navara', 'Pathfinder'],
  Opel: ['Corsa', 'Astra', 'Vectra', 'Insignia', 'Zafira', 'Meriva', 'Mokka', 'Agila', 'Tigra', 'Combo', 'Vivaro', 'Omega', 'Adam'],
  Peugeot: ['106', '107', '206', '207', '208', '301', '306', '307', '308', '406', '407', '508', '2008', '3008', '5008', 'Partner', 'Expert', 'Boxer', 'Bipper'],
  Porsche: ['Cayenne', 'Macan', '911', 'Panamera'],
  Renault: ['Twingo', 'Clio', 'Megane', 'Scenic', 'Laguna', 'Fluence', 'Captur', 'Kadjar', 'Symbol', 'Thalia', 'Modus', 'Kangoo', 'Trafic', 'Master', 'Espace'],
  Seat: ['Ibiza', 'Leon', 'Toledo', 'Altea', 'Cordoba', 'Arona', 'Ateca', 'Alhambra'],
  Skoda: ['Fabia', 'Octavia', 'Superb', 'Rapid', 'Roomster', 'Yeti', 'Kodiaq', 'Karoq', 'Felicia', 'Citigo'],
  Smart: ['Fortwo', 'Forfour'],
  Subaru: ['Impreza', 'Forester', 'Outback'],
  Suzuki: ['Swift', 'Alto', 'Splash', 'Ignis', 'SX4', 'Vitara', 'Grand Vitara', 'Jimny'],
  Tesla: ['Model 3', 'Model S', 'Model X', 'Model Y'],
  Toyota: ['Aygo', 'Yaris', 'Auris', 'Corolla', 'Avensis', 'RAV4', 'C-HR', 'Prius', 'Land Cruiser', 'Hilux', 'Camry'],
  Volkswagen: ['Polo', 'Golf', 'Passat', 'Jetta', 'Bora', 'Lupo', 'Fox', 'Touran', 'Tiguan', 'Touareg', 'Caddy', 'T4', 'T5', 'Transporter', 'Sharan', 'Arteon', 'T-Roc'],
  Volvo: ['S40', 'S60', 'S80', 'V40', 'V50', 'V60', 'V70', 'XC60', 'XC70', 'XC90'],
};

export const BRAND_DIFFICULTY: Record<string, number> = {
  'Alfa Romeo': 1.2,
  Audi: 1.25,
  BMW: 1.3,
  Chevrolet: 0.95,
  Citroën: 1.05,
  Dacia: 0.9,
  Daewoo: 0.9,
  Fiat: 0.95,
  Honda: 1,
  Jaguar: 1.3,
  Jeep: 1.2,
  Lada: 0.9,
  'Land Rover': 1.35,
  Lexus: 1.2,
  'Mercedes-Benz': 1.25,
  Mini: 1.2,
  Mitsubishi: 1.05,
  Nissan: 1.05,
  Opel: 1,
  Peugeot: 1.05,
  Porsche: 1.4,
  Renault: 1,
  Seat: 1,
  Skoda: 1,
  Smart: 1.1,
  Subaru: 1.15,
  Suzuki: 0.95,
  Tesla: 1.3,
  Toyota: 1,
  Volkswagen: 1.05,
  Volvo: 1.2,
};

export const BIG_MODELS = new Set([
  'Sprinter', 'Transit', 'Ducato', 'Master', 'Trafic', 'Boxer', 'Vito', 'Viano',
  'Transporter', 'T4', 'T5', 'Jumpy', 'Expert', 'Land Cruiser', 'Touareg',
  'X5', 'X6', 'Q7', 'Q8', 'Cayenne', 'GLE', 'ML', 'XC90', 'Discovery',
  'Range Rover', 'Defender', 'Pajero', 'Navara', 'L200', 'Hilux', 'Santa Fe',
  'Sorento', 'S-Class', 'Seria 7', 'A8', 'Model S', 'Model X', 'Grand Cherokee',
  'Pathfinder',
]);

export const SMALL_MODELS = new Set([
  'Logan', 'Sandero', '1310', 'Nova', 'Solenza', 'Panda', 'Uno', 'Matiz',
  'Tico', 'Nexia', 'Lanos', 'Samara', '1300', '106', '107', '206', 'Saxo',
  'C1', 'Aygo', 'Picanto', 'Twingo', 'Lupo', 'Fox', 'Citigo', 'Alto',
  'i10', 'Agila', 'Ka',
]);

export type CatalogCategory =
  | 'Frâne'
  | 'Suspensie & Direcție'
  | 'Revizie & Filtre'
  | 'Motor & Distribuție'
  | 'Electrică & Altele';

export interface CatalogEntry {
  ci: number;
  name: string;
  hours: number;
  pos: 'c' | 'o';
  grp: WorkGroup;
  note: string;
  category: CatalogCategory;
  defaultAxle?: 'f' | 's';
  hasServiceReminder?: boolean;
}

export const LABOR_CATALOG: CatalogEntry[] = [
  { ci: 0, name: 'Plăcuțe frână', hours: 0.2, pos: 'c', grp: 'roata', note: '', category: 'Frâne' },
  { ci: 1, name: 'Discuri + plăcuțe frână', hours: 0.45, pos: 'c', grp: 'roata', note: '', category: 'Frâne' },
  { ci: 2, name: 'Etrier frână', hours: 0.5, pos: 'c', grp: 'roata', note: '', category: 'Frâne' },
  { ci: 3, name: 'Amortizor', hours: 0.7, pos: 'c', grp: 'roata', note: '', category: 'Suspensie & Direcție' },
  { ci: 4, name: 'Bieletă stabilizator', hours: 0.2, pos: 'c', grp: 'roata', note: '', category: 'Suspensie & Direcție' },
  { ci: 5, name: 'Cap bară direcție', hours: 0.4, pos: 'c', grp: 'roata', note: 'Necesită geometrie după', category: 'Suspensie & Direcție' },
  { ci: 6, name: 'Montat roți (sezon)', hours: 0.2, pos: 'c', grp: 'nimic', note: '', category: 'Suspensie & Direcție' },
  { ci: 7, name: 'Ulei + filtru ulei', hours: 0.3, pos: 'o', grp: 'sub', note: '', category: 'Revizie & Filtre', hasServiceReminder: true },
  { ci: 8, name: 'Lichid răcire', hours: 0.8, pos: 'o', grp: 'sub', note: '', category: 'Revizie & Filtre' },
  { ci: 9, name: 'Filtru aer', hours: 0.2, pos: 'o', grp: 'capota', note: '', category: 'Revizie & Filtre' },
  { ci: 10, name: 'Filtru combustibil', hours: 0.4, pos: 'o', grp: 'capota', note: '', category: 'Revizie & Filtre' },
  { ci: 11, name: 'Bujii', hours: 0.6, pos: 'o', grp: 'capota', note: '', category: 'Revizie & Filtre' },
  { ci: 12, name: 'Baterie', hours: 0.2, pos: 'o', grp: 'capota', note: '', category: 'Electrică & Altele' },
  { ci: 13, name: 'Curea accesorii', hours: 0.9, pos: 'o', grp: 'capota', note: '', category: 'Motor & Distribuție' },
  { ci: 14, name: 'Lichid frână (purjare)', hours: 0.8, pos: 'o', grp: 'capota', note: '', category: 'Frâne' },
  { ci: 15, name: 'Filtru habitaclu', hours: 0.3, pos: 'o', grp: 'nimic', note: '', category: 'Revizie & Filtre' },
  { ci: 16, name: 'Becuri / siguranțe', hours: 0.3, pos: 'o', grp: 'nimic', note: '', category: 'Electrică & Altele' },
  { ci: 17, name: 'Diagnoză tester', hours: 0.5, pos: 'o', grp: 'nimic', note: '', category: 'Electrică & Altele' },
  { ci: 18, name: 'Articulație axială', hours: 0.4, pos: 'c', grp: 'roata', note: 'Necesită geometrie după', category: 'Suspensie & Direcție' },
  { ci: 19, name: 'Bucșe bară stabilizatoare', hours: 0.3, pos: 'c', grp: 'roata', note: '', category: 'Suspensie & Direcție' },
  { ci: 20, name: 'Pivot (articulație sferică)', hours: 0.6, pos: 'c', grp: 'roata', note: 'Necesită geometrie după', category: 'Suspensie & Direcție' },
  { ci: 21, name: 'Braț oscilant superior', hours: 0.7, pos: 'c', grp: 'roata', note: 'Necesită geometrie după', category: 'Suspensie & Direcție' },
  { ci: 22, name: 'Braț oscilant inferior', hours: 0.8, pos: 'c', grp: 'roata', note: 'Necesită geometrie după', category: 'Suspensie & Direcție' },
  { ci: 23, name: 'Arc suspensie', hours: 0.9, pos: 'c', grp: 'roata', note: 'Necesită compresor de arcuri', category: 'Suspensie & Direcție' },
  { ci: 24, name: 'Cablu frână de mână', hours: 0.5, pos: 'c', grp: 'roata', note: '', category: 'Frâne', defaultAxle: 's' },
  { ci: 25, name: 'Bucșe braț oscilant', hours: 0.8, pos: 'c', grp: 'roata', note: 'Se presează, poate cere sculă', category: 'Suspensie & Direcție' },
  { ci: 26, name: 'Burduf articulație axială', hours: 0.3, pos: 'c', grp: 'roata', note: '', category: 'Suspensie & Direcție' },
  { ci: 27, name: 'Kit distribuție + pompă apă', hours: 3.5, pos: 'o', grp: 'capota', note: 'Necesită calare distribuție', category: 'Motor & Distribuție', hasServiceReminder: true },
  { ci: 28, name: 'Pompă apă', hours: 1.5, pos: 'o', grp: 'capota', note: '', category: 'Motor & Distribuție' },
  { ci: 29, name: 'Termostat', hours: 0.8, pos: 'o', grp: 'capota', note: '', category: 'Motor & Distribuție' },
  { ci: 30, name: 'Ambreiaj (kit)', hours: 4.5, pos: 'o', grp: 'sub', note: 'Se coboară cutia de viteze', category: 'Motor & Distribuție' },
  { ci: 31, name: 'Rolă alternator', hours: 0.5, pos: 'o', grp: 'capota', note: '', category: 'Motor & Distribuție' },
  { ci: 32, name: 'Fulie vibrochen', hours: 1.2, pos: 'o', grp: 'capota', note: 'Necesită extractor', category: 'Motor & Distribuție' },
  { ci: 33, name: 'Întinzător curea accesorii', hours: 0.4, pos: 'o', grp: 'capota', note: '', category: 'Motor & Distribuție' },
  { ci: 34, name: 'Rolă compresor clima', hours: 0.5, pos: 'o', grp: 'capota', note: '', category: 'Motor & Distribuție' },
  { ci: 35, name: 'Fulie pompă servo', hours: 0.6, pos: 'o', grp: 'capota', note: '', category: 'Motor & Distribuție' },
  { ci: 36, name: 'Alternator', hours: 1.0, pos: 'o', grp: 'capota', note: '', category: 'Electrică & Altele' },
  { ci: 37, name: 'Electromotor', hours: 1.2, pos: 'o', grp: 'sub', note: '', category: 'Electrică & Altele' },
  { ci: 38, name: 'Rulment roată', hours: 0.8, pos: 'c', grp: 'roata', note: 'Se presează, poate cere sculă', category: 'Suspensie & Direcție' },
  { ci: 39, name: 'Suport motor', hours: 1.2, pos: 'o', grp: 'sub', note: '', category: 'Motor & Distribuție' },
  { ci: 40, name: 'Toba / sistem evacuare', hours: 0.8, pos: 'o', grp: 'sub', note: '', category: 'Motor & Distribuție' },
  { ci: 41, name: 'Ulei cutie viteze', hours: 0.5, pos: 'o', grp: 'sub', note: '', category: 'Revizie & Filtre', hasServiceReminder: true },
  { ci: 42, name: 'Turbină (demontat/montat + amorsare)', hours: 3.0, pos: 'o', grp: 'capota', note: 'Include verificare conductă tur + schimb ulei recomandat', category: 'Motor & Distribuție' },
  { ci: 43, name: 'Supapă EGR / răcitor gaze', hours: 1.8, pos: 'o', grp: 'capota', note: 'Include curățare cot admisie + adaptare tester', category: 'Motor & Distribuție' },
  { ci: 44, name: 'Filtru particule DPF (demontat/montat)', hours: 2.2, pos: 'o', grp: 'sub', note: 'Include resetare valori cenușă din tester', category: 'Motor & Distribuție' },
  { ci: 45, name: 'Injectoare Common Rail (demontat/frezare)', hours: 2.0, pos: 'o', grp: 'capota', note: 'Șaibe cupru noi + codare IMA', category: 'Motor & Distribuție' },
  { ci: 46, name: 'Volantă masă dublă + kit ambreiaj + CSC', hours: 5.5, pos: 'o', grp: 'sub', note: 'Include aerisire rulment hidraulic', category: 'Motor & Distribuție' },
  { ci: 47, name: 'Garnitură chiulasă (plan + distribuție)', hours: 8.5, pos: 'o', grp: 'capota', note: 'Șuruburi noi + verificare planitate', category: 'Motor & Distribuție' },
  { ci: 48, name: 'Kit distribuție pe lanț', hours: 5.5, pos: 'o', grp: 'capota', note: 'Include patine, întinzător și etanșare capac', category: 'Motor & Distribuție', hasServiceReminder: true },
  { ci: 49, name: 'Planetară / cap planetară / burduf', hours: 0.9, pos: 'c', grp: 'roata', note: '', category: 'Suspensie & Direcție' },
  { ci: 50, name: 'Casetă direcție (demontat/montat)', hours: 3.5, pos: 'o', grp: 'sub', note: 'Necesită geometrie + calibrare unghi volan', category: 'Suspensie & Direcție' },
  { ci: 51, name: 'Bujii incandescente (set diesel)', hours: 1.0, pos: 'o', grp: 'capota', note: 'Demontare cu limitare cuplu pe motor cald', category: 'Revizie & Filtre' },
  { ci: 52, name: 'Ulei cutie automată (DSG / ZF / CVT)', hours: 1.5, pos: 'o', grp: 'sub', note: 'Schimb + filtru + nivel la 35–45 °C', category: 'Revizie & Filtre', hasServiceReminder: true },
  { ci: 53, name: 'Încărcare freon A/C + verificare vacuum', hours: 0.6, pos: 'o', grp: 'capota', note: 'Include ulei compresor + contrast UV', category: 'Electrică & Altele' },
  { ci: 54, name: 'Senzor ABS / senzor parcare / sondă lambda', hours: 0.6, pos: 'o', grp: 'sub', note: 'Include diagnoză și ștergere erori', category: 'Electrică & Altele' },
  { ci: 55, name: 'Revizie completă (ulei + 4 filtre)', hours: 1.1, pos: 'o', grp: 'sub', note: 'Include resetare interval service', category: 'Revizie & Filtre', hasServiceReminder: true },
];

export const WHEEL_LABELS = ['Față st.', 'Față dr.', 'Spate st.', 'Spate dr.'] as const;

export const CONSUMABLES_CATALOG = [
  { ci: 0, name: 'Spray frâne', price: 25, unit: 'buc' },
  { ci: 1, name: 'Vaselină', price: 15, unit: 'buc' },
  { ci: 2, name: 'Ulei', price: 40, unit: 'l' },
  { ci: 3, name: 'Spray cupru', price: 30, unit: 'buc' },
];

export const INSPECTION_CHECKS = [
  'Diagnoză tester',
  'Verificare roți',
  'Verificare frâne',
  'Verificare suspensie și direcție',
  'Verificare lichide',
  'Verificare electrică',
];

export const PARTS_SUGGESTIONS = [
  'Plăcuțe frână față',
  'Plăcuțe frână spate',
  'Discuri frână față',
  'Discuri frână spate',
  'Filtru ulei',
  'Filtru aer',
  'Filtru habitaclu',
  'Filtru motorină',
  'Ulei motor 5W30',
  'Kit distribuție',
  'Pompă apă',
  'Curea accesorii',
  'Bujii',
  'Amortizor față',
  'Amortizor spate',
  'Arc suspensie',
  'Bieletă',
  'Bucșe',
  'Rulment roată',
  'Kit ambreiaj',
  'Baterie',
  'Lichid frână',
  'Antigel',
  'Becuri',
];

export const MANUFACTURERS_DEFAULT = [
  'Bosch', 'TRW', 'ATE', 'Brembo', 'Textar', 'Sachs', 'Bilstein',
  'Lemförder', 'Febi Bilstein', 'Meyle', 'SKF', 'FAG', 'INA',
  'ContiTech', 'Gates', 'Valeo', 'LuK', 'Mann-Filter', 'Mahle',
  'Castrol', 'Motul', 'Liqui Moly', 'NGK', 'Denso',
];

export const BODY_TYPES = [
  'Hatchback',
  'Berlină',
  'Break (combi)',
  'SUV',
  'Pickup',
  'Monovolum',
  'Coupe',
  'Cabrio',
  'Utilitară',
];

export const BODY_TYPE_PATHS: Record<string, string> = {
  Hatchback: 'M6 30V22L10 20L18 11H50L64 17L90 21Q96 22 96 26V30Z',
  Berlină: 'M4 30V22L8 20L24 18L36 9H58L70 18L90 21Q96 22 96 26V30Z',
  'Break (combi)': 'M4 30V14Q4 10 8 10H56L70 17L90 21Q96 22 96 26V30Z',
  SUV: 'M4 30V10Q4 6 8 6H60L74 15L92 20Q96 21 96 26V30Z',
  Pickup: 'M4 30V16H34V12L42 6H62L72 14L88 18Q96 19 96 26V30Z',
  Monovolum: 'M4 30V14Q4 8 12 8H56Q70 10 80 20L92 22Q96 23 96 27V30Z',
  Coupe: 'M4 30V23L16 19L34 10H54L72 19L92 22Q96 23 96 27V30Z',
  Cabrio: 'M4 30V22L30 19L40 12H44L46 19L90 21Q96 22 96 26V30Z',
  Utilitară: 'M4 30V6H62L76 16L92 20Q96 21 96 27V30Z',
};

export const TRUCK_BRANDS_MODELS: Record<string, string[]> = {
  'Mercedes-Benz Trucks': ['Actros', 'Atego', 'Arocs', 'Axor', 'Antos', 'Econic'],
  'Volvo Trucks': ['FH', 'FH16', 'FM', 'FMX', 'FL', 'FE'],
  Scania: ['R-series', 'S-series', 'G-series', 'P-series', 'L-series'],
  MAN: ['TGX', 'TGS', 'TGM', 'TGL', 'TGE'],
  DAF: ['XF', 'XG', 'XD', 'CF', 'LF'],
  Iveco: ['S-Way', 'Stralis', 'Trakker', 'Eurocargo', 'Daily'],
  'Renault Trucks': ['T', 'T High', 'C', 'K', 'D', 'Master'],
  'Ford Trucks': ['F-MAX', 'Cargo', 'F-LINE'],
};

export const MACHINERY_BRANDS_MODELS: Record<string, string[]> = {
  CAT: ['Excavator', 'Miniexcavator', 'Încărcător frontal', 'Buldoexcavator', 'Buldozer', 'Autogreder', 'Compactor', 'Stivuitor'],
  Komatsu: ['Excavator', 'Miniexcavator', 'Încărcător frontal', 'Buldoexcavator', 'Buldozer', 'Autogreder', 'Compactor', 'Stivuitor'],
  Liebherr: ['Excavator', 'Miniexcavator', 'Încărcător frontal', 'Buldoexcavator', 'Buldozer', 'Autogreder', 'Compactor', 'Stivuitor'],
  JCB: ['Excavator', 'Miniexcavator', 'Încărcător frontal', 'Buldoexcavator', 'Buldozer', 'Autogreder', 'Compactor', 'Stivuitor', 'Încărcător telescopic', 'Tractor'],
  'Volvo CE': ['Excavator', 'Miniexcavator', 'Încărcător frontal', 'Buldoexcavator', 'Buldozer', 'Autogreder', 'Compactor', 'Stivuitor'],
  Hitachi: ['Excavator', 'Miniexcavator', 'Încărcător frontal', 'Buldoexcavator', 'Buldozer', 'Autogreder', 'Compactor', 'Stivuitor'],
  Bobcat: ['Excavator', 'Miniexcavator', 'Încărcător frontal', 'Buldoexcavator', 'Buldozer', 'Autogreder', 'Compactor', 'Stivuitor'],
  Case: ['Excavator', 'Miniexcavator', 'Încărcător frontal', 'Buldoexcavator', 'Buldozer', 'Autogreder', 'Compactor', 'Stivuitor', 'Tractor', 'Combină'],
  'John Deere': ['Tractor', 'Combină', 'Presă', 'Încărcător telescopic', 'Pulverizator'],
  'New Holland': ['Tractor', 'Combină', 'Presă', 'Încărcător telescopic', 'Pulverizator'],
  Fendt: ['Tractor', 'Combină', 'Presă', 'Încărcător telescopic', 'Pulverizator'],
  Claas: ['Tractor', 'Combină', 'Presă', 'Încărcător telescopic', 'Pulverizator'],
  'Massey Ferguson': ['Tractor', 'Combină', 'Presă', 'Încărcător telescopic', 'Pulverizator'],
  'Deutz-Fahr': ['Tractor', 'Combină', 'Presă', 'Încărcător telescopic', 'Pulverizator'],
  Kubota: ['Tractor', 'Combină', 'Presă', 'Încărcător telescopic', 'Pulverizator'],
  Valtra: ['Tractor', 'Combină', 'Presă', 'Încărcător telescopic', 'Pulverizator'],
};

export function getBrandsCatalogByKind(vk: 'auto' | 'camion' | 'utilaj'): Record<string, string[]> {
  if (vk === 'camion') return TRUCK_BRANDS_MODELS;
  if (vk === 'utilaj') return MACHINERY_BRANDS_MODELS;
  return BRANDS_MODELS;
}

export const WMI_PREFIXES: Record<string, string> = {
  VF1: 'Renault', VF2: 'Renault', VF6: 'Renault',
  VF3: 'Peugeot', VF4: 'Peugeot', VF5: 'Peugeot', VR2: 'Peugeot', VR3: 'Peugeot',
  VF7: 'Citroën', VR7: 'Citroën',
  UU1: 'Dacia', UU6: 'Dacia',
  WVW: 'Volkswagen', WV1: 'Volkswagen', WV2: 'Volkswagen', WV3: 'Volkswagen', WVG: 'Volkswagen', '3VW': 'Volkswagen', AAV: 'Volkswagen', VWV: 'Volkswagen',
  WAU: 'Audi', WUA: 'Audi', TRU: 'Audi', WA1: 'Audi',
  WBA: 'BMW', WBS: 'BMW', WBY: 'BMW', WBX: 'BMW', WB1: 'BMW',
  WDB: 'Mercedes-Benz', WDD: 'Mercedes-Benz', WDC: 'Mercedes-Benz', WDF: 'Mercedes-Benz', WDA: 'Mercedes-Benz', W1K: 'Mercedes-Benz', W1N: 'Mercedes-Benz', W1V: 'Mercedes-Benz',
  ZFA: 'Fiat', ZAR: 'Alfa Romeo', VSS: 'Seat', TMB: 'Skoda',
  W0L: 'Opel', W0V: 'Opel', VXK: 'Opel',
  SJN: 'Nissan', JN1: 'Nissan', VSK: 'Nissan', VNV: 'Nissan', SJK: 'Nissan',
  SAL: 'Land Rover', SAJ: 'Jaguar',
  KMH: 'Hyundai', TMA: 'Hyundai', NLH: 'Hyundai',
  KNA: 'Kia', KND: 'Kia', KNE: 'Kia', KNM: 'Kia', U5Y: 'Kia',
  JTD: 'Toyota', SB1: 'Toyota', VNK: 'Toyota', NMT: 'Toyota', JTM: 'Toyota',
  JTH: 'Lexus', JTJ: 'Lexus',
  JMZ: 'Mazda', JHM: 'Honda', SHH: 'Honda', SHS: 'Honda',
  YV1: 'Volvo', YV4: 'Volvo',
  WP0: 'Porsche', WMW: 'Mini',
  TSM: 'Suzuki', JS3: 'Suzuki', VTT: 'Suzuki',
  JF1: 'Subaru', JF2: 'Subaru',
  JMB: 'Mitsubishi', JA3: 'Mitsubishi',
  WME: 'Smart',
  WF0: 'Ford', NM0: 'Ford', WF1: 'Ford',
  ZAC: 'Jeep', KL1: 'Chevrolet', KLA: 'Daewoo', XTA: 'Lada',
  LRW: 'Tesla', XP7: 'Tesla', '5YJ': 'Tesla',
  YS2: 'Scania', XLE: 'Scania',
  XLR: 'DAF',
  WMA: 'MAN',
  ZCF: 'Iveco',
  YV2: 'Volvo Trucks', YV3: 'Volvo Trucks',
};

export const TRUCK_WMI_MAKES = new Set(['Scania', 'DAF', 'MAN', 'Iveco', 'Volvo Trucks']);

export function decodeVinYear(char10: string): string {
  const table = 'ABCDEFGHJKLMNPRSTVWXY123456789';
  const idx = table.indexOf(String(char10 || '').toUpperCase());
  if (idx < 0) return '';
  let y = 2010 + idx;
  if (y > new Date().getFullYear() + 1) y -= 30;
  return String(y);
}

export const MOUNT_ZONES_AUTO = [
  'Față', 'Spate', 'Axa față', 'Axa spate', 'Stânga', 'Dreapta',
  'Sus', 'Jos', 'Interior', 'Exterior', 'Cutie', 'Motor', 'Caroserie', 'Electric',
];

export const AUTO_ZONE_RECTS: Record<string, [number, number, number, number]> = {
  Față: [50, 0, 50, 40],
  Spate: [0, 0, 50, 40],
  Interior: [16, 6, 52, 18],
  'Axa față': [62, 0, 38, 40],
  'Axa spate': [0, 0, 38, 40],
  Sus: [0, 0, 100, 17],
  Jos: [0, 26, 100, 14],
  Motor: [62, 6, 38, 26],
  Cutie: [36, 16, 30, 18],
  Caroserie: [0, 0, 100, 40],
};

export const TRUCK_AXLE_X: Record<string, number> = {
  'Axa față': 88,
  'Axa motrică': 66,
  'Remorcă axa 1': 34,
  'Remorcă axa 2': 22,
  'Remorcă axa 3': 10,
};

export const TRUCK_ZONE_RECTS: Record<string, [number, number, number, number]> = {
  Față: [76, 0, 24, 40],
  Spate: [0, 0, 22, 40],
  Cabină: [68, 0, 32, 40],
  Interior: [72, 10, 18, 14],
  Sus: [0, 0, 100, 14],
  Jos: [0, 26, 100, 14],
  Motor: [78, 8, 22, 24],
  Cutie: [62, 12, 16, 16],
  Caroserie: [0, 0, 100, 40],
};

export const DEFAULT_SETTINGS: GarageSettings = {
  rate: 80,
  minLabor: 50,
  pkm: 2,
  sR: 20,
  sC: 0,
  sS: 0,
  rE: 100,
  cpr: 100,
  vat: 21,
  cp: {},
};

export const DEFAULT_VEHICLE: VehicleForm = {
  vk: 'auto',
  brand: 'Volkswagen',
  model: 'Golf',
  ownBrand: '',
  ownModel: '',
  variant: '',
  engine: '',
  year: '',
  drivetrain: '4x2',
  plate: '',
  vin: '',
  gearbox: '',
  doors: '',
  fuel: '',
  bodyType: '',
  clientName: '',
  mileage: '',
  validUntil: '',
  difficulty: 'auto',
};

export function normalizeText(text: string): string {
  return ' ' + String(text || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '') + ' ';
}

export function normalizePlateOrVin(text: string): string {
  return String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

const KEYWORDS: [RegExp, number][] = [
  [/ulei.*cutie.*automata|dsg|cvt|zf/, 52],
  [/revizie.*completa|4 filtre|toate filtrele/, 55],
  [/freon|clima|aer.*conditionat|\bac\b/, 53],
  [/turbin|turbo/, 42],
  [/\begr\b|racitor.*gaze/, 43],
  [/\bdpf\b|filtru.*particule/, 44],
  [/injector|injectoare/, 45],
  [/volanta/, 46],
  [/chiulasa|garnitura.*chiulasa/, 47],
  [/lant.*distribut|distribut.*lant/, 48],
  [/planetar|tripoda/, 49],
  [/caseta.*direc/, 50],
  [/bujii.*incand|incandescent/, 51],
  [/senzor.*abs|lambda|sonda/, 54],
  [/distribut/, 27],
  [/pompa.*apa/, 28],
  [/termostat/, 29],
  [/ambreiaj/, 30],
  [/rola.*alternator|alternator.*rola/, 31],
  [/vibrochen|fulie.*(vibro|arbore)/, 32],
  [/intinzator/, 33],
  [/rola.*(compresor|clima)/, 34],
  [/fulie.*(servo|directie)/, 35],
  [/ulei.*cutie|cutie.*ulei/, 41],
  [/alternator/, 36],
  [/electromotor|starter|demaror/, 37],
  [/rulment/, 38],
  [/suport.*motor/, 39],
  [/toba|evacuare|esapament/, 40],
  [/burduf.*(axial|articula|direc|cap.*bara)/, 26],
  [/bucs.*brat|brat.*bucs/, 25],
  [/cablu.*(frana|mana)|frana.*mana/, 24],
  [/bucs.*stab|stab.*bucs/, 19],
  [/bucs/, 19],
  [/articula.*axial|axial/, 18],
  [/cap.*bara|capat.*bara|cap.*direc/, 5],
  [/pivot|articula.*sferic|sferic/, 20],
  [/brat.*(sup|sus)/, 21],
  [/brat.*(inf|jos)|brat|trapez/, 22],
  [/amortizo/, 3],
  [/ arc | arcuri|arcul/, 23],
  [/bieleta|biela stab/, 4],
  [/disc/, 1],
  [/placut/, 0],
  [/etrier/, 2],
  [/filtru.*aer/, 9],
  [/habitaclu|polen/, 15],
  [/combustibil|filtru.*(motorina|benzina)/, 10],
  [/ulei/, 7],
  [/bujii|bujie/, 11],
  [/baterie|acumulator/, 12],
  [/curea/, 13],
  [/lichid.*frana/, 14],
  [/lichid.*racire|antigel/, 8],
  [/ bec | becuri|siguranta/, 16],
  [/diagnoz|tester/, 17],
];

export function guessCatalogIndex(query: string): number {
  const n = normalizeText(query);
  for (const [regex, idx] of KEYWORDS) {
    if (regex.test(n)) return idx;
  }
  return -1;
}

export function getAllCatalogMatches(query: string): CatalogEntry[] {
  const tokens = normalizeText(query).trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const scored: { entry: CatalogEntry; score: number }[] = [];
  const guessed = guessCatalogIndex(query);

  for (const entry of LABOR_CATALOG) {
    const hay = normalizeText(`${entry.name} ${entry.category} ${entry.note}`);
    let score = 0;
    if (entry.ci === guessed) score += 8;
    const matchedAll = tokens.every((tk) => hay.includes(tk));
    if (matchedAll) score += 10;
    else {
      for (const tk of tokens) {
        if (tk.length >= 2 && hay.includes(tk)) score += 3;
      }
    }
    if (score > 0) scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score || a.entry.ci - b.entry.ci);
  return scored.slice(0, 8).map((s) => s.entry);
}

export function detectWheelPositions(
  text: string,
  fallback: [number, number, number, number] = [1, 1, 0, 0]
): [number, number, number, number] {
  const t = normalizeText(text);
  const f = /fata| fat /.test(t);
  const s = /spate/.test(t);
  const l = /stang| st /.test(t);
  const r = /drept|dreapt| dr /.test(t);
  if (!(f || s || l || r)) return fallback;

  const ax =
    f && !s
      ? [0, 1]
      : s && !f
        ? [2, 3]
        : f && s
          ? [0, 1, 2, 3]
          : (fallback[2] || fallback[3]) && !(fallback[0] || fallback[1])
            ? [2, 3]
            : [0, 1];

  const result: [number, number, number, number] = [0, 0, 0, 0];
  ax.forEach((k) => {
    const side = k % 2;
    if (l && !r && side !== 0) return;
    if (r && !l && side !== 1) return;
    result[k] = 1;
  });
  return result;
}

export function round5Min(hours: number): number {
  return Math.round(hours * 12) / 12;
}

export function formatHoursMinutes(hours: number): string {
  const m = Math.round((hours || 0) * 60);
  if (m <= 0) return '0 min';
  const h = Math.floor(m / 60);
  const r = m % 60;
  return (h ? `${h} h` : '') + (h && r ? ' ' : '') + (r ? `${r} min` : '');
}

export function formatMoney(amount: number): string {
  return (Math.round((amount || 0) * 100) / 100).toFixed(2).replace('.', ',');
}

export function formatDateRo(isoDate: string): string {
  const q = String(isoDate || '').split('-');
  return q.length === 3 ? `${q[2]}.${q[1]}.${q[0]}` : isoDate || '';
}

export function calcAutoDifficulty(v: VehicleForm): number {
  let f = BRAND_DIFFICULTY[v.brand] || 1;
  if (BIG_MODELS.has(v.model)) f *= 1.15;
  else if (SMALL_MODELS.has(v.model)) f *= 0.95;
  if (v.drivetrain === '4x4') f *= 1.1;
  return Math.min(1.7, Math.max(0.8, Math.round(f * 20) / 20));
}

export function getDifficultyMultiplier(v: VehicleForm): number {
  if (v.difficulty === 'auto') return calcAutoDifficulty(v);
  return parseFloat(v.difficulty) || 1;
}

export function getVehicleShortName(v: VehicleForm): string {
  if (v.brand === '__custom__') {
    return `${v.ownBrand} ${v.ownModel}`.trim();
  }
  return `${v.brand} ${v.model}`.trim();
}

export function getVehicleFullName(v: VehicleForm): string {
  return [getVehicleShortName(v), v.variant, v.engine, v.year, v.drivetrain]
    .filter(Boolean)
    .join(' ')
    .trim();
}

export function itemUnits(it: WorkItem): number {
  if (it.pos !== 'c') return 1;
  return it.c.reduce((a, b) => a + (b ? 1 : 0), 0);
}

export function nextServiceText(it: WorkItem): string {
  const parts: string[] = [];
  if (it.nk && +it.nk > 0) parts.push(`la ${Number(it.nk).toLocaleString('ro-RO')} km`);
  if (it.nd) parts.push(`până la ${formatDateRo(it.nd)}`);
  return parts.length ? `Următoarea revizie: ${parts.join(' / ')}` : '';
}

export interface LaborCalculation {
  factor: number;
  workHours: number;
  sharedHours: number;
  extraHours: number;
  totalHours: number;
  laborPrice: number;
  electricPrice: number;
  travelPrice: number;
  consumablesPrice: number;
  deductionPrice: number;
  discountPrice: number;
  savedPrice: number;
  totalPrice: number;
  wheelsCount: number;
  wheelsText: string;
}

export function calcLaborQuote(params: {
  vehicle: VehicleForm;
  items: WorkItem[];
  consumables: ConsumableItem[];
  settings: GarageSettings;
  extraMinutes: number;
  electricMinutes: number;
  travelEnabled: boolean;
  travelKm: number;
  discountEnabled: boolean;
  discountPercent: number;
  deductionAmount: number;
}): LaborCalculation {
  const {
    vehicle,
    items,
    consumables,
    settings,
    extraMinutes,
    electricMinutes,
    travelEnabled,
    travelKm,
    discountEnabled,
    discountPercent,
    deductionAmount,
  } = params;

  const f = getDifficultyMultiplier(vehicle);
  const rate = settings.rate || 0;
  const sR = round5Min((settings.sR || 0) / 60 * f);
  const sC = round5Min((settings.sC || 0) / 60 * f);
  const sS = round5Min((settings.sS || 0) / 60 * f);

  let work = 0;
  let sep = 0;
  const wheels = [0, 0, 0, 0];
  let cap = 0;
  let sub = 0;

  items.forEach((it) => {
    const u = itemUnits(it);
    const wh = round5Min(it.h * u * (it.ai ? 1 : f));
    work += wh;
    if (it.grp === 'roata') {
      sep += sR * u;
      it.c.forEach((v, k) => {
        if (v) wheels[k] = 1;
      });
    } else if (it.grp === 'capota') {
      sep += sC;
      cap = 1;
    } else if (it.grp === 'sub') {
      sep += sS;
      sub = 1;
    }
  });

  const nw = wheels.reduce((a, b) => a + b, 0);
  const comb = nw * sR + cap * sC + sub * sS;
  const xh = (extraMinutes || 0) / 60;
  const el = ((electricMinutes || 0) / 60) * (settings.rE || 0);
  const hc = work + comb + xh;
  const hs = work + sep + xh;
  let lab = hc * rate;
  if (hc > 0 && lab < (settings.minLabor || 0)) lab = settings.minLabor;
  const tv = travelEnabled ? (travelKm || 0) * (settings.pkm || 0) : 0;
  const cs = consumables.reduce((a, c) => a + (c.qty || 0) * (c.price || 0), 0);
  const dp = Math.min(100, Math.max(0, discountPercent || 0));
  const dsc = discountEnabled ? Math.round(((lab + el) * dp) / 100) : 0;

  const raw = lab + tv + cs + el - deductionAmount - dsc;
  const tot = Math.max(0, Math.ceil(raw / 10) * 10);
  const saved = Math.max(0, Math.round((hs - hc) * rate));

  const wheelsText = nw ? `${nw} ${nw === 1 ? 'roată demontată' : 'roți demontate'}` : '';

  return {
    factor: f,
    workHours: work,
    sharedHours: comb,
    extraHours: xh,
    totalHours: hc,
    laborPrice: lab,
    electricPrice: el,
    travelPrice: tv,
    consumablesPrice: cs,
    deductionPrice: deductionAmount,
    discountPrice: dsc,
    savedPrice: saved,
    totalPrice: tot,
    wheelsCount: nw,
    wheelsText,
  };
}

export function calcPartsQuote(parts: PartLine[], markupPct: number, vatPct: number) {
  const k = 1 + Math.max(0, markupPct || 0) / 100;
  const r = Math.max(0, vatPct || 0);
  const cost = parts.reduce((s, l) => s + (l.qty || 0) * (l.unitNet || 0), 0);
  const net = cost * k;
  const vat = (net * r) / 100;
  const gross = net + vat;
  return {
    k,
    r,
    cost: Math.round(cost * 100) / 100,
    net: Math.round(net * 100) / 100,
    vat: Math.round(vat * 100) / 100,
    gross: Math.round(gross * 100) / 100,
    profit: Math.round((net - cost) * 100) / 100,
  };
}
