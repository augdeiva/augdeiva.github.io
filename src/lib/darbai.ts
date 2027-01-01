/* Atlikti darbai: src/darbai/<adresas>/index.yml ir nuotraukos tame pačiame kataloge. Laukai turi sutapti su
   public/admin/config.yml. Darbas be pavadinimo ar be nė vienos tinkamos nuotraukos praleidžiamas su įspėjimu. */
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';
import { TURINYS, ispeti } from './aplinka.ts';
import { paruosti } from './apdorojimas.ts';
import type { Rusis } from './atranka.ts';
import { arData, type Iso } from './datos.ts';
import { rusys as visosRusys, skaityti, tekstai, tekstas } from './duomenys.ts';
import type { Nuotrauka } from './nuotraukos.ts';

export interface Darbas {
  /** Katalogo vardas – ir puslapio adresas. */
  id: string;
  pavadinimas: string;
  vieta: string;
  /** Pabaigos metai; datos neįrašius – tuščia. */
  metai: string;
  /** Diena, pagal kurią rikiuojama: pabaigos, o jos nesant – sukūrimo (iš katalogo vardo). Lankytojui nerodoma: kada
      darbas įkeltas, nepasako, kada jis baigtas. */
  eile: Iso;
  /** Nuo nė vienos iki visų, vadovo sąrašo tvarka. */
  rusys: Rusis[];
  /** Bent viena; pirmoji – viršelis. */
  nuotraukos: [Nuotrauka, ...Nuotrauka[]];
  aprasas: string;
}

const KOLEKCIJA = 'darbai';
const DARBAS = z.object({
  pavadinimas: tekstas,
  vieta: tekstas,
  // YAML neapgaubtą datą paverčia Date objektu, o CMS įrašo tekstą
  data: z.unknown().optional().transform((v): string => (v instanceof Date && !Number.isNaN(v.getTime()) ? v.toISOString() : String(v ?? '')).trim().slice(0, 10)),
  rusys: tekstai,
  nuotraukos: tekstai,
  aprasas: tekstas,
});

async function darbas(id: string): Promise<Darbas | undefined> {
  const d = skaityti(`${KOLEKCIJA}/${id}/index.yml`, DARBAS);
  if (!d.pavadinimas) {
    ispeti(`darbai/${id}: nėra pavadinimo – darbas nerodomas`);
    return undefined;
  }
  const data = arData(d.data) ? d.data : '';
  if (data !== d.data) ispeti(`darbai/${id}: netinkama data „${d.data}“ – darbas rodomas be metų`);
  const visos = visosRusys();
  const rusys = visos.filter((r) => r.id.some((x) => d.rusys.includes(x)));
  // Kai sąrašas tuščias, apie tai jau įspėta – to paties prie kiekvieno darbo nekartojama
  if (visos.length) for (const r of d.rusys) if (!visos.some((x) => x.id.includes(r))) ispeti(`darbai/${id}: kategorijos „${r}“ sąraše nėra – nerodoma`);

  const nuotraukos: Nuotrauka[] = [];
  for (const vardas of d.nuotraukos) {
    // Nuotraukos – tik šalia įrašo, todėl svarbus tik failo vardas
    const failas = path.join(TURINYS, KOLEKCIJA, id, path.posix.basename(vardas.replaceAll('\\', '/')));
    const n = await paruosti(failas, `darbai/${id}/${vardas}`, nuotraukos.length === 0);
    if (n) nuotraukos.push(n);
  }
  const [pirma, ...kitos] = nuotraukos;
  if (!pirma) {
    ispeti(`darbai/${id}: nėra nė vienos tinkamos nuotraukos – darbas nerodomas`);
    return undefined;
  }
  return { id, pavadinimas: d.pavadinimas, vieta: d.vieta, metai: data.slice(0, 4), eile: [data, id.slice(0, 10)].find(arData) ?? '', rusys, nuotraukos: [pirma, ...kitos], aprasas: d.aprasas };
}

async function visi(): Promise<Darbas[]> {
  const katalogas = path.join(TURINYS, KOLEKCIJA);
  const vardai = existsSync(katalogas) ? readdirSync(katalogas, { withFileTypes: true }).filter((k) => k.isDirectory()).map((k) => k.name) : [];
  const rasti = (await Promise.all(vardai.filter((id) => {
    if (existsSync(path.join(katalogas, id, 'index.yml'))) return true;
    ispeti(`darbai/${id}: nėra failo index.yml – katalogas praleidžiamas`);
    return false;
  }).map(darbas))).filter((d) => d !== undefined);
  return rasti.sort((a, b) => b.eile.localeCompare(a.eile) || a.id.localeCompare(b.id));
}

let nuskaityti: Promise<Darbas[]> | undefined;
/** Visi rodomi darbai, naujausi pirmi. Kuriant nuskaitomi kartą, o kūrimo režime – kaskart, kad matytųsi pakeitimai. */
export function darbai(): Promise<Darbas[]> {
  if (!nuskaityti || process.env.NODE_ENV === 'development') nuskaityti = visi();
  return nuskaityti;
}
