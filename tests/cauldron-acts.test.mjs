// Soup cauldron, three.js build: the witchy and odd things' own behaviours.
// Run: node --test tests/cauldron-acts.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBodies, makeBody } from '../cauldron/src/sim/bodies.ts';
import { createActs } from '../cauldron/src/sim/acts.ts';
import { createStrand } from '../cauldron/src/sim/strand.ts';

const world = (o = {}) => ({
  rs: 0.95, level: 0, surfY: () => 0, flow: () => [0, 0], spinAt: () => 0, omega: 0, heat: 0.3, draining: false, reduced: false,
  emits: [], emit(e) { this.emits.push(e); }, imps: [], ...o,
});
// Hooks that record what the behaviours ask of the pot.
const hooks = () => {
  const fx = {
    fire: 0.3, fires: [], sounds: [],
    sound(name, ...a) { fx.sounds.push(name); }, flash() {}, bolt() {}, drop() {}, puff() {}, wake() {},
    setFire(v) { fx.fire = v; fx.fires.push(v); }, getFire: () => fx.fire,
    timeScale() {}, tide() {}, frost() {}, holeDip() {},
    spoon: () => ({ on: false, x: 0, z: 0, vx: 0, vz: 0, lift: 1 }), hand: () => null, camPos: () => [0, 3, 6], grid: () => null,
  };
  return fx;
};
const run = (A, B, w, n) => { for (let i = 0; i < n; i++) { A.before(1 / 60, w, B); B.step(1 / 60, w); } };

test('quicksilver keeps its volume through a split and a reunion at contact', () => {
  const fx = hooks(), A = createActs(fx), B = createBodies(A), w = world({ cookFX: true });
  const spoon = { on: true, x: 0, z: 0, vx: 2, vz: 0 };
  fx.spoon = () => spoon;
  B.list.push(makeBody('quick', 0, 0));
  run(A, B, w, 1);
  assert.equal(B.list.length, 2);
  assert.ok(Math.abs(B.list.reduce((sum, b) => sum + b.scale ** 3, 0) - 1) < 1e-9);
  spoon.on = false;
  for (const b of B.list) b.vx = b.vz = 0;
  B.list[1].x = 0.09;
  run(A, B, w, 10);
  assert.equal(B.list.length, 2);
  run(A, B, w, 40);
  assert.equal(B.list.length, 1);
  assert.ok(Math.abs(B.list[0].scale - 1) < 1e-9);
});

test('a noodle caught on the ladle lifts, clears the blade and settles', () => {
  const rope = createStrand(0), b = makeBody('noodles', 0, 0, { cook: 0.6 }), w = world();
  const dt = 1 / 60, spoon = hooks().spoon();
  rope.step(b, dt, w, spoon);
  Object.assign(spoon, { on: true, x: rope.knots[8].x, z: rope.knots[8].z, vx: 0.3 });
  rope.step(b, dt, w, spoon);
  const knot = rope.knots[8];
  assert.ok(knot.lift > 0);
  assert.ok(Math.hypot(knot.x - spoon.x, knot.z - spoon.z) >= 0.052 - 1e-8);
  spoon.on = false;
  for (let i = 0; i < 60; i++) rope.step(b, dt, w, spoon);
  assert.ok(knot.lift < 0.0001);
});

test('the sun melts nearby ice faster than distant ice in the same pot', () => {
  const A = createActs(hooks()), B = createBodies(A), w = world({ cookFX: true });
  const near = makeBody('ice', 0.25, 0), far = makeBody('ice', -0.8, 0);
  B.list.push(near, far, makeBody('sun', 0, 0));
  run(A, B, w, 60);
  assert.ok(near.cook > far.cook + 0.1);
});

test('an egg cracks as it lands: its cook jumps to 0.08', () => {
  const fx = hooks(), A = createActs(fx), B = createBodies(A), w = world();
  const b = B.throwIn('egg', 0.1, 0, w);
  let n = 0;
  while (b.fly && n++ < 120) run(A, B, w, 1);
  assert.equal(b.cracked, undefined);
  run(A, B, w, 1);
  assert.equal(b.cracked, true);
  assert.ok(b.cook >= 0.08 && b.cook < 0.085, `${b.cook}`);
  assert.ok(w.emits.some(e => e.tint && e.tint[0] === 0.95));
});

test('a spoonful of sun raises the fire, then gives it back', () => {
  const fx = hooks(), A = createActs(fx), B = createBodies(A), w = world();
  B.throwIn('sun', 0, 0, w);
  run(A, B, w, 60);
  assert.equal(fx.fire, 1);
  assert.deepEqual(fx.fires, [1]);
  run(A, B, w, 60 * 8);
  assert.equal(fx.fire, 0.3);
});

test('a tiny black hole eats a thing near its middle', () => {
  const fx = hooks(), A = createActs(fx), B = createBodies(A), w = world();
  const hole = makeBody('hole', 0, 0), pea = makeBody('pea', 0.04, 0);
  B.list.push(hole, pea);
  run(A, B, w, 1);
  assert.equal(pea.eaten, hole);
  assert.ok(pea.gone > 0);
  assert.ok(fx.sounds.includes('gulpSound'));
  run(A, B, w, 60);
  assert.ok(!B.list.includes(pea));
  assert.ok(B.list.includes(hole));
});
