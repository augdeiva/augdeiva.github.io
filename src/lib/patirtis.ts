/* Patirtis metais. Per /admin įrašomi metai, nuo kurių ji skaičiuojama, todėl skaičius pats auga kiekvieną sausio 1 d.
   Failas naudojamas ir kūrimo metu, ir naršyklėje (src/scripts/metai.ts). */
import type { Iso } from './datos.ts';

/** Ar tai metai: „2010“ – taip, „16 metų“, „nuo 2010“ ar „20100“ – ne. */
export const arMetai = (t: string): boolean => /^(?:19|20)\d{2}$/.test(t);

/** „16 metų patirtis“; tuščia, jei metai netinkami arba pilnų metų dar nėra. */
export function patirtis(nuo: string, siandien: Iso): string {
  const n = arMetai(nuo) ? Number(siandien.slice(0, 4)) - Number(nuo) : 0;
  return n >= 1 ? `${n}\u00a0metų patirtis` : '';
}
