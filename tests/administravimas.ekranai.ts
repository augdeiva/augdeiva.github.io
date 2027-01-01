/* Vadovo kelias telefonu: naujas darbas su nuotraukomis, pataisymas, ištrynimas. CMS dirba su vietine saugykla
   naršyklės failų sistemoje (cms.ts), todėl matyti tikri failai, kokie patektų į repozitoriją. */
import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { RUSYS } from '../src/lib/atranka.ts';
import { apsimesti, atidarytiVietineSaugykla, busena, vietiniaiFailai } from './cms.ts';

test.skip(({ browserName }) => browserName !== 'chromium', '„Playwright“ „WebKit“ neturi naršyklės failų sistemos');
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, actionTimeout: 10_000 });

const NAUJAS = '2026-12-29-gyvenamasis-namas-prie-azuolyno';
/** Diena, kurią „kuriamas“ naujas darbas: ji patenka į katalogo vardą. */
const siandien = (page: Page): Promise<void> => page.clock.setFixedTime(new Date('2026-12-29T12:00:00+02:00'));
const irasai = async (page: Page): Promise<string[]> => [...(await vietiniaiFailai(page, 'src/darbai')).keys()];
const yaml = async (page: Page, darbas = NAUJAS): Promise<string> => (await vietiniaiFailai(page, 'src/darbai')).get(`${darbas}/index.yml`)?.toString() ?? '';
/** Darbų sąrašas /admin, iš viršaus. */
const sarasas = async (page: Page): Promise<string[]> => {
  await page.goto('/admin/#/collections/darbai');
  await page.getByRole('row').first().waitFor();
  return (await page.getByRole('row').allInnerTexts()).map((t) => t.trim());
};
async function atverti(page: Page, pavadinimas: string): Promise<void> {
  await page.goto('/admin/#/collections/darbai');
  await page.getByRole('row').getByText(pavadinimas, { exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Pavadinimas' })).toHaveValue(pavadinimas);
}

/** Telefono nuotrauka: pasukta tik EXIF žyma, su fotografavimo vieta. Piešinys, ne tikra nuotrauka. */
async function foto(vardas: string, plotis: number, aukstis: number, pasukta = false): Promise<{ name: string; mimeType: string; buffer: Buffer }> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${plotis}" height="${aukstis}"><rect width="100%" height="100%" fill="#b9b3a4"/><rect width="50%" height="50%" fill="#1c6434"/></svg>`;
  const s = sharp(Buffer.from(svg)).jpeg({ quality: 90 }).withExif({ IFD0: { Make: 'Telefonas' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '55/1 2/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '23/1 58/1 0/1' } });
  return { name: vardas, mimeType: 'image/jpeg', buffer: await (pasukta ? s.withMetadata({ orientation: 6 }) : s).toBuffer() };
}

/** Pasirenka darbų rūšis; `rusys` – etiketės. */
async function pazymeti(page: Page, ...rusys: string[]): Promise<void> {
  for (const r of rusys) await page.locator('[data-key-path="rusys"]').getByRole('checkbox', { name: r }).click();
}

test('naujas darbas su trimis nuotraukomis ir trimis rūšimis, pataisymas, ištrynimas', async ({ page }) => {
  await apsimesti(page, busena(0.13));
  await siandien(page);
  await atidarytiVietineSaugykla(page, {
    'src/darbai/2026-01-05-senas-darbas/index.yml': 'pavadinimas: Senas darbas\nnuotraukos:\n  - a.webp\ndata: 2026-01-05\n',
    'src/data/kontaktai.yml': 'telefonas: "+37060000001"\n',
  });

  await test.step('naujas darbas', async () => {
    await page.goto('/admin/#/collections/darbai/new');
    await page.getByRole('textbox', { name: 'Pavadinimas' }).fill('Gyvenamasis namas prie ąžuolyno');
    await page.getByRole('textbox', { name: 'Vieta' }).fill('Kauno r.');
    await page.locator('input[type="date"]').first().fill('2025-06-30');
    await page.locator('[data-key-path="nuotraukos"] input[type="file"]').first().setInputFiles([await foto('IMG_0001.JPG', 4032, 3024, true), await foto('IMG_0002.JPG', 4032, 3024), await foto('Nuotrauka ąčę.jpg', 640, 480)]);
    // CMS nuotrauką rodo tik patekusią į ekraną
    const ikeltos = page.locator('[data-key-path^="nuotraukos"]').getByRole('button', { name: /^Preview/ });
    await expect(ikeltos).toHaveCount(3);
    for (const n of await ikeltos.all()) { await n.scrollIntoViewIfNeeded(); await expect(n.locator('img[src^="blob:"]')).toBeVisible(); }
    // Visos vienuolika rūšių – varnelėmis, matomos neišskleidus, kiekviena – piršto pločio ekrane
    const varneles = page.locator('[data-key-path="rusys"]').getByRole('checkbox');
    await expect(varneles).toHaveCount(RUSYS.length);
    for (const [i, r] of RUSYS.entries()) {
      const v = page.locator('[data-key-path="rusys"]').getByRole('checkbox', { name: r.vardas });
      await expect(v, r.vardas).toBeVisible();
      await expect(varneles.nth(i), 'sąrašo tvarka').toHaveAccessibleName(r.vardas);
      const b = (await v.boundingBox())!;
      expect(b.x >= 0 && b.x + b.width <= 390, r.vardas).toBe(true);
    }
    await pazymeti(page, 'Pamatai', 'Stogai ir langai', 'Vidaus tinklai');
    await page.getByRole('textbox', { name: 'Aprašas' }).fill('Pirmas sakinys.\n\nAntras sakinys.');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.poll(() => irasai(page)).toContain(`${NAUJAS}/index.yml`);
  });

  await test.step('į repozitoriją patenka sumažintos, teisingai pasuktos nuotraukos be fotografavimo vietos', async () => {
    const failai = await vietiniaiFailai(page, 'src/darbai');
    const nuotraukos = [...failai].filter(([k]) => k.startsWith(NAUJAS) && k.endsWith('.webp'));
    expect(nuotraukos.map(([k]) => k.slice(NAUJAS.length + 1))).toEqual(['img_0001.webp', 'img_0002.webp', 'nuotrauka-ace.webp']);
    const duomenys = await Promise.all(nuotraukos.map(async ([, b]) => { const m = await sharp(b).metadata(); return [m.width, m.height, m.exif, m.orientation]; }));
    expect(duomenys).toEqual([[1200, 1600, undefined, undefined], [1600, 1200, undefined, undefined], [640, 480, undefined, undefined]]);
    const y = await yaml(page);
    expect(y).toMatch(/^pavadinimas: Gyvenamasis namas prie ąžuolyno$/m);
    expect(y).toMatch(/^vieta: Kauno r\.$/m);
    expect(y).toMatch(/^nuotraukos:\n\s+- img_0001\.webp\n\s+- img_0002\.webp\n\s+- nuotrauka-ace\.webp$/m);
    expect(y).toMatch(/^rusys:\n\s+- pamatai\n\s+- stogai\n\s+- vidaus-tinklai$/m);
    expect(y, 'kataloge – sukūrimo diena, faile – įrašyta pabaigos').toMatch(/^data: ['"]?2025-06-30['"]?$/m);
  });

  await test.step('pataisymas: naujas pavadinimas adreso nekeičia', async () => {
    await page.goto('/admin/#/collections/darbai');
    await page.getByText('Gyvenamasis namas prie ąžuolyno').first().click();
    const vardas = page.getByRole('textbox', { name: 'Pavadinimas' });
    await expect(vardas).toHaveValue('Gyvenamasis namas prie ąžuolyno');
    await vardas.fill('Gyvenamasis namas');
    await pazymeti(page, 'Stogai ir langai', 'Mūras');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.poll(() => yaml(page)).toMatch(/^pavadinimas: Gyvenamasis namas$/m);
    const rusys = /^rusys:\n((?:\s+- .+\n)+)/m.exec(await yaml(page))?.[1]?.match(/[a-z][a-z-]*/g)?.sort();
    expect(rusys).toEqual(['muras', 'pamatai', 'vidaus-tinklai']);
    expect((await irasai(page)).filter((x) => x.endsWith('.yml'))).toEqual(['2026-01-05-senas-darbas/index.yml', `${NAUJAS}/index.yml`]);
  });

  await test.step('ištrynus darbą, ištrinamos ir jo nuotraukos', async () => {
    await page.goto('/admin/#/collections/darbai');
    await page.getByText('Gyvenamasis namas').first().click();
    await page.getByRole('button', { name: 'Show Editor Options' }).click();
    await page.getByRole('menuitem', { name: 'Delete Entry' }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect.poll(() => irasai(page)).toEqual(['2026-01-05-senas-darbas/index.yml']);
  });
});

test('darbas be datos: atidarius ir pataisius ką kita data neatsiranda; ją galima įrašyti ir ištrinti', async ({ page }) => {
  await apsimesti(page, busena(0.13));
  await siandien(page);
  await atidarytiVietineSaugykla(page, {
    'src/darbai/objektas-1/index.yml': 'pavadinimas: Pirmas objektas\nnuotraukos:\n  - a.webp\n',
    'src/darbai/objektas-2/index.yml': 'pavadinimas: Antras objektas\nnuotraukos:\n  - a.webp\n',
    'src/darbai/2026-01-05-senas-darbas/index.yml': 'pavadinimas: Senas darbas\nnuotraukos:\n  - a.webp\ndata: 2026-01-05\n',
  });
  const data = page.locator('[data-key-path="data"] input[type="date"]');
  const issaugoti = async (): Promise<void> => {
    await page.getByRole('button', { name: 'Save' }).click();
    // Išsaugojusi CMS pati grįžta į sąrašą; anksčiau iš formos išėjus, ji grąžintų atgal į formą
    await expect(page).toHaveURL(/#\/collections\/darbai$/);
  };
  const objektas = (): Promise<string> => yaml(page, 'objektas-1');

  await atverti(page, 'Pirmas objektas');
  await expect(data).toHaveValue('');
  await page.getByRole('textbox', { name: 'Pavadinimas' }).fill('Pataisytas objektas');
  await issaugoti();
  await expect.poll(objektas).toBe('pavadinimas: Pataisytas objektas\nnuotraukos:\n  - a.webp\n');

  await atverti(page, 'Pataisytas objektas');
  await data.fill('2024-05-06');
  await issaugoti();
  await expect.poll(objektas).toMatch(/^data: ['"]?2024-05-06['"]?$/m);

  await atverti(page, 'Pataisytas objektas');
  await expect(data).toHaveValue('2024-05-06');
  await page.locator('[data-key-path="data"]').getByRole('button', { name: 'Clear' }).click();
  await expect(data).toHaveValue('');
  await issaugoti();
  await expect.poll(objektas).not.toMatch(/data/);

  // Naujas darbas datos irgi neturi, bet ir /admin sąraše, ir svetainėje (pagal katalogo vardą) yra pirmas
  await page.goto('/admin/#/collections/darbai/new');
  await page.getByRole('textbox', { name: 'Pavadinimas' }).fill('Naujausias');
  await expect(data).toHaveValue('');
  await page.locator('[data-key-path="nuotraukos"] input[type="file"]').first().setInputFiles(await foto('a.jpg', 640, 480));
  await expect(page.locator('[data-key-path^="nuotraukos"] img[src^="blob:"]').first()).toBeVisible();
  await issaugoti();
  await expect.poll(() => yaml(page, '2026-12-29-naujausias')).toBe('pavadinimas: Naujausias\nnuotraukos:\n  - a.webp\n');
  expect(await sarasas(page)).toEqual(['Naujausias', 'Senas darbas', 'Antras objektas', 'Pataisytas objektas']);
});

test('pradžios puslapis: darbas viršuje pasirenkamas iš sąrašo, „patirtis nuo“ – tik metai', async ({ page }) => {
  // CMS konsolėje praneša apie nustatymus, kurių nesupranta, – jų vadovas lange nematytų
  const nesuprasta: string[] = [];
  page.on('console', (m) => { if (/\boption\b/i.test(m.text())) nesuprasta.push(m.text()); });
  await apsimesti(page, busena(0.13));
  await atidarytiVietineSaugykla(page, {
    'src/darbai/2026-01-05-senas-darbas/index.yml': 'pavadinimas: Senas darbas\nnuotraukos:\n  - a.webp\ndata: 2026-01-05\n',
    'src/darbai/objektas-1/index.yml': 'pavadinimas: Kitas\nnuotraukos:\n  - a.webp\n',
    'src/data/pradzia.yml': "sukis: Šūkis\nvietove: Vieta\npatirtis_nuo: '2010'\n",
  });
  const irasyta = async (): Promise<string> => (await vietiniaiFailai(page, 'src/data')).get('pradzia.yml')?.toString() ?? '';
  await page.goto('/admin/#/collections/_singletons/entries/pradzia');
  await expect(page.getByRole('textbox', { name: 'Vietovė' })).toHaveValue('Vieta');
  await page.locator('[data-key-path="darbas"] button[aria-haspopup="listbox"], [data-key-path="darbas"] [role="combobox"]').first().click();
  await expect(page.getByRole('option', { name: 'Kitas', exact: true }), 'be datos – be tuščių skliaustų').toBeVisible();
  await page.getByRole('option', { name: /Senas darbas/ }).click();
  const metai = page.getByRole('textbox', { name: 'Patirtis nuo (metai)' });
  await metai.fill('16 metų');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Įrašykite tik metus, pvz.: 2010').first()).toBeVisible();
  expect(await irasyta(), 'su klaida neišsaugoma').not.toMatch(/^darbas:/m);
  await metai.fill('2012');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect.poll(irasyta).toMatch(/^darbas: 2026-01-05-senas-darbas$/m);
  expect(await irasyta()).toMatch(/^patirtis_nuo: ['"]?2012['"]?$/m);
  expect(nesuprasta).toEqual([]);
});

test('svetainės nustatymai: domeno data pakeičiama ir įrašoma taip, kaip ją supranta svetainė', async ({ page }) => {
  await apsimesti(page, busena(0.13));
  await atidarytiVietineSaugykla(page, { 'src/data/nustatymai.yml': 'domenas_iki: 2027-08-21\n' });
  await page.goto('/admin/#/collections/_singletons/entries/nustatymai');
  const data = page.locator('[data-key-path="domenas_iki"] input[type="date"]');
  await expect(data).toHaveValue('2027-08-21');
  await expect(page.getByText('Domenas apmokėtas iki').first()).toBeVisible();
  await data.fill('2028-08-20');
  await page.getByRole('button', { name: 'Save' }).click();
  const irasyta = async (): Promise<string> => (await vietiniaiFailai(page, 'src/data')).get('nustatymai.yml')?.toString() ?? '';
  await expect.poll(irasyta).toMatch(/^domenas_iki: ['"]?2028-08-20['"]?$/m);
  // Neužpildytas aprašymas nei trukdo išsaugoti, nei įrašomas
  expect(await irasyta()).not.toMatch(/aprasas/);
});
