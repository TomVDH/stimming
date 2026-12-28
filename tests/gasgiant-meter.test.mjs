import test from 'node:test';
import assert from 'node:assert/strict';
import { BLADES, PREVIEW_SECONDS, bladeHang, bladeRest, coolantLevel, gasLevel, hullLevel, makeMeter, stepBlades, shaftLoss, stepShafts, SHAFT_BREAK } from '../gasgiant/src/meter.ts';

const load = (more = {}) => ({ hull: 240, kelvin: 790, peak: 240, cheek: 0, short: -1, lean: 0, shake: 0, dead: false, soft: false, ...more });

test('each channel opens its blades from the bottom, one step at a time', () => {
  assert.equal(hullLevel(0), 0);
  assert.ok(Math.abs(hullLevel(1000) - 1) < 1e-9);
  assert.equal(gasLevel(600), 0.5);
  const rest = Array.from({ length: BLADES }, (_, i) => bladeRest(i, 0, 0.5, 0));
  assert.deepEqual(rest.slice(0, 10), Array(10).fill(1));
  assert.deepEqual(rest.slice(10), Array(10).fill(0));
});

test('the blades swing past their step and settle, then the meter sleeps', () => {
  const b = makeMeter();
  let most = 0, moving = true, steps = 0;
  while (moving && steps++ < 600) { moving = stepBlades(b, 1 / 60, load()); most = Math.max(most, b.at[0]); }
  assert.ok(most > 1.02 && most < 1.6);
  assert.ok(steps < 300);
  assert.ok(Math.abs(b.at[0] - 1) < 0.01);
  const jump = makeMeter();
  assert.equal(stepBlades(jump, 0, load()), false);
  for (let k = 0; k < 2 * BLADES; k++) assert.ok(Math.abs(jump.at[k] - b.at[k]) < 0.01);
});

test('a slow frame keeps the springs stable', () => {
  const b = makeMeter();
  for (let i = 0; i < 100; i++) stepBlades(b, 0.05, load());
  assert.ok(b.at.every(x => x > -0.01 && x < 1.01));
});

test('the casting tears with the cheek, drops two blades and dips its lamp once', () => {
  const b = makeMeter();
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
  const b = makeMeter();
  assert.equal(stepBlades(b, 0.016, load({ peak: 900, cheek: 1, short: 0, soft: true })), false);
  assert.deepEqual([b.bend, b.tear, b.glow], [0, 0, 1]);
});

test('the preview breaks the meter and hands it back', () => {
  const b = makeMeter(); b.dev = 0;
  let torn = 0;
  for (let t = 0; t < PREVIEW_SECONDS + 0.1; t += 0.016) { stepBlades(b, 0.016, load()); torn = Math.max(torn, b.tear); }
  assert.ok(torn > 0.99);
  assert.deepEqual([b.dev, b.tear, b.bend], [-1, 0, 0]);
});

test('the light in the shafts runs past its mark, settles and leans with the pod', () => {
  const b = makeMeter();
  let most = 0, moving = true, steps = 0;
  while (moving && steps++ < 900) { moving = stepShafts(b, 1 / 60, load({ lean: 0.1 })); most = Math.max(most, b.level[0]); }
  assert.ok(most > hullLevel(240) + 0.05);
  assert.ok(steps < 700);
  assert.ok(Math.abs(b.level[0] - hullLevel(240)) < 0.01 && Math.abs(b.level[1] - gasLevel(790)) < 0.01);
  assert.ok(Math.abs(b.tilt - 0.1) < 0.01);
  assert.ok(coolantLevel(200) === 1 && coolantLevel(1143) < 0.1);
});

test('the shafts fail one after another on the way down', () => {
  assert.equal(shaftLoss(2, false, 255, -1), -1);
  assert.equal(shaftLoss(2, true, 255, -1), 0);
  assert.equal(shaftLoss(1, true, 600, -1), -1);
  assert.ok(shaftLoss(1, true, 700, -1) > 0.3);
  assert.equal(shaftLoss(1, true, 780, -1), 0);
  assert.equal(shaftLoss(0, true, 860, -1), -1);
  assert.ok(shaftLoss(0, true, 880, 0) > SHAFT_BREAK - 0.02);
  assert.ok(shaftLoss(0, true, 880, 4) < 0.05);
  assert.equal(shaftLoss(1, true, 880, 0), 0);
  assert.equal(shaftLoss(2, true, 880, 0), 0);
});

test('the short empties the coolant and the last break empties them all', () => {
  const b = makeMeter(), run = (seconds, more) => { for (let t = 0; t < seconds; t += 0.016) stepShafts(b, 0.016, load(more)); };
  stepShafts(b, 0, load());
  assert.ok(b.level[2] > 0.7);
  run(4, { dead: true });
  assert.ok(b.level[2] < 0.01 && b.level[0] > 0.7);
  run(4, { dead: true, hull: 860, kelvin: 1130, peak: 860 });
  assert.ok(b.level[1] < 0.01 && b.level[0] > 0.9);
  run(0.4, { dead: true, hull: 871, kelvin: 1140, peak: 871, cheek: 1 });
  assert.ok(Math.abs(b.level[0] - SHAFT_BREAK) < 0.05);
  run(5, { dead: true, hull: 880, kelvin: 1143, peak: 880, cheek: 1 });
  assert.ok(b.level.every(x => x < 0.03));
});
