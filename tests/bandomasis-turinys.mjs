/* Sudaro bandomąjį svetainės turinį kataloge .bandymai/ (į repozitoriją jis nepatenka). Pagrindas – piešiniai ir
   pavyzdžiai iš tests/pavyzdziai, o ne tikras svetainės turinys: testai vykdomi prieš publikuojant ir neturi
   priklausyti nuo to, ką įvedė užsakovas. */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import YAML from 'yaml';
import { APIE, DARBAI, ILGAS, ILGOS, KATEGORIJOS, KONTAKTAI, PASLAUGOS, PRADZIA, SESIOLIKA, TRUMPAS, id } from './pavyzdziai/darbai.mjs';
import { piesinys } from './pavyzdziai/statyba.mjs';
import { ILGI_ZMONES, ZMONES, beFoto, portretas } from './pavyzdziai/zmones.mjs';

/** Telefono įrašyti duomenys: fotografavimo vieta (GPS), modelis ir pasukimas. */
export const TELEFONO = { IFD0: { Make: 'Telefonas', Model: 'Bandomasis' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '55/1 2/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '23/1 58/1 0/1' } };

/** Iki kada apmokėtas domenas bandomajame turinyje – ne tikra data. */
export const DOMENAS_IKI = '2099-12-29';

const vienaFoto = (d) => ({ ...d, etapai: d.etapai.slice(0, 1) });

const DU = DARBAI.slice(0, 2).map(vienaFoto);
/** Skyrius „Mūsų komanda“ įjungtas; darbų – tik du, kad svetainė susikurtų greičiau. */
const suKomanda = (sarasas, kita = {}) => ({ darbai: DU, komanda: { rodyti: true, sarasas }, ...kita });
const PENKI = ZMONES.slice(0, 5);
const DALIS = PENKI.map((z, i) => (i % 2 ? beFoto(z) : z));

/** Turinio variantai: kuo jie skiriasi nuo įprasto (septyni darbai, dvylika darbų kategorijų, dešimt paslaugų, viskas
    užpildyta). */
const VARIANTAI = {
  pilnas: {},
  // Paleidimo diena: užpildyta viskas, tik darbų dar nėra
  'be-darbu': { darbai: [] },
  vienas: { darbai: [DARBAI[0]] },
  trys: { darbai: DARBAI.slice(0, 3), pradzia: { darbas: id(DARBAI[2]) }, paslaugos: PASLAUGOS.slice(0, 6) },
  // Visi darbai vienos rūšies; viršuje pasirinktas darbas ištrintas; nėra nei paslaugų, nei „Apie mus“
  'vienos-rusies': { darbai: [DARBAI[5], { ...DARBAI[4], rusys: ['pamatai'] }], pradzia: { darbas: '2020-01-01-istrintas' }, paslaugos: [], apie: {} },
  ilgas: { kategorijos: ILGOS, darbai: [ILGAS, TRUMPAS, ...DARBAI.slice(0, 2)], pradzia: { vietove: 'Kaunas, Jonava, Kėdainiai ir Raseiniai', apreptis: 'Dirbame visoje Lietuvoje ir Latvijoje' } },
  dvylika: { darbai: [], paslaugos: PASLAUGOS, kontaktai: { epastas: '', vardas: '', pareigos: '' } },
  'be-kontaktu': { darbai: [TRUMPAS], pradzia: { vietove: '', apreptis: '', patirtis_nuo: '' }, kontaktai: { telefonas: '', buveine: '' } },
  'vienas-faktas': { darbai: [], pradzia: { vietove: '', apreptis: '' } },
  'ilgi-faktai': { darbai: [], pradzia: { vietove: 'Kaunas, Jonava, Kėdainiai ir Raseiniai', apreptis: 'Dirbame visoje Lietuvoje ir Latvijoje' } },
  // Kaip tikroje svetainėje: aštuoni darbai, kiekvienas su viena nuotrauka
  'po-viena': { darbai: [...DARBAI, TRUMPAS].map(vienaFoto) },
  // Vienintelis darbas su vienintele nuotrauka: vartyti nėra ko
  'viena-foto': { darbai: [vienaFoto(DARBAI[0])] },
  // Du darbai: su viena ir su keliomis nuotraukomis
  du: { darbai: [vienaFoto(DARBAI[0]), DARBAI[1]] },
  simtas: { darbai: Array.from({ length: 100 }, (_, i) => (i ? { ...vienaFoto(DARBAI[1]), data: new Date(Date.UTC(2026, 9, 31 - i)).toISOString().slice(0, 10) } : vienaFoto(DARBAI[0]))) },
  'be-faktu': { darbai: [], pradzia: { vietove: null, apreptis: '', patirtis_nuo: 'nuo 2010 metų' } },
  // Šešiolika kategorijų, kiekviena – su darbu
  sesiolika: { kategorijos: SESIOLIKA, darbai: [...DARBAI, TRUMPAS].map((d, i) => ({ ...vienaFoto(d), rusys: [SESIOLIKA[i + 8].id, SESIOLIKA[i].id] })) },
  // Viskas, kas sąraše gali būti ne taip: eilutė be pavadinimo, be identifikatoriaus ir ne eilutė, du vienodi pavadinimai
  // (antruoju irgi pažymėtas darbas), du vienodi identifikatoriai, pavadinimas be lotyniškų raidžių; viena kategorija ištrinta
  'netvarkingos-kategorijos': {
    kategorijos: [
      { pavadinimas: 'Mūras', id: 'muras' }, { id: 'be-pavadinimo' }, { pavadinimas: 'Be identifikatoriaus' }, 'tekstas', null, { pavadinimas: 'Pamatai', id: 'pamatai' },
      { pavadinimas: ' mūras ', id: 'k-antras' }, { pavadinimas: 'Tas pats identifikatorius', id: 'pamatai' }, { pavadinimas: '№', id: 'k-zenklas' }, { pavadinimas: 'Be darbų', id: 'k-tuscia' },
    ],
    darbai: [['muras', 'k-antras'], ['k-antras'], ['istrinta', 'pamatai'], ['istrinta'], ['k-zenklas', 'be-pavadinimo']].map((rusys, i) => ({ ...vienaFoto(DARBAI[i]), rusys })),
  },
  // Kategorijos ištrintos visos: tokį failą palieka CMS
  'be-kategoriju': { kategorijos: '{}\n' },
  'sugadintos-kategorijos': { kategorijos: 'sarasas: {ne yaml', darbai: DARBAI.slice(0, 2).map(vienaFoto) },
  // Visuose variantuose aukščiau komandos nėra – kaip svetainėje, kol vadovas skyriaus neįjungė
  'komanda-isjungta': { darbai: DU, komanda: { rodyti: false, sarasas: PENKI } },
  'komanda-tuscia': suKomanda([]),
  komanda: suKomanda(PENKI),
  // Skyrių fonai: čia prieš komandą – nei „Mūsų darbų“, nei „Apie mus“
  'komanda-vienas-be': suKomanda([beFoto(ZMONES[0])], { darbai: [], apie: {} }),
  'komanda-vienas': suKomanda(ZMONES.slice(0, 1)),
  'komanda-du': suKomanda(ZMONES.slice(0, 2)),
  'komanda-dalis': suKomanda(DALIS),
  'komanda-be-nuotrauku': suKomanda(PENKI.map(beFoto)),
  // Darbų nėra, todėl atspalvį turi „Apie mus“, o komanda – balta
  'komanda-septyni': suKomanda(ZMONES, { darbai: [] }),
  'komanda-ilgi': suKomanda(ILGI_ZMONES),
  // Trys – siauresnėje srityje: antraštė kairėje
  'komanda-ilgi-trys': suKomanda(ILGI_ZMONES.slice(0, 3)),
  // Gulsčia, stačia, kvadratinė, labai maža ir stačiai laikyto telefono (pasukta tik EXIF žyma). „Apie mus“ nėra: komanda – iškart po darbų
  'komanda-proporcijos': suKomanda([[1600, 900], [900, 1600], [1200, 1200], [90, 60], [1200, 1600, true]].map(([plotis, aukstis, pasukta], i) => ({ ...PENKI[i], foto: { plotis, aukstis, pasukta } })), { apie: {} }),
  // Viskas, kas gali būti ne taip: eilutė be vardo ir ne eilutė, nuotraukos failo nėra, jis sugadintas ar ne nuotrauka
  'komanda-netvarkinga': suKomanda([
    { pareigos: 'Be vardo', foto: { plotis: 1000, aukstis: 1000 } }, null, 'tekstas', { ...ZMONES[0], foto: { plotis: 1200, aukstis: 1600, pasukta: true } }, { ...beFoto(ZMONES[1]), nuotrauka: './komandos-nuotraukos/nera.webp' },
    { ...beFoto(ZMONES[2]), nuotrauka: './komandos-nuotraukos/sugadinta.webp' }, { ...beFoto(ZMONES[3]), nuotrauka: { src: 'x' } }, { ...beFoto(ZMONES[4]), nuotrauka: '' },
  ]),
};

/** @typedef {keyof typeof VARIANTAI | 'tuscias' | 'tikras'} Rusis – tuscias: neužpildyta nieko, o keli laukai netinkami;
        tikras: src/ – tik ekranų testams, nes jį keičia užsakovas
    @param {Rusis} rusis
    @param {string} vardas – katalogo vardas, kad vienu metu vykdomi testai vienas kitam netrukdytų
    @param {boolean} netvarkingi – pridėti ir nepilnų bei sugadintų darbų */
export async function paruostiTurini(rusis, vardas = rusis, netvarkingi = false) {
  if (rusis === 'tikras') return {};
  const saknis = path.resolve('.bandymai', `turinys-${vardas}`);
  rmSync(saknis, { recursive: true, force: true });
  mkdirSync(path.join(saknis, 'data'), { recursive: true });
  const aplinka = { AD_TURINYS: saknis };
  const rasyti = (f, duomenys) => {
    mkdirSync(path.dirname(path.join(saknis, f)), { recursive: true });
    writeFileSync(path.join(saknis, f), typeof duomenys === 'string' ? duomenys : YAML.stringify(duomenys));
  };
  if (rusis === 'tuscias') {
    // Svetainė vis tiek turi susikurti
    rasyti('data/pradzia.yml', '');
    rasyti('data/paslaugos.yml', { sakinys: 'Sakinys be eilučių', sarasas: [{ sakinys: 'Be pavadinimo' }, null, 'tekstas'] });
    rasyti('data/apie.yml', { antraste: 'Tik antraštė', vertybes: null });
    rasyti('data/kontaktai.yml', '{ne yaml');
    rasyti('data/komanda.yml', '');
    return aplinka;
  }

  const v = VARIANTAI[rusis];
  rasyti('data/pradzia.yml', { ...PRADZIA, ...v.pradzia });
  rasyti('data/paslaugos.yml', { sakinys: 'Darbai surašyti ta tvarka, kuria kyla pastatas. Atliekame ir visą statybą, ir atskirus etapus.', sarasas: v.paslaugos ?? PASLAUGOS.slice(0, 10) });
  rasyti('data/apie.yml', v.apie ?? APIE);
  rasyti('data/kontaktai.yml', { ...KONTAKTAI, ...v.kontaktai });
  rasyti('data/nustatymai.yml', { domenas_iki: DOMENAS_IKI });
  rasyti('data/kategorijos.yml', typeof v.kategorijos === 'string' ? v.kategorijos : { sarasas: v.kategorijos ?? KATEGORIJOS });
  await rasytiKomanda(v.komanda ?? { rodyti: false, sarasas: [] }, rasyti, saknis);
  await Promise.all((v.darbai ?? DARBAI).map(async (d, i) => {
    const { etapai, ...laukai } = d;
    const katalogas = path.join(saknis, 'darbai', id(d));
    mkdirSync(katalogas, { recursive: true });
    // Antra nuotrauka – stačia, kaip iš telefono
    await Promise.all(etapai.map((etapas, nr) => sharp(Buffer.from(piesinys({ etapas, nr: i + nr, ...(nr === 1 ? { plotis: 1200, aukstis: 1600 } : {}) })))
      .webp({ quality: 80 }).toFile(path.join(katalogas, `foto-${nr + 1}.webp`))));
    rasyti(`darbai/${id(d)}/index.yml`, { ...laukai, nuotraukos: etapai.map((_, nr) => `foto-${nr + 1}.webp`) });
  }));
  if (netvarkingi) await netvarkingiDarbai(rasyti, saknis);
  return aplinka;
}

/** Komandos failas ir nuotraukos – taip, kaip juos padeda /admin. */
async function rasytiKomanda({ rodyti, sarasas }, rasyti, saknis) {
  const katalogas = path.join(saknis, 'data/komandos-nuotraukos');
  if (sarasas.length) {
    mkdirSync(katalogas, { recursive: true });
    writeFileSync(path.join(katalogas, 'sugadinta.webp'), 'tai ne nuotrauka');
  }
  rasyti('data/komanda.yml', { rodyti, sarasas: await Promise.all(sarasas.map(async (eilute, nr) => {
    if (!eilute?.foto) return eilute;
    const { foto, ...z } = eilute;
    // Telefono nuotrauka: pikseliai gulsti, o pasukimo žyma (6) sako „pasukti 90° pagal laikrodžio rodyklę“
    const s = sharp(Buffer.from(portretas({ nr, ...foto })));
    const vardas = `img_${nr + 1}.${foto.pasukta ? 'jpg' : 'webp'}`;
    await (foto.pasukta ? sharp(await s.rotate(-90).png().toBuffer()).withExif(TELEFONO).withMetadata({ orientation: 6 }).jpeg() : s.webp({ quality: 80 })).toFile(path.join(katalogas, vardas));
    return { ...z, nuotrauka: `./komandos-nuotraukos/${vardas}` };
  })) });
}

/** Seni darbai su viskuo, kas gali nutikti: kitokie formatai, sugadinti failai, trūkstami laukai. */
async function netvarkingiDarbai(rasyti, saknis) {
  const failas = (darbas, vardas) => path.join(saknis, 'darbai', darbas, vardas);
  const foto = async (darbas, vardas, x, keisti = (s) => s) => {
    mkdirSync(path.dirname(failas(darbas, vardas)), { recursive: true });
    await keisti(sharp(Buffer.from(piesinys(x)))).toFile(failas(darbas, vardas));
  };
  const darbas = (d, laukai) => rasyti(`darbai/${d}/index.yml`, laukai);

  // Stačiai laikytas telefonas: pikseliai gulsti, o pasukimo žyma (6) sako „pasukti 90° pagal laikrodžio rodyklę“
  await Promise.all([
    foto('2023-05-09-pasukta', 'IMG_1.jpg', { plotis: 2400, aukstis: 3200 }, (s) => s.rotate(-90).withExif(TELEFONO).withMetadata({ orientation: 6 }).jpeg()),
    foto('2023-05-09-pasukta', 'IMG_2.jpg', { plotis: 3200, aukstis: 2400, etapas: 3 }, (s) => s.rotate(180).withExif(TELEFONO).withMetadata({ orientation: 3 }).jpeg()),
    foto('2023-05-08-stacios', 'a.webp', { plotis: 900, aukstis: 1600 }, (s) => s.webp()),
    foto('2023-05-08-stacios', 'b.webp', { plotis: 700, aukstis: 1600, etapas: 4 }, (s) => s.webp()),
    foto('2023-05-07-placios', 'a.webp', { plotis: 1600, aukstis: 600 }, (s) => s.webp()),
    foto('2023-05-07-placios', 'b.webp', { plotis: 1600, aukstis: 500, etapas: 2 }, (s) => s.webp()),
    foto('2023-05-06-maza', 'maza.png', { plotis: 120, aukstis: 90 }, (s) => s.png()),
    foto('2023-05-05-dalis-sugadinta', 'gera.webp', { etapas: 1 }, (s) => s.webp()),
    foto('2023-05-04-be-pavadinimo', 'a.webp', { etapas: 0 }, (s) => s.webp()),
    foto('2023-05-01-be-datos', 'a.webp', { nr: 1 }, (s) => s.webp()),
    foto('be-datos-visai', 'a.webp', { plotis: 400, aukstis: 300 }, (s) => s.webp()),
    foto('objektas-be-datos', 'a.webp', { nr: 2, etapas: 4 }, (s) => s.webp()),
  ]);
  darbas('2023-05-09-pasukta', { pavadinimas: 'Bandomoji pasukta nuotrauka', vieta: 'Kaunas', rusys: ['muras'], nuotraukos: ['IMG_1.jpg', 'IMG_2.jpg'], data: '2023-05-09' });
  darbas('2023-05-08-stacios', { pavadinimas: 'Bandomosios stačios nuotraukos', rusys: ['stogai'], nuotraukos: ['a.webp', 'b.webp'], data: '2023-05-08' });
  darbas('2023-05-07-placios', { pavadinimas: 'Bandomosios plačios nuotraukos', vieta: 'Kaunas', nuotraukos: ['a.webp', 'b.webp'], data: '2023-05-07' });
  darbas('2023-05-06-maza', { pavadinimas: 'Bandomoji maža nuotrauka', vieta: 'Kaunas', rusys: 'muras', nuotraukos: 'maza.png', data: '2023-05-06' });
  // Pirmoji nukirsta pusiau, antra – ne nuotrauka, trečios nėra: lieka viena tinkama
  const sveika = await sharp(failas('2023-05-05-dalis-sugadinta', 'gera.webp')).jpeg().toBuffer();
  writeFileSync(failas('2023-05-05-dalis-sugadinta', 'nukirsta.jpg'), sveika.subarray(0, sveika.length / 2));
  writeFileSync(failas('2023-05-05-dalis-sugadinta', 'tekstas.webp'), 'tai ne nuotrauka');
  darbas('2023-05-05-dalis-sugadinta', { pavadinimas: 'Bandomasis iš dalies sugadintas', rusys: ['tokios-nera', 'muras'], nuotraukos: ['nukirsta.jpg', 'tekstas.webp', 'nera.webp', 'gera.webp'], data: '2023-05-05' });
  darbas('2023-05-04-be-pavadinimo', { vieta: 'Kaunas', nuotraukos: ['a.webp'], data: '2023-05-04' });
  darbas('2023-05-03-be-nuotrauku', { pavadinimas: 'Bandomasis be nuotraukų', data: '2023-05-03' });
  mkdirSync(path.join(saknis, 'darbai/2023-05-02-sugadintas'), { recursive: true });
  writeFileSync(failas('2023-05-02-sugadintas', 'a.webp'), 'tai ne nuotrauka');
  darbas('2023-05-02-sugadintas', { pavadinimas: 'Bandomasis sugadintas', nuotraukos: ['a.webp'], data: '2023-05-02' });
  darbas('2023-05-01-be-datos', { pavadinimas: 'Bandomasis be datos', nuotraukos: ['a.webp'] });
  // Kaip pirmieji tikri darbai: nei datos, nei dienos katalogo varde
  darbas('objektas-be-datos', { pavadinimas: 'Bandomasis objektas be datos', nuotraukos: ['a.webp'] });
  darbas('be-datos-visai', { pavadinimas: 'Bandomasis visai be datos', nuotraukos: ['a.webp'], data: 'vakar' });
  rasyti('darbai/2023-04-01-ne-yaml/index.yml', 'pavadinimas: "neuždaryta\n  - x');
  mkdirSync(path.join(saknis, 'darbai/2023-03-01-tuscias-katalogas'), { recursive: true });
}
