import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEA_STATES, sharedWaves, sharedNow, rollbackAquaWaves } from '../../../emmerich/src/view/aqua/toywater.js';
import { PRESETS } from '../../../emmerich/src/view/aqua/spectrum.js';

test('each toy sea state names a spectrum and a full wave shape', () => {
  assert.deepEqual(Object.keys(SEA_STATES), ['calm', 'regular', 'choppy', 'stormy', 'soup']);
  const keys = Object.keys(SEA_STATES.regular).sort();
  for (const [name, s] of Object.entries(SEA_STATES)) {
    assert.ok(PRESETS[s.spectrum], `${name}: ${s.spectrum}`);
    assert.deepEqual(Object.keys(s).sort(), keys, name);
    assert.equal(s.amp.length, 3, name);
  }
});

test('Regular keeps the toy sea shape it had on the bake', () => {
  const r = SEA_STATES.regular;
  assert.deepEqual(r.amp, [1.3, 0.7, 1]);
  assert.deepEqual([r.lambda, r.foam, r.sets, r.elev, r.relief, r.sharp, r.soft], [1.3, 1.6, 0.5, 1.6, 0.73, 0.4, 6]);
});

test('a cut wall puts one vertex under each surface edge vertex', async () => {
  const { wallStrip } = await import('../../../emmerich/src/view/aqua/toywater.js');
  const { EDGES } = await import('../../../emmerich/src/view/water.js');
  const { HALF } = await import('../../../emmerich/src/sim/grid.js');
  const world = { terrain: { h: new Float32Array(768 * 768).fill(-50) }, fluid: { dx: 4 } };
  const n = 384, g = wallStrip(world, EDGES[0], n), pos = g.attributes.position;
  assert.equal(pos.count, 2 * n);
  // The top row is even; x runs along the south edge.
  for (let k = 1; k < n - 1; k++) assert.ok(Math.abs(pos.getX(2 * k) - (-HALF + (k * 2 * HALF) / (n - 1))) < 1e-3, `k ${k}`);
  assert.ok(Math.abs(pos.getX(0) + HALF + 0.05) < 1e-4);
  assert.ok(Math.abs(pos.getX(2 * n - 1) - HALF - 0.05) < 1e-4);
  assert.ok(Math.abs(pos.getZ(5) - HALF - 0.05) < 1e-4);
});

// Node has no relative fetch, so every bake load here fails.
const settle = () => new Promise((r) => setTimeout(r, 0));

test('a failed wave load leaves the cache, so the next build tries again', async () => {
  const r = {};
  const S = sharedWaves(r, 'lite', 'regular');
  assert.equal(sharedNow(), S);
  await assert.rejects(S.ready);
  await settle();
  assert.equal(sharedNow(), null);
  const S2 = sharedWaves(r, 'lite', 'regular');
  assert.notEqual(S2, S);
  await assert.rejects(S2.ready);
  await settle();
});

test('a rollback with nothing retired drops a source the old views do not use', async () => {
  const r = {};
  const S = sharedWaves(r, 'lite', 'regular');
  // The old views use this source, so it stays.
  rollbackAquaWaves(S.waves);
  assert.equal(sharedNow(), S);
  // Classic views use no source, so it goes.
  rollbackAquaWaves(null);
  assert.equal(sharedNow(), null);
  await assert.rejects(S.ready);
  await settle();
});
