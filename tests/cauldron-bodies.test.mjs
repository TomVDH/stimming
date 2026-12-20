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

test('tomato quarters separate in four directions without adding extra dye', () => {
  const B = createBodies(), w = world({ cookFX: true });
  const b = B.throwIn('tomato', 0, 0, w);
  B.breakUp(b, w);
  const pieces = B.list.filter(p => p.kind === 'chunk');
  assert.equal(pieces.length, 4);
  for (const p of pieces) {
    const outward = (p.x - b.x) * (p.vx - b.vx) + (p.z - b.z) * (p.vz - b.vz);
    assert.ok(outward > 0);
  }
  const angles = pieces.map(p => Math.atan2(p.z - b.z, p.x - b.x)).sort((a, b) => a - b);
  for (let i = 1; i < angles.length; i++) assert.ok(Math.abs(angles[i] - angles[i - 1] - Math.PI / 2) < 1e-6);
  assert.ok(Math.abs(w.emits.reduce((sum, e) => sum + e.mass, 0) - b.K.mass * 0.3) < 1e-6);
});

for (const [kind, part, total] of [['onion', 'ring', 3], ['garlic', 'clove', 4], ['leek', 'lring', 5]]) {
test(`${kind} sheds pieces in stages without duplicating them when it breaks`, () => {
  const B = createBodies(), w = world({ cookFX: true });
  B.throwIn(kind, 0, 0, w);
  const counts = new Set();
  for (let i = 0; i < 60 * 15; i++) {
    B.step(1 / 60, w);
    counts.add(B.list.filter(b => b.kind === part).length);
  }
  assert.deepEqual([...counts], Array.from({ length: total + 1 }, (_, i) => i));
});
}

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

test('a toss starts where it is told and lobs higher than a throw', () => {
  const B = createBodies(), w = world();
  const a = B.throwIn('potato', 0, 0, w), b = B.throwIn('potato', 0.3, 0, w, 0, { start: [0, -2, 6], dur: 0.95, arc: 1.7 });
  assert.deepEqual(b.fly.start, [0, -2, 6]);
  // Halfway through each flight, the toss stands higher above its line.
  for (let i = 0; i < 29; i++) B.step(1 / 60, w);
  const lineB = (-2 + b.fly.end[1]) / 2;
  assert.ok(b.y - lineB > 0.4, `${b.y - lineB}`);
  assert.ok(a.fly === null || a.y < 3);
});
