/* Kiekvienas puslapio tipas kiekviename plotyje: nėra horizontalaus slinkimo, niekas neišlenda už krašto ar iš savo
   stulpelio ir nepersidengia, liečiami valdikliai ne mažesni kaip 44 px, žodžiai nelaužomi, tekstas įskaitomas, antraštės
   nuoseklios, nėra klaidų ir išorinių užklausų. */
import { expect, test, type Page } from '@playwright/test';
import { apsimesti, busena } from './cms.ts';
import { kontrastoIrankiai } from './kontrastas.ts';
import { DARBAI, id } from './pavyzdziai/darbai.mjs';

test.beforeEach(({ page }) => page.addInitScript(kontrastoIrankiai));

const PUSLAPIAI = [
  '/', '/darbai/', ...[0, 2, 3].map((i) => `/darbai/${id(DARBAI[i]!)}/`), '/darbai/2023-05-09-pasukta/', '/darbai/2023-05-08-stacios/', '/darbai/2023-05-06-maza/', '/darbai/be-datos-visai/',
  '/privatumas/', '/404.html',
];
/** Kitas turinys (tests/serveris.mjs) – tikroje svetainėje tokių adresų nėra. */
const KITAS_TURINYS = [
  '/be-darbu/', '/be-darbu/darbai/', '/vienas/', '/vienas/darbai/', '/trys/', '/vienos-rusies/', '/ilgas/', '/ilgas/darbai/', '/ilgas/darbas/', '/dvylika/',
  '/be-kontaktu/', '/be-kontaktu/darbas/', '/vienas-faktas/', '/ilgi-faktai/', '/be-faktu/', '/po-viena/', '/po-viena/darbas/', '/du/', '/du/darbas/', '/viena-foto/darbas/',
  '/sesiolika/darbai/', '/netvarkingos-kategorijos/darbai/', '/be-kategoriju/darbai/', '/be-kategoriju/darbas/',
];
/** Skyriaus „Mūsų komanda“ būsenos. */
const KOMANDA = ['', '-vienas-be', '-vienas', '-du', '-dalis', '-be-nuotrauku', '-septyni', '-ilgi', '-ilgi-trys', '-proporcijos'].map((v) => `/komanda${v}/`);
const EKRANAI: [number, number][] = [
  [320, 640], [360, 640], [390, 844], [430, 932], [844, 390], [600, 960], [768, 1024], [820, 1180],
  [1024, 768], [1180, 820], [1280, 800], [1440, 900], [1920, 1080],
];

const patikrinti = (page: Page, lieciamas: boolean) => page.evaluate((tikrintiDydi) => {
  const plotis = document.documentElement.clientWidth;
  const matomas = (e: Element): boolean => e.checkVisibility({ visibilityProperty: true }) && !e.closest('.nematoma, .praleisti, .piktogramos, svg');
  const vardas = (e: Element): string => `${e.tagName.toLowerCase()}.${e.className} „${(e.textContent ?? '').trim().slice(0, 40)}“`;
  const absoliutus = (e: Element): boolean => getComputedStyle(e).position === 'absolute';
  const islenda: string[] = [];
  const mazi: string[] = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (!matomas(e)) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.right > plotis + 0.5 || r.left < -0.5) islenda.push(`už ekrano: ${vardas(e)} ${Math.round(r.left)}–${Math.round(r.right)}`);
    // Faktų juosta po nuotrauka telefone tyčia eina per visą ekrano plotį
    const juosta = e.closest('.virsus__faktai');
    const t = e.parentElement!.getBoundingClientRect();
    if (e.parentElement !== document.body && !juosta && !absoliutus(e) && (r.right > t.right + 1 || r.left < t.left - 1)) islenda.push(`iš tėvo: ${vardas(e)}`);
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.querySelector('.virsus__faktai') && !e.matches('.virsus__faktai')) islenda.push(`turinys platesnis: ${vardas(e)} ${e.scrollWidth} > ${e.clientWidth}`);
    if (absoliutus(e) && (r.right > t.right + 1 || r.bottom > t.bottom + 1)) islenda.push(`lentelė už nuotraukos: ${vardas(e)}`);
    // Ir nuorodos sakinio viduje: WCAG 2.5.8 joms daro išimtį, bet el. pašto adresas tekste – toks pat veiksmas kaip mygtukas
    if (!tikrintiDydi || !e.matches('a, button, input, select, textarea, summary')) continue;
    if (r.width < 43.5 || r.height < 43.5) mazi.push(`${vardas(e)} ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  // Greta esančios dalys viena ant kitos neužlipa
  for (const p of document.querySelectorAll('main > section, .ribos, .virsus__tinklas, .virsus__tekstas, .darbai, .darbas a, .darbo-tinklas, .darbo-tinklas > div, .galerija, .gretimi, .perziura, .perziura__virsus, .perziura__uzrasas, .perziura__apacia, .paslaugos, .paslauga, .apie, .vertybes, .ribos--komanda, .ribos--komanda-eile, .komanda, .narys, .narys__tekstas, .kontaktai, .kontaktai__pagr, .mygtukai, .sarasas div, .faktai, .antraste__eile, .meniu, .zymos, .atranka')) {
    const v = [...p.children].filter((e) => matomas(e) && !absoliutus(e)).map((e) => [e, e.getBoundingClientRect()] as const);
    v.forEach(([a, x], i) => v.slice(i + 1).forEach(([b, y]) => {
      if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) islenda.push(`persidengia: ${vardas(a)} × ${vardas(b)}`);
    }));
  }
  // Žodis neperlaužtas per dvi eilutes (jei jame nėra brūkšnelio)
  const lauzyti: string[] = [];
  for (const h of document.querySelectorAll('h1, h2, h3, .narys__tekstas p, .virsus__faktai li, .darbas__vieta, .zymos li, .atranka button, .mygtukas, .sarasas dd')) {
    if (!matomas(h)) continue;
    const tekstai = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    while (tekstai.nextNode()) {
      for (const z of (tekstai.currentNode.nodeValue ?? '').matchAll(/[^\s–—-]+/g)) {
        const sritis = document.createRange();
        sritis.setStart(tekstai.currentNode, z.index);
        sritis.setEnd(tekstai.currentNode, z.index + z[0].length);
        if (new Set([...sritis.getClientRects()].map((x) => Math.round(x.top))).size > 1) lauzyti.push(z[0]);
      }
    }
  }
  // Matomo teksto kontrastas – ne mažesnis kaip 4,5:1, didelio (nuo 24 px arba nuo 18,66 px pusjuodžio) – 3:1
  const blankus = new Set<string>();
  const visi = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (visi.nextNode()) {
    const e = visi.currentNode.parentElement!;
    if (!visi.currentNode.nodeValue?.trim() || !matomas(e)) continue;
    const s = getComputedStyle(e);
    const dydis = parseFloat(s.fontSize);
    const santykis = window.kontrastas.suFonu(s.color, e);
    if (santykis < (dydis >= 24 || (dydis >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5)) blankus.add(`${vardas(e)} ${santykis.toFixed(2)}:1`);
  }
  // Viena H1, o lygiai nešokinėja (po H2 – ne iškart H4)
  const lygiai = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter(matomas).map((h) => Number(h.tagName[1]));
  const antrastes = lygiai.filter((x) => x === 1).length === 1 && lygiai.every((x, i) => x <= (lygiai[i - 1] ?? 0) + 1) ? [] : lygiai;
  // Tarp paskutinio skyriaus ir poraštės nelieka kitos spalvos juostos
  const paskutinis = [...document.querySelectorAll('main > section')].at(-1);
  const tarpas = paskutinis ? Math.round(document.querySelector('.poraste')!.getBoundingClientRect().top - paskutinis.getBoundingClientRect().bottom) : 0;
  // Kiekvienas puslapis ima ir matomas nuotraukas
  const suluze = [...document.images].filter((i) => i.complete && i.src && !i.naturalWidth).map((i) => i.src);
  return { lauzyti, slinkimas: document.documentElement.scrollWidth - plotis, islenda: [...new Set(islenda)].slice(0, 6), mazi: mazi.slice(0, 8), blankus: [...blankus].slice(0, 5), antrastes, tarpas, suluze };
}, lieciamas);
const TVARKINGA = { lauzyti: [], slinkimas: 0, islenda: [], mazi: [], blankus: [], antrastes: [], tarpas: 0, suluze: [] };

/** Konsolės klaidos ir įspėjimai. */
function konsole(page: Page): string[] {
  const klaidos: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') klaidos.push(`konsolė: ${m.text()}`); });
  page.on('pageerror', (e) => klaidos.push(`skriptas: ${e.message}`));
  return klaidos;
}

for (const [width, height] of EKRANAI) {
  const lieciamas = width <= 1180;
  test.describe(`${width}×${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: lieciamas, isMobile: lieciamas });
    for (const [vardas, puslapiai] of [['visi puslapiai', PUSLAPIAI], ['kitas turinys', KITAS_TURINYS], ['komanda', [...KOMANDA, '/komanda/privatumas/']]] as const) test(vardas, async ({ page, baseURL }) => {
      const klaidos = konsole(page);
      page.on('request', (r) => { if (!r.url().startsWith(baseURL ?? '') && !/^(?:data|blob):/.test(r.url())) klaidos.push(`išorinė užklausa: ${r.url()}`); });
      for (const p of puslapiai) {
        await page.goto(p);
        await page.evaluate(() => document.fonts.ready);
        expect.soft(await patikrinti(page, lieciamas), p).toEqual(TVARKINGA);
      }
      expect(klaidos).toEqual([]);
    });
    // Tikras turinys keičiasi per /admin, todėl tikrinama tik išvaizda, o darbų puslapiai surandami iš sąrašo
    test('tikras turinys', async ({ page }) => {
      const klaidos = konsole(page);
      await page.goto('/tikras/darbai/');
      const darbai = await page.locator('.darbas a').evaluateAll((l) => l.map((a) => a.getAttribute('href') ?? ''));
      for (const p of ['/', '/darbai/', ...darbai, '/privatumas/']) {
        await page.goto(`/tikras${p}`);
        await page.evaluate(() => document.fonts.ready);
        expect.soft(await patikrinti(page, lieciamas), p).toEqual(TVARKINGA);
      }
      expect(klaidos).toEqual([]);
    });
    test('nuotraukų peržiūra', async ({ page }) => {
      const klaidos = konsole(page);
      // Labai ilgas pavadinimas su skaitikliu, trumpas ir vienintelė svetainės nuotrauka be mygtukų
      for (const [p, zingsniu] of [['/ilgas/darbas/', 0], ['', 5], ['/po-viena/darbas/', 2], ['/viena-foto/darbas/', 0]] as const) {
        if (p) {
          await page.goto(p);
          const sarasas = p === '/viena-foto/darbas/' ? undefined : page.waitForResponse(/nuotraukos\.json/);
          await page.locator('.galerija a').first().click();
          await (await sarasas)?.finished();
          if (sarasas) await expect(page.getByRole('button', { name: 'Tolesnė' })).toBeVisible();
        }
        for (let i = 0; i < zingsniu; i += 1) await page.keyboard.press('ArrowRight');
        await expect.poll(() => page.locator('.perziura img').evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
        expect.soft(await patikrinti(page, true), `${p} +${zingsniu}`).toEqual(TVARKINGA);
        const r = await page.evaluate(() => {
          const s = (z: string): DOMRect => document.querySelector(`.perziura ${z}`)!.getBoundingClientRect();
          const pav = document.querySelector<HTMLElement>('.perziura [data-pavadinimas] span')!;
          return { uzdaryti: s('[data-uzdaryti]').right <= innerWidth && s('[data-uzdaryti]').top >= 0, eiluciu: Math.round(pav.clientHeight / parseFloat(getComputedStyle(pav).lineHeight)), apacia: s('.perziura__foto').bottom <= innerHeight + 0.5, foto: s('.perziura__foto').height };
        });
        expect.soft(r, `${p} +${zingsniu}`).toMatchObject({ uzdaryti: true, apacia: true });
        expect.soft(r.eiluciu).toBeLessThanOrEqual(2);
        await expect.soft(page.locator('.perziura [data-pavadinimas][href]')).toHaveCount(zingsniu ? 1 : 0);
        expect.soft(r.foto, 'nuotraukai lieka daugiau kaip pusė lango').toBeGreaterThan(height / 2);
      }
      expect(klaidos).toEqual([]);
    });
    test('būklės puslapis', async ({ page }) => {
      // Būklės puslapis kreipiasi į „GitHub“; ilgiausi tekstai – kai svetainė nepublikuota, o domenas nepratęstas
      const klaidos = konsole(page);
      const { kitos } = await apsimesti(page, busena(0.97, { domenas: { vardas: 'augdeiva.lt', iki: '2026-08-21' } }), 'talpa');
      await page.goto('/admin/bukle/');
      await expect(page.locator('[data-isvada]')).toContainText('Svetainė neatnaujinama');
      await page.locator('summary').click();
      expect.soft(await patikrinti(page, lieciamas), '/admin/bukle/').toEqual(TVARKINGA);
      expect(kitos).toEqual([]);
      expect(klaidos).toEqual([]);
    });
  });
}

/* Siauriausiame kompiuterio lange meniu su visais punktais dar turi tilpti greta logotipo ir mygtuko */
test('antraštė su keturiais meniu punktais telpa nuo 992 px', async ({ page }) => {
  for (const width of [992, 1000, 1060, 1119, 1120, 1160]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/trys/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.meniu a')).toHaveText(['Paslaugos', 'Darbai', 'Apie mus', 'Kontaktai']);
    expect.soft(await patikrinti(page, false), `${width} px`).toEqual(TVARKINGA);
  }
});

/* Pagrindinis lankytojo veiksmas – paskambinti: mygtukas su numeriu matomas neslinkus, ar darbų yra, ar ne */
for (const [width, height] of [[390, 844], [360, 640]] as const) {
  test(`telefono mygtukas pradžioje matomas iškart: ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const p of ['/', '/be-darbu/', '/ilgas/']) {
      await page.goto(p);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('.virsus .mygtukas').first(), p).toHaveText('+370\u00a0600\u00a000001');
      await expect(page.locator('.virsus .mygtukas').first(), p).toBeInViewport({ ratio: 1 });
      // Šūkio „nuo pamatų“ telpa į vieną eilutę: iš viso trys
      expect(await page.locator('h1').evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))), p).toBe(3);
    }
  });
}

/* Telefono numeris visur toks, koks surenkamas, ir niekur neperlaužtas */
for (const width of [320, 360, 390, 768, 992, 993, 1280]) {
  test(`telefono numeris nelaužomas: ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const p of ['/', `/darbai/${id(DARBAI[0]!)}/`, '/privatumas/']) {
      await page.goto(p);
      await page.evaluate(() => document.fonts.ready);
      const numeriai = await page.locator('a[href^="tel:"]').evaluateAll((l) => l.filter((a) => a.checkVisibility()).map((a) => {
        const sritis = document.createRange();
        sritis.selectNodeContents(a);
        const eilutes = [...sritis.getClientRects()].filter((r) => r.width > 0);
        const skaiciai = (a.textContent ?? '').replace(/[^+\d]/g, '');
        return {
          adresas: a.getAttribute('href'), tekstas: !skaiciai || skaiciai === '+37060000001',
          vienojeEiluteje: Math.max(...eilutes.map((r) => r.top)) < Math.min(...eilutes.map((r) => r.bottom)),
          telpa: Math.max(...eilutes.map((r) => r.right)) <= document.documentElement.clientWidth,
        };
      }));
      expect(numeriai.length, p).toBeGreaterThan(1);
      for (const n of numeriai) expect(n, p).toEqual({ adresas: 'tel:+37060000001', tekstas: true, vienojeEiluteje: true, telpa: true });
    }
  });
}

/* Slapukų pranešimo svetainėje nėra, nes nėra ko pranešti. Jei šis testas nebepraeina, pirmiausia spręsti dėl
   pranešimo ir privatumo puslapio, o ne taisyti testą. */
test('vieši puslapiai neįrašo slapukų, nenaudoja naršyklės saugyklos ir nesikreipia į kitus serverius', async ({ page, context, baseURL }) => {
  const isorines: string[] = [];
  context.on('request', (r) => { if (!r.url().startsWith(`${baseURL}/`) && !/^(?:data|blob):/.test(r.url())) isorines.push(r.url()); });
  await page.goto('/darbai/');
  const visi = await page.locator('.darbas a').evaluateAll((l) => l.map((a) => a.getAttribute('href') ?? ''));
  expect(visi.length).toBeGreaterThan(10);
  for (const p of new Set([...PUSLAPIAI, ...visi])) {
    await page.goto(p, { waitUntil: 'networkidle' });
    const irasai = await page.evaluate(async () => ({
      slapukai: document.cookie, localStorage: Object.keys(localStorage), sessionStorage: Object.keys(sessionStorage),
      duomenuBazes: (await indexedDB.databases()).length, tarnybiniai: 'serviceWorker' in navigator ? (await navigator.serviceWorker.getRegistrations()).length : 0,
    }));
    expect.soft(irasai, p).toEqual({ slapukai: '', localStorage: [], sessionStorage: [], duomenuBazes: 0, tarnybiniai: 0 });
    // Paieškoje – visi vieši puslapiai, išskyrus klaidos
    expect.soft(await page.locator('meta[name="robots"]').count(), p).toBe(p === '/404.html' ? 1 : 0);
  }
  expect(await context.cookies()).toEqual([]);
  expect(isorines).toEqual([]);
});
