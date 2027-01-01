/* Darbų rūšių mygtukai (DarbuSarasas.astro). Pasirinkta rūšis įrašoma į adresą („/darbai/#stogai-ir-langai“) ir iš jo
   perskaitoma, todėl nuorodą į vienos rūšies darbus galima nusiųsti. */
import { kiekis } from '../lib/tekstas.ts';

const mygtukai = [...document.querySelectorAll<HTMLButtonElement>('[data-rusis]')];
const korteles = [...document.querySelectorAll<HTMLElement>('[data-rusys]')];
const pranesimas = document.querySelector<HTMLElement>('[data-rodoma]');

function rodyti(rusis: string): void {
  for (const m of mygtukai) m.setAttribute('aria-pressed', String(m.dataset['rusis'] === rusis));
  for (const k of korteles) k.hidden = rusis !== '' && !(k.dataset['rusys'] ?? '').split(' ').includes(rusis);
  // Ekrano skaitytuvui; su rūšies vardu – kad būtų perskaityta ir tada, kai kiekis sutampa
  const vardas = mygtukai.find((m) => m.dataset['rusis'] === rusis)?.textContent ?? '';
  if (pranesimas) pranesimas.textContent = `${vardas}. Rodoma: ${kiekis(korteles.filter((k) => !k.hidden).length, 'darbas', 'darbai', 'darbų')}`;
}
/** Adrese – pavadinimas arba, kaip senesnėse nuorodose („#stogai“), identifikatorius. Nežinoma ar nebeesanti rūšis –
    rodomi visi. */
function isAdreso(): string {
  const a = location.hash.slice(1);
  const m = mygtukai.find((x) => x.dataset['rusis'] === a) ?? mygtukai.find((x) => x.dataset['id']?.split(' ').includes(a));
  return m?.dataset['rusis'] ?? '';
}

for (const m of mygtukai) {
  m.addEventListener('click', () => {
    const rusis = m.dataset['rusis'] ?? '';
    rodyti(rusis);
    // replaceState: mygtukas „Atgal“ grąžina į ankstesnį puslapį, o ne per visas spaustas rūšis
    history.replaceState(null, '', rusis ? `#${rusis}` : location.pathname + location.search);
  });
}
if (mygtukai.length) {
  if (isAdreso()) rodyti(isAdreso());
  window.addEventListener('hashchange', () => rodyti(isAdreso()));
}
