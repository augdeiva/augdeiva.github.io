/* Braukimas pirštu į šoną: peržiūros lange ir per darbo puslapio pirmąją nuotrauką. Vertikalų slinkimą atlieka naršyklė
   (.braukiama, priedai.css) ir tada lietimą atšaukia, todėl slenkant niekas neverčiama. Gulsčias judesys naršyklei
   neperduodamas: kitaip „Chromium“ po jo dar apie pusę sekundės nepriima paspaudimų, ir perbraukus nuotrauką mygtukas
   „Uždaryti“ nesuveiktų iš pirmo karto. */

/** Priartintas puslapis stumdomas, o ne verčiamas. Apie tai pranešama ir stiliams: priartinus pirštas vėl gali viską. */
const priartinta = (): boolean => (window.visualViewport?.scale ?? 1) > 1.05;
const pranesti = (): void => { document.documentElement.classList.toggle('priartinta', priartinta()); };
window.visualViewport?.addEventListener('resize', pranesti);

/** @param versti – gauna 1 (braukta į kairę – tolesnis) arba -1 (į dešinę – ankstesnis)
    @param atstumas – trumpesnis judesys laikomas netyčiniu; @param santykis – kiek kartų judesys turi būti gulstesnis */
export function braukti(sritis: HTMLElement, versti: (zingsnis: 1 | -1) => void, atstumas = 40, santykis = 1.5): void {
  let pradzia: Touch | undefined;
  sritis.classList.add('braukiama');
  sritis.addEventListener('touchstart', (e) => { pradzia = e.touches.length === 1 && !priartinta() ? e.touches[0] : undefined; }, { passive: true });
  sritis.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (pradzia && t && e.touches.length === 1 && e.cancelable && Math.abs(t.clientX - pradzia.clientX) > Math.abs(t.clientY - pradzia.clientY)) e.preventDefault();
  }, { passive: false });
  sritis.addEventListener('touchcancel', () => { pradzia = undefined; }, { passive: true });
  sritis.addEventListener('touchend', (e) => {
    const galas = e.changedTouches[0];
    if (!pradzia || !galas || priartinta()) return;
    const [dx, dy] = [galas.clientX - pradzia.clientX, galas.clientY - pradzia.clientY];
    pradzia = undefined;
    if (Math.abs(dx) > atstumas && Math.abs(dx) > Math.abs(dy) * santykis) versti(dx < 0 ? 1 : -1);
  }, { passive: true });
}
