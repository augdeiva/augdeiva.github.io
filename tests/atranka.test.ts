/* Kuris darbas rodomas viršuje, kaip skaitomas vadovo kategorijų sąrašas ir kokie rūšių mygtukai */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { atrankosRusys, darbuAprasas, gretimi, pradziosDarbai, sudarytiRusis, virsausDarbas, type Rusis } from '../src/lib/atranka.ts';
import { KATEGORIJOS } from './pavyzdziai/darbai.mjs';

const { rusys: RUSYS, pastabos: PASTABOS } = sudarytiRusis(KATEGORIJOS);
const rusis = (id: string): Rusis => { const r = RUSYS.find((x) => x.id.includes(id)); assert.ok(r, id); return r; };
const d = (id: string, ...rusys: string[]): { id: string; rusys: Rusis[] } => ({ id, rusys: rusys.map(rusis) });

test('kategorijų sąrašas: tvarka ir identifikatoriai – kaip faile, adresas – iš pavadinimo', () => {
  assert.deepEqual(PASTABOS, []);
  assert.deepEqual(RUSYS.map((r) => [r.vardas, ...r.id]), KATEGORIJOS.map((k) => [k.pavadinimas, k.id]));
  assert.deepEqual(RUSYS.map((r) => r.adresas), ['namas-iki-raktu', 'pamatai', 'lauko-tinklai', 'muras', 'monolitas', 'stogai-ir-langai', 'apsiltinimas', 'fasadai', 'vidaus-tinklai', 'grindu-betonavimas', 'tinkavimas', 'gerbuvis']);
});

test('netvarkingas kategorijų sąrašas: kas netinka – praleidžiama ir paaiškinama', () => {
  const s = (...eilutes: [string, string][]): string[] => {
    const { rusys, pastabos } = sudarytiRusis(eilutes.map(([pavadinimas, id]) => ({ pavadinimas, id })));
    return [...rusys.map((r) => `${r.vardas} [${r.id.join(' ')}] #${r.adresas}`), ...pastabos];
  };
  assert.deepEqual(s(), ['sąrašas tuščias – darbai rodomi be žymų ir mygtukų']);
  assert.deepEqual(s(['', 'a'], ['Mūras', '']), ['1-a eilutė be pavadinimo – praleidžiama', '2-a eilutė „Mūras“ be identifikatoriaus – praleidžiama']);
  // Pasikartojimu pažymėti darbai priklauso pirmajai: lankytojui tai ta pati rūšis
  assert.deepEqual(s(['Mūras', 'a'], ['Stogai', 'b'], ['MŪRAS', 'c']), ['Mūras [a c] #muras', 'Stogai [b] #stogai', '„MŪRAS“ sąraše pasikartoja – rodoma pirmoji']);
  assert.deepEqual(s(['Mūras', 'a'], ['Stogai', 'a']), ['Mūras [a] #muras', '„Stogai“ identifikatorius „a“ jau priklauso kategorijai „Mūras“ – praleidžiama']);
  assert.deepEqual(s(['№', 'k-1'], ['™', 'k-2']), ['№ [k-1] #k-1', '™ [k-2] #k-2'], 'be lotyniškų raidžių – ne tas pats pavadinimas');
});

test('viršaus darbas: pasirinktas → naujausias → nieko', () => {
  const darbai = [d('a'), d('b'), d('c')];
  assert.equal(virsausDarbas(darbai, 'c')?.id, 'c');
  assert.equal(virsausDarbas(darbai, '')?.id, 'a', 'nepasirinkta');
  assert.equal(virsausDarbas(darbai, 'istrintas')?.id, 'a', 'pasirinktas ištrintas');
  assert.equal(virsausDarbas([], 'a'), undefined);
});

test('pradžia: viršaus darbas skyriuje nekartojamas, „Visi darbai“ – kai netelpa', () => {
  const darbai = [...'abcdefgh'].map((x) => d(x));
  const p = (kiek: number, pasirinktas = ''): string => {
    const { virsus, skyrius, yraDaugiau } = pradziosDarbai(darbai.slice(0, kiek), pasirinktas);
    return `${virsus?.id ?? '-'} | ${skyrius.map((x) => x.id).join('')}${yraDaugiau ? ' | visi' : ''}`;
  };
  assert.equal(p(0), '- | ');
  assert.equal(p(1), 'a | ');
  assert.equal(p(2), 'a | b');
  assert.equal(p(7), 'a | bcdefg');
  assert.equal(p(8), 'a | bcdefg | visi');
  assert.equal(p(7, 'c'), 'c | abdefg', 'pasirinktas per /admin');
  assert.equal(p(8, 'h'), 'h | abcdef | visi');
  assert.equal(p(3, 'istrintas'), 'a | bc');
});

test('gretimi darbai – sąrašo tvarka, ratu; kai darbų du – tik kitas', () => {
  const darbai = [d('a'), d('b'), d('c')];
  const g = (sarasas: typeof darbai, id: string): (string | undefined)[] => { const x = gretimi(sarasas, id); return [x.ankstesnis?.id, x.kitas?.id]; };
  assert.deepEqual(g(darbai, 'b'), ['a', 'c']);
  assert.deepEqual(g(darbai, 'a'), ['c', 'b']);
  assert.deepEqual(g(darbai, 'c'), ['b', 'a']);
  assert.deepEqual(g(darbai.slice(0, 2), 'b'), [undefined, 'a']);
  assert.deepEqual(g(darbai.slice(0, 1), 'a'), [undefined, undefined]);
});

test('rūšių mygtukai: tik esamos rūšys, vadovo sąrašo tvarka; kai atsirinkti nėra ko – jokių', () => {
  const vardai = (...darbai: ReturnType<typeof d>[]): string => atrankosRusys(RUSYS, darbai).map((r) => r.id).join(' ');
  assert.equal(vardai(d('a', 'stogai', 'muras'), d('b', 'pamatai')), 'pamatai muras stogai');
  assert.equal(vardai(d('a', 'stogai'), d('b', 'stogai')), '', 'viena rūšis');
  assert.equal(vardai(d('a', 'stogai'), d('b')), '', 'viena rūšis ir darbas be rūšių');
  assert.equal(vardai(d('a', 'stogai', 'muras')), '', 'vienintelis darbas');
  assert.equal(vardai(d('a', 'stogai', 'muras'), d('b', 'muras', 'stogai')), '', 'visi darbai turi tas pačias rūšis');
  assert.equal(vardai(d('a', 'stogai', 'muras'), d('b', 'muras')), 'muras stogai');
  assert.equal(vardai(), '');
  const darbai = [d('a', 'stogai', 'muras'), d('b', 'pamatai')];
  assert.equal(atrankosRusys(RUSYS.toReversed(), darbai).map((r) => r.id).join(' '), 'stogai muras pamatai', 'pakeitus sąrašo tvarką');
  assert.deepEqual(atrankosRusys([], [d('a'), d('b')]), []);
});

test('darbų puslapio aprašymas paieškai', () => {
  assert.equal(darbuAprasas(RUSYS, [d('a', 'stogai', 'muras'), d('b', 'iki-raktu')], 'Kaunas'), 'Atlikti objektai: namas iki raktų, mūras, stogai ir langai. Kaunas');
  assert.equal(darbuAprasas(RUSYS, [d('a')], ''), 'Atlikti objektai.');
});
