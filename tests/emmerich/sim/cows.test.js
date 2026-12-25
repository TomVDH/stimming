import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, tickWorld, hashWorld } from '../../../emmerich/src/sim/world.js';
import { COW, COW_STRIDE, countStates } from '../../../emmerich/src/sim/agents/cows.js';
import { outsideBy } from '../../../emmerich/src/sim/agents/steer.js';
import { emit, CH, SHAPE } from '../../../emmerich/src/sim/hazards.js';
import { heightAt } from '../../../emmerich/src/sim/terrain.js';
import { testBlast } from '../../../emmerich/src/sim/testblast.js';
import { restoreWorld } from '../../../emmerich/src/sim/snapshot.js';
import { startTsunami } from '../../../emmerich/src/sim/tsunami.js';
import { HALF } from '../../../emmerich/src/sim/grid.js';

const run = (w, n, each) => { for (let i = 0; i < n; i++) { tickWorld(w); each?.(i); } };
const finite = (c) => ['px', 'py', 'pz', 'vx', 'vy', 'vz', 'yaw', 'phase', 'render'].every((k) => c[k].every(Number.isFinite));
const pastureOf = (w, i) => w.layout.fields.find((f) => f.id === w.cows.homes[w.cows.herd[i]].field).poly;
const herd0 = (w) => { const h = w.cows.homes[0]; return { x: h.x, z: h.z }; };

test('forty cows stand in herds of 5 to 10, inside pastures, on every seed', () => {
  for (const seed of ['havoc-1', 'mooton-a', 'mooton-b']) {
    const w = buildWorld(seed), c = w.cows;
    assert.equal(c.count, 40);
    c.homes.forEach((_, h) => {
      const n = c.herd.filter((v) => v === h).length;
      assert.ok(n >= 5 && n <= 10, `${seed} herd ${h} has ${n}`);
    });
    for (let i = 0; i < c.count; i++) assert.equal(outsideBy(pastureOf(w, i), c.px[i], c.pz[i]), 0);
    // A herd reads as a group, not as lone cows.
    for (let i = 0; i < c.count; i++) { const h = c.homes[c.herd[i]]; assert.ok(Math.hypot(c.px[i] - h.x, c.pz[i] - h.z) < 26, `${seed} cow ${i} strays`); }
  }
});

test('ten calm minutes keep every cow in its pasture, moving and mostly grazing', () => {
  const w = buildWorld('havoc-1'), c = w.cows;
  const x0 = c.px.slice();
  let graze = 0, seen = 0;
  run(w, 18000, () => { for (let i = 0; i < c.count; i++) { seen++; if (c.state[i] === COW.GRAZE) graze++; } });
  assert.ok(finite(c));
  for (let i = 0; i < c.count; i++) assert.ok(outsideBy(pastureOf(w, i), c.px[i], c.pz[i]) <= 2, `cow ${i} left`);
  assert.ok(c.px.filter((x, i) => Math.abs(x - x0[i]) > 1).length > 30, 'cows wander');
  assert.ok(graze / seen > 0.5 && graze / seen < 0.8, `graze share ${graze / seen}`);
});

test('fear makes a herd bolt away from the source, then come home', () => {
  const w = buildWorld('havoc-1'), c = w.cows, at = herd0(w);
  emit(w.bus, { ch: CH.ALARM, shape: SHAPE.DISC, ...at, r: 200, s: 1, duration: 6, fear: 1, fearR: 200 });
  const scared = [...c.px.keys()].filter((i) => Math.hypot(c.px[i] - at.x, c.pz[i] - at.z) < 120);
  assert.ok(scared.length >= 5);
  run(w, 60);
  for (const i of scared) {
    assert.ok(c.state[i] === COW.ALERT || c.state[i] === COW.STAMPEDE, `cow ${i} state ${c.state[i]}`);
    const dx = c.px[i] - at.x, dz = c.pz[i] - at.z, v = Math.hypot(c.vx[i], c.vz[i]);
    assert.ok(v > 1, `cow ${i} stands still`);
    assert.ok((dx * c.vx[i] + dz * c.vz[i]) / (Math.hypot(dx, dz) * v) > 0.5, `cow ${i} runs the wrong way`);
  }
  run(w, 30 * 600);
  for (const i of scared) assert.equal(outsideBy(pastureOf(w, i), c.px[i], c.pz[i]), 0, `cow ${i} is not home`);
});

test('a blast throws cows; they land, lie flat, then graze', () => {
  const w = buildWorld('havoc-1'), c = w.cows, at = herd0(w);
  testBlast(w, at);
  const thrown = new Set(), landed = new Map(), grazed = new Map();
  let top = 0;
  run(w, 450, (t) => {
    for (let i = 0; i < c.count; i++) {
      if (c.state[i] === COW.THROWN) { thrown.add(i); top = Math.max(top, c.py[i] - heightAt(w.terrain, c.px[i], c.pz[i])); }
      else if (thrown.has(i) && !landed.has(i)) landed.set(i, [t, Math.abs(c.py[i] - heightAt(w.terrain, c.px[i], c.pz[i]))]);
      if (landed.has(i) && c.state[i] === COW.GRAZE) grazed.set(i, t);
    }
  });
  assert.ok(thrown.size >= 5, `${thrown.size} thrown`);
  assert.ok(top > 3, `highest cow ${top} m`);
  for (const i of thrown) {
    assert.ok(landed.get(i)?.[0] <= 300, `cow ${i} still flies`);
    assert.ok(landed.get(i)[1] < 0.2, `cow ${i} landed off the ground`);
    assert.ok(grazed.has(i), `cow ${i} never grazed`);
  }
  assert.equal(w.events.filter((e) => e.type === 'cow.thrown').length, thrown.size);
  assert.ok(finite(c));
});

test('Reset puts every cow back, and the same seed replays the same herd', () => {
  const play = () => { const w = buildWorld('havoc-1'); run(w, 90); const h = hashWorld(w).hash; testBlast(w, herd0(w)); run(w, 300); return { w, h }; };
  const a = play(), b = play();
  assert.equal(hashWorld(a.w).parts.cows, hashWorld(b.w).parts.cows);
  const px = a.w.cows.px;
  restoreWorld(a.w, a.w.calm);
  assert.equal(hashWorld(a.w).hash, a.h);
  assert.equal(a.w.cows.px, px);
});

test('a tsunami leaves no cow lost, buried or stuck', () => {
  const w = buildWorld('havoc-1'), c = w.cows, m = w.skeleton.mouth;
  startTsunami(w, { x: m.x, z: m.z + 300 });
  run(w, 5400);
  assert.ok(finite(c));
  for (let i = 0; i < c.count; i++) {
    assert.ok(Math.abs(c.px[i]) < HALF && Math.abs(c.pz[i]) < HALF);
    assert.ok(c.py[i] >= heightAt(w.terrain, c.px[i], c.pz[i]) - 0.01);
  }
});

test('the render buffer holds eight values per cow', () => {
  const { cows: c } = buildWorld('havoc-1');
  assert.equal(c.render.length, 40 * COW_STRIDE);
  assert.deepEqual([...c.render.slice(0, 4)], [c.px[0], c.py[0], c.pz[0], c.yaw[0]]);
  assert.equal(c.render[6], c.state[0]);
  assert.equal(Object.values(countStates(c).byState).reduce((a, b) => a + b, 0), 40);
});
