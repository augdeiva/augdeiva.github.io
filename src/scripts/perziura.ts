/* Nuotraukų peržiūros langas: eilė per visų darbų nuotraukas, mygtukai, klaviatūra (rodyklės, „Esc“), braukimas,
   naršyklės „Atgal“.
   Eilė: kol kitų darbų sąrašas neparsiųstas (jis siunčiamas tik atidarius langą) arba nepavyko – tik šio darbo.
   Istorija: atidarytas langas – vienas atskiras įrašas, kad ir kiek nuotraukų peržiūrėta. Jo būsenoje – kuri nuotrauka
   rodoma (todėl perkrovus puslapį ar paspaudus „Pirmyn“ langas atsidaro ties ja) ir nuo kurios atidaryta. „Atgal“
   langą uždaro, o uždarius kitaip, įrašas iš istorijos atsukamas.
   Be JavaScript miniatiūra tiesiog atveria didelę nuotrauką. */
import { arSarasas, nuotraukosAlt, skaitiklis, sudarytiEile, type EilesDarbas, type Kadras } from '../lib/eile.ts';
import { braukti } from './braukimas.ts';

interface Vieta { nuo: number; darbas: string; nuotrauka: string }

const langas = document.querySelector<HTMLDialogElement>('.perziura');
const nuorodos = [...document.querySelectorAll<HTMLAnchorElement>('[data-nuotrauka]')];

if (langas && nuorodos.length && typeof langas.showModal === 'function') {
  const rasti = <E extends HTMLElement>(zyme: string): E => langas.querySelector<E>(zyme) as E;
  const vaizdas = rasti<HTMLImageElement>('[data-didele]');
  const pavadinimas = rasti<HTMLAnchorElement>('[data-pavadinimas]');
  const uzdaryti = rasti('[data-uzdaryti]');
  const apacia = rasti('.perziura__apacia');
  const savas: EilesDarbas = {
    adresas: langas.dataset['darbas'] ?? '',
    pavadinimas: pavadinimas.textContent?.trim() ?? '',
    nuotraukos: nuorodos.map((a) => a.getAttribute('href') ?? ''),
  };
  let eile = sudarytiEile(savas);
  let dabar = 0;
  /** Nuo kurios šio puslapio nuotraukos atidaryta. */
  let nuo = 0;
  /** Versta, kai kitų darbų sąrašo dar laukiama, o šis darbas turi vieną nuotrauką: įvykdoma sąrašui atėjus. */
  let noras = 0;

  /* Kitų darbų sąrašas ---------------------------------------------------------- */

  /** Kai svetainėje darbas vienintelis, sąrašo adreso nėra – laukti nėra ko. */
  const saltinis = langas.dataset['sarasas'];
  let sulaukta = !saltinis;
  let siunciamas: Promise<void> | undefined;
  const gautiSarasa = (): Promise<void> => {
    if (!saltinis) return Promise.resolve();
    siunciamas ??= fetch(saltinis, { cache: 'no-cache' })
      .then(async (r): Promise<unknown> => (r.ok ? r.json() : null))
      .then((visi) => {
        if (!arSarasas(visi)) throw new Error('netinkamas sąrašas');
        const rodoma = eile[dabar] as Kadras;
        eile = sudarytiEile(savas, visi);
        dabar = Math.max(0, eile.findIndex((k) => k.darbas.adresas === rodoma.darbas.adresas && k.nr === rodoma.nr));
      })
      // Nepavyko – lieka šio darbo nuotraukos, o kitą kartą atidarius bandoma iš naujo
      .catch(() => { siunciamas = undefined; })
      .then(() => { sulaukta = true; apipavidalinti(); if (noras && langas.open) versti(noras); noras = 0; });
    return siunciamas;
  };

  /* Rodymas ------------------------------------------------------------------------ */

  /** Mygtukai ir tolesnės nuotraukos siuntimas iš anksto – tai, kas priklauso nuo eilės ilgio. */
  function apipavidalinti(): void {
    const viena = eile.length < 2;
    apacia.hidden = viena && sulaukta;
    // Kol sąrašo laukiama, mygtukams paliekama vieta: kitaip jiems atsiradus nuotrauka šoktelėtų
    apacia.style.visibility = viena ? 'hidden' : '';
    const kita = eile[(dabar + 1) % eile.length] as Kadras;
    // Kol sąrašo nėra, tolesnė nuotrauka dar nežinoma
    if (!viena && sulaukta) new Image().src = kita.darbas.nuotraukos[kita.nr] as string;
  }

  const rodyti = (nr: number): void => {
    dabar = (nr + eile.length) % eile.length;
    const kadras = eile[dabar] as Kadras;
    const { darbas } = kadras;
    // Ankstesnė nuotrauka nerodoma, kol naujoji siunčiama
    vaizdas.removeAttribute('src');
    vaizdas.src = darbas.nuotraukos[kadras.nr] as string;
    vaizdas.alt = nuotraukosAlt(darbas.pavadinimas, kadras.nr);
    // Kito darbo pavadinimas – nuoroda į jo puslapį, šio – paprastas tekstas (nuoroda be adreso)
    if (darbas !== savas) pavadinimas.href = darbas.adresas;
    else {
      if (document.activeElement === pavadinimas) uzdaryti.focus();
      pavadinimas.removeAttribute('href');
    }
    (pavadinimas.firstElementChild as HTMLElement).textContent = darbas.pavadinimas;
    rasti('[data-skaitiklis]').textContent = skaitiklis(kadras);
    apipavidalinti();
  };

  /* Istorija ------------------------------------------------------------------------ */

  const istorijoje = (): Vieta | undefined => (history.state as { perziura?: Vieta } | null)?.perziura;
  const irasas = (): { perziura: Vieta } => {
    const { darbas, nr } = eile[dabar] as Kadras;
    return { perziura: { nuo, darbas: darbas.adresas, nuotrauka: darbas.nuotraukos[nr] as string } };
  };
  const versti = (zingsnis: number): void => {
    if (eile.length < 2) { noras = sulaukta ? 0 : zingsnis; return; }
    rodyti(dabar + zingsnis);
    // Laikant rodyklės klavišą, naršyklė per dažną istorijos keitimą gali atmesti („Safari“ – ir klaida)
    try { history.replaceState(irasas(), ''); } catch { /* lieka ankstesnė nuotrauka */ }
  };
  const ieskoti = (v: Vieta): number => eile.findIndex((k) => k.darbas.adresas === v.darbas && k.darbas.nuotraukos[k.nr] === v.nuotrauka);

  const pagalIstorija = async (): Promise<void> => {
    const vieta = istorijoje();
    if (!vieta) { history.scrollRestoration = 'auto'; langas.close(); return; }
    // Kito darbo nuotrauka (perkrovus puslapį) randama tik sąraše. Laukiant lankytojas galėjo grįžti atgal
    if (ieskoti(vieta) < 0) {
      await gautiSarasa();
      if (istorijoje()?.nuotrauka !== vieta.nuotrauka) return;
    }
    nuo = nuorodos[vieta.nuo] ? vieta.nuo : 0;
    // Nuotraukos nebėra (turinys pasikeitė) – atsidaro šio darbo pirmoji
    const rasta = ieskoti(vieta);
    rodyti(rasta < 0 ? eile.findIndex((k) => k.darbas === savas) : rasta);
    if (rasta < 0) history.replaceState(irasas(), '');
    if (!langas.open) langas.showModal();
    void gautiSarasa();
  };

  nuorodos.forEach((a, i) => a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    // Uždarius puslapis lieka ties paskutine žiūrėta nuotrauka, o ne grąžinamas ten, kur buvo atidarant
    history.scrollRestoration = 'manual';
    history.pushState({ perziura: { nuo: i, darbas: savas.adresas, nuotrauka: savas.nuotraukos[i] } }, '');
    void pagalIstorija();
  }));
  window.addEventListener('popstate', () => void pagalIstorija());
  langas.addEventListener('close', () => {
    // Įvykis ateina pavėluotai: jei „Pirmyn“ langą jau vėl atidarė, istorijos atsukti nebereikia
    if (langas.open) return;
    noras = 0;
    const { darbas, nr } = eile[dabar] as Kadras;
    // Paskutinė žiūrėta – kito darbo: puslapis lieka, kur buvo
    if (darbas === savas) nuorodos[nr]?.focus(); else nuorodos[nuo]?.focus({ preventScroll: true });
    if (istorijoje()) history.back();
  });

  /* Valdymas ------------------------------------------------------------------------- */

  rasti('[data-ankstesne]').addEventListener('click', () => versti(-1));
  rasti('[data-tolesne]').addEventListener('click', () => versti(1));
  uzdaryti.addEventListener('click', () => langas.close());
  // Visame dokumente: „Safari“ paspausto mygtuko nefokusuoja, ir klavišai lango nepasiektų
  document.addEventListener('keydown', (e) => {
    if (!langas.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') versti(-1);
    if (e.key === 'ArrowRight') versti(1);
  });
  braukti(rasti('.perziura__foto'), versti);
  if (istorijoje()) void pagalIstorija();
}
