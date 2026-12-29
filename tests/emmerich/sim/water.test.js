import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGridSpec, FINE, FLUID } from '../../../emmerich/src/sim/grid.js';
import { TICK } from '../../../emmerich/src/sim/clock.js';
import { createRng } from '../../../emmerich/src/sim/rng.js';
import { buildWorld, tickWorld } from '../../../emmerich/src/sim/world.js';
import { stampCrater } from '../../../emmerich/src/sim/terrain.js';
import { createFluid, stepFluid, fillSea, setSea, depthAt, surfaceAt, velocityAt, syncBed, volume, awakeTiles, displace, slopeAt, breakingAt, addSource, takeDirty } from '../../../emmerich/src/sim/water.js';
import { snapshotWorld, restoreWorld } from '../../../emmerich/src/sim/snapshot.js';
import { startMeteor } from '../../../emmerich/src/sim/meteor.js';

const G = 9.81;
const DRY = 1e-3;

// Builds a fluid on a small grid.
// bedFn takes metres from the north-west corner.
function grid(n, cell, bedFn, opts) {
  const bed = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) bed[iz * n + ix] = bedFn((ix + 0.5) * cell, (iz + 0.5) * cell);
  return createFluid(makeGridSpec(n, cell), bed, opts);
}

function maxAbs(a) {
  let m = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i]) > m) m = Math.abs(a[i]);
  return m;
}

test('a lake at rest stays at rest for 10,000 ticks', () => {
  const n = 32, cell = 4, c = n * cell / 2;
  // A 60 m scale keeps the bed off exact binary fractions.
  const f = grid(n, cell, (x, z) => -3 + 12 * ((x - c) * (x - c) + (z - c) * (z - c)) / (60 * 60), { sponge: false });
  for (let i = 0; i < f.d.length; i++) f.d[i] = Math.max(0, 5 - f.bed[i]);
  assert.ok(f.d.some((v) => v === 0) && f.d.some((v) => v > 4), 'the bowl needs a shore');
  let worst = 0;
  for (let s = 0; s < 10000; s++) {
    // Forced waking tests the kernel, not the sleep logic.
    f.tiles.fill(1);
    stepFluid(f, TICK);
    worst = Math.max(worst, maxAbs(f.qx), maxAbs(f.qz));
  }
  assert.ok(worst < 1e-5, `max |q| ${worst}`);
});

test('a closed box keeps its volume to 1e-6 over 1,000 ticks', () => {
  const r = createRng('box');
  const f = grid(64, 4, () => -3, { sponge: false });
  for (let i = 0; i < f.d.length; i++) f.d[i] = 3 + r.range(0, 2);
  const v0 = volume(f);
  for (let s = 0; s < 1000; s++) stepFluid(f, TICK);
  assert.ok(maxAbs(f.qx) > 1e-3, 'the box must slosh');
  const drift = Math.abs(volume(f) - v0) / v0;
  assert.ok(drift < 1e-6, `drift ${drift}`);
});

test('a random dam break never makes a negative depth', () => {
  const r = createRng('dam');
  const f = grid(64, 4, () => r.range(-1, 1), { sponge: false });
  for (let i = 0; i < f.d.length; i++) f.d[i] = r.float() < 0.5 ? 0 : r.range(0, 4);
  const v0 = volume(f);
  for (let s = 0; s < 1000; s++) {
    stepFluid(f, TICK);
    // NaN fails this test too.
    const bad = f.d.findIndex((v) => !(v >= 0));
    assert.equal(bad, -1, `step ${s}: d[${bad}] = ${f.d[bad]}`);
  }
  const drift = Math.abs(volume(f) - v0) / v0;
  assert.ok(drift < 1e-6, `drift ${drift}`);
});

// Interpolates the time between ticks when the surface reaches thr.
function arrival(prev, now, thr, k) {
  return (k - 1 + (thr - prev) / (now - prev)) * TICK;
}

for (const h of [2, 8, 20]) {
  test(`a bore on ${h} m of water travels at sqrt(g h) within 5%`, () => {
    const n = 256, cell = 4, a = 0.05 * h;
    // Four wet rows run along the north wall.
    // The rest is dry land.
    const f = grid(n, cell, (_x, z) => (z < 4 * cell ? -h : 5), { sponge: false });
    for (let iz = 0; iz < 4; iz++) for (let ix = 0; ix < n; ix++) f.d[iz * n + ix] = h + (ix < 10 ? a : 0);
    // Cell centres sit at 202 m and 602 m from the bump end.
    const ia = n + 50, ib = n + 150;
    const eta = (i) => f.bed[i] + f.d[i];
    // The pulse carries half the bump.
    // Its front is where it reaches half height.
    const thr = a / 4;
    let ta = null, tb = null, pa = eta(ia), pb = eta(ib);
    for (let k = 1; tb === null && k < 6000; k++) {
      stepFluid(f, TICK);
      const ea = eta(ia), eb = eta(ib);
      if (ta === null && ea >= thr) ta = arrival(pa, ea, thr, k);
      if (eb >= thr) tb = arrival(pb, eb, thr, k);
      pa = ea; pb = eb;
    }
    assert.ok(ta !== null && tb !== null, 'the front must reach 602 m');
    const speed = 400 / (tb - ta), c = Math.sqrt(G * h);
    assert.ok(Math.abs(speed / c - 1) < 0.05, `speed ${speed.toFixed(3)} vs ${c.toFixed(3)}`);
  });
}

test('a crater fills from the lake and keeps the volume', () => {
  const h = new Float32Array(FINE.n * FINE.n);
  for (let iz = 0; iz < FINE.n; iz++) {
    for (let ix = 0; ix < FINE.n; ix++) {
      const x = FINE.cx(ix), z = FINE.cz(iz);
      h[iz * FINE.n + ix] = -10 + 20 * (x * x + z * z) / (600 * 600);
    }
  }
  const terrain = { h, dirty: null, bedDirty: null };
  const f = createFluid(FLUID, new Float32Array(FLUID.n * FLUID.n), { sponge: false });
  syncBed(f, terrain, { x0: 0, z0: 0, x1: FINE.n - 1, z1: FINE.n - 1 });
  for (let i = 0; i < f.d.length; i++) f.d[i] = Math.max(0, -f.bed[i]);
  const v0 = volume(f);
  stampCrater(terrain, 0, 0, 30, 6);
  assert.ok(terrain.bedDirty, 'a crater marks the bed dirty');
  syncBed(f, terrain, terrain.bedDirty);
  assert.ok(f.bed[FLUID.idx(FLUID.toIx(0), FLUID.toIz(0))] < -15, 'the bed follows the crater');
  for (let s = 0; s < 300; s++) stepFluid(f, TICK);
  const drift = Math.abs(volume(f) - v0) / v0;
  assert.ok(drift < 1e-6, `drift ${drift}`);
  assert.ok(depthAt(f, 0, 0) > 13, `crater depth ${depthAt(f, 0, 0)}`);
});

test('fillSea fills only water connected to the south edge', () => {
  // A ridge cuts a northern basin off from the sea.
  const f = grid(64, 4, (_x, z) => (z < 120 ? -3 : z < 136 ? 2 : -5));
  fillSea(f, 0);
  assert.equal(f.d[10 * 64 + 32], 0);
  assert.equal(f.d[32 * 64 + 32], 0);
  assert.equal(f.d[50 * 64 + 32], 5);
});

test('setSea wakes the sponge, which pulls the sea edge to the new level', () => {
  const n = 64;
  const f = grid(n, 4, () => -5);
  fillSea(f, 0);
  for (let s = 0; s < 40; s++) stepFluid(f, TICK);
  assert.equal(awakeTiles(f), 0, 'a sea at rest sleeps');
  setSea(f, 0.5);
  assert.ok(awakeTiles(f) > 0, 'setSea wakes the sponge');
  for (let s = 0; s < 300; s++) stepFluid(f, TICK);
  const i = (n - 1) * n + n / 2;
  const edge = f.bed[i] + f.d[i];
  assert.ok(edge > 0.25 && edge < 0.55, `edge surface ${edge}`);
});

test('velocityAt reads the face fluxes of a moving channel', () => {
  const n = 32;
  const f = grid(n, 4, () => -2, { sponge: false });
  f.d.fill(2);
  // A uniform 1 m2/s eastward flux over 2 m of water is 0.5 m/s.
  for (let iz = 0; iz < n; iz++) for (let ix = 1; ix < n; ix++) f.qx[iz * (n + 1) + ix] = 1;
  const out = velocityAt(f, -700, -700, [9, 9]);
  assert.ok(Math.abs(out[0] - 0.5) < 1e-6 && out[1] === 0, `velocity ${out}`);
  assert.ok(Math.abs(surfaceAt(f, -700, -700)) < 1e-9);
});

test('the havoc-1 sea and estuary sit at rest', () => {
  const w = buildWorld('havoc-1');
  const { fluid: f, skeleton: s } = w;
  const checkRest = (when) => {
    for (let ix = 0; ix < f.n; ix++) assert.ok(f.d[(f.n - 1) * f.n + ix] > 15, `${when}: south edge ix ${ix}`);
    let near = s.river[0];
    for (const p of s.river) if (Math.hypot(p.x - s.plateau.x, p.z - s.plateau.z) < Math.hypot(near.x - s.plateau.x, near.z - s.plateau.z)) near = p;
    assert.ok(depthAt(f, near.x, near.z) > 0.5, `${when}: estuary depth ${depthAt(f, near.x, near.z)}`);
    for (let i = 0; i < f.d.length; i++) if (f.bed[i] > 0.2) assert.ok(f.d[i] < DRY, `${when}: wet land at ${i}`);
  };
  checkRest('at load');
  for (let k = 0; k < 300; k++) tickWorld(w);
  checkRest('after 300 ticks');
  assert.equal(awakeTiles(f), 0);
});

test('a terrain edit reaches the fluid bed through bedSync', () => {
  const w = buildWorld('havoc-1');
  const f = w.fluid;
  for (let k = 0; k < 31; k++) tickWorld(w);
  assert.equal(awakeTiles(f), 0, 'the world settles first');
  const i = f.n * FLUID.toIz(600) + FLUID.toIx(0);
  const before = f.bed[i];
  stampCrater(w.terrain, 0, 600, 20, 4);
  tickWorld(w);
  assert.equal(w.terrain.bedDirty, null, 'bedSync consumes its rect');
  assert.ok(w.terrain.dirty, 'the view keeps its own rect');
  assert.ok(f.bed[i] < before - 2, `bed ${before} -> ${f.bed[i]}`);
  assert.ok(awakeTiles(f) > 0, 'a bed edit wakes its tiles');
});

// Sum of eta squared over cells at least 12 from every edge.
function interiorEnergy(f) {
  const { n } = f;
  let e = 0;
  for (let iz = 12; iz < n - 12; iz++) for (let ix = 12; ix < n - 12; ix++) { const i = iz * n + ix, s = f.bed[i] + f.d[i]; e += s * s; }
  return e;
}

test('a wave at the east edge is absorbed, not reflected', () => {
  const run = (wallEast) => {
    const n = 64;
    // 20 m sits below the surf depth, so only the sponge damps.
    const f = grid(n, 4, () => -20);
    fillSea(f, 0);
    if (wallEast) for (let iz = 0; iz < n; iz++) for (let ix = n - 12; ix < n; ix++) f.spongeW[iz * n + ix] = 0;
    // The grid spans x from -768 to -512; the splash sits 60 m off the east edge.
    displace(f, -572, -640, 10, 1);
    let e = 0;
    for (let k = 0; k < 900; k++) {
      // Forced waking tests the sponge, not the sleep logic.
      f.tiles.fill(1);
      stepFluid(f, TICK);
      if (k >= 300) e += interiorEnergy(f);
    }
    return e;
  };
  const absorbed = run(false), walled = run(true);
  assert.ok(absorbed < 0.25 * walled, `absorbed ${absorbed.toFixed(3)} vs walled ${walled.toFixed(3)}`);
});

test('a 4 m splash in the havoc-1 sea calms by 60 s and sleeps by 90 s', () => {
  const w = buildWorld('havoc-1');
  displace(w.fluid, -100, 450, 30, 4);
  for (let k = 0; k < 1800; k++) tickWorld(w);
  // Water washed up the beach still runs back down at 60 s.
  assert.ok(awakeTiles(w.fluid) <= 8, `awake at 60 s: ${awakeTiles(w.fluid)}`);
  for (let k = 0; k < 900; k++) tickWorld(w);
  assert.equal(awakeTiles(w.fluid), 0);
});

test('an inland basin below sea level at the north edge stays dry', () => {
  const n = 64;
  const f = grid(n, 4, (_x, z) => (z < 40 ? -2 : z < 80 ? 3 : -5));
  fillSea(f, 0);
  for (let k = 0; k < 600; k++) stepFluid(f, TICK);
  for (let iz = 0; iz < 10; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const i = iz * n + ix;
      assert.ok(f.d[i] < DRY, `basin cell ${ix},${iz} d ${f.d[i]}`);
      assert.equal(f.spongeW[i], 0);
    }
  }
});

test('the sponge follows etaSea on the east and west edges', () => {
  const n = 64;
  const f = grid(n, 4, () => -10);
  fillSea(f, 0);
  for (let k = 0; k < 40; k++) stepFluid(f, TICK);
  setSea(f, -3);
  // 4 s is too short for the level to arrive from the south edge alone.
  for (let k = 0; k < 120; k++) stepFluid(f, TICK);
  const mid = (n / 2) * n;
  for (const i of [mid, mid + n - 1]) {
    const s = f.bed[i] + f.d[i];
    assert.ok(s > -3.3 && s < -2.2, `edge surface ${s}`);
  }
});

for (const fluidCell of [8, 2]) {
  test(`a ${fluidCell} m fluid grid gets a sponge mask on the sea edges`, () => {
    const f = buildWorld('havoc-1', { fluidCell }).fluid, n = f.n, iz = n - 20;
    assert.ok(f.spongeW[(n - 1) * n + n / 2] > 0, 'south edge');
    assert.ok(f.spongeW[iz * n] > 0, 'west edge');
    assert.ok(f.spongeW[iz * n + n - 1] > 0, 'east edge');
  });
}

test('a reset world has the same sponge mask as a fresh build', () => {
  const w = buildWorld('havoc-1');
  for (let k = 0; k < 30; k++) tickWorld(w);
  const s = snapshotWorld(w);
  startMeteor(w, { x: -460, z: 700, r: 90 });
  for (let k = 0; k < 300; k++) tickWorld(w);
  restoreWorld(w, s);
  assert.deepEqual(w.fluid.spongeW, buildWorld('havoc-1').fluid.spongeW);
});

test('a meteor bore on the shoal flows at Froude 3 or less', () => {
  const w = buildWorld('havoc-1');
  startMeteor(w, { x: -460, z: 700, r: 90 });
  const v = [0, 0];
  let worst = null;
  for (let k = 0; k < 1200; k++) {
    tickWorld(w);
    velocityAt(w.fluid, -460, 420, v);
    const d = depthAt(w.fluid, -460, 420), u = Math.hypot(v[0], v[1]);
    // Faces cap at Froude 2 on face depth; cell depth runs shallower.
    const cap = 3 * Math.sqrt(9.81 * Math.max(d, 0.3));
    if (!worst || u / cap > worst.r) worst = { r: u / cap, u, d, k };
  }
  // Spike hvc-43r5 saw 22 m/s here.
  assert.ok(worst.r <= 1, `u ${worst.u.toFixed(2)} m/s at depth ${worst.d.toFixed(2)} m, tick ${worst.k}`);
});

test('slopeAt and breakingAt are zero on a lake at rest', () => {
  const n = 32, cell = 4, c = n * cell / 2;
  const f = grid(n, cell, (x, z) => -3 + 12 * ((x - c) * (x - c) + (z - c) * (z - c)) / (60 * 60), { sponge: false });
  for (let i = 0; i < f.d.length; i++) f.d[i] = Math.max(0, 5 - f.bed[i]);
  f.etaSea = 5;
  const g = [0, 0];
  for (let k = 0; k < 50; k++) {
    const x = -760 + k * 2.4, z = -760 + ((k * 7) % 50) * 2.4;
    slopeAt(f, x, z, g);
    assert.ok(Math.hypot(g[0], g[1]) < 1e-9, `slope at ${x},${z}`);
    assert.equal(breakingAt(f, x, z), 0);
  }
});

test('breakingAt peaks at a bore front and stays low behind it', () => {
  const n = 128;
  const f = grid(n, 4, () => -2, { sponge: false });
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) f.d[iz * n + ix] = ix < 32 ? 6 : 2;
  for (let k = 0; k < 90; k++) stepFluid(f, TICK);
  // Mid z of this grid is -512; x runs from -768.
  let peak = 0;
  for (let x = -766; x < -258; x += 2) peak = Math.max(peak, breakingAt(f, x, -512));
  assert.ok(peak > 0.5, `peak ${peak}`);
  for (let x = -766; x < -748; x += 2) assert.ok(breakingAt(f, x, -512) < 0.2, `behind at ${x}`);
});

test('a deep-water meteor ring does not break; the same ring breaks on the shoal', () => {
  const w = buildWorld('havoc-1');
  startMeteor(w, { x: -460, z: 700, r: 90 });
  let deep = 0, shoal = 0;
  for (let k = 0; k < 1200; k++) {
    tickWorld(w);
    deep = Math.max(deep, breakingAt(w.fluid, -460, 600));
    shoal = Math.max(shoal, breakingAt(w.fluid, -460, 420));
  }
  assert.ok(deep < 0.3, `deep ${deep}`);
  assert.ok(shoal > 0.5, `shoal ${shoal}`);
});

// A 64 x 64 test grid centres on (-640, -640) in world metres.
test('addSource moves volume bow-ward and keeps the total', () => {
  const f = grid(64, 4, () => -5, { sponge: false });
  f.d.fill(5);
  const v0 = volume(f);
  const moved = addSource(f, -640, -640, 1, 0, 6, 20);
  assert.ok(Math.abs(moved - 20) < 1e-9, `moved ${moved}`);
  assert.ok(Math.abs(volume(f) - v0) / v0 < 1e-12);
  assert.ok(surfaceAt(f, -634, -640) > surfaceAt(f, -646, -640));
});

test('addSource beside a shore never wets dry land or goes negative', () => {
  const n = 64;
  // Land rises east of x = -640.
  const f = grid(n, 4, (x) => (x < 128 ? -1 : 2), { sponge: false });
  for (let i = 0; i < f.d.length; i++) f.d[i] = Math.max(0, -f.bed[i]);
  const held = f.d.reduce((a, v) => a + v, 0) * 16;
  const moved = addSource(f, -640, -640, 1, 0, 8, 500);
  for (let i = 0; i < f.d.length; i++) {
    assert.ok(f.d[i] >= 0, `d[${i}] ${f.d[i]}`);
    if (f.bed[i] > 0) assert.equal(f.d[i], 0);
  }
  assert.ok(moved <= held);
});

test('addSource on dry ground moves nothing', () => {
  const f = grid(64, 4, () => 2, { sponge: false });
  f.tiles.fill(0);
  assert.equal(addSource(f, -640, -640, 1, 0, 6, 20), 0);
  assert.equal(awakeTiles(f), 0);
});

test('takeDirty is null for a sleeping sea and spans a splash after it', () => {
  const w = buildWorld('havoc-1');
  takeDirty(w.fluid);
  tickWorld(w);
  assert.equal(takeDirty(w.fluid), null);
  displace(w.fluid, -100, 450, 30, 4);
  tickWorld(w);
  const span = takeDirty(w.fluid), row = FLUID.toIz(450);
  assert.ok(span && span.z0 <= row && span.z1 >= row, `span ${JSON.stringify(span)} row ${row}`);
  assert.equal(takeDirty(w.fluid), null, 'taking clears the span');
});

test('bench: calm world tick and one fully awake substep', { skip: !process.env.BENCH }, () => {
  const p = (a, q) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(q * a.length))];
  const w = buildWorld('havoc-1');
  for (let k = 0; k < 300; k++) tickWorld(w);
  const calm = [];
  for (let k = 0; k < 3000; k++) {
    const t0 = performance.now();
    tickWorld(w);
    calm.push(performance.now() - t0);
  }
  // Times forced-awake ticks per substep, after a JIT warm-up.
  const awakeSub = (f, ticks) => {
    const out = [];
    for (let k = 0; k < 100 + ticks; k++) {
      f.tiles.fill(1);
      const t0 = performance.now();
      const { substeps } = stepFluid(f, TICK);
      if (k >= 100) out.push((performance.now() - t0) / substeps);
    }
    return out;
  };
  const world = awakeSub(w.fluid, 300);
  // The W1 worst case: every cell wet and moving in smooth waves.
  const wet = createFluid(FLUID, new Float32Array(FLUID.n * FLUID.n).fill(-10));
  for (let iz = 0; iz < FLUID.n; iz++) {
    for (let ix = 0; ix < FLUID.n; ix++) wet.d[iz * FLUID.n + ix] = 10 + 2 * Math.sin(ix / 20) * Math.cos(iz / 27);
  }
  const allWet = awakeSub(wet, 300);
  const res = {
    calmTickP95: p(calm, 0.95), calmTickP50: p(calm, 0.5),
    worldAwakeSubP50: p(world, 0.5), worldAwakeSubP95: p(world, 0.95),
    wetAwakeSubP50: p(allWet, 0.5), wetAwakeSubP95: p(allWet, 0.95),
  };
  console.log(`BENCH ${JSON.stringify(res)}`);
  assert.ok(res.calmTickP95 <= 0.5, 'calm world tick p95 <= 0.5 ms');
  assert.ok(res.worldAwakeSubP50 <= 2, 'one fully awake world substep <= 2 ms');
});
