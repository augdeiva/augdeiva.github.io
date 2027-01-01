/* Pavyzdinis turinys testams ir ekrano nuotraukoms. Darbai – tie patys, kaip dizaino prototipe; tikri keliami tik per
   /admin. */
const APRASAS = 'Bandomasis aprašas: gręžtiniai pamatai, keraminių blokelių mūras, šlaitinis stogas su čerpių danga.\n\nDarbai atlikti nuo pamatų iki stogo.';

const kategorijos = (...poros) => poros.map(([pavadinimas, id]) => ({ pavadinimas, id }));
/** Darbų kategorijos (rūšys). Tikrą sąrašą tvarko vadovas, todėl testuose – savas. „Monolitas“ – kaip pridėta per /admin:
    identifikatorių sukūrė CMS. Ja, kaip ir dar keliomis, nepažymėtas nė vienas iš DARBAI. */
export const KATEGORIJOS = kategorijos(
  ['Namas iki raktų', 'iki-raktu'], ['Pamatai', 'pamatai'], ['Lauko tinklai', 'lauko-tinklai'], ['Mūras', 'muras'], ['Monolitas', 'k-3c1da941'], ['Stogai ir langai', 'stogai'],
  ['Apšiltinimas', 'apsiltinimas'], ['Fasadai', 'fasadai'], ['Vidaus tinklai', 'vidaus-tinklai'], ['Grindų betonavimas', 'grindys'], ['Tinkavimas', 'tinkavimas'], ['Gerbūvis', 'gerbuvis'],
);
export const SESIOLIKA = [...KATEGORIJOS, ...kategorijos(['Terasos', 'k-00000013'], ['Tvoros', 'k-00000014'], ['PVC langai', 'k-00000015'], ['Griovimo darbai', 'k-00000016'])];
export const ILGOS = [...KATEGORIJOS, ...kategorijos(['Grindų apšiltinimas ir betonavimas gyvenamosiose ir komercinėse patalpose', 'k-00000017'])];

export const DARBAI = [
  { data: '2026-11-20', pavadinimas: 'Pavyzdys: vienbutis namas', vieta: 'Kauno r.', rusys: ['iki-raktu', 'pamatai', 'muras', 'stogai'], etapai: [5, 3, 4, 0], aprasas: APRASAS },
  { data: '2026-08-14', pavadinimas: 'Pavyzdys: sandėliavimo pastatas', vieta: 'Kaunas', rusys: ['iki-raktu'], etapai: [1, 0, 2] },
  { data: '2025-10-03', pavadinimas: 'Pavyzdys: dvibutis namas su labai ilgu pavadinimu, kuris netelpa į vieną eilutę', vieta: 'Jonavos r.', rusys: ['muras', 'lauko-tinklai'], etapai: [3, 2] },
  { data: '2025-07-18', pavadinimas: 'Pavyzdys: fasado šiltinimas', vieta: 'Kėdainiai', rusys: ['fasadai'], etapai: [5] },
  { data: '2025-05-30', pavadinimas: 'Pavyzdys: stogo įrengimas', vieta: 'Kauno r.', rusys: ['stogai'], etapai: [4, 5] },
  { data: '2024-09-12', pavadinimas: 'Pavyzdys: namo pamatai', vieta: 'Kaunas', rusys: ['pamatai'], etapai: [0, 1] },
  { data: '2024-06-05', pavadinimas: 'Pavyzdys: grindų betonavimas', vieta: 'Kaunas', rusys: ['grindys'], etapai: [1] },
];
/** Ilgiausia, ko galima tikėtis: pavadinimas, vieta ir visos darbų rūšys, tarp jų ir labai ilgo pavadinimo. */
export const ILGAS = {
  data: '2026-12-01', pavadinimas: 'Pavyzdys: dviejų aukštų gyvenamasis namas su garažu, dengta terasa ir atskiru ūkiniu pastatu prie miško',
  vieta: 'Vandžiogalos seniūnija, Kauno rajono savivaldybė, Kauno apskritis', etapai: [5, 4, 3, 2, 1],
  rusys: ILGOS.map((k) => k.id), aprasas: APRASAS,
};
/** Mažiausiai, kiek leidžia /admin: be vietos, rūšių ir aprašo. */
export const TRUMPAS = { data: '2026-10-10', pavadinimas: 'Pavyzdys: rūsys', etapai: [2] };

/** Katalogo vardas – kaip jį sudaro /admin: data ir pavadinimas be lietuviškų raidžių. */
export const id = (d) => `${d.data}-${d.pavadinimas.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

export const PASLAUGOS = [
  ['Pamatai', 'Įrengiame pamatus gyvenamiesiems ir komerciniams pastatams.'], ['Grindų betonavimas', 'Betonuojame grindis namuose, garažuose ir sandėliuose.'],
  ['Perdangos', 'Montuojame perdangas tarp aukštų.'], ['Mūras', 'Mūrijame laikančias sienas ir pertvaras.'],
  ['Stogai', 'Įrengiame stogus nuo konstrukcijos iki dangos.'], ['Stogo ir fasado apšiltinimas', 'Apšiltiname stogus ir fasadus.'],
  ['Fasadų apdaila', 'Atliekame fasadų apdailą.'], ['Inžineriniai tinklai', 'Įrengiame elektros, vandentiekio ir šildymo tinklus.'],
  ['Tinkavimas', 'Tinkuojame sienas ir lubas.'], ['Gerbūvis ir trinkelės', 'Tvarkome aplinką ir klojame trinkeles.'],
  ['Bandomoji paslauga su ilgu pavadinimu', 'Bandomasis ilgesnis sakinys: jis užima kelias eilutes ir telefone, ir kompiuteryje, o numeris lieka viršuje.'], ['Be sakinio', ''],
].map(([pavadinimas, sakinys]) => ({ pavadinimas, ...(sakinys ? { sakinys } : {}) }));
export const PRADZIA = {
  sukis: 'Statome nuo pamatų', sukis_antra: 'iki raktų', vietove: 'Kauno r.', apreptis: 'Dirbame visoje Lietuvoje', patirtis_nuo: '2010',
  ivadas: 'Pamatai, mūras, stogai, fasadai, inžineriniai tinklai, tinkavimas ir gerbūvis – gyvenamiesiems ir komerciniams pastatams.',
};
export const APIE = {
  antraste: 'Statybos įmonė iš Kauno rajono', tekstas: 'Bandomoji pastraipa apie įmonę: ką ji stato ir kaip dirba.\n\nAntra bandomoji pastraipa.',
  vertybes: [{ pavadinimas: 'Kokybė', sakinys: 'Bandomasis sakinys apie kokybę.' }, { pavadinimas: 'Atsakomybė', sakinys: 'Bandomasis sakinys apie atsakomybę.' }, { pavadinimas: 'Rezultatas' }],
};
export const KONTAKTAI = {
  telefonas: '8 600 00001', epastas: 'pavyzdys@example.com', vardas: 'Vardenis Pavardenis', pareigos: 'vadovas', kur_dirbame: 'Kauno r. ir visa Lietuva',
  imone: 'MB „Pavyzdys“', imones_kodas: '000000000', pvm_kodas: 'LT000000000000', buveine: 'Bandomoji g. 1, Kauno r. sav., LT-00000',
};
