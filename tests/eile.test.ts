/* Nuotraukų peržiūros eilė per visus darbus */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arSarasas, nuotraukosAlt, skaitiklis, sudarytiEile, type EilesDarbas, type Kadras } from '../src/lib/eile.ts';

const d = (vardas: string, kiek: number): EilesDarbas => ({ adresas: `/darbai/${vardas}/`, pavadinimas: vardas, nuotraukos: Array.from({ length: kiek }, (_, i) => `/nuotraukos/${vardas}${i + 1}.webp`) });
const trumpai = (eile: Kadras[]): string => eile.map((k) => `${k.darbas.pavadinimas}${k.nr + 1}`).join(' ');

test('eilė – visų darbų nuotraukos sąrašo tvarka; šio darbo – iš puslapio', () => {
  const visi = [d('a', 2), d('b', 1), d('c', 3)];
  assert.equal(trumpai(sudarytiEile(d('b', 1), visi)), 'a1 a2 b1 c1 c2 c3');
  assert.equal(trumpai(sudarytiEile(d('b', 2), visi)), 'a1 a2 b1 b2 c1 c2 c3', 'sąrašas senesnis už puslapį');
  assert.equal(trumpai(sudarytiEile(d('naujas', 1), visi)), 'naujas1 a1 a2 b1 c1 c2 c3', 'sąraše šio darbo dar nėra');
  assert.equal(trumpai(sudarytiEile(d('a', 2))), 'a1 a2', 'sąrašo nėra');
  const savas = d('c', 3);
  assert.ok(sudarytiEile(savas, visi).slice(3).every((k) => k.darbas === savas));
});

test('užrašai: „2 iš 5“ – darbo viduje, vienintelės neskaičiuojama', () => {
  assert.equal(skaitiklis({ darbas: d('a', 5), nr: 1 }), '2 iš 5');
  assert.equal(skaitiklis({ darbas: d('a', 1), nr: 0 }), '');
  assert.equal(nuotraukosAlt('Namas', 0), 'Namas, 1 nuotrauka');
});

test('sugadintas ar kito pavidalo sąrašas atpažįstamas', () => {
  assert.equal(arSarasas([]), true);
  assert.equal(arSarasas([d('a', 1)]), true);
  for (const x of [null, {}, 'tekstas', [null], [{}], [{ ...d('a', 1), nuotraukos: 'x' }], [{ ...d('a', 1), nuotraukos: [1] }]]) assert.equal(arSarasas(x), false, JSON.stringify(x));
});
