/* Kas veikia paspaudus: rūšių mygtukai, nuotraukų peržiūra, fokusas, limpantis skydas, metų sandūra – ir kas lieka be
   „JavaScript“ */
import { expect, test, type Locator, type Page, type Route } from '@playwright/test';
import { kontrastoIrankiai } from './kontrastas.ts';
import { DARBAI, id } from './pavyzdziai/darbai.mjs';

const DARBAS = `/darbai/${id(DARBAI[0]!)}/`;
const suRusimi = (r: string): string[] => DARBAI.filter((d) => d.rusys?.includes(r)).map((d) => d.pavadinimas);
const vardai = (page: Page): Promise<string[]> => page.locator('.darbas:visible .darbas__pav').allTextContents();
const perziura = (page: Page) => page.locator('.perziura');
/** Kitų darbų sąrašas siunčiamas tik pirmą kartą atidarius langą, o iki jo verčiama šio darbo ribose. Todėl prieš verčiant
    į kitą darbą palaukiama, kol langas sąrašą pritaikys: tik tada jis iš anksto siunčia `kita` – tolesnę darbo nuotrauką. */
async function atvertiSuSarasu(page: Page, kita: Locator, paspausti: () => Promise<void>): Promise<void> {
  const adresas = await kita.getAttribute('href');
  const siunciama = page.waitForRequest((r) => new URL(r.url()).pathname === adresas);
  await paspausti();
  await siunciama;
}

/** Braukimas pirštu per srities vidurį. „Chromium“ – tikras lietimas: naršyklė pati sprendžia, slinkti ar ne.
    „WebKit“ tokio nemoka, todėl siunčiami tokie patys įvykiai. */
async function braukti(page: Page, sritis: string, dx: number, dy: number): Promise<void> {
  const r = (await page.locator(sritis).first().boundingBox())!;
  const aukstis = page.viewportSize()!.height;
  const x = r.x + r.width / 2 - dx / 2;
  const y = Math.min(Math.max((Math.max(r.y, 0) + Math.min(r.y + r.height, aukstis)) / 2, 5), aukstis - 5);
  const taskai = Array.from({ length: 6 }, (_, i) => ({ x: x + (dx * i) / 5, y: y + (dy * i) / 5 }));
  if (page.context().browser()?.browserType().name() === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [taskai[0]!] });
    // Judesys trunka apie 100 ms, kaip piršto: po akimirksnio trukmės naršyklė kurį laiką nepriima paspaudimų
    for (const t of taskai.slice(1)) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [t] }); await page.waitForTimeout(20); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
    return;
  }
  await page.locator(sritis).first().evaluate((e, [a, b]) => {
    const siusti = (vardas: string, touches: unknown[], changedTouches: unknown[]): void => { e.dispatchEvent(Object.assign(new Event(vardas, { bubbles: true, cancelable: true }), { touches, changedTouches })); };
    const taskas = (t: { x: number; y: number }): unknown => ({ identifier: 1, target: e, clientX: t.x, clientY: t.y });
    siusti('touchstart', [taskas(a)], [taskas(a)]);
    siusti('touchend', [], [taskas(b)]);
  }, [taskai[0]!, taskai.at(-1)!] as const);
}

test.describe('rūšių mygtukai', () => {
  test('rūšis įrašoma į adresą ir iš jo perskaitoma; darbas randamas pagal kiekvieną savo rūšį', async ({ page }) => {
    await page.goto('/darbai/#muras');
    await expect(page.getByRole('button', { name: 'Mūras' })).toHaveAttribute('aria-pressed', 'true');
    expect((await vardai(page)).slice(0, 2)).toEqual(suRusimi('muras'));
    const rodoma = page.locator('[data-rodoma][aria-live="polite"]');
    await page.getByRole('button', { name: 'Stogai ir langai' }).click();
    await expect(rodoma).toHaveText(/^Stogai ir langai\. Rodoma: 3 darbai$/);
    expect((await vardai(page)).slice(0, 2)).toEqual(suRusimi('stogai'));
    expect(new URL(page.url()).hash).toBe('#stogai-ir-langai');
    await expect(page.getByRole('button', { name: 'Mūras' })).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', { name: 'Visi' }).click();
    expect(page.url()).toMatch(/\/darbai\/$/);
    expect((await vardai(page)).length).toBeGreaterThan(DARBAI.length);
    // Pakeistas adresas atsirenka iškart; nežinoma rūšis – rodomi visi
    await page.evaluate(() => { location.hash = '#fasadai'; });
    await expect(page.locator('.darbas:visible')).toHaveCount(1);
    // Iki kategorijas perimant vadovui adrese buvo identifikatoriai – tokios nuorodos veikia toliau
    for (const [adresas, vardas, r] of [['stogai', 'Stogai ir langai', 'stogai'], ['stogai-ir-langai', 'Stogai ir langai', 'stogai'], ['iki-raktu', 'Namas iki raktų', 'iki-raktu'], ['pamatai', 'Pamatai', 'pamatai'], ['grindys', 'Grindų betonavimas', 'grindys'], ['grindu-betonavimas', 'Grindų betonavimas', 'grindys']] as const) {
      await page.goto(`/darbai/#${adresas}`);
      await expect(page.getByRole('button', { name: vardas, exact: true }), adresas).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.atranka [aria-pressed="true"]')).toHaveCount(1);
      const rodomi = await vardai(page);
      expect(rodomi.filter((v) => v.startsWith('Pavyzdys')), adresas).toEqual(suRusimi(r));
      expect(rodomi.length).toBeLessThan(await page.locator('.darbas').count());
    }
    // Taip pat ir rūšys, kurių nebėra: jų adresas galėjo likti kieno nors žinutėje
    for (const sena of ['tokios-nera', 'tinklai', 'betonavimas', 'perdangos']) {
      await page.goto('/darbai/#muras');
      await expect(page.locator('.darbas:visible')).not.toHaveCount(await page.locator('.darbas').count());
      await page.goto(`/darbai/#${sena}`);
      await expect(page.locator('.darbas:visible'), sena).toHaveCount(await page.locator('.darbas').count());
      await expect(page.getByRole('button', { name: 'Visi' })).toHaveAttribute('aria-pressed', 'true');
    }
  });

  test('atidarius nieko neskelbiama, „Atgal“ grąžina į ankstesnį puslapį', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Visi darbai' }).click();
    await expect(page.locator('[data-rodoma]')).toHaveText('');
    for (const r of ['Pamatai', 'Namas iki raktų']) await page.getByRole('button', { name: r }).click();
    await page.goBack();
    await expect(page.locator('.virsus')).toBeVisible();
  });
});

test.describe('nuotraukų peržiūra', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('rodyklės, mygtukai, „Esc“ ir fokusas', async ({ page }) => {
    await page.goto(DARBAS);
    const nuotraukos = page.locator('.galerija a[data-nuotrauka]');
    await expect(nuotraukos).toHaveCount(4);
    await atvertiSuSarasu(page, nuotraukos.nth(2), () => nuotraukos.nth(1).click());
    const skaitiklis = page.locator('.perziura [data-skaitiklis]');
    await expect(skaitiklis).toHaveText('2 iš 4');
    await expect.poll(() => page.locator('.perziura img').evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(1000);
    await page.keyboard.press('ArrowRight');
    await page.getByRole('button', { name: 'Tolesnė' }).click();
    await expect(skaitiklis).toHaveText('4 iš 4');
    // Po paskutinės – kito darbo pirma; atgal – vėl šio paskutinė
    await page.getByRole('button', { name: 'Tolesnė' }).click();
    await expect(skaitiklis).toHaveText('1 iš 3');
    await page.getByRole('button', { name: 'Ankstesnė' }).click();
    await expect(skaitiklis).toHaveText('4 iš 4');
    // Mygtukai piršto dydžio ir telpa
    for (const b of await page.locator('.perziura button').all()) {
      const r = (await b.boundingBox())!;
      expect(r.height).toBeGreaterThanOrEqual(43.5);
      expect(r.x + r.width).toBeLessThanOrEqual(390);
    }
    await page.keyboard.press('Escape');
    await expect(perziura(page)).toBeHidden();
    await expect(nuotraukos.last()).toBeFocused();
  });

  test('naršyklės „Atgal“ uždaro langą, o ne išmeta iš darbo puslapio', async ({ page }) => {
    const kelias = (): string => new URL(page.url()).pathname;
    const istorijoje = (): Promise<unknown> => page.evaluate(() => (history.state as { perziura?: { nuo: number } } | null)?.perziura?.nuo ?? null);
    const foto = page.locator('.galerija a').first();
    await page.goto('/darbai/');
    await page.locator('.darbas a').first().click();
    await expect(foto).toBeVisible();
    await foto.click();
    await expect(perziura(page)).toBeVisible();
    await page.goBack();
    await expect(perziura(page)).toBeHidden();
    expect(kelias()).toBe(DARBAS);
    await expect(foto).toBeFocused();

    // Uždarius mygtuku ar „Esc“, perteklinio įrašo nelieka: „Atgal“ iškart grąžina į sąrašą
    for (const uzdaryti of [() => page.getByRole('button', { name: 'Uždaryti' }).click(), () => page.keyboard.press('Escape')]) {
      await foto.click();
      await expect(perziura(page)).toBeVisible();
      await uzdaryti();
      await expect(perziura(page)).toBeHidden();
      await expect.poll(istorijoje).toBeNull();
      expect(kelias()).toBe(DARBAS);
    }
    await page.goBack();
    await expect.poll(kelias).toBe('/darbai/');

    // „Pirmyn“ ir perkrovimas: langas ir istorija sutampa
    await page.goForward();
    await expect(foto).toBeVisible();
    await foto.click();
    await page.goBack();
    await expect(perziura(page)).toBeHidden();
    await page.goForward();
    // Skaitiklio tekstas lieka ir uždarius, todėl tikrinamas pats langas
    await expect(perziura(page)).toBeVisible();
    await expect.poll(istorijoje).toBe(0);
    await page.reload();
    await expect(perziura(page).locator('[data-skaitiklis]')).toHaveText('1 iš 4');
    await page.getByRole('button', { name: 'Uždaryti' }).click();
    await expect.poll(istorijoje).toBeNull();
    await page.goBack();
    await expect.poll(kelias).toBe('/darbai/');
  });
});

for (const kaip of ['mygtuku', '„Esc“', '„Atgal“']) {
  test(`uždarius peržiūrą ${kaip}, puslapis lieka ties paskutine žiūrėta nuotrauka`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    await page.goto(DARBAS);
    await page.locator('.galerija a').first().click();
    for (let i = 0; i < 3; i += 1) await page.getByRole('button', { name: 'Tolesnė' }).click();
    await expect(perziura(page).locator('[data-skaitiklis]')).toHaveText('4 iš 4');
    if (kaip === 'mygtuku') await page.getByRole('button', { name: 'Uždaryti' }).click(); else if (kaip === '„Esc“') await page.keyboard.press('Escape'); else await page.goBack();
    await expect(perziura(page)).toBeHidden();
    await expect.poll(() => page.evaluate(() => [history.state, history.scrollRestoration])).toEqual([null, 'auto']);
    const paskutine = page.locator('.galerija a').last();
    await expect(paskutine).toBeFocused();
    await expect(paskutine).toBeInViewport({ ratio: 0.9 });
  });
}

test.describe('peržiūra per visus darbus', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const pav = (page: Page) => perziura(page).locator('[data-pavadinimas]');
  const nr = (page: Page) => perziura(page).locator('[data-skaitiklis]');
  const tolesne = (page: Page) => page.getByRole('button', { name: 'Tolesnė' });
  const foto = (page: Page) => page.locator('.galerija a').first();
  const kelias = (page: Page): string => new URL(page.url()).pathname;
  /** Iš sąrašo – į darbą; palaukiama, kol įsikels ir puslapio skriptai: iki tol nuotrauka atsidaro kaip paprasta nuoroda. */
  const iDarba = async (page: Page, kuris: 'first' | 'last'): Promise<void> => {
    await page.locator('.darbas a')[kuris]().click();
    await page.waitForURL(/\/darbai\/./);
  };
  const uzdarytas = async (page: Page): Promise<void> => {
    await expect(perziura(page)).toBeHidden();
    await expect.poll(() => page.evaluate(() => history.state as unknown)).toBeNull();
  };
  const atverti = async (page: Page, adresas: string): Promise<void> => {
    await page.goto(adresas);
    await foto(page).click();
    await expect(perziura(page)).toBeVisible();
  };

  test('darbai po vieną nuotrauką: eilė ratu, kito darbo pavadinimas – nuoroda į jį', async ({ page }) => {
    await page.goto('/po-viena/darbai/');
    const visi = await vardai(page);
    const adresai = await page.locator('.darbas a').evaluateAll((e) => e.map((a) => a.getAttribute('href')!));
    expect(visi).toHaveLength(8);
    await atverti(page, adresai[2]!);
    await expect(pav(page)).toHaveText(visi[2]!);
    await expect(pav(page)).not.toHaveAttribute('href');
    await expect(perziura(page).locator('[aria-live="polite"]')).toContainText(visi[2]!);
    for (const i of [3, 4, 5, 6, 7, 0, 1]) {
      await tolesne(page).click();
      await expect(pav(page)).toHaveText(visi[i]!);
      await expect(pav(page)).toHaveAttribute('href', adresai[i]!);
      await expect(nr(page), '„1 iš 1“ nerodoma').toHaveText('');
      await expect(perziura(page).locator('img')).toHaveAttribute('alt', `${visi[i]}, 1 nuotrauka`);
    }
    await tolesne(page).click();
    await expect(pav(page)).toHaveText(visi[2]!);
    await expect(pav(page)).not.toHaveAttribute('href');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(pav(page)).toHaveText(visi[0]!);
    await pav(page).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(visi[0]!);
  });

  test('ir su viena, ir su keliomis nuotraukomis; uždarius ties kitu darbu puslapis lieka, kur buvo', async ({ page }) => {
    await page.goto('/du/darbai/');
    const visi = await vardai(page);
    await page.setViewportSize({ width: 390, height: 500 });
    await iDarba(page, 'last');
    await expect(page.locator('.galerija a')).toHaveCount(3);
    const nuo = page.locator('.galerija a').nth(1);
    await nuo.scrollIntoViewIfNeeded();
    for (const [i, uzdaryti] of [() => page.getByRole('button', { name: 'Uždaryti' }).click(), () => page.keyboard.press('Escape'), () => page.goBack()].entries()) {
      const vieta = await page.evaluate(() => scrollY);
      if (i) await nuo.click(); else await atvertiSuSarasu(page, page.locator('.galerija a').nth(2), () => nuo.click());
      await expect(nr(page)).toHaveText('2 iš 3');
      await tolesne(page).click();
      await expect(nr(page)).toHaveText('3 iš 3');
      await tolesne(page).click();
      await expect(pav(page)).toHaveText(visi[0]!);
      await expect(nr(page)).toHaveText('');
      await uzdaryti();
      await expect(perziura(page)).toBeHidden();
      await expect(nuo).toBeFocused();
      await expect.poll(() => page.evaluate(() => [history.state, history.scrollRestoration])).toEqual([null, 'auto']);
      expect(await page.evaluate(() => scrollY)).toBe(vieta);
    }
  });

  test('istorija: po penkių nuotraukų vienas „Atgal“ uždaro, antras grąžina į sąrašą; perkrovus – ta pati nuotrauka', async ({ page }) => {
    await page.goto('/du/darbai/');
    const visi = await vardai(page);
    await iDarba(page, 'last');
    const darbas = kelias(page);
    await atvertiSuSarasu(page, page.locator('.galerija a').nth(1), () => foto(page).click());
    await expect(nr(page)).toHaveText('1 iš 3');
    for (const laukiama of ['2 iš 3', '3 iš 3', '', '1 iš 3', '2 iš 3', '3 iš 3', '']) {
      await tolesne(page).click();
      await expect(nr(page)).toHaveText(laukiama);
    }
    await expect(pav(page)).toHaveText(visi[0]!);
    await page.reload();
    await expect(perziura(page)).toBeVisible();
    await expect(pav(page)).toHaveText(visi[0]!);
    await expect.poll(() => perziura(page).locator('img').evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
    await page.goBack();
    await expect(perziura(page)).toBeHidden();
    expect(kelias(page)).toBe(darbas);
    await page.goForward();
    await expect(pav(page)).toHaveText(visi[0]!);
    await expect(perziura(page)).toBeVisible();
    await page.goBack();
    await expect(perziura(page)).toBeHidden();
    await page.goBack();
    await expect.poll(() => kelias(page)).toBe('/du/darbai/');
  });

  test('perkrovus, kai nuotraukos nebėra, – be klaidų, ties šio darbo pirmąja', async ({ page }) => {
    const klaidos: string[] = [];
    page.on('pageerror', (e) => klaidos.push(e.message));
    await atverti(page, '/du/darbas/');
    // Ir ankstesnės svetainės versijos įrašas (skaičius)
    for (const perziuraBuvo of [{ nuo: 7, darbas: '/darbai/istrintas/', nuotrauka: '/nuotraukos/nera.webp' }, { nuo: 0, darbas: '/du/darbai/istrintas/', nuotrauka: '' }, 3]) {
      await page.evaluate((p) => history.replaceState({ perziura: p }, ''), perziuraBuvo);
      await page.reload();
      await expect(perziura(page)).toBeVisible();
      await expect(pav(page)).not.toHaveAttribute('href');
      await expect.poll(() => perziura(page).locator('img').evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
    }
    await page.goBack();
    await expect(perziura(page)).toBeHidden();
    expect(klaidos).toEqual([]);
  });

  test('sąrašas siunčiamas tik atidarius ir vieną kartą, iš anksto – tik tolesnė nuotrauka', async ({ page }) => {
    const siusta: string[] = [];
    page.on('request', (r) => siusta.push(new URL(r.url()).pathname));
    const sarasai = (): number => siusta.filter((x) => x.endsWith('nuotraukos.json')).length;
    await page.goto('/po-viena/darbas/');
    await page.waitForLoadState('networkidle');
    expect(sarasai()).toBe(0);
    siusta.length = 0;
    await foto(page).click();
    await expect(tolesne(page)).toBeVisible();
    await page.waitForLoadState('networkidle');
    const pirma = await foto(page).getAttribute('href');
    const kitos = siusta.filter((x) => x.startsWith('/nuotraukos/') && x !== pirma);
    expect(new Set(kitos).size).toBe(1);
    await tolesne(page).click();
    await expect(perziura(page).locator('img')).toHaveAttribute('src', kitos[0]!);
    await page.keyboard.press('Escape');
    await expect(perziura(page)).toBeHidden();
    await foto(page).click();
    await expect(tolesne(page)).toBeVisible();
    expect(sarasai()).toBe(1);
  });

  for (const [kaip, atsakyti] of [
    ['ryšys nutrūko', (r: Route) => r.abort()],
    ['failo nėra', (r: Route) => r.fulfill({ status: 404, body: 'nėra' })],
    ['failas sugadintas', (r: Route) => r.fulfill({ contentType: 'application/json', body: '[{"adresas":' })],
    ['kitas pavidalas', (r: Route) => r.fulfill({ json: { darbai: [] } })],
    ['atsakymo nesulaukta', () => { /* lieka kaboti */ }],
  ] as const) {
    test(`sąrašo negauta (${kaip}): peržiūra veikia šio darbo ribose, be klaidų`, async ({ page }) => {
      const klaidos: string[] = [];
      page.on('pageerror', (e) => klaidos.push(e.message));
      // Apie nepavykusią užklausą naršyklė praneša pati – to uždrausti negalima
      page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|nuotraukos\.json/.test(`${m.text()} ${m.location().url}`)) klaidos.push(m.text()); });
      await page.route('**/nuotraukos.json', atsakyti);
      await page.goto('/du/darbai/');
      await iDarba(page, 'last');
      await foto(page).click();
      for (const laukiama of ['2 iš 3', '3 iš 3', '1 iš 3']) {
        await tolesne(page).click();
        await expect(nr(page)).toHaveText(laukiama);
      }
      await page.keyboard.press('Escape');
      await uzdarytas(page);
      // Darbas su viena nuotrauka: ji rodoma, vartyti nėra ko
      await atverti(page, '/po-viena/darbas/');
      await expect.poll(() => perziura(page).locator('img').evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
      await expect(tolesne(page)).toBeHidden();
      await page.keyboard.press('ArrowRight');
      await expect(pav(page)).not.toHaveAttribute('href');
      if (kaip !== 'atsakymo nesulaukta') {
        // Ryšiui atsiradus, kitą kartą atidarius sąrašas gaunamas
        await page.unroute('**/nuotraukos.json');
        await page.keyboard.press('Escape');
        await uzdarytas(page);
        await foto(page).click();
        await expect(tolesne(page)).toBeVisible();
      }
      expect(klaidos).toEqual([]);
    });
  }

  test('perbraukus dar nesulaukus sąrašo, jam atėjus rodomas kitas darbas; uždarius – nebe', async ({ page }) => {
    let atiduoti: (() => void)[] = [];
    await page.route('**/nuotraukos.json', async (r) => { await new Promise<void>((g) => { atiduoti.push(g); }); await r.continue(); });
    const sulaukti = async (): Promise<void> => { await expect.poll(() => atiduoti.length).toBe(1); atiduoti.forEach((g) => g()); atiduoti = []; };
    await page.goto('/po-viena/darbai/');
    const visi = await vardai(page);
    await iDarba(page, 'first');
    const adresas = page.url();
    await foto(page).tap();
    await expect(perziura(page)).toBeVisible();
    await braukti(page, '.perziura__foto', -150, 0);
    await expect(pav(page)).toHaveText(visi[0]!);
    await sulaukti();
    await expect(pav(page)).toHaveText(visi[1]!);
    await page.keyboard.press('Escape');
    await uzdarytas(page);
    await page.goto(adresas);
    await foto(page).tap();
    await braukti(page, '.perziura__foto', -150, 0);
    await page.keyboard.press('Escape');
    await uzdarytas(page);
    await sulaukti();
    await foto(page).tap();
    await expect(tolesne(page)).toBeVisible();
    await expect(pav(page)).toHaveText(visi[0]!);
  });

  test('braukimas lange: tarp darbo nuotraukų ir iš darbo į darbą; vertikalus ir priartinus – nieko', async ({ page }) => {
    await page.goto('/du/darbai/');
    const visi = await vardai(page);
    await iDarba(page, 'last');
    await atvertiSuSarasu(page, page.locator('.galerija a').nth(1), () => foto(page).tap());
    await expect(nr(page)).toHaveText('1 iš 3');
    await expect(tolesne(page)).toBeVisible();
    const sritis = '.perziura__foto';
    for (const [dx, laukiama] of [[-150, '2 iš 3'], [-60, '3 iš 3'], [-150, ''], [-150, '1 iš 3'], [150, ''], [150, '3 iš 3'], [150, '2 iš 3']] as const) {
      await braukti(page, sritis, dx, 10);
      await expect(nr(page)).toHaveText(laukiama);
      await expect(pav(page)).toHaveText(laukiama ? visi[1]! : visi[0]!);
    }
    for (const [dx, dy] of [[0, -200], [0, 200], [-60, -200], [20, 0], [-30, 5], [0, 0]] as const) await braukti(page, sritis, dx, dy);
    await expect(nr(page)).toHaveText('2 iš 3');
    await page.evaluate(() => Object.defineProperty(visualViewport, 'scale', { configurable: true, value: 2 }));
    await braukti(page, sritis, -150, 0);
    await expect(nr(page)).toHaveText('2 iš 3');
    await page.evaluate(() => Object.defineProperty(visualViewport, 'scale', { configurable: true, value: 1 }));
    await braukti(page, sritis, -150, 0);
    await expect(nr(page)).toHaveText('3 iš 3');
    // Iškart po braukimo paspaudimai priimami
    await page.getByRole('button', { name: 'Ankstesnė' }).tap();
    await expect(nr(page)).toHaveText('2 iš 3');
    await braukti(page, sritis, 150, 0);
    await page.getByRole('button', { name: 'Uždaryti' }).tap();
    await expect(perziura(page)).toBeHidden();
  });

  test('darbo puslapyje: nuorodos į gretimus darbus ratu, per pirmąją nuotrauką – ir braukiant', async ({ page }) => {
    await page.goto('/po-viena/darbai/');
    const visi = await vardai(page);
    const h1 = page.getByRole('heading', { level: 1 });
    await iDarba(page, 'first');
    await expect(h1).toHaveText(visi[0]!);
    await page.getByRole('link', { name: `Kitas darbas: ${visi[1]}`, exact: true }).click();
    await expect(h1).toHaveText(visi[1]!);
    await page.getByRole('link', { name: `Ankstesnis darbas: ${visi[0]}`, exact: true }).click();
    await expect(h1).toHaveText(visi[0]!);
    const sritis = '.galerija a';
    await braukti(page, sritis, -150, 10);
    await expect(h1).toHaveText(visi[1]!);
    for (const i of [0, 7]) {
      await braukti(page, sritis, 150, 10);
      await expect(h1).toHaveText(visi[i]!);
    }
    // Slenkant puslapį, trumpai ar įstrižai krustelėjus – lieka tas pats darbas
    for (const [dx, dy] of [[0, -250], [0, 150], [-90, -120], [50, 0], [-80, 60]] as const) await braukti(page, sritis, dx, dy);
    await page.evaluate(() => Object.defineProperty(visualViewport, 'scale', { configurable: true, value: 2 }));
    await braukti(page, sritis, -150, 0);
    await page.waitForTimeout(200);
    await expect(h1).toHaveText(visi[7]!);
    await expect(perziura(page)).toBeHidden();
    // Paspaudus – kaip visada, peržiūra
    await page.evaluate(() => scrollTo(0, 0));
    await foto(page).tap();
    await expect(perziura(page)).toBeVisible();
  });

  test('slenkant pirštu per pirmąją nuotrauką puslapis slenka', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'tikrą lietimą imituoja tik „Chromium“');
    await page.goto('/po-viena/darbas/');
    const buvo = kelias(page);
    await braukti(page, '.galerija a', 15, -200);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
    expect(kelias(page)).toBe(buvo);
  });

  test('svetainėje vienas darbas su viena nuotrauka: nei mygtukų, nei nuorodų, braukimas nieko nedaro', async ({ page }) => {
    const siusta: string[] = [];
    page.on('request', (r) => siusta.push(r.url()));
    await page.goto('/viena-foto/darbas/');
    await expect(page.locator('.gretimi')).toHaveCount(0);
    await braukti(page, '.galerija a', -150, 0);
    await foto(page).tap();
    await expect(perziura(page)).toBeVisible();
    await expect(perziura(page).locator('.perziura__apacia')).toBeHidden();
    const src = await perziura(page).locator('img').getAttribute('src');
    for (const dx of [-150, 150]) await braukti(page, '.perziura__foto', dx, 0);
    await page.keyboard.press('ArrowRight');
    await expect(perziura(page).locator('img')).toHaveAttribute('src', src!);
    await expect(nr(page)).toHaveText('');
    expect(siusta.filter((x) => x.includes('nuotraukos.json'))).toEqual([]);
    expect(kelias(page)).toBe('/viena-foto/darbas/');
  });
});

test('pradžios nuotrauka veda į darbą – ir paspaudus ją pačią, ir užrašą', async ({ page }) => {
  for (const kur of ['.virsus__nuotrauka img', '.virsus__nuotrauka figcaption a']) {
    await page.goto('/');
    const r = (await page.locator(kur).boundingBox())!;
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(DARBAI[0]!.pavadinimas);
  }
});

test('meniu ir mygtukas „Žiūrėti darbus“ nuveda prie skyriaus, antraštė jo neuždengia', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  for (const [nuoroda, skyrius] of [['Paslaugos', '#paslaugos'], ['Žiūrėti darbus', '#darbai'], ['Apie mus', '#apie'], ['Kontaktai', '#kontaktai']] as const) {
    await page.getByRole('link', { name: nuoroda, exact: true }).click();
    const virsus = page.locator(skyrius).getByRole('heading', { level: 2 });
    await expect(virsus).toBeInViewport({ ratio: 1 });
    await expect.poll(async () => (await virsus.boundingBox())!.y, nuoroda).toBeGreaterThan(68);
  }
  await page.goto('/privatumas/');
  await page.getByRole('navigation').getByRole('link', { name: 'Paslaugos' }).click();
  await expect(page.locator('#paslaugos h2')).toBeInViewport({ ratio: 1 });
});

test('kompiuteryje faktų skydas limpa po antrašte, o aukštesnis už langą – apačia', async ({ page }) => {
  const mygtukas = page.locator('.faktai .mygtukas').last();
  const slinkti = (): Promise<void> => page.locator('.galerija a').last().evaluate((e) => e.scrollIntoView({ block: 'end', behavior: 'instant' }));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(DARBAS);
  await slinkti();
  const [skydas, antraste] = [(await page.locator('.faktai').boundingBox())!, (await page.locator('.antraste').boundingBox())!];
  expect(skydas.y - antraste.y - antraste.height).toBeGreaterThan(8);
  await expect(mygtukas).toBeInViewport({ ratio: 1 });
  // Labai ilgas aprašas: mygtukai vis tiek matomi
  await page.locator('.faktai > p').first().evaluate((e) => { for (let i = 0; i < 4; i += 1) e.after(e.cloneNode(true)); });
  await page.setViewportSize({ width: 1280, height: 600 });
  await slinkti();
  await expect(mygtukas).toBeInViewport({ ratio: 1 });
  // Planšetėje – viena skiltis, niekas nelimpa
  await page.setViewportSize({ width: 820, height: 1100 });
  expect(await page.locator('.faktai').evaluate((e) => getComputedStyle(e).position)).toBe('static');
});

/* Fokusas matomas visur: rėmelio ir fono kontrastas – ne mažesnis kaip 3:1 */
test('fokuso rėmelis įžiūrimas ir šviesiame, ir tamsiame fone', async ({ page }) => {
  await page.addInitScript(kontrastoIrankiai);
  for (const p of ['/', '/be-darbu/', '/darbai/', DARBAS, '/privatumas/', '/404.html']) {
    await page.goto(p);
    await page.keyboard.press('Tab');
    const blankus = await page.evaluate(() => {
      const rasti: string[] = [];
      for (const e of document.querySelectorAll<HTMLElement>('a, button')) {
        if (!e.checkVisibility()) continue;
        e.focus({ preventScroll: true });
        const s = getComputedStyle(e);
        const santykis = window.kontrastas.suFonu(s.outlineColor, e.matches('.praleisti') ? document.querySelector('.antraste') : e.parentElement);
        if (s.outlineStyle !== 'solid' || parseFloat(s.outlineWidth) < 3 || santykis < 3) rasti.push(`${e.className || e.tagName} „${(e.textContent ?? '').trim().slice(0, 30)}“: ${s.outlineStyle} ${s.outlineWidth} ${santykis.toFixed(2)}`);
      }
      return rasti;
    });
    expect.soft(blankus, p).toEqual([]);
  }
});

/* Bandomoji svetainė sukurta 2026-12-31 (tests/kurti.mjs) – kaip tikroji, kurios per šventes niekas nepublikuoja */
test('metų sandūra: patirtis ir poraštės metai pasikeičia be naujo publikavimo', async ({ page }) => {
  const patirtis = page.locator('[data-patirtis-nuo]');
  const metai = page.locator('[data-metai]');
  await page.clock.setFixedTime(new Date('2026-12-31T23:59:30+02:00'));
  for (const p of ['/', '/vienas-faktas/']) {
    await page.goto(p);
    await expect(patirtis).toHaveText('16 metų patirtis');
    await expect(metai).toHaveText('2026');
  }
  // Puslapis liko atidarytas per vidurnaktį
  await page.clock.setFixedTime(new Date('2027-01-01T00:00:10+02:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(patirtis).toHaveText('17 metų patirtis');
  await expect(metai).toHaveText('2027');
  // Skaičiuojama Lietuvos laiku: Londone – dar gruodžio 31-oji, 22.30
  await page.clock.setFixedTime(new Date('2026-12-31T22:30:00Z'));
  await page.goto('/');
  await expect(patirtis).toHaveText('17 metų patirtis');
  // Po kelerių metų – taip pat, o blogai nustatytas laikrodis nieko nesugadina
  await page.clock.setFixedTime(new Date('2030-06-01T12:00:00+03:00'));
  await page.goto('/');
  await expect(patirtis).toHaveText('20 metų patirtis');
  await page.clock.setFixedTime(new Date('2015-01-01T12:00:00+02:00'));
  await page.goto('/');
  await expect(patirtis).toHaveText('16 metų patirtis');
  await expect(metai).toHaveText('2026');
});

test.describe('be „JavaScript“', () => {
  test.use({ javaScriptEnabled: false });
  test('matomi visi darbai be rūšių mygtukų, patirtis ir metai, nuotraukos atsidaro', async ({ page }) => {
    await page.goto('/');
    expect(await vardai(page)).toHaveLength(6);
    await expect(page.locator('[data-patirtis-nuo]')).toHaveText('16 metų patirtis');
    await expect(page.locator('[data-metai]')).toHaveText('2026');
    await page.goto('/darbai/#muras');
    await expect(page.locator('.atranka')).toBeHidden();
    expect((await vardai(page)).length).toBeGreaterThan(DARBAI.length);
    await page.goto(DARBAS);
    await page.locator('.galerija a').first().click();
    expect(page.url()).toMatch(/\/nuotraukos\/[0-9a-f]+-\d+\.webp$/);
  });
});

test('kol darbų nėra: namo ženklas vietoje nuotraukos, skambinti ir rašyti galima, į darbus niekas neveda', async ({ page }) => {
  await page.goto('/be-darbu/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Statome nuo pamatų iki raktų');
  await expect(page.locator('figure, .darbai, a[href^="/darbai/"], a[href="#darbai"]')).toHaveCount(0);
  await expect(page.locator('.virsus__faktai li')).toHaveCount(3);
  await expect(page.locator('.virsus a[href="tel:+37060000001"]')).toBeVisible();
  await expect(page.locator('.virsus a[href^="mailto:"]')).toBeVisible();
  await page.goto('/be-darbu/darbai/');
  await expect(page.getByText('Atliktų darbų nuotraukos bus įkeltos netrukus.')).toBeVisible();
  await expect(page.locator('.kontaktai__telefonas')).toBeVisible();
});
