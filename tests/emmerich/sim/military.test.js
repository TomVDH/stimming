import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, tickWorld, hashWorld } from '../../../emmerich/src/sim/world.js';
import { restoreWorld } from '../../../emmerich/src/sim/snapshot.js';
import { startStrike, planBomblets, CANISTER, KINDS, STRIKE_CARDS } from '../../../emmerich/src/sim/military.js';
import { startMeteor, startCluster, EJECTA } from '../../../emmerich/src/sim/meteor.js';
import { testBlast } from '../../../emmerich/src/sim/testblast.js';
import { heightAt } from '../../../emmerich/src/sim/terrain.js';
import { TICK } from '../../../emmerich/src/sim/clock.js';

const fire = (w, id, p) => {
  if (STRIKE_CARDS.includes(id)) return startStrike(w, id, p);
  if (id === 'test') return testBlast(w, p);
  if (id === 'meteor-small') return startCluster(w, p);
  return startMeteor(w, { x: p.x, z: p.z, tier: id === 'meteor' ? 'medium' : 'heavy' });
};

// Upward share of ejecta energy: the sum of vy squared over the sum of v squared.
function upShare(d) {
  let up = 0, all = 0;
  for (let i = 0; i < d.cap; i++) {
    if (!d.alive[i] || d.owner[i] !== EJECTA) continue;
    up += d.vy[i] * d.vy[i];
    all += d.vx[i] * d.vx[i] + d.vy[i] * d.vy[i] + d.vz[i] * d.vz[i];
  }
  return all > 0 ? up / all : 0;
}

// One pasture run per kind: blast events, crater shape and ejecta share.
function run(id) {
  const w = buildWorld('havoc-1');
  const p = w.layout.points.pasture;
  const h0 = [];
  for (let dx = 0; dx <= 120; dx++) h0.push(heightAt(w.terrain, p.x + dx, p.z));
  // The land before the strike, for depths at any point later.
  const was = { ...w.terrain, h: w.terrain.h.slice() };
  fire(w, id, p);
  const blasts = [], other = [];
  let share = null;
  // The longest strike, a full barrage, ends inside 15 s.
  for (let t = 0; t < 450; t++) {
    tickWorld(w);
    for (const e of w.events) {
      if (e.tick !== w.tick - 1) continue;
      if (e.type === 'blast') blasts.push(e);
      else other.push(e);
    }
    // The first blast tick shows the ejecta at launch.
    if (share === null && blasts.length) share = upShare(w.debris);
  }
  const depth = h0[0] - heightAt(w.terrain, p.x, p.z);
  let edge = 0;
  while (edge + 1 < h0.length && heightAt(w.terrain, p.x + edge + 1, p.z) < h0[edge + 1] - 0.05) edge++;
  return { w, p, was, blasts, other, share, depth, radius: edge, ratio: edge > 0 ? depth / (2 * edge) : 0 };
}

const R = {};
for (const id of ['shell-105', 'shell-300', 'rod', 'cluster', 'test', 'meteor-small', 'meteor', 'meteor-heavy']) R[id] = run(id);

test('every blast event names its kind', () => {
  for (const [id, r] of Object.entries(R)) {
    assert.ok(r.blasts.length > 0, `${id} made no blast`);
    for (const e of r.blasts) assert.equal(e.kind, id, `${id} blast kind ${e.kind}`);
  }
});

test('the 105 mm shell: r 25, a shallow crater, a short flight', () => {
  const r = R['shell-105'];
  assert.equal(r.blasts[0].a, 25);
  assert.equal(r.blasts[0].tick, Math.round(KINDS['shell-105'].flight / TICK) - 1);
  assert.ok(r.depth > 0.8 && r.depth < 2.5, `depth ${r.depth.toFixed(2)}`);
  assert.ok(r.radius >= 5 && r.radius <= 12, `radius ${r.radius}`);
  assert.ok(r.other.some((e) => e.type === 'shell.whistle'));
});

test('the 300 mm shell: r 55, a deeper and wider crater', () => {
  const r = R['shell-300'], s = R['shell-105'];
  assert.equal(r.blasts[0].a, 55);
  assert.ok(r.depth > 4 && r.depth < 8, `depth ${r.depth.toFixed(2)}`);
  assert.ok(r.radius >= 14 && r.radius <= 26, `radius ${r.radius}`);
  assert.ok(r.depth > R.test.depth + 3, 'deeper than the test blast');
  assert.ok(KINDS['shell-300'].ejecta.count > KINDS['shell-105'].ejecta.count, 'more debris');
  assert.ok(KINDS['shell-300'].shake[0] > KINDS['shell-105'].shake[0], 'a heavier shake');
  assert.ok(r.depth > s.depth && r.radius > s.radius);
});

test('the rod: a small, very deep, narrow hole and streak and impact events', () => {
  const r = R.rod;
  assert.ok(r.depth >= 12, `depth ${r.depth.toFixed(2)}`);
  assert.ok(r.radius <= 12, `radius ${r.radius}`);
  const streak = r.other.find((e) => e.type === 'rod.streak');
  assert.ok(streak && streak.fy >= 1500, 'streak from high up');
  // Near vertical: the run is a small share of the fall.
  const run = Math.sqrt((streak.fx - r.p.x) * (streak.fx - r.p.x) + (streak.fz - r.p.z) * (streak.fz - r.p.z));
  assert.ok(run < 0.2 * (streak.fy - streak.y), `run ${run.toFixed(0)} m`);
  const dt = (r.blasts[0].tick - streak.tick + 1) * TICK;
  assert.ok(dt >= 0.5 && dt <= 1, `entry ${dt.toFixed(2)} s`);
  assert.ok(r.other.some((e) => e.type === 'rod.impact' && e.tick === r.blasts[0].tick));
});

test('the rod crater has the largest depth to width ratio of all kinds', () => {
  for (const [id, r] of Object.entries(R)) {
    if (id === 'rod') continue;
    assert.ok(R.rod.ratio > r.ratio, `rod ${R.rod.ratio.toFixed(3)} vs ${id} ${r.ratio.toFixed(3)}`);
  }
});

test('the rod throws its ejecta upward more than any other kind', () => {
  // The shock ring kicks rocks sideways too, so the share stays under 0.9.
  assert.ok(R.rod.share > 0.8, `rod share ${R.rod.share.toFixed(3)}`);  for (const [id, r] of Object.entries(R)) if (id !== 'rod') assert.ok(R.rod.share > r.share, `${id} share ${r.share.toFixed(3)}`);
});

test('cluster plans hold 20 to 40 bomblets inside the ellipse, landing 0.5 to 1.5 s after opening', () => {
  const counts = new Set();
  for (let k = 0; k < 30; k++) {
    const az = k * 0.7, plan = planBomblets(k * 7919, 100, -50, az);
    counts.add(plan.length);
    assert.ok(plan.length >= 20 && plan.length <= 40, `count ${plan.length}`);
    for (const b of plan) {
      const dx = b.x - 100, dz = b.z + 50;
      const u = dx * Math.sin(az) + dz * Math.cos(az), v = dx * Math.cos(az) - dz * Math.sin(az);
      assert.ok((u / CANISTER.along) ** 2 + (v / CANISTER.across) ** 2 <= 1 + 1e-6, `outside the ellipse: ${u.toFixed(1)}, ${v.toFixed(1)}`);
      assert.ok(b.land * TICK >= 0.5 - 1e-9 && b.land * TICK <= 1.5 + 1e-9, `land ${b.land}`);
      assert.ok(b.r >= 8 && b.r <= 12, `r ${b.r}`);
    }
  }
  assert.ok(counts.size >= 5, `counts seen ${[...counts]}`);
});

test('the cluster bomb opens, then each bomblet makes a small blast and a tiny crater', () => {
  const r = R.cluster;
  const open = r.other.find((e) => e.type === 'cluster.open');
  assert.ok(open && open.y > heightAt(r.w.terrain, r.p.x, r.p.z) + 100, 'opens high above the aim');
  assert.equal(r.blasts.length, open.a);
  for (const e of r.blasts) {
    const dt = (e.tick - open.tick) * TICK;
    assert.ok(dt >= 0.5 - 1e-9 && dt <= 1.5 + 1e-9, `bomblet at ${dt.toFixed(2)} s`);
    assert.ok(e.a >= 8 && e.a <= 12, `r ${e.a}`);
  }
  // Each bomblet leaves a tiny hole; neighbours can overlap, so the median counts.
  const depths = r.blasts.map((e) => heightAt(r.was, e.x, e.z) - heightAt(r.w.terrain, e.x, e.z)).sort((a, b) => a - b);
  const mid = depths[depths.length >> 1];
  assert.ok(mid > 0.2 && mid < 1, `median depth ${mid.toFixed(2)}`);
  assert.ok(depths.at(-1) < 2.5, `deepest ${depths.at(-1).toFixed(2)}`);
});

test('a cluster bomb runs the same twice', () => {
  const once = () => {
    const w = buildWorld('havoc-1');
    startStrike(w, 'cluster', w.layout.points.plateau);
    for (let t = 0; t < 120; t++) tickWorld(w);
    return hashWorld(w).hash;
  };
  assert.equal(once(), once());
});

test('Reset restores the calm hash after each kind', () => {
  const w = buildWorld('havoc-1');
  for (let i = 0; i < 10; i++) tickWorld(w);
  const calm = hashWorld(w).hash;
  for (const id of STRIKE_CARDS) {
    startStrike(w, id, w.layout.points.plateau);
    for (let t = 0; t < 900 && !w.strikes.every((s) => s.done); t++) tickWorld(w);
    assert.ok(w.strikes.every((s) => s.done), `${id} still pending`);
    restoreWorld(w, w.calm);
    assert.equal(hashWorld(w).hash, calm, `${id} reset`);
    assert.equal(w.strikes.length, 0);
  }
});
