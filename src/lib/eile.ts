/* Nuotraukų peržiūros eilė: visų darbų nuotraukos darbų sąrašo tvarka, ratu. Čia – tik taisyklės, be puslapio: jas
   tikrina tests/eile.test.ts. Kitų darbų nuotraukas naršyklė gauna iš vieno failo (src/pages/darbai/nuotraukos.json.ts),
   kad darbo puslapis neaugtų kartu su darbų skaičiumi. */

/** Darbas sąraše /darbai/nuotraukos.json. */
export interface EilesDarbas {
  adresas: string;
  pavadinimas: string;
  /** Didelių kopijų adresai. */
  nuotraukos: string[];
}
export interface Kadras { darbas: EilesDarbas; nr: number }

export const SARASO_ADRESAS = '/darbai/nuotraukos.json';

/** Ar parsiųstas sąrašas tinkamas: sugadintas ar kito pavidalo failas peržiūros sustabdyti neturi. */
export const arSarasas = (x: unknown): x is EilesDarbas[] =>
  Array.isArray(x) && x.every((d: Partial<EilesDarbas> | null) => typeof d?.adresas === 'string' && typeof d.pavadinimas === 'string'
    && Array.isArray(d.nuotraukos) && d.nuotraukos.every((n) => typeof n === 'string'));

/** Visa eilė. `savas` – šio puslapio darbas: jo nuotraukos imamos iš puslapio, o ne iš sąrašo, nes sąrašas gali būti kiek
    senesnis arba naujesnis. Jei jame šio darbo dar nėra – eilė prasideda juo. */
export function sudarytiEile(savas: EilesDarbas, visi: readonly EilesDarbas[] = []): Kadras[] {
  const darbai = visi.some((d) => d.adresas === savas.adresas) ? visi.map((d) => (d.adresas === savas.adresas ? savas : d)) : [savas, ...visi];
  return darbai.flatMap((darbas) => darbas.nuotraukos.map((_, nr) => ({ darbas, nr })));
}

export const nuotraukosAlt = (pavadinimas: string, nr: number): string => `${pavadinimas}, ${nr + 1} nuotrauka`;
/** „2 iš 5“ – darbo viduje; vienintelės nuotraukos skaičiuoti nėra ko. */
export const skaitiklis = ({ darbas, nr }: Kadras): string => (darbas.nuotraukos.length > 1 ? `${nr + 1} iš ${darbas.nuotraukos.length}` : '');
