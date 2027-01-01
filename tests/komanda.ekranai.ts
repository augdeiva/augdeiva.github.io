/* Skyrius „Mūsų komanda“: išdėstymas pagal žmonių skaičių ir ekrano plotį, nuotraukos ir inicialai. Ar niekas neišlenda, ar
   įskaitoma, ar žodžiai nelaužomi – isvaizda.ekranai.ts. */
import { expect, test, type Page } from '@playwright/test';
import { ZMONES } from './pavyzdziai/zmones.mjs';

/** Skyriaus dalių vietos, suapvalintos iki 1 px. */
const isdestymas = (page: Page) => page.evaluate(() => {
  const r = (e: Element): { x: number; y: number; w: number; h: number; apacia: number } => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y + scrollY), w: Math.round(b.width), h: Math.round(b.height), apacia: Math.round(b.bottom + scrollY) }; };
  const s = document.querySelector('#komanda') as HTMLElement;
  return {
    antraste: r(s.querySelector('h2') as Element),
    nariai: [...s.querySelectorAll('.narys')].map(r),
    portretai: [...s.querySelectorAll('.portretas')].map(r),
    tekstai: [...s.querySelectorAll('.narys__tekstas')].map(r),
  };
});
const stulpeliu = (d: { x: number }[]): number => new Set(d.map((n) => n.x)).size;
async function atverti(page: Page, variantas: string, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(`/${variantas}/`);
  await page.evaluate(() => document.fonts.ready);
}

test('telefone – eilutės su portretu kairėje, planšetėje – trys stulpeliai, kompiuteryje – penki', async ({ page }) => {
  for (const width of [320, 390, 767]) {
    await atverti(page, 'komanda', width);
    const d = await isdestymas(page);
    expect(stulpeliu(d.nariai), `${width} px`).toBe(1);
    for (const [i, p] of d.portretai.entries()) {
      expect([p.w, p.h]).toEqual([96, 120]);
      const t = d.tekstai[i]!;
      expect(t.x, 'tekstas – dešinėje').toBe(p.x + p.w + 16);
      expect(Math.abs((t.y + t.apacia) / 2 - (p.y + p.apacia) / 2), 'ties portreto viduriu').toBeLessThanOrEqual(1);
    }
  }
  for (const [width, kiek] of [[768, 3], [820, 3], [991, 3], [992, 5], [1280, 5], [1920, 5]] as const) {
    await atverti(page, 'komanda', width);
    const d = await isdestymas(page);
    expect(stulpeliu(d.nariai), `${width} px`).toBe(kiek);
    expect(d.antraste.apacia, 'antraštė – virš žmonių').toBeLessThan(d.nariai[0]!.y);
    for (const [i, t] of d.tekstai.entries()) expect(t.y, 'tekstas – po portretu').toBeGreaterThan(d.portretai[i]!.apacia);
  }
  // Septyni: antra eilė – kairėje, tokio pat pločio
  await atverti(page, 'komanda-septyni', 1280);
  const { nariai } = await isdestymas(page);
  expect(nariai.slice(5).map((n) => [n.x, n.w])).toEqual(nariai.slice(0, 2).map((n) => [n.x, n.w]));
  expect(nariai[5]!.y).toBeGreaterThan(nariai[4]!.apacia);
});

test('iki trijų žmonių kompiuteryje – antraštė kairėje, ties pirmosios nuotraukos viršumi', async ({ page }) => {
  for (const [variantas, kiek] of [['komanda-vienas', 1], ['komanda-du', 2], ['komanda-ilgi-trys', 3]] as const) {
    for (const width of [992, 1280, 1920]) {
      await atverti(page, variantas, width);
      const d = await isdestymas(page);
      expect(stulpeliu(d.nariai), `${variantas}, ${width} px`).toBe(kiek);
      expect(d.antraste.x + d.antraste.w).toBeLessThan(d.nariai[0]!.x);
      expect(Math.abs(d.antraste.y - d.nariai[0]!.y)).toBeLessThanOrEqual(1);
      // Skyrių turinys prasideda vienoje linijoje
      expect(d.nariai[0]!.x).toBe(await page.locator('#paslaugos .ribos > *').nth(1).evaluate((e) => Math.round(e.getBoundingClientRect().x)));
    }
  }
});

test('inicialų lentelė – kaip portretas; be nuotraukų – tik vardai; kirptos nuotraukos užpildo rėmelį', async ({ page }) => {
  for (const width of [320, 820, 1280]) {
    await atverti(page, 'komanda-dalis', width);
    const d = await isdestymas(page);
    expect(d.portretai).toHaveLength(5);
    expect(new Set(d.portretai.map((p) => `${p.w}×${p.h}`)).size, `${width} px`).toBe(1);
    await expect(page.locator('.portretas--inicialai')).toHaveText(['VP', 'PP']);
    await expect(page.locator('.portretas--inicialai').first()).toHaveAttribute('aria-hidden', 'true');

    await atverti(page, 'komanda-be-nuotrauku', width);
    await expect(page.locator('#komanda img, #komanda .portretas')).toHaveCount(0);
    await expect(page.locator('#komanda h3')).toHaveText(ZMONES.slice(0, 5).map((z) => z.vardas));
    const be = await isdestymas(page);
    for (const [i, t] of be.tekstai.entries()) expect([t.x, t.w], 'vietos nuotraukai nepalikta').toEqual([be.nariai[i]!.x, be.nariai[i]!.w]);

    await atverti(page, 'komanda-proporcijos', width);
    const foto = await page.locator('.portretas').evaluateAll((l) => l.map((e) => { const [a, b] = [e.getBoundingClientRect(), (e.firstElementChild as Element).getBoundingClientRect()]; return [b.width - a.width, b.height - a.height, a.width / a.height]; }));
    expect(foto).toHaveLength(5);
    for (const [w, h, santykis] of foto) { expect(Math.abs(w!) + Math.abs(h!)).toBeLessThan(0.1); expect(santykis).toBeCloseTo(0.8, 2); }
  }
});

test('nuotraukos: tekstas šalia, todėl alt tuščias; neatsidaro; siunčiama tik reikiamo dydžio', async ({ browser, baseURL }) => {
  for (const [width, deviceScaleFactor, laukiama] of [[390, 1, 320], [390, 3, 320], [820, 1, 320], [820, 2, 640], [1280, 1, 320], [1280, 2, 640]] as const) {
    const context = await browser.newContext({ baseURL: baseURL ?? '', viewport: { width, height: 800 }, deviceScaleFactor });
    const page = await context.newPage();
    const siusta: string[] = [];
    page.on('request', (r) => { if (r.url().includes('-portretas-')) siusta.push(r.url()); });
    await page.goto('/komanda/');
    const foto = page.locator('#komanda img');
    await expect(foto).toHaveCount(5);
    for (const f of await foto.all()) {
      await f.scrollIntoViewIfNeeded();
      await expect.poll(() => f.evaluate((e: HTMLImageElement) => /-portretas-(\d+)\.webp$/.exec(e.currentSrc)?.[1]), `${width} px, ${deviceScaleFactor}×`).toBe(String(laukiama));
      for (const [k, v] of [['alt', ''], ['width', '640'], ['height', '800'], ['loading', 'lazy']] as const) await expect(f).toHaveAttribute(k, v);
    }
    expect(new Set(siusta).size, 'po vieną failą žmogui').toBe(5);
    await expect(page.locator('#komanda a, #komanda button, #komanda [data-nuotrauka]')).toHaveCount(0);
    await context.close();
  }
});

test('įsikeliant nuotraukoms, puslapis nešokinėja', async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== 'chromium', 'poslinkius matuoja tik „Chromium“');
  for (const [width, height] of [[390, 844], [820, 1180], [1280, 800]] as const) {
    // Kiekvienam pločiui – naujas puslapis: lango dydžio keitimas irgi skaitomas poslinkiu
    const context = await browser.newContext({ baseURL: baseURL ?? '', viewport: { width, height } });
    const page = await context.newPage();
    await page.route('**/*-portretas-*', async (r) => { await new Promise((g) => { setTimeout(g, 300); }); await r.continue(); });
    await page.goto('/komanda/#komanda');
    await page.evaluate(() => { const w = window as unknown as { cls: number }; w.cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { value: number }[]) w.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    for (const f of await page.locator('#komanda img').all()) { await f.scrollIntoViewIfNeeded(); await expect.poll(() => f.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true); }
    expect(await page.evaluate(() => (window as unknown as { cls: number }).cls), `${width} px`).toBe(0);
    await context.close();
  }
});

test('gretimų skyrių fonai skiriasi, kad ir kurių skyrių nėra', async ({ page }) => {
  for (const [v, laukiami] of [
    ['komanda', ['darbai', 'apie', 'komanda']], ['komanda-septyni', ['apie', 'komanda']], ['komanda-proporcijos', ['darbai', 'komanda']], ['komanda-vienas-be', ['komanda']],
  ] as const) {
    await page.goto(`/${v}/`);
    const skyriai = await page.locator('main > section').evaluateAll((l) => l.map((e) => ({ id: e.id, fonas: getComputedStyle(e).backgroundColor.replace('rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)') })));
    expect(skyriai.map((s) => s.id).filter((i) => (laukiami as readonly string[]).includes(i)), v).toEqual([...laukiami]);
    // Pirmieji du – viršus ir „Ką darome“ – balti visada
    for (const [i, s] of skyriai.entries()) if (i > 1) expect(s.fonas, `${v}: ${skyriai[i - 1]!.id} – ${s.id}`).not.toBe(skyriai[i - 1]!.fonas);
  }
});
