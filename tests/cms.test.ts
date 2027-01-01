/* „Sveltia CMS“ laikoma savame serveryje: ar visi failai vietoje ir ar jie tie patys, kuriuos išleido autoriai */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import YAML from 'yaml';
import { SVETAINE, domenoVardas } from '../src/lib/adresas.ts';
import { REPOZITORIJA } from '../src/lib/github.ts';
import { arMetai } from '../src/lib/patirtis.ts';

const ADMIN = 'public/admin';
const html = readFileSync(path.join(ADMIN, 'index.html'), 'utf8');
const [, versija = '', suma = ''] = /src="\.\/sveltia-cms-([\d.]+)\/sveltia-cms\.js" integrity="(sha384-[^"]+)"/.exec(html) ?? [];
const katalogas = path.join(ADMIN, `sveltia-cms-${versija}`);
const kodas = readFileSync(path.join(katalogas, 'sveltia-cms.js'));

test('CMS failas – būtent tas, kurio kontrolinė suma nurodyta, šalia – licencija', () => {
  assert.equal(`sha384-${createHash('sha384').update(kodas).digest('base64')}`, suma);
  assert.ok(existsSync(path.join(katalogas, 'LICENSE.txt')));
  assert.deepEqual(readdirSync(ADMIN).filter((f) => f.startsWith('sveltia-cms-')), [`sveltia-cms-${versija}`], 'senos versijos ištrinamos');
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
});

test('yra visos dalys, kurias CMS prireikus įsikelia', () => {
  const chunks = path.join(katalogas, 'chunks');
  const dalys = readdirSync(chunks).filter((f) => f.endsWith('.js'));
  assert.ok(dalys.length > 10, `rasta dalių: ${dalys.length}`);
  for (const d of dalys) {
    for (const [, f = ''] of readFileSync(path.join(chunks, d), 'utf8').matchAll(/(?:from|import\(?|new URL\()\s*["'`](\.{1,2}\/[^"'`]+\.(?:js|wasm|woff2))["'`]/g)) {
      assert.ok(existsSync(path.join(chunks, f)), `${d}: trūksta ${f}`);
    }
  }
});

test('vietinės bibliotekų kopijos – tų versijų, kurių prašo CMS', () => {
  const { imports } = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '{}') as { imports: Record<string, string> };
  assert.equal(Object.keys(imports).length, 2);
  for (const [is, i] of Object.entries(imports)) {
    const [, biblioteka = '', turima] = /^https:\/\/unpkg\.com\/(@?[^@]+)@([\d.]+)\//.exec(is) ?? [];
    const reikia = new RegExp(`["\`]?${biblioteka}["\`]?:\`\\^([\\d.]+)\``).exec(kodas.toString('utf8'))?.[1];
    assert.equal(turima, reikia, biblioteka);
    assert.ok(existsSync(path.join('public', i)), i);
  }
});

interface Laukas { name: string; label: string; widget: string; type?: string; format?: string; options?: { value: string; label: string }[]; multiple?: boolean; pattern?: [string, string]; required?: boolean; hint?: string; default?: unknown; dropdown_threshold?: number; collection?: string; file?: string; value_field?: string; display_fields?: string[]; collapsed?: boolean; summary?: string; label_singular?: string; choose_url?: boolean; media_folder?: string; public_folder?: string; media_libraries?: object; fields?: Laukas[] }
interface Skiltis { name: string; label: string; file?: string; folder?: string; slug?: { template: string }; fields: Laukas[] }
const k = YAML.parse(readFileSync(path.join(ADMIN, 'config.yml'), 'utf8')) as {
  backend: { repo: string }; site_url: string; display_url: string; slug: { timezone: string }; collections: [Skiltis]; singletons: Skiltis[];
};
const laukai = (s: Skiltis): string[] => s.fields.map((l) => l.name);
/** Laukai, kuriuos skaito kodas: vardai jo schemoje – z.object({ … }). */
const kode = (failas: string, nuo: string): string => readFileSync(failas, 'utf8').split(nuo)[1]?.split('});')[0] ?? '';

test('/admin laukai – tie, kuriuos skaito svetainė', () => {
  assert.equal(k.backend.repo, REPOZITORIJA.replace('https://github.com/', ''));
  assert.deepEqual([k.site_url, k.display_url], [SVETAINE, SVETAINE]);
  const [darbai] = k.collections;
  assert.equal(darbai.folder, 'src/darbai');
  const schema = kode('src/lib/darbai.ts', 'const DARBAS = z.object({');
  assert.equal(laukai(darbai).length, 6);
  for (const l of laukai(darbai)) assert.match(schema, new RegExp(`^\\s*${l}:`, 'm'), l);
  assert.deepEqual(k.singletons.map((s) => s.name), ['kategorijos', 'pradzia', 'paslaugos', 'apie', 'komanda', 'kontaktai', 'nustatymai']);
  for (const s of k.singletons) {
    assert.equal(s.file, `src/data/${s.name}.yml`);
    const failoSchema = kode('src/lib/duomenys.ts', `data/${s.name}.yml`);
    for (const l of laukai(s)) assert.match(failoSchema, new RegExp(`\\b${l}:`), `${s.name}: ${l}`);
  }
});

test('darbo kategorijos – iš vadovo sąrašo: faile – identifikatorius, ekrane – pavadinimas', () => {
  const [darbai] = k.collections;
  const skiltis = k.singletons.find((s) => s.name === 'kategorijos');
  const [sarasas] = skiltis?.fields ?? [];
  assert.deepEqual([skiltis?.label, sarasas?.name, sarasas?.widget, sarasas?.required], ['Darbų kategorijos', 'sarasas', 'list', false]);
  assert.deepEqual(sarasas?.fields?.map((l) => [l.name, l.widget, l.default]), [['pavadinimas', 'string', undefined], ['id', 'hidden', 'k-{{uuid_shorter}}']]);
  const l = darbai.fields.find((x) => x.name === 'rusys');
  assert.deepEqual([l?.label, l?.widget, l?.multiple, l?.required], ['Kategorijos', 'relation', true, false]);
  assert.deepEqual([l?.collection, l?.file, l?.value_field, l?.display_fields], ['_singletons', 'kategorijos', 'sarasas.*.id', ['sarasas.*.pavadinimas']]);
  assert.ok((l?.dropdown_threshold ?? 0) >= 20, 'varnelės, o ne išskleidžiamas sąrašas');
  // Užuominos siunčia į skiltis jų vardais
  assert.ok(l?.hint?.includes(`skiltyje „${skiltis?.label}“`));
  assert.ok(sarasas?.hint?.includes(`skiltyje „${darbai.label}“`));
});

test('darbo data nebūtina ir be numatytosios reikšmės, o sukūrimo diena – katalogo varde', () => {
  const [darbai] = k.collections;
  const data = darbai.fields.find((l) => l.name === 'data');
  assert.deepEqual([data?.widget, data?.type, data?.format, data?.required], ['datetime', 'date', 'YYYY-MM-DD', false]);
  // Numatytąją reikšmę CMS pritaiko ir atidarytam senam įrašui – jis gautų šios dienos datą
  for (const s of [darbai, ...k.singletons]) for (const l of s.fields) assert.equal(l.default, undefined, `${s.name}: ${l.name}`);
  assert.equal(darbai.slug?.template, '{{year}}-{{month}}-{{day}}-{{fields.pavadinimas}}');
  assert.equal(k.slug.timezone, 'local');
});

test('sąrašų eilutės (paslaugos, vertybės) – pavadinimas ir sakinys', () => {
  for (const [skiltis, sarasas] of [['paslaugos', 'sarasas'], ['apie', 'vertybes']]) {
    const l = k.singletons.find((s) => s.name === skiltis)?.fields.find((x) => x.name === sarasas);
    assert.deepEqual(l?.fields?.map((x) => x.name), ['pavadinimas', 'sakinys'], skiltis);
  }
});

test('komanda: jungiklis, žmonės ir jų nuotraukos', () => {
  const skiltis = k.singletons.find((s) => s.name === 'komanda');
  const [rodyti, sarasas, ...kiti] = skiltis?.fields ?? [];
  assert.deepEqual([skiltis?.label, kiti.length], ['Komanda', 0]);
  assert.deepEqual([rodyti?.name, rodyti?.label, rodyti?.widget, rodyti?.required], ['rodyti', 'Rodyti svetainėje', 'boolean', false]);
  assert.deepEqual([sarasas?.name, sarasas?.label, sarasas?.label_singular, sarasas?.widget, sarasas?.required, sarasas?.collapsed, sarasas?.summary], ['sarasas', 'Komandos nariai', 'Komandos narys', 'list', false, true, '{{vardas}}']);
  assert.deepEqual(sarasas?.fields?.map((l) => [l.name, l.widget, l.required]), [['vardas', 'string', undefined], ['pareigos', 'string', false], ['nuotrauka', 'image', false]]);
  for (const l of sarasas?.fields ?? []) assert.match(kode('src/lib/duomenys.ts', 'data/komanda.yml'), new RegExp(`\\b${l.name}:`), l.name);
  for (const l of [rodyti, ...(sarasas?.fields ?? [])]) assert.equal(l?.default, undefined, l?.name);
  // Užuominos remiasi jungiklio ir skyriaus vardais
  assert.ok(sarasas?.hint?.includes(`„${rodyti?.label}“`));
  for (const l of [rodyti, sarasas]) assert.ok(l?.hint?.includes('„Mūsų komanda“'));
  assert.match(readFileSync('src/pages/index.astro', 'utf8'), /<h2>Mūsų komanda<\/h2>/);

  // Nuotraukos – savame kataloge, iš kurio jas skaito svetainė; didesnės kaip 1000 px viešoje repozitorijoje nelaikomos
  const nuotrauka = sarasas?.fields?.find((l) => l.name === 'nuotrauka');
  assert.equal(nuotrauka?.choose_url, false);
  assert.deepEqual([nuotrauka?.media_folder, nuotrauka?.public_folder], ['/src/data/komandos-nuotraukos', './komandos-nuotraukos']);
  assert.match(readFileSync('src/lib/komanda.ts', 'utf8'), /'data\/komandos-nuotraukos'/);
  assert.deepEqual(nuotrauka?.media_libraries, { all: { transformations: { raster_image: { format: 'webp', quality: 80, width: 1000, height: 1000 } } }, default: { config: { folders: ['field'] } } });
});

test('„patirtis nuo“ /admin lange priimami tie patys metai, kuriuos supranta svetainė', () => {
  const [sablonas = '', paaiskinimas] = k.singletons.find((s) => s.name === 'pradzia')?.fields.find((l) => l.name === 'patirtis_nuo')?.pattern ?? [];
  assert.match(paaiskinimas ?? '', /tik metus/);
  for (const t of ['2010', '1998', '16', '2010 m.', 'nuo 2010', '20100', '']) assert.equal(new RegExp(sablonas).test(t), arMetai(t), t);
});

test('domeno apmokėjimo data: laukas yra, datos pavidalas – tas, kurį supranta svetainė, užuominoje – tikrasis domenas', () => {
  const l = k.singletons.find((s) => s.name === 'nustatymai')?.fields.find((x) => x.name === 'domenas_iki');
  assert.deepEqual([l?.label, l?.widget, l?.type, l?.format], ['Domenas apmokėtas iki', 'datetime', 'date', 'YYYY-MM-DD']);
  assert.ok(l?.hint?.includes(` ${domenoVardas(SVETAINE)}.`), 'CLAUDE.md, „Svetainės adresas ir domenas“');
  assert.match(l?.hint ?? '', /metais vėlesnė/, 'šalia lauko – mygtukas „Today“');
});
