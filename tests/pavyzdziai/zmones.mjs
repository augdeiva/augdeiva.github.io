/* Išgalvoti žmonės skyriui „Mūsų komanda“. Vietoj nuotraukų – piešiniai: tikrų žmonių testuose nėra. */
const FONAI = ['#cfdccb', '#dde3d7', '#c9d5c5', '#e2e7dc', '#d4dacf'];
const DRABUZIAI = ['#1c6434', '#4a5950', '#0f2318', '#27963c', '#2f4a3c'];

/** Žmogus su šalmu. Galva – kadro viduryje, truputį aukščiau centro: taip prašo /admin užuomina. Kadras bet kokių
    proporcijų: fonas išeina už piešinio kraštų, o pats žmogus matomas visas. */
export const portretas = ({ nr = 0, plotis = 1200, aukstis = 1600 } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${plotis}" height="${aukstis}" viewBox="0 0 400 500">
<rect x="-2000" y="-2000" width="4400" height="4500" fill="${FONAI[nr % 5]}"/><path d="M40 2500V460C40 360 130 340 200 340s160 20 160 120v2040z" fill="${DRABUZIAI[nr % 5]}"/>
<circle cx="200" cy="220" r="85" fill="#d9b89c"/><path d="M106 200a94 94 0 0 1 188 0z" fill="#38c755"/><rect x="90" y="193" width="220" height="16" rx="8" fill="#1c6434"/></svg>`;

/** `foto` – piešinio matmenys; be jų – žmogus be nuotraukos. */
const STACIA = { plotis: 1200, aukstis: 1600 };
export const ZMONES = [
  { vardas: 'Vardenis Pavardenis', pareigos: 'vadovas', foto: STACIA },
  { vardas: 'Vardė Pavardenė', pareigos: 'projektų vadovė', foto: STACIA },
  { vardas: 'Jonas Pavyzdys', pareigos: 'darbų vadovas', foto: STACIA },
  { vardas: 'Petras Pavyzdinis', pareigos: 'betonuotojų brigadininkas', foto: STACIA },
  { vardas: 'Ona Pavyzdienė', pareigos: 'finansininkė', foto: STACIA },
  { vardas: 'Šarūnas Žymantas Bandomasis', pareigos: 'mūrininkas', foto: STACIA },
  { vardas: 'Rasa Bandomoji', foto: STACIA },
];
/** Ilgiausia, ko galima tikėtis: septyniolikos raidžių pavardė, dviguba pavardė, ilgos pareigos; viena – be pareigų. */
export const ILGI_ZMONES = [
  { vardas: 'Konstantinas Aleksandras Konstantinavardys', pareigos: 'vadovas ir gyvenamųjų bei komercinių pastatų statybos projektų koordinatorius', foto: STACIA },
  { vardas: 'Vilhelmina Pavardenavičiūtė-Bandomavičienė', pareigos: 'darbuotojų saugos ir priešgaisrinės saugos specialistė', foto: STACIA },
  { vardas: 'Aleksandra Bandomavičiūtė', pareigos: 'elektrotechnikos darbų vadovė' },
  { vardas: 'Ona', foto: STACIA },
  { vardas: 'Jonas Pavyzdys' },
];
export const beFoto = ({ foto, ...z }) => z;
