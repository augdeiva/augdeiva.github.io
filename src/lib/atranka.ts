/* Kurie darbai kur rodomi. Čia – tik taisyklės, be failų: jas tikrina tests/atranka.test.ts. */

/** Darbų rūšys. `id` įrašomas į darbo failą ir matomas adrese (/darbai/#stogai), todėl nekeičiamas; `vardas` – keičiamas
    (kartu su public/admin/config.yml). Tvarka – kaip kyla pastatas; „Namas iki raktų“ – visada pirma: ji skirta
    objektui, kuriame padaryta viskas. */
export const RUSYS = [
  { id: 'iki-raktu', vardas: 'Namas iki raktų' },
  { id: 'pamatai', vardas: 'Pamatai' },
  { id: 'lauko-tinklai', vardas: 'Lauko tinklai' },
  { id: 'muras', vardas: 'Mūras' },
  { id: 'stogai', vardas: 'Stogai ir langai' },
  { id: 'apsiltinimas', vardas: 'Apšiltinimas' },
  { id: 'fasadai', vardas: 'Fasadai' },
  { id: 'vidaus-tinklai', vardas: 'Vidaus tinklai' },
  { id: 'grindys', vardas: 'Grindys' },
  { id: 'tinkavimas', vardas: 'Tinkavimas' },
  { id: 'gerbuvis', vardas: 'Gerbūvis' },
] as const;
export type Rusis = (typeof RUSYS)[number];

interface Atrenkamas { id: string; rusys: readonly Rusis[] }

/** Darbas pradžios puslapio viršuje: pasirinktas per /admin; nepasirinkus (arba jį ištrynus) – naujausias.
    `darbai` – naujausi pirmi. */
export const virsausDarbas = <T extends Atrenkamas>(darbai: readonly T[], pasirinktas: string): T | undefined =>
  darbai.find((d) => d.id === pasirinktas) ?? darbai[0];

/** Tiek darbų telpa pradžios skyriuje „Atlikti objektai“. */
export const KIEK = 6;
/** Pradžios puslapis: darbas viršuje ir skyriaus darbai – naujausi iš likusių. Viršaus darbas skyriuje nekartojamas,
    kitaip telefone ta pati nuotrauka būtų du kartus iš eilės. */
export function pradziosDarbai<T extends Atrenkamas>(darbai: readonly T[], pasirinktas: string): { virsus: T | undefined; skyrius: T[]; yraDaugiau: boolean } {
  const virsus = virsausDarbas(darbai, pasirinktas);
  const kiti = darbai.filter((d) => d !== virsus);
  return { virsus, skyrius: kiti.slice(0, KIEK), yraDaugiau: kiti.length > KIEK };
}

/** Darbo kaimynai sąraše, ratu: po paskutinio – pirmas. Kai darbų du, abu kaimynai būtų tas pats – lieka tik kitas. */
export function gretimi<T extends Atrenkamas>(darbai: readonly T[], id: string): { ankstesnis?: T | undefined; kitas?: T | undefined } {
  const i = darbai.findIndex((d) => d.id === id);
  if (i < 0 || darbai.length < 2) return {};
  return { ankstesnis: darbai.length > 2 ? darbai.at(i - 1) : undefined, kitas: darbai[(i + 1) % darbai.length] };
}

const esamos = (darbai: readonly Atrenkamas[]): Rusis[] => RUSYS.filter((r) => darbai.some((d) => d.rusys.includes(r)));

/** Rūšių mygtukai: tik rūšys, kurių darbų yra. Kai rūšis viena arba kiekvienas darbas turi jas visas, atsirinkti nėra
    ko – mygtukų nėra. */
export function atrankosRusys(darbai: readonly Atrenkamas[]): Rusis[] {
  const rusys = esamos(darbai);
  return rusys.length > 1 && darbai.some((d) => d.rusys.length < rusys.length) ? rusys : [];
}

/** Darbų puslapio aprašymas paieškai: „Atlikti objektai: pamatai, mūras, stogai ir langai. Kaunas“ */
export const darbuAprasas = (darbai: readonly Atrenkamas[], vietove: string): string =>
  `${['Atlikti objektai', esamos(darbai).map((r) => r.vardas.toLowerCase()).join(', ')].filter(Boolean).join(': ')}. ${vietove}`.trim();
