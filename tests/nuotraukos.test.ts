/* Darbų nuotraukų apdorojimas: dydžiai, pasukimas, fotografavimo vieta, sugadinti failai */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import sharp, { type Sharp } from 'sharp';
import YAML from 'yaml';
import {
  IKELIAMA, PORTRETO_DYDZIAI, PORTRETO_FAILAS, PORTRETO_VIRSUJE, bendrinimui, didele, iskarpa, koduojami, portretoAdresas, sizes, srcset, sumazinta, type Portretas,
} from '../src/lib/nuotraukos.ts';
import { TELEFONO } from './bandomasis-turinys.mjs';

// „Windows“ neleidžia ištrinti failo, kurį „sharp“ laiko savo podėlyje
sharp.cache(false);
const K = mkdtempSync(path.join(tmpdir(), 'ad-nuotraukos-'));
process.env.AD_BANDYMAS = 'nuotraukos';
delete process.env.GITHUB_ACTIONS; // įspėjimai tikrinami paprastu pavidalu; „Actions“ pavidalas – atskirai
const { NUOTRAUKU_PODELIS, paruosti, paruostiPortreta } = await import('../src/lib/apdorojimas.ts');
rmSync(NUOTRAUKU_PODELIS, { recursive: true, force: true });
after(() => { for (const k of [K, path.dirname(NUOTRAUKU_PODELIS)]) rmSync(k, { recursive: true, force: true }); });

/** Viršus raudonas, apačia mėlyna – matyti, ar teisingai pasukta. */
const piesinys = (w: number, h: number): Sharp =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#00f"/><rect width="100%" height="50%" fill="#f00"/></svg>`));
const sukurta = (adresas: string): string => path.join(NUOTRAUKU_PODELIS, path.basename(adresas));
async function spalva(failas: string, dalis: number): Promise<'raudona' | 'mėlyna'> {
  const { data, info } = await sharp(failas).raw().toBuffer({ resolveWithObject: true });
  const i = (Math.floor(info.height * dalis) * info.width + Math.floor(info.width / 2)) * info.channels;
  return (data[i] ?? 0) > (data[i + 2] ?? 0) ? 'raudona' : 'mėlyna';
}

test('dydžiai: maža nuotrauka nedidinama, didelė mažinama iki 1600 px pagal ilgesniąją kraštinę', () => {
  assert.deepEqual(sumazinta(4032, 3024), { plotis: 1600, aukstis: 1200 });
  assert.deepEqual(sumazinta(3024, 4032), { plotis: 1200, aukstis: 1600 });
  assert.deepEqual(sumazinta(200, 150), { plotis: 200, aukstis: 150 });
  assert.deepEqual([200, 360, 500, 1200, 1600].map((p) => koduojami(p)), [[200], [360], [360, 500], [360, 640, 960, 1200], [360, 640, 960, 1600]]);
});

test('sizes: už rėmelį platesnei nuotraukai reikia didesnio failo, siauresnei – ne', () => {
  const PLOTIS = '(max-width: 48rem) 45vw, 21.5rem';
  assert.equal(sizes({ plotis: 1600, aukstis: 1200 }, 1, PLOTIS), '(max-width: 48rem) 60vw, 28.7rem');
  assert.equal(sizes({ plotis: 1200, aukstis: 1600 }, 1, PLOTIS), PLOTIS);
  assert.equal(sizes({ plotis: 1600, aukstis: 1200 }, 4 / 3, PLOTIS), PLOTIS);
});

test('/admin nuotraukas mažina iki to paties dydžio', () => {
  const k = YAML.parse(readFileSync('public/admin/config.yml', 'utf8')) as { media_libraries: { all: { max_file_size: number; transformations: { raster_image: object } } } };
  assert.deepEqual(k.media_libraries.all.transformations.raster_image, { format: 'webp', quality: 80, width: IKELIAMA, height: IKELIAMA });
  assert.equal(k.media_libraries.all.max_file_size, 15 * 1024 * 1024);
});

test('telefono nuotrauka: visi failai pasukti teisingai, be GPS ir kitų metaduomenų', async () => {
  const f = path.join(K, 'telefono.jpg');
  // Telefonas laikytas stačiai: pikseliai gulsti, viršus – kairėje, žyma 6 – pasukti pagal laikrodžio rodyklę
  await sharp(await piesinys(3000, 4000).rotate(-90).png().toBuffer()).withExif(TELEFONO).withMetadata({ orientation: 6 }).jpeg().toFile(f);
  const pradine = await sharp(f).metadata();
  assert.deepEqual([pradine.width, pradine.height, pradine.orientation], [4000, 3000, 6]);
  assert.ok(pradine.exif?.includes('Bandomasis'), 'bandomojoje nuotraukoje metaduomenys yra');

  const n = await paruosti(f, 'bandymas', true);
  assert.ok(n);
  assert.deepEqual([n.plotis, n.aukstis, n.plociai], [1200, 1600, [360, 640, 960, 1200]]);
  const visi = [...srcset(n).split(', ').map((x) => x.split(' ')[0] ?? ''), bendrinimui(n)];
  assert.equal(visi.length, 5);
  for (const a of visi) {
    const m = await sharp(sukurta(a)).metadata();
    assert.ok(m.width < m.height, a);
    assert.ok(Math.abs(m.width / m.height - 0.75) < 0.002, a);
    assert.deepEqual([m.exif, m.xmp, m.iptc, m.orientation], [undefined, undefined, undefined, undefined], a);
    assert.deepEqual([await spalva(sukurta(a), 0.1), await spalva(sukurta(a), 0.9)], ['raudona', 'mėlyna'], a);
    assert.doesNotMatch(readFileSync(sukurta(a), 'latin1'), /Bandomasis|GPS|Exif/, a);
  }
});

test('/admin sumažinta nuotrauka publikuojama tokia, kokia yra; su metaduomenimis – perkoduojama', async () => {
  const svari = path.join(K, 'svari.webp');
  await piesinys(1600, 1200).webp({ quality: 80 }).toFile(svari);
  const n = await paruosti(svari, 'bandymas');
  assert.ok(n);
  assert.deepEqual(readFileSync(sukurta(didele(n))), readFileSync(svari));

  const suVieta = path.join(K, 'su-vieta.webp');
  await piesinys(1600, 1200).withExif(TELEFONO).webp({ quality: 80 }).toFile(suVieta);
  assert.ok((await sharp(suVieta).metadata()).exif);
  const v = await paruosti(suVieta, 'bandymas');
  assert.ok(v);
  assert.equal((await sharp(sukurta(didele(v))).metadata()).exif, undefined);
});

test('sugadinta, nukirsta ar dingusi nuotrauka – įspėjimas, o ne klaida ar sulūžęs paveikslėlis', async (t) => {
  const ispejimai = t.mock.method(console, 'warn', () => undefined).mock;
  const sveika = await piesinys(1200, 900).jpeg().toBuffer();
  writeFileSync(path.join(K, 'nukirsta.jpg'), sveika.subarray(0, sveika.length / 2));
  writeFileSync(path.join(K, 'tekstas.webp'), 'tai ne nuotrauka');
  writeFileSync(path.join(K, 'tuscia.jpg'), '');
  const buvo = readdirSync(NUOTRAUKU_PODELIS).length;
  for (const f of ['nukirsta.jpg', 'tekstas.webp', 'tuscia.jpg', 'nera.jpg']) assert.equal(await paruosti(path.join(K, f), f, true), undefined, f);
  assert.equal(ispejimai.callCount(), 4);
  assert.match(String(ispejimai.calls[0]?.arguments[0]), /^\[turinys\] nukirsta\.jpg: nuotraukos nepavyko perskaityti – ji nerodoma/);
  assert.equal(readdirSync(NUOTRAUKU_PODELIS).length, buvo, 'iš sugadintos nuotraukos nesukuriama nieko');
});

test('„Actions“ lange įspėjimas virsta geltonu pranešimu', async (t) => {
  const ispejimai = t.mock.method(console, 'warn', () => undefined).mock;
  process.env.GITHUB_ACTIONS = 'true';
  t.after(() => { delete process.env.GITHUB_ACTIONS; });
  assert.equal(await paruosti(path.join(K, 'kita.jpg'), 'kita.jpg', true), undefined);
  assert.match(String(ispejimai.calls[0]?.arguments[0]), /^::warning title=Turinys::kita\.jpg: /);
});

/* Žmonių nuotraukos --------------------------------------------------------------- */

test('iškarpa: didžiausias 4:5 plotas, per vidurį, o atmetamo aukščio viršuje – tik dalis', () => {
  assert.equal(PORTRETO_VIRSUJE, 0.3);
  assert.deepEqual(iskarpa(1600, 1200), { left: 320, top: 0, width: 960, height: 1200 }, 'gulsčia');
  assert.deepEqual(iskarpa(1200, 1200), { left: 120, top: 0, width: 960, height: 1200 }, 'kvadratinė');
  assert.deepEqual(iskarpa(1200, 1600), { left: 0, top: 30, width: 1200, height: 1500 }, 'stačia: viršuje – 30 iš 100 px');
  assert.deepEqual(iskarpa(900, 1600), { left: 0, top: 143, width: 900, height: 1125 }, 'aukšta');
  assert.deepEqual(iskarpa(800, 1000), { left: 0, top: 0, width: 800, height: 1000 }, 'jau 4:5');
  // Plotas niekada neišeina už nuotraukos
  for (const [w, h] of [[1, 1], [1, 900], [900, 1], [3, 4], [999, 1001], [1601, 901]] as const) {
    const p = iskarpa(w, h);
    assert.ok(p.width >= 1 && p.height >= 1 && p.left >= 0 && p.top >= 0 && p.left + p.width <= w && p.top + p.height <= h, `${w}×${h}`);
  }
});

const portretoFailai = (n: Portretas): string[] => n.plociai.map((w) => sukurta(portretoAdresas(n, w)));

test('portretas: 4:5 kopijos 320 ir 640 px, maža nedidinama, įkeltas failas nepublikuojamas', async () => {
  const f = path.join(K, 'zmogus.webp');
  for (const [w, h, plociai] of [[1000, 750, [320, 600]], [750, 1000, [320, 640]], [1000, 1000, [320, 640]], [640, 800, [320, 640]], [200, 150, [120]]] as const) {
    await piesinys(w, h).webp({ quality: 80 }).toFile(f);
    const n = await paruostiPortreta(f, 'bandymas');
    assert.ok(n);
    assert.deepEqual(n.plociai, plociai, `${w}×${h}`);
    assert.deepEqual([n.plotis, n.aukstis], [plociai.at(-1), (plociai.at(-1) as number) * 1.25]);
    for (const [i, x] of portretoFailai(n).entries()) {
      const m = await sharp(x).metadata();
      assert.deepEqual([m.format, m.width, m.height], ['webp', plociai[i], (plociai[i] as number) * 1.25]);
      assert.ok(!readFileSync(x).equals(readFileSync(f)), 'net ir 640×800 WebP perkoduojama');
      assert.match(`nuotraukos/${path.basename(x)}`, PORTRETO_FAILAS);
    }
  }
  assert.deepEqual(PORTRETO_DYDZIAI, [320, 640]);
  assert.doesNotMatch(`nuotraukos/${'0a'.repeat(8)}-640.webp`, PORTRETO_FAILAS, 'darbų nuotraukos į portretų talpą nepatenka');
});

test('portretas iš telefono: pasuktas, be fotografavimo vietos', async () => {
  const f = path.join(K, 'zmogus.jpg');
  await sharp(await piesinys(3000, 4000).rotate(-90).png().toBuffer()).withExif(TELEFONO).withMetadata({ orientation: 6 }).jpeg().toFile(f);
  const n = await paruostiPortreta(f, 'bandymas');
  assert.ok(n);
  assert.deepEqual(n.plociai, [320, 640]);
  for (const x of portretoFailai(n)) {
    const m = await sharp(x).metadata();
    assert.deepEqual([m.exif, m.xmp, m.iptc, m.orientation], [undefined, undefined, undefined, undefined]);
    assert.deepEqual([await spalva(x, 0.1), await spalva(x, 0.9)], ['raudona', 'mėlyna']);
    assert.doesNotMatch(readFileSync(x, 'latin1'), /Bandomasis|GPS|Exif/);
  }
});

test('portreto failas dingęs, nukirstas ar ne nuotrauka: įspėjama, jokių kopijų', async (t) => {
  const ispejimai = t.mock.method(console, 'warn', () => undefined).mock;
  const sveika = await piesinys(1200, 1600).jpeg().toBuffer();
  const pries = readdirSync(NUOTRAUKU_PODELIS).length;
  for (const turinys of [undefined, sveika.subarray(0, sveika.length / 2), Buffer.from('tai ne nuotrauka'), Buffer.alloc(0)]) {
    const f = path.join(K, 'sugadintas-zmogus.jpg');
    if (turinys) writeFileSync(f, turinys);
    assert.equal(await paruostiPortreta(f, 'komanda: „x.jpg“'), undefined);
  }
  assert.equal(ispejimai.callCount(), 4);
  assert.equal(readdirSync(NUOTRAUKU_PODELIS).filter((f) => !f.endsWith('.laikinas')).length, pries);
});
