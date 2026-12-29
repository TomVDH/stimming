import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, tickWorld, hashWorld } from '../../../emmerich/src/sim/world.js';
import { startMeteor, METEOR, EJECTA_TTL } from '../../../emmerich/src/sim/meteor.js';
import { DEBRIS_FADE } from '../../../emmerich/src/sim/debris.js';
import { heightAt } from '../../../emmerich/src/sim/terrain.js';
import { read, GC } from '../../../emmerich/src/sim/ground.js';
import { TICK } from '../../../emmerich/src/sim/clock.js';

const approachTicks = Math.round(METEOR.approach / TICK);

test('nothing lands until the meteor arrives, then the ground cratters', () => {
  const w = buildWorld('havoc-1');
  const p = w.layout.points.pasture;
  const h0 = heightAt(w.terrain, p.x, p.z);
  startMeteor(w, { x: p.x, z: p.z, r: 90 });
  for (let t = 0; t < approachTicks - 2; t++) tickWorld(w);
  assert.equal(heightAt(w.terrain, p.x, p.z), h0, 'crater before impact');
  assert.equal(w.bus.emitters.length, 0, 'hazards before impact');
  for (let t = 0; t < 4; t++) tickWorld(w);
  assert.ok(heightAt(w.terrain, p.x, p.z) < h0 - 90 * 0.05, `crater depth ${h0 - heightAt(w.terrain, p.x, p.z)}`);
  assert.ok(w.events.some((e) => e.type === 'meteor.impact'));
});

test('an impact throws ejecta rocks that settle', () => {
  const w = buildWorld('havoc-1');
  const p = w.layout.points.pasture;
  startMeteor(w, { x: p.x, z: p.z, r: 90 });
  for (let t = 0; t < approachTicks + 10; t++) tickWorld(w);
  const rocks = Array.from(w.debris.owner).filter((o) => o === -2).length;
  assert.ok(rocks >= 80, `${rocks} rocks`);
  for (let t = 0; t < 900; t++) tickWorld(w);
  assert.equal(w.debris.awake, 0);
});

test('the meteor path starts high and ends at the target', () => {
  const w = buildWorld('havoc-1');
  startMeteor(w, { x: 10, z: 20, r: 60 });
  const m = w.meteors[0];
  assert.ok(m.from.y >= 600);
  assert.equal(m.x, 10);
  assert.equal(m.z, 20);
  assert.equal(m.t1 - m.t0, approachTicks);
});

test('the same seed and target give the same world after impact', () => {
  const run = () => {
    const w = buildWorld('havoc-1');
    startMeteor(w, { x: 100, z: -200, r: 80 });
    for (let t = 0; t < approachTicks + 40; t++) tickWorld(w);
    return hashWorld(w).hash;
  };
  assert.equal(run(), run());
});

test('ejecta rocks fade away after they settle', () => {
  const w = buildWorld('havoc-1');
  const p = w.layout.points.pasture;
  startMeteor(w, { x: p.x, z: p.z, r: 90 });
  for (let t = 0; t < approachTicks + 900 + EJECTA_TTL + DEBRIS_FADE; t++) tickWorld(w);
  const rocks = Array.from(w.debris.owner).filter((o, i) => o === -2 && w.debris.alive[i]).length;
  assert.equal(rocks, 0);
});

test('about a third of the ejecta burn out in the air and never land', () => {
  const w = buildWorld('havoc-1');
  const p = w.layout.points.pasture;
  startMeteor(w, { x: p.x, z: p.z, r: 90 });
  for (let t = 0; t < approachTicks + 2; t++) tickWorld(w);
  const d = w.debris;
  const rocks = [];
  for (let i = 0; i < d.cap; i++) if (d.alive[i] && d.owner[i] === -2) rocks.push(i);
  const landed = new Set(), gone = new Set();
  for (let t = 0; t < 900; t++) {
    tickWorld(w);
    for (const i of rocks) {
      if (gone.has(i)) continue;
      if (!d.alive[i] || d.owner[i] !== -2) { gone.add(i); continue; }
      if (d.py[i] - d.hy[i] <= heightAt(w.terrain, d.px[i], d.pz[i]) + 0.3) landed.add(i);
    }
  }
  const burnt = rocks.filter((i) => gone.has(i) && !landed.has(i)).length / rocks.length;
  assert.ok(burnt >= 0.25 && burnt <= 0.45, `burnt share ${burnt.toFixed(2)}`);
});

test('a meteor strips the ground over its crater, and only there', () => {
  const w = buildWorld('havoc-1');
  const p = w.layout.points.pasture;
  const v0 = w.ground.version;
  startMeteor(w, { x: p.x, z: p.z, r: 90 });
  for (let t = 0; t < approachTicks + 5; t++) tickWorld(w);
  assert.ok(w.ground.version > v0, 'stamps bump the ground version');
  assert.equal(read(w.ground, GC.STRIPPED, p.x, p.z), 255);
  assert.ok(read(w.ground, GC.STRIPPED, p.x + 0.6 * 90, p.z) > 128, 'the rim is stripped');
  assert.equal(read(w.ground, GC.STRIPPED, p.x + 1.2 * 90, p.z), 0);
});

test('buildings in the crater go entirely, bases included', () => {
  const w = buildWorld('havoc-1');
  const p = w.layout.points.plateau;
  const S = w.structures;
  const inside = [];
  for (let i = 0; i < S.count; i++) if (Math.hypot(S.list[i].x - p.x, S.list[i].z - p.z) < 0.4 * 90) inside.push(i);
  assert.ok(inside.length > 0, 'a building stands near the impact');
  startMeteor(w, { x: p.x, z: p.z, r: 90 });
  for (let t = 0; t < approachTicks + 30; t++) tickWorld(w);
  for (const i of inside) {
    for (let k = S.partStart[i]; k < S.partStart[i] + S.partCount[i]; k++) assert.equal(S.parts.attached[k], 0, `building ${i} part ${k}`);
  }
});
