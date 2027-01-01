/* Kas veikia paspaudus: rūšių mygtukai, nuotraukų peržiūra, fokusas, limpantis skydas, metų sandūra – ir kas lieka be
   „JavaScript“ */
import { expect, test, type Page } from '@playwright/test';
import { kontrastoIrankiai } from './kontrastas.ts';
import { DARBAI, id } from './pavyzdziai/darbai.mjs';

const DARBAS = `/darbai/${id(DARBAI[0]!)}/`;
const suRusimi = (r: string): string[] => DARBAI.filter((d) => d.rusys?.includes(r)).map((d) => d.pavadinimas);
const vardai = (page: Page): Promise<string[]> => page.locator('.darbas:visible .darbas__pav').allTextContents();
const perziura = (page: Page) => page.locator('.perziura');

test.describe('rūšių mygtukai', () => {
  test('rūšis įrašoma į adresą ir iš jo perskaitoma; darbas randamas pagal kiekvieną savo rūšį', async ({ page }) => {
    await page.goto('/darbai/#muras');
    await expect(page.getByRole('button', { name: 'Mūras' })).toHaveAttribute('aria-pressed', 'true');
    expect((await vardai(page)).slice(0, 2)).toEqual(suRusimi('muras'));
    const rodoma = page.locator('[data-rodoma][aria-live="polite"]');
    await page.getByRole('button', { name: 'Stogai ir langai' }).click();
    await expect(rodoma).toHaveText(/^Stogai ir langai\. Rodoma: 3 darbai$/);
    expect((await vardai(page)).slice(0, 2)).toEqual(suRusimi('stogai'));
    expect(new URL(page.url()).hash).toBe('#stogai');
    await expect(page.getByRole('button', { name: 'Mūras' })).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', { name: 'Visi' }).click();
    expect(page.url()).toMatch(/\/darbai\/$/);
    expect((await vardai(page)).length).toBeGreaterThan(DARBAI.length);
    // Pakeistas adresas atsirenka iškart; nežinoma rūšis – rodomi visi
    await page.evaluate(() => { location.hash = '#fasadai'; });
    await expect(page.locator('.darbas:visible')).toHaveCount(1);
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
    await nuotraukos.nth(1).click();
    const skaitiklis = page.locator('.perziura [data-skaitiklis]');
    await expect(skaitiklis).toHaveText('2 iš 4');
    await expect.poll(() => page.locator('.perziura img').evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(1000);
    await page.keyboard.press('ArrowRight');
    await page.getByRole('button', { name: 'Tolesnė' }).click();
    await expect(skaitiklis).toHaveText('4 iš 4');
    await page.getByRole('button', { name: 'Tolesnė' }).click();
    await expect(skaitiklis).toHaveText('1 iš 4');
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
    const istorijoje = (): Promise<unknown> => page.evaluate(() => (history.state as { perziura?: number } | null)?.perziura ?? null);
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
    await page.getByRole('button', { name: 'Ankstesnė' }).click();
    await expect(perziura(page).locator('[data-skaitiklis]')).toHaveText('4 iš 4');
    if (kaip === 'mygtuku') await page.getByRole('button', { name: 'Uždaryti' }).click(); else if (kaip === '„Esc“') await page.keyboard.press('Escape'); else await page.goBack();
    await expect(perziura(page)).toBeHidden();
    await expect.poll(() => page.evaluate(() => [history.state, history.scrollRestoration])).toEqual([null, 'auto']);
    const paskutine = page.locator('.galerija a').last();
    await expect(paskutine).toBeFocused();
    await expect(paskutine).toBeInViewport({ ratio: 0.9 });
  });
}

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
  await expect(page.getByText('Atliktų objektų nuotraukos bus įkeltos netrukus.')).toBeVisible();
  await expect(page.locator('.kontaktai__telefonas')).toBeVisible();
});
