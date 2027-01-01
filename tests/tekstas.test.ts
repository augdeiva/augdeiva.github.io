/* Telefono numeriai, datos, tekstai ir kontaktų laukai */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import YAML from 'yaml';
import { arData, ilgaData, siandienLietuvoje } from '../src/lib/datos.ts';
import { patirtis } from '../src/lib/patirtis.ts';
import { adresas, adresui, inicialai, istrauka, kiekis, mazaja, nuotrauku, pastraipos, tarpai } from '../src/lib/tekstas.ts';
import { telefonas } from '../src/lib/telefonas.ts';

const TURINYS = mkdtempSync(path.join(tmpdir(), 'ad-tekstas-'));
mkdirSync(path.join(TURINYS, 'data'));
after(() => rmSync(TURINYS, { recursive: true, force: true }));
// Turinio katalogas nustatomas įkeliant modulį
process.env.AD_TURINYS = TURINYS;
const { apie, komanda, kontaktai, paslaugos, pradzia, svetainesAprasas } = await import('../src/lib/duomenys.ts');
const irasyti = (f: string, duomenys: object): void => writeFileSync(path.join(TURINYS, 'data', f), YAML.stringify(duomenys));
const beTarpu = (t: string): string => t.replaceAll('\u00a0', ' ');

test('telefonas: rodomas tas pats numeris, kuris surenkamas', () => {
  for (const x of ['0 677 45566', '+370 677 45566', '8 677 45566', '(8-677) 45566', '867745566', '0037067745566', 'Tel. +370 677 45566', ' 0-677-45566 ']) {
    assert.deepEqual(telefonas(x), { rodomas: '+370 677 45566', nuoroda: 'tel:+37067745566' }, x);
  }
  assert.equal(telefonas('8 5 2123456').rodomas, '+370 5 2123456');
  assert.equal(telefonas('(8 46) 123456').rodomas, '+370 46 123456');
  for (const x of ['', '112', '0 677 4556', '+371 29 123 456', '0 677 45566 (vadovas)']) assert.equal(telefonas(x).nuoroda, null, x);
});

test('datos', () => {
  assert.deepEqual(['2026-12-30', '2028-02-29', '2026-02-29', '2026-13-01', '2026-1-1', ''].map(arData), [true, true, false, false, false, false]);
  assert.equal(beTarpu(ilgaData('2026-12-05')), '2026 m. gruodžio 5 d.');
  assert.equal(siandienLietuvoje(new Date('2026-12-30T22:30:00Z')), '2026-12-31');
});

test('tekstai', () => {
  assert.deepEqual([1, 2, 10, 11, 21, 22, 112].map(nuotrauku), ['1 nuotrauka', '2 nuotraukos', '10 nuotraukų', '11 nuotraukų', '21 nuotrauka', '22 nuotraukos', '112 nuotraukų']);
  assert.equal(kiekis(12, 'darbas', 'darbai', 'darbų'), '12 darbų');
  assert.deepEqual(['Grindų betonavimas', ' ĄČĘĖĮŠŲŪŽ – 2 ', 'Stogai/langai', '№'].map(adresui), ['grindu-betonavimas', 'aceeisuuz-2', 'stogai-langai', '']);
  assert.deepEqual(['Stogai ir langai', 'Šildymas', 'PVC langai', 'iki raktų'].map(mazaja), ['stogai ir langai', 'šildymas', 'PVC langai', 'iki raktų']);
  assert.deepEqual(pastraipos('Viena.\n\nDvi.\nTrys. \n'), ['Viena.', 'Dvi.', 'Trys.']);
  assert.equal(istrauka('Trumpas tekstas.'), 'Trumpas tekstas.');
  assert.equal(istrauka(`${'Žodis '.repeat(15)}galas. Kitas ${'sakinys '.repeat(20)}`), `${'Žodis '.repeat(15)}galas.`);
  assert.ok(istrauka('žodis '.repeat(60)).length <= 161);
  assert.equal(tarpai('Per 14 d. – tvarkingai'), 'Per 14\u00a0d.\u00a0– tvarkingai');
  assert.equal(adresas('Bitvano k. 1A, Kauno r. sav.'), 'Bitvano\u00a0k.\u00a01A, Kauno\u00a0r.\u00a0sav.');
});

test('inicialai: pirmojo ir paskutinio žodžio raidės', () => {
  const E = 'E\u0307'; // „Ė“ iš dviejų ženklų, kaip kartais įklijuoja „Mac“
  for (const [vardas, laukiama] of [
    ['Vardenis Pavardenis', 'VP'], ['Šarūnas Žymantas Ąžuolas', 'ŠĄ'], ['Ona Pavardenė-Bandomoji', 'OP'], ['Ona', 'O'], ['  jonas   pavyzdys ', 'JP'],
    ['„Jonas“ (Pavyzdys)', 'JP'], ['Jonas 2', 'J'], [`${E}ja ${E}jė`, 'ĖĖ'], ['Ì Í', 'ÌÍ'], ['–', ''], ['', ''],
  ] as const) assert.equal(inicialai(vardas), laukiama, vardas);
});

test('komanda: įjungta tik įrašius „true“; eilutės be vardo praleidžiamos', (t) => {
  const ispejimai = t.mock.method(console, 'warn', () => undefined).mock;
  const narys = { vardas: 'Vardenis', pareigos: '', nuotrauka: '' };
  for (const [rodyti, laukiama] of [[true, true], [false, false], [undefined, false], ['true', false], ['taip', false], [1, false], [null, false]] as const) {
    irasyti('komanda.yml', { ...(rodyti === undefined ? {} : { rodyti }), sarasas: [{ vardas: 'Vardenis' }] });
    assert.deepEqual(komanda(), { rodyti: laukiama, sarasas: [narys] }, String(rodyti));
  }
  irasyti('komanda.yml', { rodyti: true, sarasas: [
    { vardas: ' Vardenis ', pareigos: ' vadovas ', nuotrauka: './komandos-nuotraukos/a.webp' }, { pareigos: 'be vardo' }, { vardas: '  ' }, null, 'tekstas', ['x'],
    { vardas: 'Vardė', pareigos: null, nuotrauka: '' }, { vardas: 'Jonas', pareigos: { x: 1 }, nuotrauka: ['a.webp'] },
  ] });
  assert.deepEqual(komanda().sarasas, [
    { vardas: 'Vardenis', pareigos: 'vadovas', nuotrauka: './komandos-nuotraukos/a.webp' }, { ...narys, vardas: 'Vardė' }, { ...narys, vardas: 'Jonas' },
  ]);
  for (const tuscias of ['', '{}\n', 'rodyti: true\n', 'rodyti: true\nsarasas:\n', 'rodyti: true\nsarasas: x\n']) {
    writeFileSync(path.join(TURINYS, 'data/komanda.yml'), tuscias);
    assert.deepEqual(komanda().sarasas, [], tuscias);
  }
  assert.equal(ispejimai.callCount(), 0);
  writeFileSync(path.join(TURINYS, 'data/komanda.yml'), 'rodyti: true\nsarasas: {ne yaml');
  assert.deepEqual(komanda(), { rodyti: false, sarasas: [] }, 'sugadintas failas – skyriaus nėra');
  assert.equal(ispejimai.callCount(), 1);
  rmSync(path.join(TURINYS, 'data/komanda.yml'));
  assert.deepEqual(komanda(), { rodyti: false, sarasas: [] });
});

test('patirtis: šie metai minus įrašyti; netinkama ar dar nesukakusi – nerodoma', () => {
  const p = (nuo: string, diena = '2026-12-31'): string => beTarpu(patirtis(nuo, diena));
  assert.equal(p('2010'), '16 metų patirtis');
  assert.equal(p('2010', '2027-01-01'), '17 metų patirtis');
  assert.equal(p('2025'), '1 metų patirtis');
  for (const nuo of ['2026', '2030', '', '16', 'nuo 2010', '2010 m.', '-2010', '20100']) assert.equal(p(nuo), '', nuo);
});

test('pradžios puslapis: metai gali būti įrašyti ir skaičiumi, ir tekstu', (t) => {
  const ispejimai = t.mock.method(console, 'warn', () => undefined).mock;
  for (const [irasyta, laukiama] of [[2010, '2010'], ['2010', '2010'], [' 2010 ', '2010'], [16, ''], [null, '']] as const) {
    irasyti('pradzia.yml', { patirtis_nuo: irasyta });
    assert.equal(pradzia().patirtis_nuo, laukiama, String(irasyta));
  }
  assert.equal(ispejimai.callCount(), 1);
});

test('kontaktai: netinkami laukai nerodomi, tušti – ne klaida', (t) => {
  const ispejimai = t.mock.method(console, 'warn', () => undefined).mock;
  irasyti('kontaktai.yml', { telefonas: '+370 677 45566', epastas: 'a@b.lt', imones_kodas: 305736347, buveine: 'Bandomoji g. 1' });
  let k = kontaktai();
  assert.deepEqual([k.skambinti, k.yra, k.vardas, k.imones_kodas], [true, true, '', '305736347']);
  irasyti('kontaktai.yml', { buveine: 'Bandomoji g. 1' });
  k = kontaktai();
  assert.deepEqual([k.skambinti, k.yra], [false, false], 'vien buveinė – tik poraštėje');
  assert.equal(ispejimai.callCount(), 0);
  irasyti('kontaktai.yml', { telefonas: 'skambinkite', epastas: 'ne paštas' });
  k = kontaktai();
  assert.deepEqual([k.skambinti, k.yra, k.epastas], [false, true, '']);
  assert.equal(ispejimai.callCount(), 1);
});

test('paslaugos ir vertybės: eilutės be pavadinimo praleidžiamos, be sakinio – ne', () => {
  irasyti('paslaugos.yml', { sarasas: [{ pavadinimas: ' Mūras ', sakinys: 'Mūrijame.' }, { pavadinimas: 'Stogai' }, { sakinys: 'Be pavadinimo' }, null, 'x'] });
  assert.deepEqual(paslaugos(), { sakinys: '', sarasas: [{ pavadinimas: 'Mūras', sakinys: 'Mūrijame.' }, { pavadinimas: 'Stogai', sakinys: '' }] });
  irasyti('apie.yml', { antraste: 'Tik antraštė', vertybes: 'x' });
  assert.deepEqual(apie(), { antraste: 'Tik antraštė', tekstas: '', vertybes: [], yra: false });
});

test('aprašymas paieškai: iš nustatymų, o jų nesant – pradžios puslapio įžanga ir vietovė', () => {
  irasyti('pradzia.yml', { ivadas: 'Sakinys.', vietove: 'Vietovė' });
  irasyti('nustatymai.yml', {});
  assert.equal(svetainesAprasas(), 'Sakinys. Vietovė');
  irasyti('nustatymai.yml', { aprasas: 'Savas aprašymas.' });
  assert.equal(svetainesAprasas(), 'Savas aprašymas.');
});
