import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, tickWorld, hashWorld } from '../../../emmerich/src/sim/world.js';
import { surfaceAt, volume } from '../../../emmerich/src/sim/water.js';
import { testBlast } from '../../../emmerich/src/sim/testblast.js';

test('water resolution never moves the village', () => {
  const base = hashWorld(buildWorld('havoc-1')).parts.layout;
  for (const fluidCell of [8, 2]) assert.equal(hashWorld(buildWorld('havoc-1', { fluidCell })).parts.layout, base, `${fluidCell} m`);
});

test('each resolution builds its own grid and a sea at rest', () => {
  for (const [fluidCell, n] of [[8, 192], [4, 384], [2, 768]]) {
    const w = buildWorld('havoc-1', { fluidCell });
    assert.equal(w.fluid.n, n);
    assert.equal(w.fluid.dx, fluidCell);
    assert.ok(Math.abs(surfaceAt(w.fluid, 0, 700)) < 0.01, `${fluidCell} m sea level`);
    const v0 = volume(w.fluid);
    for (let t = 0; t < 30; t++) tickWorld(w);
    assert.ok(Math.abs(volume(w.fluid) - v0) / v0 < 1e-3, `${fluidCell} m sea drifts`);
  }
});

test('a blast over the sea makes waves at 8 m and 2 m too', () => {
  for (const fluidCell of [8, 2]) {
    const w = buildWorld('havoc-1', { fluidCell });
    const probe = [-156, 660], rest = surfaceAt(w.fluid, ...probe);
    testBlast(w, { x: 0, z: 660, r: 60 });
    let peak = 0;
    for (let t = 0; t < 150; t++) { tickWorld(w); peak = Math.max(peak, Math.abs(surfaceAt(w.fluid, ...probe) - rest)); }
    assert.ok(peak > 0.03, `${fluidCell} m wave peaked at ${peak.toFixed(3)}`);
  }
});

test('the world remembers its options for rebuilds', () => {
  assert.deepEqual(buildWorld('havoc-1', { fluidCell: 8 }).options, { fluidCell: 8 });
});
