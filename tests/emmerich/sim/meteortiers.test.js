import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, tickWorld, hashWorld } from '../../../emmerich/src/sim/world.js';
import { restoreWorld } from '../../../emmerich/src/sim/snapshot.js';
import { startMeteor, startCluster, TIERS, approachOf, worldHeading, METEOR } from '../../../emmerich/src/sim/meteor.js';

// Tom's limit: each rock's azimuth and slant within 12 % of the world heading.
// An azimuth turn of 0.12 rad moves the entry sideways by 12 % of its run.
test('every meteor of every tier comes from one world heading, within 12 %', () => {
  const bases = new Set();
  for (let k = 0; k < 16; k++) {
    const seed = `heading-${k}`, base = worldHeading(seed);
    bases.add(base.az.toFixed(3));
    const w = { seed, tick: 0, meteors: [], havocSince: 0, events: [] };
    for (let n = 0; n < 4; n++) {
      w.tick = 10 * n;
      startCluster(w, { x: 0, z: 0 });
      startMeteor(w, { x: 50, z: 0 });
      startMeteor(w, { x: -50, z: 0, tier: 'heavy' });
    }
    for (const m of w.meteors) {
      assert.ok(Math.abs(m.az - base.az) <= 0.12, `${seed} ${m.tier} az off by ${(m.az - base.az).toFixed(3)}`);
      assert.ok(Math.abs(m.slant / base.slant - 1) <= 0.12, `${seed} ${m.tier} slant ${m.slant} vs ${base.slant}`);
      // The entry point sits on the rock's own heading.
      const run = METEOR.entry * m.slant;
      assert.ok(Math.abs(m.from.x - m.x - Math.sin(m.az) * run) < 1e-6 && Math.abs(m.from.z - m.z - Math.cos(m.az) * run) < 1e-6);
    }
  }
  // Different worlds have different headings.
  assert.ok(bases.size >= 12, `${bases.size} headings over 16 seeds`);
});
import { heightAt } from '../../../emmerich/src/sim/terrain.js';
import { CH, SHAPE } from '../../../emmerich/src/sim/hazards.js';
import { TICK } from '../../../emmerich/src/sim/clock.js';

const ticks = (s) => Math.round(s / TICK);
const dist = (a, b) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z));
const azimuth = (m) => [m.from.x - m.x, m.from.z - m.z];

// The cluster plan needs no ticks, so one world serves many seeds.
test('a small cluster has 2 to 5 rocks on one entry path, spread and spaced', () => {
  const seen = new Set();
  for (let k = 0; k < 24; k++) {
    const w = { seed: `s${k}`, tick: k, meteors: [], havocSince: 0, events: [] };
    const aim = { x: 40, z: -30 };
    const rocks = startCluster(w, aim);
    seen.add(rocks.length);
    assert.ok(rocks.length >= 2 && rocks.length <= 5, `count ${rocks.length}`);
    const base = worldHeading(w.seed);
    for (const m of rocks) {
      assert.ok(Math.abs(m.az - base.az) <= 0.12, 'one shared entry direction');
      assert.ok(Math.abs(m.slant / base.slant - 1) <= 0.12, 'one shared slant');
      assert.equal(m.from.y, rocks[0].from.y, 'one entry height');
      assert.ok(m.spread >= TIERS.small.spread[0] && m.spread <= TIERS.small.spread[1], `spread ${m.spread}`);
      assert.ok(dist(m, aim) <= m.spread + 1e-6, `target ${dist(m, aim).toFixed(1)} m out, spread ${m.spread.toFixed(1)}`);
      assert.ok(m.r >= 35 && m.r <= 45, `r ${m.r}`);
    }
    for (let i = 1; i < rocks.length; i++) {
      const gap = (rocks[i].t1 - rocks[i - 1].t1) * TICK;
      assert.ok(gap >= 0.4 - 1e-9 && gap <= 1.5 + 1e-9, `gap ${gap}`);
    }
  }
  assert.ok(seen.size >= 3, `counts seen ${[...seen]}`);
});

test('the medium rock is today\'s meteor with r 100', () => {
  const w = buildWorld('havoc-1');
  const m = startMeteor(w, { x: 0, z: 0 });
  assert.equal(m.r, 100);
  assert.equal(m.tier, 'medium');
  assert.equal(approachOf('medium'), 3.6);
});

// One heavy run on the plateau serves the heavy tests.
const hw = buildWorld('havoc-1');
for (let i = 0; i < 10; i++) tickWorld(hw);
const calmHash = hashWorld(hw).hash;
const hp = hw.layout.points.plateau;
const hh0 = heightAt(hw.terrain, hp.x, hp.z);
const far = [];
for (let i = 0; i < hw.structures.count; i++) if (dist(hw.structures.list[i], hp) >= 400) far.push(i);
const heavy = startMeteor(hw, { x: hp.x, z: hp.z, tier: 'heavy' });
// Events are kept here; the world drops old ones past its cap.
const frags = [];
let impactTick = -1, fog = null, ring = null, reach = 0;
while (impactTick < 0 || hw.tick < impactTick + ticks(6)) {
  tickWorld(hw);
  for (const e of hw.events) {
    if (e.tick !== hw.tick - 1) continue;
    if (e.type === 'meteor.fragment') frags.push(e);
    if (e.type === 'meteor.impact') impactTick = e.tick;
    if (e.type === 'meteor.fog') fog = e;
  }
  ring ??= hw.bus.emitters.find((e) => e.ch === CH.BLAST && e.shape === SHAPE.RING);
  // The ring reaches as far as its front travels and its impulse lasts.
  if (ring && hw.bus.emitters.includes(ring)) reach = Math.max(reach, Math.min(ring.rNow, 4 * ring.r));
}

test('the heavy rock falls slower than the medium rock', () => {
  assert.ok(approachOf('heavy') >= approachOf('medium') + 2, `heavy ${approachOf('heavy')} s`);
  assert.equal(heavy.t1 - heavy.t0, ticks(approachOf('heavy')));
  assert.equal(heavy.r, 1.8 * TIERS.medium.r);
});

test('the heavy rock sheds fragments during its descent', () => {
  const per = frags.length / approachOf('heavy');
  assert.ok(per >= 3, `${frags.length} fragments, ${per.toFixed(1)} per second`);
  assert.ok(frags.every((e) => e.tick > heavy.t0 && e.tick < heavy.t1), 'fragments only during descent');
  for (const f of frags) {
    assert.ok(f.a > 0 && f.a < 0.1, `share ${f.a}`);
    assert.ok(f.y > hh0, 'fragments shed above the ground');
    assert.equal(f.id, heavy.id);
  }
  // Later fragments sit lower: they follow the path down.
  assert.ok(frags.at(-1).y < frags[0].y - 1000, `from ${frags[0].y.toFixed(0)} to ${frags.at(-1).y.toFixed(0)} m`);
});

test('the heavy shock ring reaches 400 m and damages buildings far out', () => {
  assert.ok(reach >= 400, `reach ${reach.toFixed(0)} m`);
  assert.ok(far.length > 0, 'a building stands 400 m out');
  const hit = far.filter((i) => hw.structures.hp[i] < 100).length;
  assert.ok(hit > 0, `${hit} of ${far.length} far buildings damaged`);
});

test('the heavy shock flattens the village to 350 m and wrecks it to 600 m', () => {
  const S = hw.structures;
  let down = 0;
  for (let i = 0; i < S.count; i++) {
    const d = dist(S.list[i], hp);
    if (S.hp[i] < 30) down++;
    if (d < 350) assert.ok(S.hp[i] < 30, `building ${i} at ${d.toFixed(0)} m stands with hp ${S.hp[i]}`);
    else if (d < 600) assert.ok(S.hp[i] < 70, `building ${i} at ${d.toFixed(0)} m has hp ${S.hp[i]}`);
  }
  // 61 of 92 on seed havoc-1; the band allows small tuning.
  assert.ok(down >= 55 && down <= 70, `${down} of ${S.count} collapsed`);
});

test('the heavy strike raises a fog that settles in 10 s', () => {
  assert.ok(fog, 'fog event');
  assert.equal(fog.tick, impactTick);
  assert.equal(fog.settle, 10);
  assert.ok(fog.a >= 2 * heavy.r, `fog radius ${fog.a}`);
});

// Depth at the centre over the width of the dip.
function craterShape(tier) {
  const w = buildWorld('havoc-1');
  const p = w.layout.points.pasture;
  const before = (dx) => heightAt(w.terrain, p.x + dx, p.z);
  const h0 = [];
  for (let dx = 0; dx <= 200; dx += 2) h0.push(before(dx));
  startMeteor(w, { x: p.x, z: p.z, tier });
  for (let t = 0; t < ticks(approachOf(tier)) + 2; t++) tickWorld(w);
  const depth = h0[0] - before(0);
  let edge = 0;
  while (edge + 1 < h0.length && before(2 * (edge + 1)) < h0[edge + 1] - 0.05) edge++;
  return { depth, width: 4 * edge, ratio: depth / (4 * edge) };
}

test('the heavy crater is deeper and narrower in shape than the medium one', () => {
  const med = craterShape('medium'), hev = craterShape('heavy');
  assert.ok(hev.depth > 2 * med.depth, `depth ${hev.depth.toFixed(1)} vs ${med.depth.toFixed(1)}`);
  assert.ok(hev.width < 1.5 * med.width, `width ${hev.width} vs ${med.width}`);
  assert.ok(hev.ratio > med.ratio, `ratio ${hev.ratio.toFixed(3)} vs ${med.ratio.toFixed(3)}`);
});

test('Reset after a heavy strike restores the calm hash', () => {
  restoreWorld(hw, hw.calm);
  assert.equal(hashWorld(hw).hash, calmHash);
  assert.equal(hw.meteors.length, 0);
});

// Each tier, run twice from the same seed, gives the same world.
for (const tier of ['small', 'medium', 'heavy']) {
  test(`the ${tier} tier runs the same twice`, () => {
    const run = () => {
      const w = buildWorld('havoc-1');
      const p = w.layout.points.plateau;
      for (let i = 0; i < 5; i++) tickWorld(w);
      if (tier === 'small') startCluster(w, p);
      else startMeteor(w, { x: p.x, z: p.z, tier });
      const end = Math.max(...w.meteors.map((m) => m.t1)) + 30;
      while (w.tick < end) tickWorld(w);
      return hashWorld(w).hash;
    };
    assert.equal(run(), run());
  });
}

test('every small rock lands and craters', () => {
  const w = buildWorld('havoc-1');
  const p = w.layout.points.pasture;
  const rocks = startCluster(w, p);
  const end = Math.max(...rocks.map((m) => m.t1)) + 2;
  while (w.tick < end) tickWorld(w);
  assert.ok(rocks.every((m) => m.done));
  const impacts = w.events.filter((e) => e.type === 'meteor.impact');
  assert.equal(impacts.length, rocks.length);
  assert.ok(impacts.every((e) => e.tier === 'small'));
});
