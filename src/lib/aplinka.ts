/* Kūrimo aplinka: turinio ir podėlio katalogai, šios dienos data, įspėjimai.
   Aplinkos kintamieji skirti tik bandymams (tests/kurti.mjs):
     AD_TURINYS=katalogas  naudoja kitą turinį
     AD_BANDYMAS=vardas    rezultatas ir podėlis – kataloge .bandymai/
     AD_DATA=2026-12-31    kuria taip, lyg šiandien būtų ta diena */
import path from 'node:path';
import { arData, siandienLietuvoje, type Iso } from './datos.ts';

export const TURINYS = path.resolve(process.env.AD_TURINYS ?? 'src');
export const BANDYMAS = process.env.AD_BANDYMAS;
/** Numatytasis „Astro“ podėlis: jį tarp kūrimų išsaugo „Actions“ (withastro/action). */
export const PODELIS = BANDYMAS ? `.bandymai/podelis-${BANDYMAS}` : 'node_modules/.astro';
/** Kūrimo diena. Lankytojo naršyklė nuo jos priklausančius skaičius pataiso (src/scripts/metai.ts). */
export const SIANDIEN: Iso = arData(process.env.AD_DATA ?? '') ? process.env.AD_DATA as Iso : siandienLietuvoje();

const jauIspeta = new Set<string>();
/** Įspėjimas kūrimo žurnale; „GitHub Actions“ jį parodo ir darbo santraukoje. */
export function ispeti(zinute: string): void {
  if (jauIspeta.has(zinute)) return;
  jauIspeta.add(zinute);
  console.warn(process.env.GITHUB_ACTIONS ? `::warning title=Turinys::${zinute}` : `[turinys] ${zinute}`);
}
