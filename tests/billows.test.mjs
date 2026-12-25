// Billows: one front for both backends, and the turn of the noise sets (shared/billows-fx.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { BILLOWS, BILLOWS_FX, billowTurn } from '../shared/billows-fx.js';
import { EXPLOSION_FX } from '../shared/explosion-fx.js';

test('Explosion takes the lobes\u2019 rows and defaults from Billows', () => {
  for (const r of BILLOWS_FX.rows) assert.equal(EXPLOSION_FX.rows.find(x => x[0] === r[0]), r, r[0]);
  for (const [k, x] of Object.entries(BILLOWS)) assert.equal(EXPLOSION_FX.defaults[k], x, k);
});

test('a noise set starts afresh once a life, only while it is hidden', () => {
  const turn = billowTurn(), fresh = [0, 0];
  for (let i = 0; i < 60 * 36; i++) {
    const sets = turn.next(1 / 60, 18);
    assert.ok(Math.abs(sets[0].weight ** 2 + sets[1].weight ** 2 - 1) < 1e-9);
    sets.forEach((s, k) => { if (!s.keep) { fresh[k]++; assert.ok(s.weight < 0.01, `set ${k} shows at ${s.weight}`); } });
  }
  assert.ok(fresh.every(n => n === 2 || n === 1), fresh.join());
});
