import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDebris, spawn, stepDebris, awakeCount, fadeOf, DEBRIS_CAP, DEBRIS_FADE } from '../../../emmerich/src/sim/debris.js';
import { FINE, FLUID } from '../../../emmerich/src/sim/grid.js';
import { createFluid } from '../../../emmerich/src/sim/water.js';
import { TICK } from '../../../emmerich/src/sim/clock.js';
import { heightAt } from '../../../emmerich/src/sim/terrain.js';
import { buildWorld, tickWorld } from '../../../emmerich/src/sim/world.js';
import { testBlast } from '../../../emmerich/src/sim/testblast.js';

// A bare world: terrain from a height function, optional flat water.
function bare(heightFn = () => 0, water = null) {
  const h = new Float32Array(FINE.n * FINE.n);
  for (let iz = 0; iz < FINE.n; iz++) for (let ix = 0; ix < FINE.n; ix++) h[iz * FINE.n + ix] = heightFn(FINE.cx(ix), FINE.cz(iz));
  let fluid = null;
  if (water !== null) {
    fluid = createFluid(FLUID, new Float32Array(FLUID.n * FLUID.n), { sponge: false });
    fluid.d.fill(water);
  }
  return { terrain: { h }, fluid };
}
const box = (over = {}) => ({ kind: 0, pos: [0, 0.5, 0], vel: [0, 0, 0], half: [0.5, 0.5, 0.5], rho: 600, kA: 0, ...over });

test('a launched body follows the parabola within 1 percent before landing', () => {
  const w = bare(() => -50), d = createDebris(16);
  const i = spawn(d, box({ pos: [0, 0, 0], vel: [10, 20, 0] }));
  for (let k = 1; k <= 90; k++) {
    stepDebris(d, w, TICK);
    const t = k * TICK, ex = 10 * t, ey = 20 * t - 0.5 * 9.81 * t * t;
    assert.ok(Math.abs(d.px[i] - ex) <= 0.01 * Math.max(1, ex), `x at ${t.toFixed(2)} s: ${d.px[i]} vs ${ex}`);
    assert.ok(Math.abs(d.py[i] - ey) <= 0.01 * Math.max(1, Math.abs(ey)), `y at ${t.toFixed(2)} s: ${d.py[i]} vs ${ey}`);
  }
});

test('a body on a 20 degree slope with mu 0.6 rests', () => {
  const tan = Math.tan((20 * Math.PI) / 180);
  const w = bare((x) => x * tan), d = createDebris(4);
  const i = spawn(d, box({ pos: [0, 0.5, 0], mu: 0.6 }));
  for (let k = 0; k < 30; k++) stepDebris(d, w, TICK);
  const x0 = d.px[i];
  for (let k = 0; k < 120; k++) stepDebris(d, w, TICK);
  assert.ok(Math.abs(d.px[i] - x0) < 0.05, `slid ${d.px[i] - x0} m`);
});

test('a dropped body falls asleep within 2 seconds', () => {
  const w = bare(), d = createDebris(4);
  const i = spawn(d, box({ pos: [0, 3, 0] }));
  for (let k = 0; k < 60; k++) stepDebris(d, w, TICK);
  assert.equal(d.sleep[i], 1);
  assert.equal(awakeCount(d), 0);
});

test('wood floats with a draft within 5 percent of half its height', () => {
  const w = bare(() => 0, 5), d = createDebris(4);
  const i = spawn(d, box({ pos: [0, 6, 0], half: [0.5, 0.4, 0.5], rho: 500 }));
  for (let k = 0; k < 600; k++) stepDebris(d, w, TICK);
  const draft = 5 - (d.py[i] - 0.4);
  assert.ok(Math.abs(draft - 0.4) <= 0.05 * 0.4 + 1e-3, `draft ${draft}`);
});

test('stone sinks to the bed', () => {
  const w = bare(() => 0, 5), d = createDebris(4);
  const i = spawn(d, box({ pos: [0, 6, 0], rho: 2400 }));
  for (let k = 0; k < 300; k++) stepDebris(d, w, TICK);
  assert.ok(d.py[i] < 0.6, `stone at ${d.py[i]}`);
});

test('stiff angular damping stays stable', () => {
  const w = bare(), d = createDebris(4);
  const i = spawn(d, box({ pos: [0, 5, 0], vel: [30, 10, -20], angVel: [40, -30, 25], kW: 50 / TICK }));
  for (let k = 0; k < 120; k++) {
    stepDebris(d, w, TICK);
    for (const a of [d.px, d.py, d.pz, d.vx, d.vy, d.vz, d.qx, d.qy, d.qz, d.qw, d.wx, d.wy, d.wz]) assert.ok(Number.isFinite(a[i]));
    assert.ok(Math.hypot(d.vx[i], d.vy[i], d.vz[i]) < 60);
  }
});

test('no body ever sinks below the terrain', () => {
  const w = bare((x, z) => 3 * Math.sin(x / 15) + 2 * Math.cos(z / 11)), d = createDebris(256);
  for (let k = 0; k < 200; k++) spawn(d, box({ pos: [(k % 20) * 3 - 30, 12 + (k % 7), Math.floor(k / 20) * 3 - 15], vel: [k % 5 - 2, -5, (k % 3) - 1] }));
  for (let t = 0; t < 240; t++) {
    stepDebris(d, w, TICK);
    for (let i = 0; i < d.cap; i++) if (d.alive[i]) assert.ok(d.py[i] - d.hy[i] >= heightAt(w.terrain, d.px[i], d.pz[i]) - 0.01, `body ${i} under ground`);
  }
});

test('a full pool stays finite at 2x for 4 ticks', () => {
  const w = bare(), d = createDebris(DEBRIS_CAP);
  for (let k = 0; k < DEBRIS_CAP; k++) spawn(d, box({ pos: [(k % 64) * 2 - 64, 1 + (k % 9), Math.floor(k / 64) * 2 - 64], vel: [0, 2, 0] }));
  assert.equal(spawn(d, box()), -1);
  for (let t = 0; t < 4; t++) stepDebris(d, w, 2 * TICK);
  for (const a of [d.px, d.py, d.pz, d.vx, d.vy, d.vz]) assert.ok(a.every(Number.isFinite));
});

test('a test blast turns knocked-off parts into debris that settles', () => {
  const w = buildWorld('havoc-1');
  const p = w.layout.points.square;
  testBlast(w, { x: p.x, z: p.z, r: 60 });
  for (let t = 0; t < 30; t++) tickWorld(w);
  const spawned = w.debris.alive.reduce((n, a) => n + a, 0);
  assert.ok(spawned > 50, `${spawned} debris`);
  for (let t = 0; t < 570; t++) tickWorld(w);
  assert.equal(awakeCount(w.debris), 0);
});

test('a body with a lifetime fades after it, then frees its slot', () => {
  const w = bare(), d = createDebris(4);
  const i = spawn(d, box({ ttl: 30 }));
  for (let k = 0; k < 30; k++) stepDebris(d, w, TICK);
  assert.equal(fadeOf(d, i), 0, 'fades too early');
  for (let k = 0; k < DEBRIS_FADE / 2; k++) stepDebris(d, w, TICK);
  assert.ok(fadeOf(d, i) > 0.3 && fadeOf(d, i) < 0.7, `mid fade ${fadeOf(d, i)}`);
  for (let k = 0; k < DEBRIS_FADE; k++) stepDebris(d, w, TICK);
  assert.equal(d.alive[i], 0);
  assert.equal(d.count, 0);
});

test('a body without a lifetime stays', () => {
  const w = bare(), d = createDebris(4);
  const i = spawn(d, box());
  for (let k = 0; k < 2000; k++) stepDebris(d, w, TICK);
  assert.equal(d.alive[i], 1);
});

test('a resting pool does not ask the view to redraw', () => {
  const w = bare(), d = createDebris(4);
  spawn(d, box());
  for (let k = 0; k < 120; k++) stepDebris(d, w, TICK);
  d.dirty = false;
  stepDebris(d, w, TICK);
  assert.equal(d.dirty, false);
});

// The water surface sits at y = 10 in this world.
const splashesFrom = (y) => {
  const w = bare(() => -10, 10);
  w.events = [];
  w.tick = 0;
  const d = createDebris(4);
  spawn(d, box({ pos: [0, y, 0], rho: 2600 }));
  for (let k = 0; k < 120; k++) stepDebris(d, w, TICK);
  return w.events.filter((e) => e.type === 'debris.splash').length;
};

test('a body that falls hard into water splashes once', () => {
  assert.equal(splashesFrom(20), 1);
});

test('a short drop into water, like a jetty plank, does not splash', () => {
  assert.equal(splashesFrom(12), 0);
});
