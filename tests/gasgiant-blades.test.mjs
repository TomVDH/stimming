import test from 'node:test';
import assert from 'node:assert/strict';
import { BLADES, PREVIEW_SECONDS, bladeHang, bladeRest, gasLevel, hullLevel, makeBlades, stepBlades } from '../gasgiant/src/blades.ts';

const load = (more = {}) => ({ hull: 240, kelvin: 790, peak: 240, cheek: 0, short: -1, soft: false, ...more });

test('each channel opens its blades from the bottom, one step at a time', () => {
  assert.equal(hullLevel(0), 0);
  assert.ok(Math.abs(hullLevel(1000) - 1) < 1e-9);
  assert.equal(gasLevel(600), 0.5);
  const rest = Array.from({ length: BLADES }, (_, i) => bladeRest(i, 0, 0.5, 0));
  assert.deepEqual(rest.slice(0, 10), Array(10).fill(1));
  assert.deepEqual(rest.slice(10), Array(10).fill(0));
});

test('the blades swing past their step and settle, then the meter sleeps', () => {
  const b = makeBlades();
  let most = 0, moving = true, steps = 0;
  while (moving && steps++ < 600) { moving = stepBlades(b, 1 / 60, load()); most = Math.max(most, b.at[0]); }
  assert.ok(most > 1.02 && most < 1.6);
  assert.ok(steps < 300);
  assert.ok(Math.abs(b.at[0] - 1) < 0.01);
  const jump = makeBlades();
  assert.equal(stepBlades(jump, 0, load()), false);
  for (let k = 0; k < 2 * BLADES; k++) assert.ok(Math.abs(jump.at[k] - b.at[k]) < 0.01);
});

test('a slow frame keeps the springs stable', () => {
  const b = makeBlades();
  for (let i = 0; i < 100; i++) stepBlades(b, 0.05, load());
  assert.ok(b.at.every(x => x > -0.01 && x < 1.01));
});

test('the casting tears with the cheek, drops two blades and dips its lamp once', () => {
  const b = makeBlades();
  stepBlades(b, 0, load({ peak: 860 }));
  assert.equal(b.tear, 0);
  assert.ok(b.bend > 0.99);
  stepBlades(b, 0.016, load({ peak: 871, cheek: 0.3 }));
  assert.ok(b.glow < 0.3);
  for (let i = 0; i < 400; i++) stepBlades(b, 0.016, load({ peak: 871, cheek: 1 }));
  assert.ok(b.glow > 0.99);
  const [first, swing, second] = bladeHang(b);
  assert.ok(first === 1 && second === 1 && Math.abs(swing) < 0.01);
  stepBlades(b, 0.016, load({ peak: 0 }));
  assert.equal(b.fall, -1);
});

test('reduced motion shows the reading and never the break', () => {
  const b = makeBlades();
  assert.equal(stepBlades(b, 0.016, load({ peak: 900, cheek: 1, short: 0, soft: true })), false);
  assert.deepEqual([b.bend, b.tear, b.glow], [0, 0, 1]);
});

test('the preview breaks the meter and hands it back', () => {
  const b = makeBlades(); b.dev = 0;
  let torn = 0;
  for (let t = 0; t < PREVIEW_SECONDS + 0.1; t += 0.016) { stepBlades(b, 0.016, load()); torn = Math.max(torn, b.tear); }
  assert.ok(torn > 0.99);
  assert.deepEqual([b.dev, b.tear, b.bend], [-1, 0, 0]);
});
