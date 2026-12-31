/* Kurie darbai kur rodomi. Čia – tik taisyklės, be failų: jas tikrina tests/atranka.test.ts. */

/** Darbų rūšys. `id` įrašomas į darbo failą ir matomas adrese (/darbai/#stogai), todėl nekeičiamas; `vardas` – keičiamas
    (kartu su public/admin/config.yml). Tvarka – kaip kyla pastatas. */
export const RUSYS = [
  { id: 'pamatai', vardas: 'Pamatai' },
  { id: 'betonavimas', vardas: 'Betonavimas' },
  { id: 'perdangos', vardas: 'Perdangos' },
  { id: 'muras', vardas: 'Mūras' },
  { id: 'stogai', vardas: 'Stogai' },
  { id: 'apsiltinimas', vardas: 'Apšiltinimas' },
  { id: 'fasadai', vardas: 'Fasadai' },
  { id: 'tinklai', vardas: 'Inžineriniai tinklai' },
  { id: 'tinkavimas', vardas: 'Tinkavimas' },
  { id: 'gerbuvis', vardas: 'Gerbūvis' },
] as const;
export type Rusis = (typeof RUSYS)[number];

interface Atrenkamas { id: string; rusys: readonly Rusis[] }

/** Darbas pradžios puslapio viršuje: pasirinktas per /admin; nepasirinkus (arba jį ištrynus) – naujausias.
    `darbai` – naujausi pirmi. */
export const virsausDarbas = <T extends Atrenkamas>(darbai: readonly T[], pasirinktas: string): T | undefined =>
  darbai.find((d) => d.id === pasirinktas) ?? darbai[0];

const esamos = (darbai: readonly Atrenkamas[]): Rusis[] => RUSYS.filter((r) => darbai.some((d) => d.rusys.includes(r)));

/** Rūšių mygtukai: tik rūšys, kurių darbų yra. Kai rūšis viena arba kiekvienas darbas turi jas visas, atsirinkti nėra
    ko – mygtukų nėra. */
export function atrankosRusys(darbai: readonly Atrenkamas[]): Rusis[] {
  const rusys = esamos(darbai);
  return rusys.length > 1 && darbai.some((d) => d.rusys.length < rusys.length) ? rusys : [];
}

/** Darbų puslapio aprašymas paieškai: „Atlikti objektai: pamatai, mūras, stogai. Kauno r.“ */
export const darbuAprasas = (darbai: readonly Atrenkamas[], vietove: string): string =>
  `${['Atlikti objektai', esamos(darbai).map((r) => r.vardas.toLowerCase()).join(', ')].filter(Boolean).join(': ')}. ${vietove}`.trim();
