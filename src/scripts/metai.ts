/* Kas priklauso nuo metų – patirtis ir poraštės metai – įrašoma kuriant, o čia pataisoma pagal lankytojo laikrodį, kad
   sausio 1 d. pasikeistų ir be naujo publikavimo. */
import { siandienLietuvoje } from '../lib/datos.ts';
import { patirtis } from '../lib/patirtis.ts';

function tikslinti(): void {
  const siandien = siandienLietuvoje();
  const poraste = document.querySelector<HTMLElement>('[data-metai]');
  // Už kūrimo metus ankstesnis – blogai nustatytas laikrodis: paliekama tai, kas įrašyta
  if (!poraste || siandien.slice(0, 4) <= (poraste.textContent ?? '')) return;
  poraste.textContent = siandien.slice(0, 4);
  for (const e of document.querySelectorAll<HTMLElement>('[data-patirtis-nuo]')) {
    e.textContent = patirtis(e.dataset['patirtisNuo'] ?? '', siandien);
    e.hidden = !e.textContent;
  }
}

tikslinti();
// Puslapis gali likti atidarytas per Naujuosius
document.addEventListener('visibilitychange', tikslinti);
window.addEventListener('pageshow', tikslinti);
