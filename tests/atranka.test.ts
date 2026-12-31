/* Kuris darbas rodomas viršuje ir kokie rūšių mygtukai */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RUSYS, atrankosRusys, darbuAprasas, virsausDarbas, type Rusis } from '../src/lib/atranka.ts';

const rusis = (id: Rusis['id']): Rusis => RUSYS.find((r) => r.id === id) as Rusis;
const d = (id: string, ...rusys: Rusis['id'][]): { id: string; rusys: Rusis[] } => ({ id, rusys: rusys.map(rusis) });

test('darbų rūšys: adresuose matomi id nekeičiami', () => {
  assert.deepEqual(RUSYS.map((r) => r.id), ['pamatai', 'betonavimas', 'perdangos', 'muras', 'stogai', 'apsiltinimas', 'fasadai', 'tinklai', 'tinkavimas', 'gerbuvis']);
});

test('viršaus darbas: pasirinktas → naujausias → nieko', () => {
  const darbai = [d('a'), d('b'), d('c')];
  assert.equal(virsausDarbas(darbai, 'c')?.id, 'c');
  assert.equal(virsausDarbas(darbai, '')?.id, 'a', 'nepasirinkta');
  assert.equal(virsausDarbas(darbai, 'istrintas')?.id, 'a', 'pasirinktas ištrintas');
  assert.equal(virsausDarbas([], 'a'), undefined);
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
  assert.equal(darbuAprasas([d('a', 'stogai', 'muras'), d('b', 'tinklai')], 'Kauno r.'), 'Atlikti objektai: mūras, stogai, inžineriniai tinklai. Kauno r.');
  assert.equal(darbuAprasas([d('a')], ''), 'Atlikti objektai.');
});
