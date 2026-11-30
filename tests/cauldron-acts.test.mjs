// Soup cauldron, three.js build: the witchy and odd things' own behaviours.
// Run: node --test tests/cauldron-acts.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBodies, makeBody } from '../cauldron/src/sim/bodies.ts';
import { createActs } from '../cauldron/src/sim/acts.ts';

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
