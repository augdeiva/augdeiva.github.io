/* Telefone braukimas į šoną per darbo puslapio pirmąją nuotrauką – tas pats, kas nuorodos „Ankstesnis darbas“ ir „Kitas
   darbas“. Ribos griežtesnės nei peržiūros lange: čia atsitiktinis judesys atvertų kitą puslapį. */
import { braukti } from './braukimas.ts';

const foto = document.querySelector<HTMLElement>('.galerija a');
const nuoroda = (kuri: string): HTMLAnchorElement | null => document.querySelector(`.gretimi [data-gretimas="${kuri}"]`);
if (foto && nuoroda('kitas')) braukti(foto, (zingsnis) => nuoroda(zingsnis > 0 ? 'kitas' : 'ankstesnis')?.click(), 60, 2);
