/* Kokių dydžių failai kuriami iš įkeltos nuotraukos. Kiekvienas dydis – papildomas kodavimas ir vieta svetainėje,
   todėl jų tik tiek, kiek ekranui reikia. Didžiausias visada – pati nuotrauka, ne didesnė kaip 1600 px. */

/** Telefone ir kortelė, ir kiekviena darbo nuotrauka – per visą plotį (apie 360 px), kompiuteryje – 330–730 px: pirmasis
    dydis – 1× ekranams, antrasis – 2×, trečiasis – 3× telefonams ir plačiai pirmajai nuotraukai. */
export const DYDZIAI = [360, 640, 960];
/** Iki tiek /admin sumažina nuotrauką prieš įkeldamas (config.yml, raster_image); didesnė sumažinama kuriant. */
export const IKELIAMA = 1600;

/** Paruošta nuotrauka: matmenys – didžiausio failo, jau pasukus pagal telefono įrašytą žymą. */
export interface Nuotrauka {
  atspaudas: string;
  plotis: number;
  aukstis: number;
  /** Visų failų pločiai nuo mažiausio; paskutinis – didžiausias. */
  plociai: number[];
}

export const adresas = (n: Pick<Nuotrauka, 'atspaudas'>, plotis: number): string => `/nuotraukos/${n.atspaudas}-${plotis}.webp`;
export const didele = (n: Nuotrauka): string => adresas(n, n.plotis);
/** JPEG kopija nuorodos paveikslėliui („Messenger“, „Facebook“): WebP supranta ne visos programos. */
export const bendrinimui = (n: Pick<Nuotrauka, 'atspaudas'>): string => `/nuotraukos/${n.atspaudas}-bendrinimui.jpg`;

/** Didžiausio failo matmenys: ilgesnioji kraštinė iki 1600 px, maža nuotrauka nedidinama. */
export function sumazinta(plotis: number, aukstis: number): { plotis: number; aukstis: number } {
  const mastelis = Math.min(1, IKELIAMA / Math.max(plotis, aukstis));
  return { plotis: Math.max(1, Math.round(plotis * mastelis)), aukstis: Math.max(1, Math.round(aukstis * mastelis)) };
}

/** Koduojami pločiai: mažesni už pačią nuotrauką ir ji pati. */
export const koduojami = (plotis: number): number[] => [...DYDZIAI.filter((w) => w < plotis), plotis];

export const srcset = (n: Nuotrauka, plociai: readonly number[] = n.plociai): string => plociai.map((w) => `${adresas(n, w)} ${w}w`).join(', ');

/** Atributas `sizes` nuotraukai, apkerpamai iki rėmelio (object-fit: cover). `plociai` – rėmelio plotis įvairiuose
    ekranuose, pvz. „(max-width: 48rem) 95vw, 22rem“. Už rėmelį platesnė nuotrauka jame rodoma didesnė, nei matyti,
    todėl jai reikia ir didesnio failo. */
export function sizes(n: Pick<Nuotrauka, 'plotis' | 'aukstis'>, remelis: number, plociai: string): string {
  const kartai = n.plotis / n.aukstis / remelis;
  if (kartai <= 1.01) return plociai;
  return plociai.replace(/([\d.]+)(vw|rem|px)(?=\s*(?:,|$))/g, (_, skaicius: string, vienetas: string) => `${Math.round(Number(skaicius) * kartai * 10) / 10}${vienetas}`);
}
