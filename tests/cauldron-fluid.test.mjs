// Soup cauldron, three.js build: the soup's 128 x 128 flow.
// Run: node --test tests/cauldron-fluid.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFluid } from '../cauldron/src/sim/fluid.ts';

const within = (a, b, f) => assert.ok(Math.abs(a - b) <= Math.abs(b) * f, `${a} vs ${b}`);

test('a whirl turns at its rate', () => {
  const f = createFluid();
  f.spinUp(2.2);
  f.step(1 / 60, 0);
  within(f.omega, 2.2, 0.1);
  within(f.spinAt(0, 0), f.omega, 0.1);
});

test('left alone, the flow dies down', () => {
  const f = createFluid();
  f.spinUp(2.2);
  f.step(1 / 60, 0);
  const e0 = f.energy;
  for (let i = 0; i < 600; i++) f.step(1 / 60, 0);
  assert.ok(f.energy < e0 / 10, `${f.energy} vs ${e0}`);
});

test('a stir drags the soup its way', () => {
  const f = createFluid();
  for (let i = 0; i < 30; i++) { f.stir(-0.4, 0, 0.4, 0, 2, 0, 1 / 60, 0); f.step(1 / 60, 0); }
  assert.ok(f.sample(0, 0)[0] > 0.2, `${f.sample(0, 0)}`);
});

test('a hard stir stays finite', () => {
  const f = createFluid();
  for (let i = 0; i < 300; i++) {
    const a = i * 0.2, x = 0.5 * Math.cos(a), z = 0.5 * Math.sin(a);
    f.stir(x, z, x * 0.9, z * 0.9, -6 * Math.sin(a), 6 * Math.cos(a), 1 / 60, 0);
    f.step(1 / 60, 0);
  }
  assert.ok(f.fu.every(Number.isFinite) && f.fv.every(Number.isFinite));
  assert.ok(Number.isFinite(f.omega));
});
