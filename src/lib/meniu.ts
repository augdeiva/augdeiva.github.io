/* Antraštės meniu (tik kompiuteryje). Punkto į nerodomą pradžios puslapio skyrių ar į tuščią darbų puslapį nėra. */
import { darbai } from './darbai.ts';
import { apie, kontaktai, paslaugos } from './duomenys.ts';

export async function meniu(): Promise<[vardas: string, adresas: string][]> {
  const punktai: [yra: boolean, vardas: string, adresas: string][] = [
    [paslaugos().sarasas.length > 0, 'Paslaugos', '/#paslaugos'],
    [(await darbai()).length > 0, 'Darbai', '/darbai/'],
    [apie().yra, 'Apie mus', '/#apie'],
    [kontaktai().yra, 'Kontaktai', '/#kontaktai'],
  ];
  return punktai.filter(([yra]) => yra).map(([, vardas, adresas]) => [vardas, adresas]);
}
