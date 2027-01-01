/* Vadovo kelias telefonu: naujas darbas su nuotraukomis, pataisymas, ištrynimas, darbų kategorijos, komanda. CMS dirba su vietine saugykla
   naršyklės failų sistemoje (cms.ts), todėl matyti tikri failai, kokie patektų į repozitoriją. */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';
import YAML from 'yaml';
import { apsimesti, atidarytiVietineSaugykla, busena, vietiniaiFailai } from './cms.ts';
import { kurti } from './kurti.mjs';
import { SESIOLIKA, type Kategorija } from './pavyzdziai/darbai.mjs';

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

const varneles = (page: Page): Locator => page.locator('[data-key-path="rusys"]').getByRole('checkbox');
/** Pažymi darbo kategorijas arba nuima žymėjimą; `kategorijos` – pavadinimai. */
async function pazymeti(page: Page, ...kategorijos: string[]): Promise<void> {
  for (const r of kategorijos) await page.locator('[data-key-path="rusys"]').getByRole('checkbox', { name: r }).click();
}
const kategorijuFailas = (sarasas: Kategorija[]): string => YAML.stringify({ sarasas });
/** Dvidešimt kategorijų – tiek darbo formoje turi būti patogu pažymėti telefonu. */
const DVIDESIMT: Kategorija[] = [...SESIOLIKA, ...[17, 18, 19, 20].map((n) => ({ pavadinimas: `Bandomoji ${n}`, id: `k-000000${n}` }))];

/** CMS pranešimai konsolėje apie nustatymus, kurių ji nesupranta, ir klaidos – jų vadovas lange nematytų. Nepavykusios
    užklausos nesiskaito: svetimų serverių testuose nėra. */
function konsolesBedos(page: Page): string[] {
  const bedos: string[] = [];
  page.on('console', (m) => { if ((['error', 'warning'].includes(m.type()) || /\boption\b/i.test(m.text())) && !/Failed to load resource/.test(m.text())) bedos.push(m.text()); });
  page.on('pageerror', (e) => bedos.push(e.message));
  return bedos;
}

/** Svetainė iš to, ką išsaugojo CMS. Darbų nuotraukoms, kurių bandomojoje saugykloje nėra, – piešinys `a.webp`. */
async function sukurtiIsIssaugoto(page: Page, vardas: string): Promise<{ dist: string; isvestis: string; puslapis: (kelias: string) => string }> {
  const saknis = path.resolve('.bandymai', `turinys-${vardas}`);
  rmSync(saknis, { recursive: true, force: true });
  for (const [f, turinys] of await vietiniaiFailai(page, 'src')) {
    mkdirSync(path.dirname(path.join(saknis, f)), { recursive: true });
    writeFileSync(path.join(saknis, f), turinys);
    if (f.startsWith('darbai/')) writeFileSync(path.join(saknis, path.dirname(f), 'a.webp'), await sharp((await foto('a.jpg', 640, 480)).buffer).webp().toBuffer());
  }
  const { isvestis } = await kurti('tikras', vardas, false, { AD_TURINYS: saknis });
  const dist = `.bandymai/${vardas}`;
  return { dist, isvestis, puslapis: (kelias) => readFileSync(`${dist}/${kelias}index.html`, 'utf8') };
}

test('naujas darbas su trimis nuotraukomis ir trimis rūšimis, pataisymas, ištrynimas', async ({ page }) => {
  await apsimesti(page, busena(0.13));
  await siandien(page);
  await atidarytiVietineSaugykla(page, {
    'src/darbai/2026-01-05-senas-darbas/index.yml': 'pavadinimas: Senas darbas\nnuotraukos:\n  - a.webp\ndata: 2026-01-05\n',
    'src/data/kontaktai.yml': 'telefonas: "+37060000001"\n',
    'src/data/kategorijos.yml': kategorijuFailas(DVIDESIMT),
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
    // Visos dvidešimt kategorijų – varnelėmis, matomos neišskleidus, telpa telefono plotyje
    await expect(varneles(page)).toHaveCount(DVIDESIMT.length);
    for (const [i, k] of DVIDESIMT.entries()) {
      const v = varneles(page).nth(i);
      await expect(v, 'vadovo sąrašo tvarka').toHaveAccessibleName(k.pavadinimas);
      await expect(v, k.pavadinimas).toBeVisible();
      const b = (await v.boundingBox())!;
      expect(b.x >= 0 && b.x + b.width <= 390, k.pavadinimas).toBe(true);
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

test('darbų kategorijos: pridėjimas, pervadinimas, tvarka ir ištrynimas – nuo /admin iki sukurtos svetainės', async ({ page }) => {
  test.setTimeout(120_000);
  const bedos = konsolesBedos(page);
  await apsimesti(page, busena(0.13));
  const PIRMAS = 'pavadinimas: Pirmas objektas\nnuotraukos:\n  - a.webp\nrusys:\n  - stogai\n  - iki-raktu\n  - muras\n';
  await atidarytiVietineSaugykla(page, {
    'src/data/kategorijos.yml': kategorijuFailas([['Namas iki raktų', 'iki-raktu'], ['Mūras', 'muras'], ['Stogai ir langai', 'stogai'], ['Grindys', 'grindys']].map(([pavadinimas = '', id = '']) => ({ pavadinimas, id }))),
    'src/darbai/objektas-1/index.yml': PIRMAS,
    'src/darbai/objektas-2/index.yml': 'pavadinimas: Antras objektas\nnuotraukos:\n  - a.webp\nrusys:\n  - grindys\n',
  });
  const sarasas = async (): Promise<Kategorija[]> => (YAML.parse((await vietiniaiFailai(page, 'src/data')).get('kategorijos.yml')?.toString() ?? '') as { sarasas: Kategorija[] }).sarasas;
  const atvertiKategorijas = async (kiek: number): Promise<void> => {
    await page.goto('/admin/#/collections');
    await page.getByText('Darbų kategorijos', { exact: true }).click();
    await expect(page.locator('[data-key-path="sarasas"]').getByText(`${kiek} Kategorijos`)).toBeVisible();
  };
  const eilute = (pavadinimas: string): Locator => page.locator('[data-key-path="sarasas"]').getByRole('group', { name: /^Item \d+ of \d+/ }).filter({ hasText: pavadinimas });
  const issaugoti = async (grizta: RegExp): Promise<void> => {
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page).toHaveURL(grizta);
  };
  /** Sukurta svetainė: darbų kortelės (pavadinimas: žymos), mygtukai ir kūrimo žurnalas. */
  const sukurti = async (vardas: string): Promise<{ darbai: string[]; mygtukai: string[]; isvestis: string }> => {
    const { puslapis, isvestis } = await sukurtiIsIssaugoto(page, vardas);
    const html = puslapis('darbai/');
    return {
      isvestis,
      darbai: html.split('<li class="darbas"').slice(1).map((x) => `${/darbas__pav"[^>]*>([^<]*)</.exec(x)?.[1]}: ${[...x.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]).join(', ')}`),
      mygtukai: [...html.matchAll(/<button [^>]*data-rusis="([^"]*)"[^>]*>([^<]*)</g)].map((m) => `${m[2]} #${m[1]}`),
    };
  };

  await test.step('esamas darbas: pakeitus tik pavadinimą, kategorijos faile lieka tokios pat', async () => {
    await atverti(page, 'Pirmas objektas');
    await expect(varneles(page)).toHaveCount(4);
    for (const [i, pazymeta] of [true, true, true, false].entries()) await expect(varneles(page).nth(i)).toBeChecked({ checked: pazymeta });
    await page.getByRole('textbox', { name: 'Pavadinimas' }).fill('Namas');
    await issaugoti(/#\/collections\/darbai$/);
    await expect.poll(() => yaml(page, 'objektas-1')).toBe(PIRMAS.replace('Pirmas objektas', 'Namas'));
  });

  await test.step('nauja kategorija: vadovas rašo tik pavadinimą, o pažymėti ja darbą gali iškart', async () => {
    await atvertiKategorijas(4);
    await page.getByRole('button', { name: /^Add .*Kategorija/ }).click();
    const laukai = eilute('').last().getByRole('textbox');
    await expect(laukai).toHaveCount(1);
    await expect(page.getByText('Identifikatorius')).toHaveCount(0);
    await laukai.fill('Monolitas');
    await issaugoti(/#\/collections$/);
    await expect.poll(async () => (await sarasas()).at(-1)).toEqual({ pavadinimas: 'Monolitas', id: expect.stringMatching(/^k-[0-9a-f]{8}$/) });
    await atverti(page, 'Antras objektas');
    await expect(varneles(page).last()).toHaveAccessibleName('Monolitas');
    await pazymeti(page, 'Monolitas');
    await issaugoti(/#\/collections\/darbai$/);
    await expect.poll(async () => YAML.parse(await yaml(page, 'objektas-2')) as unknown).toMatchObject({ rusys: ['grindys', (await sarasas()).at(-1)!.id] });
    const s = await sukurti('admin-prideta');
    expect(s.darbai).toEqual(['Namas: Namas iki raktų, Mūras, Stogai ir langai', 'Antras objektas: Grindys, Monolitas']);
    expect(s.mygtukai.at(-1)).toBe('Monolitas #monolitas');
  });

  await test.step('pervadinta, pertvarkyta ir ištrinta: darbų failai nesikeičia, o svetainė – taip', async () => {
    const darbai = await vietiniaiFailai(page, 'src/darbai');
    await atvertiKategorijas(5);
    await eilute('Mūras').getByRole('button', { name: 'Expand' }).click();
    await eilute('').nth(1).getByRole('textbox').fill('Mūrijimas');
    await eilute('Grindys').getByRole('button', { name: 'Remove' }).click();
    // Telefone eilutė perkeliama rodyklėmis, kompiuteryje – ir tempiant
    await eilute('Stogai ir langai').getByRole('button', { name: 'Move Up' }).click();
    await issaugoti(/#\/collections$/);
    await expect.poll(async () => (await sarasas()).map((k) => k.pavadinimas)).toEqual(['Namas iki raktų', 'Stogai ir langai', 'Mūrijimas', 'Monolitas']);
    expect((await sarasas()).slice(0, 3).map((k) => k.id)).toEqual(['iki-raktu', 'stogai', 'muras']);
    expect(await vietiniaiFailai(page, 'src/darbai')).toEqual(darbai);
    const s = await sukurti('admin-pakeista');
    expect(s.darbai).toEqual(['Namas: Namas iki raktų, Stogai ir langai, Mūrijimas', 'Antras objektas: Monolitas']);
    expect(s.mygtukai).toEqual(['Visi #', 'Namas iki raktų #namas-iki-raktu', 'Stogai ir langai #stogai-ir-langai', 'Mūrijimas #murijimas', 'Monolitas #monolitas']);
    expect(s.isvestis).toContain('objektas-2: kategorijos „grindys“ sąraše nėra – nerodoma');
  });
  expect(bedos).toEqual([]);
});

test('komanda: žmogus su telefono nuotrauka, skyriaus įjungimas ir išjungimas, nuotraukos pašalinimas, žmogaus ištrynimas', async ({ page }) => {
  // Keturi bandomieji kūrimai: vykdant visus testus, jiems tenka laukti eilės
  test.setTimeout(240_000);
  const bedos = konsolesBedos(page);
  await apsimesti(page, busena(0.13));
  await atidarytiVietineSaugykla(page, {
    // Toks failas svetainėje nuo pat pradžių
    'src/data/komanda.yml': 'rodyti: false\nsarasas: []\n',
    'src/darbai/objektas-1/index.yml': 'pavadinimas: Pirmas objektas\nnuotraukos:\n  - a.webp\n',
  });
  interface Narys { vardas: string; pareigos?: string; nuotrauka?: string }
  const failas = async (): Promise<{ rodyti: unknown; sarasas: Narys[] }> => YAML.parse((await vietiniaiFailai(page, 'src/data')).get('komanda.yml')?.toString() ?? '') as { rodyti: unknown; sarasas: Narys[] };
  const nuotraukos = async (): Promise<Map<string, Buffer>> => vietiniaiFailai(page, 'src/data/komandos-nuotraukos');
  const rodyti = page.getByRole('switch', { name: 'Rodyti svetainėje' });
  const laukas = (nr: number, vardas: string): Locator => page.locator(`[data-key-path="sarasas.${nr}.${vardas}"]`);
  const eilute = (nr: number): Locator => page.locator('[data-key-path="sarasas"]').getByRole('group', { name: `Item ${nr + 1} of` });
  const atverti = async (): Promise<void> => {
    await page.goto('/admin/#/collections');
    await page.getByText('Komanda', { exact: true }).click();
    await expect(rodyti).toBeVisible();
  };
  const issaugoti = async (): Promise<void> => {
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page).toHaveURL(/#\/collections$/);
  };
  /** Ką mato lankytojas: skyriaus žmonės ir publikuotos jų iškarpos. */
  const svetaineje = async (): Promise<{ zmones: string[]; iskarpos: number }> => {
    const { dist, puslapis } = await sukurtiIsIssaugoto(page, 'admin-komanda');
    const skyrius = puslapis('').split('id="komanda"')[1]?.split('</section>')[0] ?? '';
    return {
      zmones: skyrius.split('<li class="narys"').slice(1).map((x) => `${[...x.matchAll(/<(?:h3|p)>([^<]*)</g)].map((m) => m[1]).join(', ')}${x.includes('<img') ? ' + nuotrauka' : ''}`),
      iskarpos: readdirSync(`${dist}/nuotraukos`).filter((f) => f.includes('-portretas-')).length,
    };
  };

  await test.step('pridėti du žmonės; kol neįjungta, svetainėje jų nėra', async () => {
    await atverti();
    await expect(rodyti).not.toBeChecked();
    const prideti = page.getByRole('button', { name: /^Add .*Komandos narys/ });
    await prideti.click();
    await laukas(0, 'vardas').getByRole('textbox').fill('Vardenis Pavardenis');
    await laukas(0, 'pareigos').getByRole('textbox').fill('vadovas');
    await laukas(0, 'nuotrauka').locator('input[type="file"]').first().setInputFiles(await foto('IMG_0001.JPG', 4032, 3024, true));
    await expect(laukas(0, 'nuotrauka').getByRole('button', { name: /^Preview/ })).toBeVisible();
    await prideti.click();
    await laukas(1, 'vardas').getByRole('textbox').fill('Vardė Pavardenė');
    await issaugoti();
    await expect.poll(failas).toEqual({ rodyti: false, sarasas: [{ vardas: 'Vardenis Pavardenis', pareigos: 'vadovas', nuotrauka: './komandos-nuotraukos/img_0001.webp' }, { vardas: 'Vardė Pavardenė' }] });
    // Viešoje repozitorijoje – sumažinta, pasukta, be fotografavimo vietos
    const [[vardas, turinys] = [], ...kitos] = await nuotraukos();
    const m = await sharp(turinys).metadata();
    expect([vardas, kitos.length, m.width, m.height, m.exif, m.orientation]).toEqual(['img_0001.webp', 0, 750, 1000, undefined, undefined]);
    expect(await svetaineje()).toEqual({ zmones: [], iskarpos: 0 });
  });

  await test.step('įjungus žmonės rodomi, o išjungus failai – lygiai tokie, kokie buvo prieš įjungiant', async () => {
    const pries = await vietiniaiFailai(page, 'src');
    await atverti();
    await rodyti.click();
    await expect(rodyti).toBeChecked();
    await issaugoti();
    await expect.poll(async () => (await failas()).rodyti).toBe(true);
    expect(await svetaineje()).toEqual({ zmones: ['Vardenis Pavardenis, vadovas + nuotrauka', 'Vardė Pavardenė'], iskarpos: 2 });
    await atverti();
    await rodyti.click();
    await issaugoti();
    await expect.poll(() => vietiniaiFailai(page, 'src')).toEqual(pries);
  });

  await test.step('pašalinus nuotrauką lieka vardas, ištrynus žmogų – likę', async () => {
    await atverti();
    await rodyti.click();
    await eilute(0).getByRole('button', { name: 'Expand' }).click();
    await laukas(0, 'nuotrauka').getByRole('button', { name: 'Remove Image' }).click();
    await issaugoti();
    await expect.poll(async () => (await failas()).sarasas[0]?.nuotrauka ?? '').toBe('');
    expect(await svetaineje()).toEqual({ zmones: ['Vardenis Pavardenis, vadovas', 'Vardė Pavardenė'], iskarpos: 0 });
    await atverti();
    await eilute(0).getByRole('button', { name: 'Remove' }).click();
    await issaugoti();
    await expect.poll(async () => (await failas()).sarasas.map((n) => n.vardas)).toEqual(['Vardė Pavardenė']);
    expect(await svetaineje()).toEqual({ zmones: ['Vardė Pavardenė'], iskarpos: 0 });
  });
  expect(bedos).toEqual([]);
});

test('komanda: kai vietos neužtenka, žmogaus nuotrauka neišsaugoma; darbų nuotraukų čia nesimato, portretų – darbuose', async ({ page }) => {
  await apsimesti(page, busena(0.999999));
  const webp = await sharp((await foto('a.jpg', 640, 480)).buffer).webp().toBuffer();
  await atidarytiVietineSaugykla(page, {
    'src/data/komanda.yml': 'rodyti: false\nsarasas:\n  - vardas: Vardenis Pavardenis\n    nuotrauka: ./komandos-nuotraukos/zmogus.webp\n',
    'src/data/komandos-nuotraukos/zmogus.webp': webp,
    'src/darbai/objektas-1/index.yml': 'pavadinimas: Pirmas objektas\nnuotraukos:\n  - statyba.webp\n',
    'src/darbai/objektas-1/statyba.webp': webp,
  });
  const langas = page.getByRole('dialog');
  await page.goto('/admin/#/collections/_singletons/entries/komanda');
  await page.getByRole('button', { name: /^Add .*Komandos narys/ }).click();
  const naujas = page.locator('[data-key-path="sarasas.1.nuotrauka"]');
  await naujas.getByRole('button', { name: 'Browse' }).click();
  await expect(langas.getByRole('option')).toHaveCount(1);
  await expect(langas.getByRole('option', { name: /zmogus/ })).toBeVisible();
  await langas.getByRole('button', { name: 'Cancel' }).click();

  await page.locator('[data-key-path="sarasas.1.vardas"]').getByRole('textbox').fill('Vardė Pavardenė');
  await naujas.locator('input[type="file"]').first().setInputFiles(await foto('nauja.jpg', 3000, 4000));
  await expect(naujas.getByRole('button', { name: /^Preview/ })).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Neišsaugota – trūksta vietos.' })).toBeInViewport({ ratio: 1 });
  expect([...(await vietiniaiFailai(page, 'src/data/komandos-nuotraukos')).keys()]).toEqual(['zmogus.webp']);

  await atverti(page, 'Pirmas objektas');
  await page.locator('[data-key-path="nuotraukos"]').getByRole('button', { name: /Browse|Add/ }).first().click();
  await expect(langas.getByRole('option', { name: /statyba/ })).toBeVisible();
  await expect(langas.getByText(/zmogus/)).toHaveCount(0);
});

test('pradžios puslapis: darbas viršuje pasirenkamas iš sąrašo, „patirtis nuo“ – tik metai', async ({ page }) => {
  const bedos = konsolesBedos(page);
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
  expect(bedos).toEqual([]);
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
