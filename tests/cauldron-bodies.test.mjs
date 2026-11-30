// Soup cauldron, three.js build: things land, float, cook and break.
// Run: node --test tests/cauldron-bodies.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBodies } from '../cauldron/src/sim/bodies.ts';

const world = (o = {}) => ({
  rs: 0.95, level: 0, surfY: () => 0, flow: () => [0, 0], spinAt: () => 0, omega: 0, heat: 1, draining: false, reduced: false,
  emits: [], emit(e) { this.emits.push(e); }, imps: [], ...o,
});

test('a thrown thing lands with a splash and a first wash of colour', () => {
  const B = createBodies(), w = world();
  const b = B.throwIn('carrot', 0.2, 0.1, w);
  for (let i = 0; i < 60; i++) B.step(1 / 60, w);
  assert.equal(b.fly, null);
  assert.ok(w.imps.length >= 1);
  assert.ok(w.emits.some(e => e.type === 0));
  assert.ok(Math.abs(b.y - b.K.float) < 0.2, `${b.y}`);
});

test('a carrot cooks through and breaks into five coins', () => {
  const B = createBodies(), w = world();
  B.throwIn('carrot', 0, 0, w);
  for (let i = 0; i < 60 * 30; i++) B.step(1 / 60, w);
  const coins = B.list.filter(b => b.kind === 'coin');
  assert.equal(coins.length, 5);
});

test('the wall keeps things in and poses stay finite', () => {
  const B = createBodies(), w = world({ flow: () => [3, 0] });
  const b = B.throwIn('potato', 0.5, 0, w);
  for (let i = 0; i < 600; i++) B.step(1 / 60, w);
  assert.ok(Math.hypot(b.x, b.z) < 0.97, `${b.x}, ${b.z}`);
  const p = B.pose(b, w.rs);
  assert.ok([p.x, p.y, p.z, ...p.q, p.scale].every(Number.isFinite));
});

test('more than 24 things melt the oldest', () => {
  const B = createBodies(), w = world();
  for (let i = 0; i < 30; i++) B.throwIn('pea', 0, 0, w);
  assert.ok(B.list.filter(b => !b.gone).length <= 24);
});
