/* Ar svetainė susikuria su įprastu, nepilnu, klaidingu ir tuščiu turiniu, ir kas tada rodoma */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { domenoVardas } from '../src/lib/adresas.ts';
import type { EilesDarbas } from '../src/lib/eile.ts';
import { DOMENAS_IKI, type Rusis } from './bandomasis-turinys.mjs';
import { kurti as kurtiSvetaine } from './kurti.mjs';
import { DARBAI, ILGAS, ILGOS, SESIOLIKA, TRUMPAS, id } from './pavyzdziai/darbai.mjs';
import { ZMONES } from './pavyzdziai/zmones.mjs';

sharp.cache(false);

/** Tikrasis adresas – numatytasis: bandomieji kūrimai be AD_ADRESAS kuria būtent jam. */
const SVETAINE = 'https://augdeiva.lt';
const LAIKINAS = 'https://augdeiva.github.io';
/** Puslapiai, kurių paieškoje nereikia niekada. Kol darbų nėra, prie jų prisideda ir /darbai/. */
const NIEKADA = ['404.html', 'admin/bukle/index.html'];

/** Adresai ir atvirumas paieškai. Savame domene atidaryta viskas, išskyrus NIEKADA, laikinu adresu – nieko. */
function patikrintiAdresus(dist: string, html: string[], svetaine: string): void {
  const uzdaryti: string[] = [];
  for (const f of html) {
    const h = readFileSync(path.join(dist, f), 'utf8');
    const uzdarytas = h.includes('<meta name="robots" content="noindex">');
    if (uzdarytas) uzdaryti.push(f);
    // Kanoninį adresą turi kiekvienas indeksuojamas puslapis ir tik jis
    const tikras = uzdarytas ? undefined : `${svetaine}/${encodeURI(f.replace(/index\.html$/, ''))}`;
    assert.equal(/<link rel="canonical" href="([^"]+)"/.exec(h)?.[1], tikras, f);
    assert.equal(/<meta property="og:url" content="([^"]+)"/.exec(h)?.[1], tikras, f);
    assert.ok(/<meta property="og:image" content="([^"]+)"/.exec(h)?.[1]?.startsWith(`${svetaine}/`), f);
    const imone = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(h)?.[1] ?? '{}') as { url?: string; image?: string };
    assert.deepEqual([imone.url, imone.image], [`${svetaine}/`, `${svetaine}/bendrinimas.png`], f);
    // „//“ – nes „github.com/augdeiva/augdeiva.github.io“ yra repozitorija, ne svetainės adresas
    assert.ok(!h.includes((svetaine === SVETAINE ? LAIKINAS : SVETAINE).replace('https:', '')), `${f}: kitas svetainės adresas`);
  }
  const robots = readFileSync(`${dist}/robots.txt`, 'utf8');
  if (!domenoVardas(svetaine)) {
    assert.deepEqual(uzdaryti, html);
    assert.deepEqual(readdirSync(dist).filter((f) => f.startsWith('sitemap')), []);
    assert.match(robots, /^User-agent: \*\nDisallow: \/$/m);
    assert.doesNotMatch(robots, /Allow|Sitemap/);
    return;
  }
  const yraDarbu = html.some((f) => /^darbai\/.+\/index\.html$/.test(f));
  assert.deepEqual(uzdaryti, [...NIEKADA, ...(yraDarbu ? [] : ['darbai/index.html'])]);
  assert.equal(robots, `User-agent: *\nAllow: /\n\nSitemap: ${svetaine}/sitemap-index.xml\n`);
  assert.match(readFileSync(`${dist}/sitemap-index.xml`, 'utf8'), new RegExp(`<loc>${svetaine}/sitemap-0\\.xml</loc>`));
  const zemelapis = [...readFileSync(`${dist}/sitemap-0.xml`, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1] ?? '');
  assert.deepEqual(zemelapis.sort(), html.filter((f) => !uzdaryti.includes(f)).map((f) => `${svetaine}/${encodeURI(f.replace(/index\.html$/, ''))}`).sort());
}

interface Sukurta { isvestis: string; dist: string; puslapis: (k: string) => string }
async function kurti(rusis: Rusis, netvarkingi = false, kita: Record<string, string> = {}, vardas: string = rusis): Promise<Sukurta> {
  const { isvestis } = await kurtiSvetaine(rusis, `kurimas-${vardas}`, netvarkingi, kita);
  const dist = `.bandymai/kurimas-${vardas}`;
  await promisify(execFile)(process.execPath, ['scripts/tikrinti-nuorodas.mjs', dist], { env: { ...process.env, ...kita } });
  const html = readdirSync(dist, { recursive: true }).map((f) => String(f).replaceAll(path.sep, '/')).filter((x) => x.endsWith('.html') && x !== 'admin/index.html').sort();
  // Jokių sulūžusių paveikslėlių ir jokio neapdoroto turinio
  for (const f of html) assert.doesNotMatch(readFileSync(path.join(dist, f), 'utf8'), /undefined|\[object|NaN|src=""|href=""/, f);
  patikrintiAdresus(dist, html, kita['AD_ADRESAS'] ?? SVETAINE);
  return { isvestis, dist, puslapis: (k) => readFileSync(`${dist}/${k.endsWith('.html') ? k : `${k}index.html`}`, 'utf8') };
}
const beTarpu = (t: string): string => t.replaceAll('\u00a0', ' ').replaceAll('&quot;', '"');
/** Vieno elemento, kurio pradžia atitinka, HTML iki jo pabaigos žymos (vidinių tokių pat nėra). */
const dalis = (html: string, zyma: string, atributai: string): string => new RegExp(`<${zyma}[^>]*${atributai}[^>]*>[\\s\\S]*?</${zyma}>`).exec(html)?.[0] ?? '';
const tekstas = (h: string): string => beTarpu(h.replace(/<[^>]+>|&nbsp;/g, ' ')).replace(/\s+/g, ' ').trim();
const skyriai = (html: string): string[] => [...html.matchAll(/<section class="[^"]*" id="([^"]+)"/g)].map((m) => m[1] ?? '');
/** Šviesios žalsvos juostos: jų turi būti lygiai viena arba, kai nėra kam, nė vienos. */
const sviesus = (html: string): string[] => [...html.matchAll(/<section class="[^"]*skyrius--atspalvis[^"]*" id="([^"]+)"/g)].map((m) => m[1] ?? '');
const punktai = (d: string): string[] => [...d.matchAll(/<a [^>]*>([^<>]+)<\/a>/g)].map((m) => m[1] ?? '');
const meniu = (html: string): string[] => punktai(dalis(html, 'nav', 'class="meniu"'));
const faktai = (html: string): string[] => [...dalis(html, 'ul', 'class="virsus__faktai"').matchAll(/<li[^>]*>([^<]*)<\/li>/g)].map((m) => beTarpu(m[1] ?? ''));
const virsaus = (html: string): string => html.slice(html.indexOf('<section class="virsus'), html.indexOf('</section>'));
const mygtukai = (h: string): string[] => [...h.matchAll(/<a class="mygtukas[^"]*" href="([^"]+)"/g)].map((m) => m[1] ?? '');
const korteles = (html: string): string[] => [...html.matchAll(/<li class="darbas"[^>]*>\s*<a href="\/darbai\/([^/]+)\/"/g)].map((m) => m[1] ?? '');
const rusiuMygtukai = (html: string): string[] => [...html.matchAll(/<button [^>]*data-rusis="([^"]*)"[^>]*>([^<]*)</g)].map((m) => `${m[2]} #${m[1]}`);
/** Darbų sąrašo kortelių žymos, iš viršaus. */
const zymos = (html: string): string[] => html.split('<li class="darbas"').slice(1).map((k) => [...k.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]).join(', '));
const aprasymas = (html: string): string => /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? '';

test('pilnas turinys: septyni darbai, vieno darbo puslapis, netvarkingi darbai', async () => {
  const { isvestis, dist, puslapis } = await kurti('pilnas', true);
  const pradzia = puslapis('');
  assert.deepEqual(skyriai(pradzia), ['paslaugos', 'darbai', 'apie', 'kontaktai']);
  assert.deepEqual(sviesus(pradzia), ['darbai']);
  assert.deepEqual(meniu(pradzia), ['Paslaugos', 'Darbai', 'Apie mus', 'Kontaktai']);
  assert.match(pradzia, /<title>Augdeiva – statybos darbai nuo pamatų iki raktų, Kaunas<\/title>/);
  assert.match(beTarpu(pradzia), /<h1>Statome nuo pamatų <em>iki raktų<\/em><\/h1>/);
  // Viršuje – naujausias darbas su užrašu ir nuoroda, po juo – faktų juosta
  assert.match(pradzia, /<section class="virsus">/);
  assert.match(beTarpu(dalis(pradzia, 'figcaption', '')), new RegExp(`<a href="/darbai/${id(DARBAI[0]!)}/">Pavyzdys: vienbutis namas, Kauno r\\.</a>`));
  assert.deepEqual(faktai(pradzia), ['Kauno r.', 'Dirbame visoje Lietuvoje', '16 metų patirtis']);
  assert.deepEqual(mygtukai(virsaus(pradzia)), ['tel:+37060000001', '#darbai']);
  assert.deepEqual(korteles(pradzia), DARBAI.slice(1, 7).map(id), 'pradžioje – šeši naujausi, be rodomo viršuje');
  assert.match(pradzia, /href="\/darbai\/">Visi darbai<\/a>/);
  assert.equal([...pradzia.matchAll(/class="paslauga__nr"[^>]*>(\d\d)</g)].map((m) => m[1]).join(' '), '01 02 03 04 05 06 07 08 09 10');

  const visi = puslapis('darbai/');
  assert.deepEqual(korteles(visi), [
    ...DARBAI.map(id), '2023-05-09-pasukta', '2023-05-08-stacios', '2023-05-07-placios', '2023-05-06-maza', '2023-05-05-dalis-sugadinta', '2023-05-01-be-datos', 'be-datos-visai', 'objektas-be-datos',
  ], 'naujausi pirmi; be datos – pagal dieną iš katalogo vardo, o jos nesant – gale; be pavadinimo, be nuotraukų ir sugadinti – praleisti');
  assert.deepEqual(rusiuMygtukai(visi), ['Visi #', 'Namas iki raktų #namas-iki-raktu', 'Pamatai #pamatai', 'Lauko tinklai #lauko-tinklai', 'Mūras #muras', 'Stogai ir langai #stogai-ir-langai', 'Fasadai #fasadai', 'Grindų betonavimas #grindu-betonavimas'], 'tik rūšys, kurių darbų yra');
  assert.match(visi, /data-rusis="stogai-ir-langai" data-id="stogai"/, 'senesnėse nuorodose – identifikatorius');
  assert.match(visi, /<div class="atranka js-only"/);
  assert.match(visi, /data-rusys="namas-iki-raktu pamatai muras stogai-ir-langai"/);
  assert.equal(aprasymas(visi), 'Mūsų darbai: namas iki raktų, pamatai, lauko tinklai, mūras, stogai ir langai, fasadai, grindų betonavimas. Kauno r.');
  assert.deepEqual(skyriai(visi), ['kontaktai'], 'paskambinti galima ir iš darbų puslapio');
  assert.match(puslapis('404.html'), /href="\/darbai\/">Darbai<\/a>/);

  for (const x of [
    '2023-05-04-be-pavadinimo: nėra pavadinimo', '2023-05-03-be-nuotrauku: nėra nė vienos tinkamos nuotraukos', '2023-05-02-sugadintas: nėra nė vienos',
    'dalis-sugadinta/nukirsta.jpg: nuotraukos nepavyko perskaityti', 'dalis-sugadinta/nera.webp: nerastas nuotraukos failas', 'dalis-sugadinta: kategorijos „tokios-nera“ sąraše nėra',
    '2023-04-01-ne-yaml/index.yml nepavyko perskaityti', '2023-03-01-tuscias-katalogas: nėra failo index.yml', 'be-datos-visai: netinkama data „vakar“',
  ]) assert.ok(isvestis.includes(x), x);
  // Darbas be datos – įprasta būsena: metų nėra, įspėjimo taip pat; katalogo diena lankytojui nerodoma
  assert.doesNotMatch(isvestis, /^\[turinys\].*(?:2023-05-01-be-datos|objektas-be-datos)/m);
  for (const x of ['2023-05-01-be-datos', 'objektas-be-datos', 'be-datos-visai']) assert.doesNotMatch(tekstas(dalis(puslapis(`darbai/${x}/`), 'aside', 'class="faktai"')), /Metai|20\d\d/, x);

  const darbas = puslapis(`darbai/${id(DARBAI[0]!)}/`);
  const skydas = dalis(darbas, 'aside', 'class="faktai"');
  assert.match(tekstas(skydas), /^Vieta Kauno r\. Metai 2026 Kas padaryta Namas iki raktų Pamatai Mūras Stogai ir langai Bandomasis aprašas: .+ danga\. Darbai atlikti nuo pamatų iki stogo\. Skambinti \+370 600 00001 Rašyti el\. laišką$/);
  assert.deepEqual(mygtukai(skydas), ['tel:+37060000001', `mailto:pavyzdys@example.com?subject=${encodeURIComponent('Dėl statybos: Pavyzdys: vienbutis namas')}`]);
  assert.equal([...darbas.matchAll(/data-nuotrauka(?=[ >])/g)].length, 4);
  assert.match(darbas, /href="\/darbai\/">← Visi darbai<\/a>/);
  assert.doesNotMatch(darbas, /Kiti darbai/);
  // Gretimi darbai – sąrašo tvarka, ratu: prieš pirmą – paskutinis
  assert.equal(tekstas(dalis(darbas, 'nav', 'class="gretimi"')), '← Ankstesnis darbas Kitas darbas →');
  assert.deepEqual([...dalis(darbas, 'nav', 'class="gretimi"').matchAll(/aria-label="((?:Anks|Kit)[^"]+: [^"]+)"/g)].map((m) => m[1]), ['Ankstesnis darbas: Bandomasis objektas be datos', `Kitas darbas: ${DARBAI[1]!.pavadinimas}`]);
  assert.deepEqual([...dalis(darbas, 'nav', 'class="gretimi"').matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ['/darbai/objektas-be-datos/', `/darbai/${id(DARBAI[1]!)}/`]);
  // Peržiūros sąrašas: ta pati tvarka, kiekvieno darbo nuotraukos – tos pačios didelės kopijos kaip jo puslapyje
  const sarasas = JSON.parse(readFileSync(`${dist}/darbai/nuotraukos.json`, 'utf8')) as EilesDarbas[];
  assert.deepEqual(sarasas.map((x) => x.adresas), korteles(visi).map((x) => `/darbai/${x}/`));
  for (const x of sarasas) {
    const h = puslapis(x.adresas.slice(1));
    assert.deepEqual(x.nuotraukos, [...h.matchAll(/<a href="([^"]+)" data-nuotrauka/g)].map((m) => m[1]), x.adresas);
    for (const n of x.nuotraukos) assert.ok(existsSync(dist + n), n);
  }
  assert.match(darbas, /data-sarasas="\/darbai\/nuotraukos\.json"/);
  assert.match(darbas, /<meta property="og:image" content="https:\/\/augdeiva\.lt\/nuotraukos\/[0-9a-f]+-bendrinimui\.jpg"/);
  // Iš dalies sugadintas: lieka viena tinkama nuotrauka ir žinoma rūšis; vietos nėra – nėra ir jos eilutės
  const sugadintas = puslapis('darbai/2023-05-05-dalis-sugadinta/');
  assert.equal([...sugadintas.matchAll(/data-nuotrauka(?=[ >])/g)].length, 1);
  assert.match(tekstas(dalis(sugadintas, 'aside', 'class="faktai"')), /^Metai 2023 Kas padaryta Mūras Skambinti/);
  // Be vietos ir be datos – kortelėje nėra ir baltos lentelės
  assert.equal([...visi.matchAll(/class="darbas__vieta"/g)].length, 7 + 5, 'be lentelės – tik darbai be vietos ir metų');

  // Publikuojamose nuotraukose nėra nei pasukimo žymų, nei fotografavimo vietos
  const failai = readdirSync(`${dist}/nuotraukos`);
  assert.ok(failai.length > 80, String(failai.length));
  for (const f of failai) {
    const m = await sharp(`${dist}/nuotraukos/${f}`).metadata();
    assert.deepEqual([m.exif, m.xmp, m.iptc, m.orientation], [undefined, undefined, undefined, undefined], f);
    assert.ok(Math.max(m.width, m.height) <= 1600, f);
  }
  const pasukta = /<img[^>]*Bandomoji pasukta nuotrauka, 1 nuotrauka[^>]*>/.exec(puslapis('darbai/2023-05-09-pasukta/'))?.[0] ?? '';
  assert.match(pasukta, /width="1200" height="1600"/);

  const busena = JSON.parse(readFileSync(`${dist}/admin/busena.json`, 'utf8')) as { kiekiai: object; dydziai: { nuotraukos: number }; domenas: unknown };
  assert.deepEqual(busena.kiekiai, { darbai: 15, nuotraukos: DARBAI.reduce((s, d) => s + d.etapai.length, 0) + 2 + 2 + 2 + 1 + 1 + 1 + 1 + 1 });
  assert.ok(busena.dydziai.nuotraukos > 100_000);
  assert.deepEqual(busena.domenas, { vardas: 'augdeiva.lt', iki: DOMENAS_IKI });
  assert.match(puslapis('admin/bukle/'), /data-eilute="domenas"/);
});

test('neužpildyta nieko: svetainė susikuria, tuščių skyrių, mygtukų ir meniu punktų nėra', async () => {
  const { puslapis, dist } = await kurti('tuscias');
  const pradzia = puslapis('');
  assert.deepEqual([skyriai(pradzia), meniu(pradzia)], [[], []]);
  assert.match(pradzia, /<h1>Augdeiva<\/h1>/);
  assert.match(pradzia, /virsus--be-zenklo/);
  assert.doesNotMatch(pradzia, /Skambinti|tel:|mailto:|virsus__faktai|<figure|Tik antraštė|Sakinys be eilučių/);
  assert.match(tekstas(dalis(pradzia, 'footer', '')), /^© 2026 Augdeiva Privatumas$/);
  assert.match(puslapis('darbai/'), /<p class="tuscia">/);
  assert.doesNotMatch(puslapis('privatumas/'), /Klausimai/);
  assert.equal(existsSync(`${dist}/nuotraukos`), false);
  const { domenas } = JSON.parse(readFileSync(`${dist}/admin/busena.json`, 'utf8')) as { domenas: unknown };
  assert.deepEqual(domenas, { vardas: 'augdeiva.lt', iki: null }, 'data neįrašyta – būklės puslapis jos paprašys');
});

test('darbų dar nėra – taip svetainė paleidžiama', async () => {
  const { puslapis } = await kurti('be-darbu');
  const pradzia = puslapis('');
  assert.deepEqual(skyriai(pradzia), ['paslaugos', 'apie', 'kontaktai']);
  assert.deepEqual(sviesus(pradzia), ['apie'], 'šviesi juosta pereina „Apie mus“');
  assert.deepEqual(meniu(pradzia), ['Paslaugos', 'Apie mus', 'Kontaktai']);
  assert.match(pradzia, /<section class="virsus virsus--be-nuotraukos">/);
  assert.deepEqual(faktai(pradzia), ['Kauno r.', 'Dirbame visoje Lietuvoje', '16 metų patirtis']);
  assert.deepEqual(mygtukai(virsaus(pradzia)), ['tel:+37060000001', 'mailto:pavyzdys@example.com']);
  assert.doesNotMatch(pradzia, /Žiūrėti darbus|Mūsų darbai|<figure/);
  assert.match(pradzia, /<h2>Paskambinkite\u00a0– aptarsime/, 'brūkšnys nepradeda eilutės');
  const blokas = tekstas(dalis(pradzia, 'section', 'id="kontaktai"'));
  assert.match(blokas, /^Paskambinkite – aptarsime jūsų namo statybą \+370 600 00001 Vardenis Pavardenis, vadovas Skambinti Rašyti el\. laišką El\. paštas pavyzdys@example\.com Kur dirbame Kauno r\. ir visa Lietuva Įmonė MB „Pavyzdys“ Įmonės kodas 000000000 PVM mokėtojo kodas LT000000000000$/);
  assert.match(tekstas(dalis(pradzia, 'footer', '')), /^© 2026 MB „Pavyzdys“ Buveinė: Bandomoji g\. 1, Kauno r\. sav\., LT-00000 Privatumas$/);
  assert.equal(pradzia.match(/Bandomoji g\./g), null, 'numeris prie gatvės nelaužomas');
  assert.equal(beTarpu(pradzia).split('Bandomoji g. 1').length - 1, 1, 'buveinė – tik poraštėje');
  const darbai = puslapis('darbai/');
  assert.match(tekstas(darbai), /Atliktų darbų nuotraukos bus įkeltos netrukus\./);
  assert.match(darbai, /id="kontaktai"/);
  // Į tuščią darbų puslapį niekas neveda, bet adresu jis pasiekiamas
  for (const k of ['', 'darbai/', 'privatumas/', '404.html']) assert.doesNotMatch(puslapis(k), /href="\/darbai\/"/, k);
  assert.notEqual(aprasymas(darbai), aprasymas(pradzia));
});

test('laikinu adresu svetainė uždaryta paieškai, o domeno eilutės būklės puslapyje nėra', async () => {
  // Ar uždaryti visi puslapiai, nėra žemėlapio, o robots.txt draudžia, tikrina patikrintiAdresus()
  const { puslapis, dist } = await kurti('trys', false, { AD_ADRESAS: LAIKINAS }, 'laikinas');
  assert.doesNotMatch(puslapis('admin/bukle/'), /data-eilute="domenas"/);
  const busena = JSON.parse(readFileSync(`${dist}/admin/busena.json`, 'utf8')) as { domenas: unknown };
  assert.equal(busena.domenas, null);
});

test('vienintelis darbas rodomas viršuje, todėl skyriaus „Mūsų darbai“ nėra', async () => {
  const { puslapis } = await kurti('vienas');
  const pradzia = puslapis('');
  assert.deepEqual(skyriai(pradzia), ['paslaugos', 'apie', 'kontaktai']);
  assert.deepEqual(sviesus(pradzia), ['apie']);
  assert.deepEqual(meniu(pradzia), ['Paslaugos', 'Darbai', 'Apie mus', 'Kontaktai']);
  assert.match(pradzia, new RegExp(`<figcaption><a href="/darbai/${id(DARBAI[0]!)}/">`));
  assert.deepEqual(mygtukai(virsaus(pradzia)), ['tel:+37060000001', 'mailto:pavyzdys@example.com'], 'skyriaus nėra – nėra ir mygtuko „Žiūrėti darbus“');
  const darbai = puslapis('darbai/');
  assert.deepEqual(korteles(darbai), [id(DARBAI[0]!)]);
  assert.doesNotMatch(darbai, /data-rusis/);
  assert.doesNotMatch(puslapis(`darbai/${id(DARBAI[0]!)}/`), /class="gretimi"|data-sarasas|(?:Ankstesnis|Kitas) darbas/, 'kitų darbų nėra – nėra ir į ką vesti');
});

test('pradžioje viršaus darbas skyriuje nekartojamas: 2, 7 ir 8 darbai', async () => {
  const du = await kurti('du');
  assert.deepEqual(korteles(du.puslapis('')), [id(DARBAI[1]!)]);
  // Du darbai: abu kaimynai būtų tas pats, todėl lieka viena nuoroda
  assert.match(tekstas(dalis(du.puslapis(`darbai/${id(DARBAI[0]!)}/`), 'nav', 'class="gretimi"')), /^Kitas darbas →$/);
  const septyni = (await kurti('pilnas', false, {}, 'septyni')).puslapis('');
  assert.deepEqual(korteles(septyni), DARBAI.slice(1).map(id));
  assert.doesNotMatch(septyni, />Visi darbai</);
  const astuoni = (await kurti('po-viena')).puslapis('');
  assert.equal(korteles(astuoni).length, 6);
  assert.match(astuoni, /href="\/darbai\/">Visi darbai<\/a>/);
  const virsuje = /<figcaption><a href="\/darbai\/([^/]+)\//.exec(astuoni)?.[1];
  assert.ok(virsuje && !korteles(astuoni).includes(virsuje));
});

test('darbo puslapis neauga kartu su darbų skaičiumi', async () => {
  const k = `darbai/${id(DARBAI[0]!)}/index.html`;
  const dydis = async (rusis: Rusis): Promise<number> => statSync(path.join((await kurti(rusis)).dist, k)).size;
  const [astuoni, simtas] = [await dydis('po-viena'), await dydis('simtas')];
  assert.ok(Math.abs(simtas - astuoni) <= 1024, `8 darbai – ${astuoni} B, 100 – ${simtas} B`);
});

test('trys darbai: viršuje – pasirinktas, „Visi darbai“ nereikia', async () => {
  const { puslapis } = await kurti('trys');
  const pradzia = puslapis('');
  assert.match(pradzia, new RegExp(`<figcaption><a href="/darbai/${id(DARBAI[2]!)}/">`));
  assert.deepEqual(korteles(pradzia), DARBAI.slice(0, 2).map(id), 'be pasirinkto viršui');
  assert.doesNotMatch(pradzia, />Visi darbai</);
  assert.equal([...pradzia.matchAll(/class="paslauga"/g)].length, 6);
});

test('visi darbai vienos rūšies, pasirinktas viršuje – ištrintas, o paslaugų ir „Apie mus“ nėra', async () => {
  const { puslapis, isvestis } = await kurti('vienos-rusies');
  const pradzia = puslapis('');
  assert.match(isvestis, /viršui pasirinkto darbo „2020-01-01-istrintas“ nėra/);
  assert.match(pradzia, /<figcaption><a href="\/darbai\/2025-05-30-/, 'vietoje jo – naujausias');
  assert.deepEqual(skyriai(pradzia), ['darbai', 'kontaktai']);
  assert.deepEqual(meniu(pradzia), ['Darbai', 'Kontaktai']);
  assert.doesNotMatch(puslapis('darbai/'), /data-rusis|class="atranka/);
});

test('darbas be vietos, aprašo ir rūšių; kontaktuose nėra telefono; faktų nėra', async () => {
  const { puslapis } = await kurti('be-kontaktu');
  const pradzia = puslapis('');
  assert.match(beTarpu(dalis(pradzia, 'figcaption', '')), />Pavyzdys: rūsys<\/a>/, 'be kablelio gale');
  assert.doesNotMatch(pradzia, /virsus__faktai|tel:|Skambinti|Buveinė/);
  assert.deepEqual(mygtukai(virsaus(pradzia)), ['mailto:pavyzdys@example.com']);
  assert.match(tekstas(dalis(pradzia, 'section', 'id="kontaktai"')), /^Parašykite – aptarsime jūsų namo statybą Vardenis/);
  assert.equal(tekstas(dalis(puslapis(`darbai/${id(TRUMPAS)}/`), 'aside', 'class="faktai"')), 'Metai 2026 Rašyti el. laišką');
});

test('ilgiausi tekstai: visos rūšys, ilga vieta', async () => {
  const { puslapis } = await kurti('ilgas');
  assert.equal([...puslapis(`darbai/${id(ILGAS)}/`).matchAll(/<ul class="zymos">[\s\S]*?<\/ul>/g)][0]?.[0].split('<li').length, ILGOS.length + 1);
  assert.equal(rusiuMygtukai(puslapis('darbai/')).length, ILGOS.length + 1);
});

test('šešiolika kategorijų: mygtukai ir žymos – sąrašo tvarka', async () => {
  const { puslapis, isvestis } = await kurti('sesiolika');
  const visi = puslapis('darbai/');
  assert.deepEqual(rusiuMygtukai(visi).map((m) => m.split(' #')[0]), ['Visi', ...SESIOLIKA.map((k) => k.pavadinimas)]);
  assert.ok(zymos(visi).includes('Namas iki raktų, Vidaus tinklai'), 'darbe pažymėta atvirkščiai');
  assert.match(aprasymas(visi), /, gerbūvis, terasos, tvoros, PVC langai, griovimo darbai\. Kauno r\.$/);
  assert.doesNotMatch(isvestis, /\[turinys\]/);
});

test('netvarkingas kategorijų sąrašas: svetainė susikuria, netinkamos eilutės praleidžiamos su įspėjimu', async () => {
  const { puslapis, isvestis } = await kurti('netvarkingos-kategorijos');
  const visi = puslapis('darbai/');
  assert.deepEqual(rusiuMygtukai(visi), ['Visi #', 'Mūras #muras', 'Pamatai #pamatai', '№ #k-zenklas'], 'be kategorijos be darbų');
  assert.deepEqual(zymos(visi), ['Mūras', 'Mūras', 'Pamatai', '', '№'], 'pasikartojimu pažymėtas darbas – prie pirmosios; ištrintos kategorijos žymos nėra');
  assert.deepEqual(korteles(visi).length, 5);
  for (const x of [
    '2-a eilutė be pavadinimo', '3-a eilutė „Be identifikatoriaus“ be identifikatoriaus', '4-a eilutė be pavadinimo', '5-a eilutė be pavadinimo', '„mūras“ sąraše pasikartoja',
    '„Tas pats identifikatorius“ identifikatorius „pamatai“ jau priklauso kategorijai „Pamatai“', `${id(DARBAI[2]!)}: kategorijos „istrinta“ sąraše nėra`, `${id(DARBAI[3]!)}: kategorijos „istrinta“ sąraše nėra`,
  ]) assert.ok(isvestis.includes(x), x);
});

test('kategorijų sąrašas tuščias arba sugadintas: nėra nei žymų, nei mygtukų, bet darbai – visi', async () => {
  for (const [variantas, darbu] of [['be-kategoriju', DARBAI.length], ['sugadintos-kategorijos', 2]] as const) {
    const { puslapis, isvestis } = await kurti(variantas);
    const visi = puslapis('darbai/');
    assert.equal(korteles(visi).length, darbu);
    for (const h of [visi, puslapis(''), puslapis(`darbai/${id(DARBAI[0]!)}/`)]) assert.doesNotMatch(h, /data-rusis|class="atranka|class="zymos"|Kas padaryta/, variantas);
    assert.equal(aprasymas(visi), 'Mūsų darbai. Kauno r.');
    assert.match(isvestis, /darbų kategorijos: sąrašas tuščias/);
    assert.equal(/kategorijos\.yml nepavyko perskaityti/.test(isvestis), variantas === 'sugadintos-kategorijos');
    assert.doesNotMatch(isvestis, /sąraše nėra/, 'prie kiekvieno darbo nekartojama');
  }
});

/** Visi dist/ failai: kelias → turinys. */
const distFailai = (dist: string): Map<string, Buffer> => new Map(readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
  .map((f) => path.join(f.parentPath, f.name)).map((f) => [path.relative(dist, f).replaceAll(path.sep, '/'), readFileSync(f)]));
const portretai = (dist: string): string[] => [...distFailai(dist).keys()].filter((f) => f.includes('portretas'));
/** Nuotraukos, kurias /admin padėjo žmonėms: nė viena iš jų tokia, kokia įkelta, nepublikuojama. */
function beIkeltu(variantas: Rusis, dist: string, kiek: number): void {
  const ikeltos = [...distFailai(`.bandymai/turinys-kurimas-${variantas}/data/komandos-nuotraukos`).values()];
  assert.equal(ikeltos.length, kiek);
  for (const [f, turinys] of distFailai(dist)) assert.ok(!ikeltos.some((x) => x.equals(turinys)), f);
}
/** Skyriaus „Mūsų komanda“ žmonės: „vardas, pareigos [nuotrauka arba inicialai]“. */
const nariai = (html: string): string[] => dalis(html, 'section', 'id="komanda"').split('<li class="narys"').slice(1)
  .map((n) => `${[...n.matchAll(/<(?:h3|p)>([^<]*)</g)].map((m) => beTarpu(m[1] ?? '')).join(', ')} [${/<img/.test(n) ? 'nuotrauka' : /portretas--inicialai"[^>]*>([^<]*)</.exec(n)?.[1] ?? ''}]`);

test('komanda: išjungus skyrių, svetainė lygiai tokia pat, kaip neįvedus nė vieno žmogaus', async () => {
  const [isjungta, tuscia] = [await kurti('komanda-isjungta'), await kurti('komanda-tuscia')];
  assert.deepEqual(skyriai(isjungta.puslapis('')), ['paslaugos', 'darbai', 'apie', 'kontaktai']);
  const [a, b] = [distFailai(isjungta.dist), distFailai(tuscia.dist)];
  assert.deepEqual([...a.keys()].sort(), [...b.keys()].sort(), 'nei nuotraukų, nei iškarpų');
  for (const [f, turinys] of a) {
    // Būklės faile – kūrimo laikas
    if (f !== 'admin/busena.json') assert.ok(turinys.equals(b.get(f) as Buffer), f);
    // Pirmojo vardas bandomajame turinyje yra ir kontaktuose
    for (const { vardas } of ZMONES.slice(1)) assert.ok(!turinys.includes(vardas), `${f}: ${vardas}`);
  }
  beIkeltu('komanda-isjungta', isjungta.dist, 6);
  for (const k of [isjungta, tuscia]) assert.doesNotMatch(k.isvestis, /\[turinys\]/, 'įprasta būsena – be įspėjimų');
});

test('komanda: skyrius tarp „Apie mus“ ir kontaktų; publikuojamos tik 4:5 iškarpos; darbų skaičiai nesikeičia', async () => {
  const { puslapis, dist, isvestis } = await kurti('komanda');
  const pradzia = puslapis('');
  assert.deepEqual([skyriai(pradzia), sviesus(pradzia)], [['paslaugos', 'darbai', 'apie', 'komanda', 'kontaktai'], ['darbai', 'komanda']]);
  assert.deepEqual(meniu(pradzia), ['Paslaugos', 'Darbai', 'Apie mus', 'Kontaktai'], 'meniu – be komandos');
  assert.deepEqual(nariai(pradzia), ZMONES.slice(0, 5).map((z) => `${z.vardas}, ${z.pareigos} [nuotrauka]`), 'sąrašo tvarka');
  assert.doesNotMatch(isvestis, /\[turinys\]/);

  const failai = portretai(dist);
  assert.equal(failai.length, 10, 'penki žmonės, po du dydžius');
  for (const f of failai) {
    assert.match(f, /^nuotraukos\/[\da-f]{16}-portretas-(?:320|640)\.webp$/, 'adrese – nei vardo, nei įkelto failo vardo');
    assert.ok(pradzia.includes(`/${f} `), f);
    const m = await sharp(path.join(dist, f)).metadata();
    assert.deepEqual([m.format, m.height], ['webp', m.width * 1.25], f);
  }
  beIkeltu('komanda', dist, 6);

  // Peržiūros sąraše, galvoje (bendrinimas, duomenys paieškai) ir būklės faile žmonių nėra
  for (const [f, tekstas_] of [['galva', pradzia.slice(0, pradzia.indexOf('<body'))], ...['darbai/nuotraukos.json', 'admin/busena.json'].map((x) => [x, readFileSync(path.join(dist, x), 'utf8')])]) {
    assert.doesNotMatch(tekstas_ as string, /portretas|Pavardenė/, f);
  }
  const busena = (d: string): { kiekiai: object; nuotraukos_pedsakas: unknown } => JSON.parse(readFileSync(path.join(d, 'admin/busena.json'), 'utf8')) as { kiekiai: object; nuotraukos_pedsakas: unknown };
  const [su, be] = [busena(dist), busena((await kurti('komanda-isjungta')).dist)];
  assert.deepEqual(su.kiekiai, { darbai: 2, nuotraukos: 2 });
  assert.deepEqual([su.kiekiai, su.nuotraukos_pedsakas], [be.kiekiai, be.nuotraukos_pedsakas]);
  assert.match(beTarpu(tekstas(puslapis('privatumas/'))), /skelbia pati įmonė\. Darbuotojų nuotraukos skelbiamos tik jiems sutikus\./);
});

test('komanda: nuotraukų nėra – nei rėmelių, nei sakinio privatumo puslapyje', async () => {
  const { puslapis, dist } = await kurti('komanda-be-nuotrauku');
  assert.deepEqual(nariai(puslapis('')), ZMONES.slice(0, 5).map((z) => `${z.vardas}, ${z.pareigos} []`));
  assert.doesNotMatch(puslapis('privatumas/'), /Darbuotojų/);
  assert.deepEqual(portretai(dist), []);
});

test('komanda: netinkamos eilutės ir nuotraukos kūrimo nesustabdo, o žmogus lieka su inicialais', async () => {
  const { puslapis, dist, isvestis } = await kurti('komanda-netvarkinga');
  assert.deepEqual(nariai(puslapis('')), ['nuotrauka', 'VP', 'JP', 'PP', 'OP'].map((x, i) => `${ZMONES[i]?.vardas}, ${ZMONES[i]?.pareigos} [${x}]`));
  for (const x of ['komanda: „nera.webp“: nerastas nuotraukos failas', 'komanda: „sugadinta.webp“: nuotraukos nepavyko perskaityti']) assert.ok(isvestis.includes(x), x);
  assert.equal(isvestis.match(/\[turinys\]/g)?.length, 2, 'tuščias nuotraukos laukas – ne klaida');
  const failai = portretai(dist);
  assert.equal(failai.length, 2, 'eilutės be vardo nuotrauka niekieno nerodoma');
  beIkeltu('komanda-netvarkinga', dist, 3);
  // Telefono nuotrauka – pasukta ir be fotografavimo vietos
  for (const f of failai) {
    const m = await sharp(path.join(dist, f)).metadata();
    assert.deepEqual([m.exif, m.xmp, m.iptc, m.orientation, m.height], [undefined, undefined, undefined, undefined, m.width * 1.25], f);
  }
});

test('faktai: vienas; nė vieno; netinkami metai laikomi neįrašytais', async () => {
  const vienas = await kurti('vienas-faktas');
  assert.deepEqual(faktai(vienas.puslapis('')), ['16 metų patirtis']);
  const beFaktu = await kurti('be-faktu');
  assert.match(beFaktu.isvestis, /„patirtis nuo“ turi būti metai, o įrašyta „nuo 2010 metų“/);
  assert.doesNotMatch(beFaktu.puslapis(''), /virsus__faktai|patirtis/);
  assert.match(beFaktu.puslapis(''), /virsus--be-nuotraukos virsus--be-zenklo/);
});

test('metų sandūra: patirtis ir poraštės metai', async () => {
  for (const [data, laukiama, metai] of [['2026-12-31', '16 metų patirtis', '2026'], ['2027-01-01', '17 metų patirtis', '2027']] as const) {
    const h = (await kurti('vienas-faktas', false, { AD_DATA: data }, `data-${metai}`)).puslapis('');
    assert.deepEqual(faktai(h), [laukiama]);
    assert.match(h, new RegExp(`© <span data-metai>${metai}</span>`));
  }
});
