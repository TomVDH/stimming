import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBus, emit, stepBus, sampleAt, sampleBatch, CH, SHAPE, SAMPLE, SAMPLE_LEN } from '../../../emmerich/src/sim/hazards.js';
import { createGround, stamp, read, GC } from '../../../emmerich/src/sim/ground.js';
import { RESPONSE } from '../../../emmerich/src/sim/responses.js';
import { buildWorld, tickWorld } from '../../../emmerich/src/sim/world.js';
import { testBlast } from '../../../emmerich/src/sim/testblast.js';
import { FINE } from '../../../emmerich/src/sim/grid.js';
import { createRng } from '../../../emmerich/src/sim/rng.js';

// A bare world stand-in: no water anywhere.
const dryWorld = { fluid: null };

test('a ring hits an entity exactly once', () => {
  const bus = createBus();
  emit(bus, { ch: CH.BLAST, shape: SHAPE.RING, x: 0, z: 0, r: 60, r0: 0, speed: 120, s: 25, duration: 3 });
  const out = new Float32Array(SAMPLE_LEN);
  let hits = 0;
  for (let t = 1; t <= 90; t++) {
    stepBus(bus, t);
    sampleAt(bus, dryWorld, 50, 0, 0, out);
    if (out[SAMPLE.IMP] > 0) {
      hits++;
      assert.ok(out[SAMPLE.IX] > 0.99, 'impulse points away from the centre');
    }
  }
  assert.equal(hits, 1);
});

test('sampleBatch equals sampleAt', () => {
  const bus = createBus();
  emit(bus, { ch: CH.HEAT, shape: SHAPE.DISC, x: 10, z: 5, r: 40, s: 1, duration: 2 });
  emit(bus, { ch: CH.BLAST, shape: SHAPE.RING, x: -20, z: 0, r: 30, r0: 0, speed: 120, s: 20, duration: 2 });
  emit(bus, { ch: CH.SHAKE, shape: SHAPE.GLOBAL, s: 0.6, duration: 2, fear: 0.5, fearR: 200, x: 0, z: 0, r: 1 });
  for (let t = 1; t <= 5; t++) stepBus(bus, t);
  const r = createRng('batch');
  const n = 100, xs = new Float32Array(n), ys = new Float32Array(n), zs = new Float32Array(n);
  for (let i = 0; i < n; i++) { xs[i] = r.range(-100, 100); zs[i] = r.range(-100, 100); }
  const batch = new Float32Array(n * SAMPLE_LEN), one = new Float32Array(SAMPLE_LEN);
  sampleBatch(bus, dryWorld, xs, ys, zs, n, batch);
  for (let i = 0; i < n; i++) {
    sampleAt(bus, dryWorld, xs[i], ys[i], zs[i], one);
    assert.deepEqual(Array.from(batch.subarray(i * SAMPLE_LEN, (i + 1) * SAMPLE_LEN)), Array.from(one));
  }
});

test('disc heat stays inside its radius; fear points away', () => {
  const bus = createBus();
  emit(bus, { ch: CH.HEAT, shape: SHAPE.DISC, x: 0, z: 0, r: 30, s: 1, duration: 2, fear: 1, fearR: 120 });
  stepBus(bus, 1);
  const out = new Float32Array(SAMPLE_LEN);
  sampleAt(bus, dryWorld, 10, 0, 0, out);
  assert.ok(out[SAMPLE.HEAT] > 0);
  sampleAt(bus, dryWorld, 31, 0, 0, out);
  assert.equal(out[SAMPLE.HEAT], 0);
  sampleAt(bus, dryWorld, 30, 0, 40, out);
  const len = Math.hypot(30, 40);
  assert.ok(out[SAMPLE.FEAR] > 0);
  assert.ok((out[SAMPLE.FGX] * 30 + out[SAMPLE.FGZ] * 40) / len > 0.99);
  assert.equal(out[SAMPLE.GRAV], 1);
});

test('a scorch stamp stays inside its radius', () => {
  const g = createGround();
  stamp(g, GC.SCORCH, 100, -50, 30, 255, 'max');
  assert.equal(read(g, GC.SCORCH, 100, -50), 255);
  for (let iz = 0; iz < FINE.n; iz += 3) {
    for (let ix = 0; ix < FINE.n; ix += 3) {
      const d = Math.hypot(FINE.cx(ix) - 100, FINE.cz(iz) + 50);
      if (d > 32) assert.equal(g.a[(iz * FINE.n + ix) * 4 + GC.SCORCH], 0);
    }
  }
  assert.ok(g.dirty);
});

test('the response table covers every kind', () => {
  for (const k of ['cow', 'person', 'car', 'building', 'tree', 'field', 'stall', 'boat']) assert.ok(RESPONSE[k], k);
  assert.equal(RESPONSE.cow.sweptAt, 2);
  assert.equal(RESPONSE.car.floatAt, 0.8);
});

test('a test blast damages houses by distance and logs events', () => {
  const w = buildWorld('havoc-1');
  const S = w.structures, G = w.layout.points.square;
  // Aim at the house nearest the green.
  let target = null;
  S.list.forEach((s, i) => { if (s.kind === 'house' && (!target || Math.hypot(s.x - G.x, s.z - G.z) < Math.hypot(target.s.x - G.x, target.s.z - G.z))) target = { s, i }; });
  testBlast(w, { x: target.s.x, z: target.s.z, r: 60 });
  for (let t = 0; t < 120; t++) tickWorld(w);
  S.list.forEach((s, i) => {
    if (s.kind !== 'house') return;
    const d = Math.hypot(s.x - target.s.x, s.z - target.s.z);
    if (d < 30) assert.ok(S.hp[i] < 70, `house ${i} at ${d.toFixed(0)} m has hp ${S.hp[i]}`);
    // Beyond 2r a house may scuff but keeps every part (hp above the tier-1 line).
    if (d > 120) assert.ok(S.hp[i] > 70, `house ${i} at ${d.toFixed(0)} m lost parts (hp ${S.hp[i]})`);
  });
  assert.ok(w.events.some((e) => e.type === 'house.damaged'));
  assert.ok(read(w.ground, GC.SCORCH, target.s.x, target.s.z) > 0);
});

test('a soft stamp is full in the middle and fades to its rim', () => {
  const g = createGround();
  stamp(g, GC.SCORCH, 0, 0, 40, 255, 'max', 0.5);
  assert.equal(read(g, GC.SCORCH, 1, 1), 255);
  const mid = read(g, GC.SCORCH, 31, 1);
  assert.ok(mid > 60 && mid < 200, `value at 31 m is ${mid}`);
  assert.ok(read(g, GC.SCORCH, 39, 1) < 40);
});

test('a blast over water digs a bowl, heaps a ring and keeps the volume', async () => {
  const { displace, volume, depthAt } = await import('../../../emmerich/src/sim/water.js');
  const w = buildWorld('havoc-1');
  const x = 0, z = 660, r = 60;
  const v0 = volume(w.fluid), mid0 = depthAt(w.fluid, x, z), ring0 = depthAt(w.fluid, x + 1.3 * r, z);
  displace(w.fluid, x, z, r, 3);
  assert.ok(Math.abs(volume(w.fluid) - v0) / v0 < 1e-9, 'volume changed');
  assert.ok(depthAt(w.fluid, x, z) < mid0 - 2, 'no bowl');
  assert.ok(depthAt(w.fluid, x + 1.3 * r, z) > ring0 + 0.3, 'no ring');
});

test('a test blast over the sea sends waves outward', async () => {
  const { surfaceAt } = await import('../../../emmerich/src/sim/water.js');
  const w = buildWorld('havoc-1');
  const x = 0, z = 660, r = 60, probe = [x - 2.6 * r, z];
  const rest = surfaceAt(w.fluid, ...probe);
  testBlast(w, { x, z, r });
  let peak = 0;
  for (let t = 0; t < 150; t++) { tickWorld(w); peak = Math.max(peak, Math.abs(surfaceAt(w.fluid, ...probe) - rest)); }
  assert.ok(peak > 0.05, `wave at ${2.6 * r} m peaked at ${peak.toFixed(3)} m`);
});

test('a blast far from water leaves the water alone', async () => {
  const { hashFluid } = await import('../../../emmerich/src/sim/water.js');
  const { createHasher } = await import('../../../emmerich/src/sim/hash.js');
  const w = buildWorld('havoc-1');
  const hv = () => { const h = createHasher(); hashFluid(w.fluid, h); return h.digest(); };
  const before = hv();
  const p = w.layout.landmarks.volcanoHill;
  testBlast(w, { x: p.x, z: p.z, r: 60 });
  assert.equal(hv(), before);
});

test('a blast over water scorches nothing; one on land still does', () => {
  const w = buildWorld('havoc-1');
  testBlast(w, { x: 0, z: 660, r: 60 });
  assert.equal(read(w.ground, GC.SCORCH, 0, 660), 0);
  const p = w.layout.points.square;
  testBlast(w, { x: p.x, z: p.z, r: 60 });
  assert.ok(read(w.ground, GC.SCORCH, p.x, p.z) > 0);
});
