/* Kuris darbas rodomas viršuje ir kokie rūšių mygtukai */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RUSYS, atrankosRusys, darbuAprasas, gretimi, pradziosDarbai, virsausDarbas, type Rusis } from '../src/lib/atranka.ts';

const rusis = (id: Rusis['id']): Rusis => RUSYS.find((r) => r.id === id) as Rusis;
const d = (id: string, ...rusys: Rusis['id'][]): { id: string; rusys: Rusis[] } => ({ id, rusys: rusys.map(rusis) });

test('darbų rūšys: adresuose matomi id nekeičiami', () => {
  assert.deepEqual(RUSYS.map((r) => r.id), ['iki-raktu', 'pamatai', 'lauko-tinklai', 'muras', 'stogai', 'apsiltinimas', 'fasadai', 'vidaus-tinklai', 'grindys', 'tinkavimas', 'gerbuvis']);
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

test('rūšių mygtukai: tik esamos rūšys, statybos eilės tvarka; kai atsirinkti nėra ko – jokių', () => {
  const vardai = (...darbai: ReturnType<typeof d>[]): string => atrankosRusys(darbai).map((r) => r.id).join(' ');
  assert.equal(vardai(d('a', 'stogai', 'muras'), d('b', 'pamatai')), 'pamatai muras stogai');
  assert.equal(vardai(d('a', 'stogai'), d('b', 'stogai')), '', 'viena rūšis');
  assert.equal(vardai(d('a', 'stogai'), d('b')), '', 'viena rūšis ir darbas be rūšių');
  assert.equal(vardai(d('a', 'stogai', 'muras')), '', 'vienintelis darbas');
  assert.equal(vardai(d('a', 'stogai', 'muras'), d('b', 'muras', 'stogai')), '', 'visi darbai turi tas pačias rūšis');
  assert.equal(vardai(d('a', 'stogai', 'muras'), d('b', 'muras')), 'muras stogai');
  assert.equal(vardai(), '');
});

test('darbų puslapio aprašymas paieškai', () => {
  assert.equal(darbuAprasas([d('a', 'stogai', 'muras'), d('b', 'iki-raktu')], 'Kaunas'), 'Atlikti objektai: namas iki raktų, mūras, stogai ir langai. Kaunas');
  assert.equal(darbuAprasas([d('a')], ''), 'Atlikti objektai.');
});
