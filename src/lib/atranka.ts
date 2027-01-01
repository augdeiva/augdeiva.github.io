/* Kurie darbai kur rodomi ir kokios jų rūšys. Čia – tik taisyklės, be failų: jas tikrina tests/atranka.test.ts. */
import { adresui, mazaja } from './tekstas.ts';

/** Darbų rūšis; vadovui ir /admin lange – „kategorija“. Sąrašą tvarko jis pats (src/data/kategorijos.yml), o jo tvarka
    rūšys rodomos ir svetainėje. */
export interface Rusis {
  /** Identifikatoriai, kuriais ji pažymėta darbų failuose: savas ir to paties pavadinimo pasikartojimų. Nekeičiami. */
  id: readonly string[];
  vardas: string;
  /** Adreso galas („/darbai/#stogai-ir-langai“) – iš pavadinimo; tarp rūšių nesikartoja. */
  adresas: string;
}

/** Rūšys iš vadovo sąrašo. Netinkama eilutė praleidžiama, o `pastabos` pasako, kodėl. Du vienodi pavadinimai lankytojui –
    ta pati rūšis, todėl rodoma pirmoji, o pasikartojimu pažymėti darbai priskiriami jai. */
export function sudarytiRusis(eilutes: readonly { id: string; pavadinimas: string }[]): { rusys: Rusis[]; pastabos: string[] } {
  const rusys: (Rusis & { id: string[] })[] = [];
  const pastabos: string[] = [];
  if (!eilutes.length) pastabos.push('sąrašas tuščias – darbai rodomi be žymų ir mygtukų');
  for (const [i, { id, pavadinimas }] of eilutes.entries()) {
    const sena = rusys.find((r) => r.id.includes(id));
    if (!pavadinimas || !adresui(id)) { pastabos.push(`${i + 1}-a eilutė ${pavadinimas ? `„${pavadinimas}“ be identifikatoriaus` : 'be pavadinimo'} – praleidžiama`); continue; }
    if (sena) { pastabos.push(`„${pavadinimas}“ identifikatorius „${id}“ jau priklauso kategorijai „${sena.vardas}“ – praleidžiama`); continue; }
    // Pavadinime gali nebūti nė vienos lotyniškos raidės ar skaitmens
    const adresas = adresui(pavadinimas) || adresui(id);
    const tokiaPat = rusys.find((r) => r.adresas === adresas);
    if (tokiaPat) { pastabos.push(`„${pavadinimas}“ sąraše pasikartoja – rodoma pirmoji`); tokiaPat.id.push(id); continue; }
    rusys.push({ id: [id], vardas: pavadinimas, adresas });
  }
  return { rusys, pastabos };
}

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

const esamos = (visos: readonly Rusis[], darbai: readonly Atrenkamas[]): Rusis[] =>
  visos.filter((r) => darbai.some((d) => d.rusys.some((x) => x.adresas === r.adresas)));

/** Rūšių mygtukai: tik rūšys, kurių darbų yra, sąrašo (`visos`) tvarka. Kai rūšis viena arba kiekvienas darbas turi jas
    visas, atsirinkti nėra ko – mygtukų nėra. */
export function atrankosRusys(visos: readonly Rusis[], darbai: readonly Atrenkamas[]): Rusis[] {
  const rusys = esamos(visos, darbai);
  return rusys.length > 1 && darbai.some((d) => d.rusys.length < rusys.length) ? rusys : [];
}

/** Darbų puslapio aprašymas paieškai: „Atlikti objektai: pamatai, mūras, stogai ir langai. Kaunas“ */
export const darbuAprasas = (visos: readonly Rusis[], darbai: readonly Atrenkamas[], vietove: string): string =>
  `${['Atlikti objektai', esamos(visos, darbai).map((r) => mazaja(r.vardas)).join(', ')].filter(Boolean).join(': ')}. ${vietove}`.trim();
