/* Darbų ir žmonių nuotraukų apdorojimas. Daroma čia, o ne „Astro“ getImage(), dėl to, kad:
   – sugadintas failas neturi sustabdyti kūrimo, o lankytojas neturi matyti sulūžusio paveikslėlio: nuotrauka
     rodoma tik tada, kai ją pavyko visą perskaityti;
   – publikuojamos tik čia sukurtos kopijos – pasuktos pagal telefono žymą (EXIF) ir be metaduomenų, taigi ir be
     fotografavimo vietos (GPS). Įkeltas failas toks, koks yra, į svetainę patenka tik jei tai jau sumažinta WebP
     be metaduomenų – tokias kelia /admin; perkoduota ji tik prarastų kokybę. Žmonių nuotraukų įkeltas failas
     nepublikuojamas niekada – tik iškarpos.
   Failo vardas – turinio atspaudas: ta pati nuotrauka sukuriama kartą, o įkelto failo vardo adrese nėra. */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp, { type Sharp } from 'sharp';
import { PODELIS, ispeti } from './aplinka.ts';
import {
  PORTRETO_DYDZIAI, PORTRETO_SANTYKIS, adresas, bendrinimui, iskarpa, koduojami, portretoAdresas, sumazinta, type Nuotrauka, type Portretas,
} from './nuotraukos.ts';

const KOKYBE = 80;
const BENDRINIMO_PLOTIS = 1200;
/** Vienu metu apdorojama tiek nuotraukų: visos iš karto netilptų į atmintį. */
const VIENU_METU = 4;

/** Jau sukurti failai lieka podėlyje, todėl kitas kūrimas koduoja tik naujas nuotraukas. Pakeitus kokybę ar
    veiksmus su nuotrauka, pakeisti ir katalogo vardą. */
export const NUOTRAUKU_PODELIS = path.join(PODELIS, `nuotraukos-q${KOKYBE}`);

/** Publikuojami failai: vardas → vieta podėlyje. */
const failai = new Map<string, Promise<string>>();

function sukurti(adresasSvetaineje: string, kurti: () => Promise<Buffer>): Promise<string> {
  const vardas = path.posix.basename(adresasSvetaineje);
  const jau = failai.get(vardas);
  if (jau) return jau;
  const failas = path.resolve(NUOTRAUKU_PODELIS, vardas);
  const darbas = (async () => {
    if (existsSync(failas)) return failas;
    // Nutrauktas kūrimas podėlyje nepalieka pusės failo
    await writeFile(`${failas}.laikinas`, await kurti());
    await rename(`${failas}.laikinas`, failas);
    return failas;
  })();
  failai.set(vardas, darbas);
  return darbas;
}

let dirba = 0;
const laukia: (() => void)[] = [];
async function eileje<T>(darbas: () => Promise<T>): Promise<T> {
  if (dirba >= VIENU_METU) await new Promise<void>((r) => { laukia.push(r); });
  else dirba++;
  try {
    return await darbas();
  } finally {
    const kitas = laukia.shift();
    if (kitas) kitas(); else dirba--;
  }
}

/** Nuotrauka, pasukta pagal telefono žymą. „error“ – neatleidžiama nukirsta ar sugadinta nuotrauka, bet atleidžiami
    telefonų paliekami smulkūs neatitikimai. */
const pasukta = (duomenys: Buffer): Sharp => sharp(duomenys, { failOn: 'error' }).autoOrient();

async function apdoroti(failas: string, suBendrinimu: boolean): Promise<Nuotrauka> {
  const duomenys = await readFile(failas);
  const atverti = (): Sharp => pasukta(duomenys);
  const m = await atverti().metadata();
  const { plotis, aukstis } = sumazinta(m.autoOrient.width, m.autoOrient.height);
  const plociai = koduojami(plotis);
  const n: Nuotrauka = { atspaudas: createHash('sha256').update(duomenys).digest('hex').slice(0, 16), plotis, aukstis, plociai };

  const tinkamaTokia = m.format === 'webp' && m.width === plotis && m.height === aukstis && plociai.length > 1
    && !m.exif && !m.xmp && !m.iptc && (m.orientation ?? 1) === 1 && (m.pages ?? 1) === 1;
  const kurti = plociai.map((w) => () => sukurti(adresas(n, w), () => (w === plotis && tinkamaTokia ? Promise.resolve(duomenys)
    : atverti().resize({ width: w, withoutEnlargement: true }).webp({ quality: KOKYBE }).toBuffer())));
  // Pirmiausia miniatiūra: ją kuriant nuotrauka perskaitoma visa, todėl sugadinta toliau nekeliauja
  for (const k of kurti) await k();
  if (suBendrinimu) {
    await sukurti(bendrinimui(n), () => atverti().resize({ width: BENDRINIMO_PLOTIS, withoutEnlargement: true })
      .flatten({ background: '#fff' }).jpeg({ quality: KOKYBE, mozjpeg: true }).toBuffer());
  }
  return n;
}

async function apdorotiPortreta(failas: string): Promise<Portretas> {
  const duomenys = await readFile(failas);
  const { autoOrient } = await pasukta(duomenys).metadata();
  const plotas = iskarpa(autoOrient.width, autoOrient.height);
  const plociai = koduojami(Math.min(plotas.width, Math.max(...PORTRETO_DYDZIAI)), PORTRETO_DYDZIAI);
  const aukstis = (w: number): number => Math.max(1, Math.round(w / PORTRETO_SANTYKIS));
  const plotis = plociai.at(-1) as number;
  // Į atspaudą įeina ir kirpimas: jį pakeitus, pasikeičia failo vardas, todėl senų iškarpų nelieka nei podėlyje, nei naršyklėse
  const atspaudas = createHash('sha256').update(duomenys).update(JSON.stringify(plotas)).digest('hex').slice(0, 16);
  const n: Portretas = { atspaudas, plotis, aukstis: aukstis(plotis), plociai };
  // Nuo mažiausios: ją kuriant nuotrauka perskaitoma visa, todėl sugadinta toliau nekeliauja
  for (const w of plociai) {
    await sukurti(portretoAdresas(n, w), () => pasukta(duomenys).extract(plotas).resize(w, aukstis(w), { fit: 'fill' }).webp({ quality: KOKYBE }).toBuffer());
  }
  return n;
}

/** Paruošia darbo nuotrauką arba, jei jos perskaityti nepavyko, įspėja ir grąžina undefined.
    `vieta` – kaip nuotrauką vadinti įspėjime. */
export const paruosti = (failas: string, vieta: string, suBendrinimu = false): Promise<Nuotrauka | undefined> =>
  atsargiai(failas, vieta, () => apdoroti(failas, suBendrinimu));

/** Tas pats žmogaus nuotraukai: publikuojamos tik stačios 4:5 iškarpos. */
export const paruostiPortreta = (failas: string, vieta: string): Promise<Portretas | undefined> => atsargiai(failas, vieta, () => apdorotiPortreta(failas));

async function atsargiai<T>(failas: string, vieta: string, darbas: () => Promise<T>): Promise<T | undefined> {
  if (!existsSync(failas)) {
    ispeti(`${vieta}: nerastas nuotraukos failas – nuotrauka nerodoma`);
    return undefined;
  }
  try {
    mkdirSync(NUOTRAUKU_PODELIS, { recursive: true });
    return await eileje(darbas);
  } catch (e) {
    ispeti(`${vieta}: nuotraukos nepavyko perskaityti – ji nerodoma (${(e as Error).message.split('\n')[0]})`);
    return undefined;
  }
}

/** Visi iki šiol paruošti failai – puslapiui src/pages/nuotraukos/[failas].ts. Nepavykę praleidžiami. */
export async function paruostiFailai(): Promise<{ vardas: string; failas: string }[]> {
  const visi = await Promise.allSettled([...failai].map(async ([vardas, failas]) => ({ vardas, failas: await failas })));
  return visi.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
}
