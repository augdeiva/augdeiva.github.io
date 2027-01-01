/* Turinio failų skaitymas: src/data/*.yml ir bendri laukų tipai. Neužpildyti ar netinkami laukai pakeičiami
   tuščiais: užsakovo klaida neturi sustabdyti svetainės kūrimo. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { z } from 'astro/zod';
import { TURINYS, ispeti } from './aplinka.ts';
import { sudarytiRusis, type Rusis } from './atranka.ts';
import { arMetai } from './patirtis.ts';
import { telefonas } from './telefonas.ts';

export const tekstas = z.unknown().optional().transform((v): string =>
  (v === null || v === undefined || typeof v === 'object' ? '' : String(v).trim()));
export const tekstai = z.unknown().optional().transform((v): string[] =>
  (Array.isArray(v) ? v : [v]).filter((x) => x !== null && x !== undefined && typeof x !== 'object').map((x) => String(x).trim()).filter(Boolean));
/** Sąrašas iš pavadinimų su sakiniu (paslaugos, vertybės). Eilutė be pavadinimo praleidžiama, be sakinio – ne. */
const eilutes = z.array(z.object({ pavadinimas: tekstas, sakinys: tekstas }).catch({ pavadinimas: '', sakinys: '' })).catch([])
  .transform((visos) => visos.filter((e) => e.pavadinimas));

/** YAML failo turinys pagal schemą. Neperskaičius – įspėjama ir laikoma, kad neužpildyta nieko. */
export function skaityti<T extends z.ZodType>(kelias: string, schema: T): z.output<T> {
  let duomenys: unknown = {};
  try {
    duomenys = YAML.parse(readFileSync(path.join(TURINYS, kelias), 'utf8'));
  } catch (e) {
    ispeti(`${kelias} nepavyko perskaityti: ${(e as Error).message.split('\n')[0]}`);
  }
  return schema.parse(typeof duomenys === 'object' && duomenys && !Array.isArray(duomenys) ? duomenys : {});
}

export function pradzia() {
  const p = skaityti('data/pradzia.yml', z.object({
    sukis: tekstas, sukis_antra: tekstas, ivadas: tekstas, vietove: tekstas, apreptis: tekstas, patirtis_nuo: tekstas, darbas: tekstas,
  }));
  const tinka = !p.patirtis_nuo || arMetai(p.patirtis_nuo);
  if (!tinka) ispeti(`pradžios puslapis: „patirtis nuo“ turi būti metai, o įrašyta „${p.patirtis_nuo}“ – patirtis nerodoma`);
  return { ...p, patirtis_nuo: tinka ? p.patirtis_nuo : '' };
}

/** Darbų rūšys vadovo sąrašo tvarka. */
export function rusys(): Rusis[] {
  const { sarasas } = skaityti('data/kategorijos.yml', z.object({
    sarasas: z.array(z.object({ id: tekstas, pavadinimas: tekstas }).catch({ id: '', pavadinimas: '' })).catch([]),
  }));
  const r = sudarytiRusis(sarasas);
  for (const p of r.pastabos) ispeti(`darbų kategorijos: ${p}`);
  return r.rusys;
}

export const paslaugos = () => skaityti('data/paslaugos.yml', z.object({ sakinys: tekstas, sarasas: eilutes }));

export function apie() {
  const a = skaityti('data/apie.yml', z.object({ antraste: tekstas, tekstas: tekstas, vertybes: eilutes }));
  return { ...a, yra: Boolean(a.tekstas || a.vertybes.length) };
}

/** Skyrius „Mūsų komanda“. Nuotrauka – toks kelias, kokį įrašė /admin; paruošia ją komanda.ts. */
export const komanda = () => skaityti('data/komanda.yml', z.object({
  // Jungiklis: išjungta, kol neįrašyta būtent `true`
  rodyti: z.unknown().optional().transform((v) => v === true),
  sarasas: z.array(z.object({ vardas: tekstas, pareigos: tekstas, nuotrauka: tekstas }).catch({ vardas: '', pareigos: '', nuotrauka: '' })).catch([])
    .transform((visi) => visi.filter((n) => n.vardas)),
}));

export function kontaktai() {
  const k = skaityti('data/kontaktai.yml', z.object({
    telefonas: tekstas, epastas: tekstas, vardas: tekstas, pareigos: tekstas, kur_dirbame: tekstas,
    imone: tekstas, imones_kodas: tekstas, pvm_kodas: tekstas, buveine: tekstas,
  }));
  const arPastas = !k.epastas || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k.epastas);
  if (!arPastas) ispeti(`kontaktai: „${k.epastas}“ – ne el. pašto adresas, nerodomas`);
  const epastas = arPastas ? k.epastas : '';
  return {
    ...k,
    epastas,
    /** Mygtukas „Skambinti“ rodomas tik tada, kai numerį įmanoma surinkti. */
    skambinti: telefonas(k.telefonas).nuoroda !== null,
    /** Ar yra ką rodyti kontaktų bloke; buveinė – tik poraštėje, todėl nesiskaito. */
    yra: Boolean(k.telefonas || epastas || k.vardas || k.kur_dirbame || k.imone || k.imones_kodas || k.pvm_kodas),
  };
}

export const nustatymai = () => skaityti('data/nustatymai.yml', z.object({ aprasas: tekstas, domenas_iki: tekstas }));

/** Aprašas paieškos sistemoms: iš nustatymų, o jei jis tuščias – iš pradžios puslapio įžangos. */
export function svetainesAprasas(): string {
  const { ivadas, vietove } = pradzia();
  return nustatymai().aprasas || [ivadas, vietove].filter(Boolean).join(' ');
}

/** „Sveltia CMS“ versija – iš katalogo vardo, kurį nurodo administravimo puslapis. */
export function cmsVersija(): string | null {
  const html = path.resolve('public/admin/index.html');
  return existsSync(html) ? /sveltia-cms-(\d+\.\d+\.\d+)\//.exec(readFileSync(html, 'utf8'))?.[1] ?? null : null;
}
