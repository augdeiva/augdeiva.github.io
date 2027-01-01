/* Skyrius „Mūsų komanda“: žmonės, kuriuos mato lankytojai, su paruoštomis nuotraukomis. */
import path from 'node:path';
import { TURINYS } from './aplinka.ts';
import { paruostiPortreta } from './apdorojimas.ts';
import { komanda } from './duomenys.ts';
import type { Portretas } from './nuotraukos.ts';

export interface Narys {
  vardas: string;
  pareigos: string;
  /** Nėra – nuotrauka neįkelta arba jos nepavyko perskaityti. */
  portretas: Portretas | undefined;
}

/** Čia /admin padeda įkeltas žmonių nuotraukas (config.yml, skiltis „Komanda“). */
const KATALOGAS = 'data/komandos-nuotraukos';

async function visi(): Promise<Narys[]> {
  const { rodyti, sarasas } = komanda();
  // Kol skyrius išjungtas, nuotraukų net neruošiame: paruoštos būtų publikuotos
  if (!rodyti) return [];
  return Promise.all(sarasas.map(async ({ vardas, pareigos, nuotrauka }) => {
    // Visos nuotraukos – viename kataloge, todėl svarbus tik failo vardas
    const failas = path.posix.basename(nuotrauka.replaceAll('\\', '/'));
    return { vardas, pareigos, portretas: nuotrauka ? await paruostiPortreta(path.join(TURINYS, KATALOGAS, failas), `komanda: „${failas}“`) : undefined };
  }));
}

let nuskaityti: Promise<Narys[]> | undefined;
/** Rodomi žmonės vadovo sąrašo tvarka; skyrių išjungus – nė vieno. Kuriant nuskaitoma kartą, o kūrimo režime – kaskart. */
export function rodomaKomanda(): Promise<Narys[]> {
  if (!nuskaityti || process.env.NODE_ENV === 'development') nuskaityti = visi();
  return nuskaityti;
}
