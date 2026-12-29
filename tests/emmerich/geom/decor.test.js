import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decorGeometry, DECOR_KINDS, fenceBay } from '../../../emmerich/src/geom/decor.js';
import { DECOR } from '../../../emmerich/src/sim/yards.js';

test('every decor kind the sim places has a model', () => {
  assert.deepEqual([...DECOR].sort(), [...DECOR_KINDS].sort());
});

test('decor models stand on the ground and stay small', () => {
  for (const k of [...DECOR_KINDS]) {
    const g = decorGeometry(k);
    assert.ok(g.idx.length > 0 && g.col.length === g.pos.length, k);
    let lo = Infinity, hi = -Infinity, wide = 0;
    for (let i = 0; i < g.pos.length; i += 3) {
      lo = Math.min(lo, g.pos[i + 1]); hi = Math.max(hi, g.pos[i + 1]);
      wide = Math.max(wide, Math.abs(g.pos[i]), Math.abs(g.pos[i + 2]));
    }
    assert.ok(Math.abs(lo) < 0.05, `${k} base at ${lo.toFixed(2)}`);
    assert.ok(hi < 3 && wide < 2.1, `${k} is ${hi.toFixed(1)} m tall, ${wide.toFixed(1)} m wide`);
  }
});

test('a fence bay is 1.2 m long', () => {
  const g = fenceBay();
  let lo = Infinity, hi = -Infinity;
  for (let i = 2; i < g.pos.length; i += 3) { lo = Math.min(lo, g.pos[i]); hi = Math.max(hi, g.pos[i]); }
  assert.ok(Math.abs(hi - lo - 1.2) < 0.1, `${hi - lo}`);
});
