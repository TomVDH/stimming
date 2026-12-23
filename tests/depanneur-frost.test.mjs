import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iceEdge, runs } from '../depanneur/src/scene/ice.ts';
import { GLINT, crystals, freshHeight, roofSites, walkSites } from '../depanneur/src/snow/crystals.ts';
import { createSnow, fall, push, volume } from '../depanneur/src/snow/grid.ts';
import { SNOW, WALK } from '../depanneur/src/measures.ts';
import { weather } from '../shared/weather.js';

test('cornices have separate runs, more short tips than long ones, and no floating ice', () => {
  const lips = runs(-9.5, 0);
  assert.deepEqual(lips, runs(-9.5, 0));
  assert.notDeepEqual(lips, runs(-18, -9.55));
  assert.ok(lips.length >= 3);
  const drops = lips.flatMap(l => l.drops);
  assert.ok(drops.some(d => d.length > 0.35));
  assert.ok(drops.filter(d => d.length < 0.25).length > drops.length / 2);
  let end = -9.5;
  for (const l of lips) {
    assert.ok(l.start > end && l.end < 0);
    assert.ok(l.drops.length > 1);
    for (const d of l.drops) assert.ok(d.x > l.start && d.x < l.end && d.length > 0 && d.radius > 0);
    end = l.end;
  }
  const { positions, indices } = iceEdge(-9.5, 0, 7.48, 0.245);
  assert.ok(positions.every(Number.isFinite));
  assert.ok(indices.every(i => i >= 0 && i < positions.length / 3));
  const ys = positions.filter((_, i) => i % 3 === 1);
  assert.ok(Math.min(...ys) > 6.6 && Math.min(...ys) < 7.13 && Math.max(...ys) > 7.48);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(j => j * 3);
    const [x, y, z] = [0, 1, 2].map(j => positions[b + j] - positions[a + j]);
    const [u, v, w] = [0, 1, 2].map(j => positions[c + j] - positions[a + j]);
    assert.ok(Math.hypot(y*w-z*v, z*u-x*w, x*v-y*u) > 1e-9);
  }
});

test('crystals follow the roof slope and skip undersides, low bonnets and the roof interior', () => {
  const sites = [];
  roofSites(sites, [0, 1.4, 0, 0, 1.4, 1, 1, 1.7, 0], true);
  assert.ok(sites.length > 20);
  for (const p of sites) {
    assert.ok(p.x + p.z <= 1 && p.x >= 0 && p.z >= 0);
    assert.ok(Math.abs(p.y - (1.406 + 0.3*p.x)) < 1e-6);
  }
  const was = sites.length;
  roofSites(sites, [0, 2, 0, 1, 2, 0, 0, 2, 1], true);
  roofSites(sites, [0, 1, 0, 0, 1, 1, 1, 1, 0], true);
  roofSites(sites, [-4, 7, -1, -4, 7, 0, -3, 7, -1], false);
  assert.equal(sites.length, was);
  roofSites(sites, [-4, 7, -0.1, -4, 7, 0.4, -3, 7, -0.1], false);
  assert.ok(sites.length > was);
  assert.ok(sites.slice(was).every(p => p.z >= 0.04));
});

test('glints leave cut snow and return only after fresh snow fills it', () => {
  const snow = createSnow(), sites = walkSites();
  assert.deepEqual(sites, walkSites());
  assert.equal(new Set(sites.map(p => p.cell)).size, sites.length);
  assert.ok(sites.every(p => Math.max(p.x, p.z) <= WALK && p.cell >= SNOW.nx && p.cell < snow.h.length));
  const site = sites.find(p => p.x > 0 && p.z < -2 && p.z > -4 && freshHeight(snow, p.cell));
  assert.ok(site);
  const { x, z, cell } = site;
  const field = crystals(snow, [site]), all = { ...GLINT, count: 1 };
  field.step(0, 0, 0, 0, all);
  assert.equal(field.at[3], 1);
  push(snow, x - 0.55, z, x + 0.55, z, 0.7, { held: 0, off: 0 });
  field.step(1/60, 4, -2, 1, all);
  assert.equal(field.at[3], 0);
  for (let i = 0; i < 120; i++) fall(snow, 0.005, 0, snow.nz, 1);
  field.step(0, 0, 0, 0, all);
  assert.equal(field.at[3], 1);
  for (const key of ['solid', 'loose', 'rough']) {
    snow[key][cell - 1] = 1;
    assert.equal(freshHeight(snow, cell), 0);
    snow[key][cell - 1] = 0;
  }
  snow.h[cell] = 0.002;
  assert.equal(freshHeight(snow, cell), 0);
});

test('sills shed small glinting patches at different times, away from both walls', () => {
  const sills = [{ x: -1.5, z: .1 }, { x: .12, z: -3 }];
  const sites = sills.flatMap(sill => Array.from({ length: 33 }, (_, i) => ({
    x: sill.x + (sill.x < 0 ? (i - 16) / 32 : 0),
    z: sill.z + (sill.z < 0 ? (i - 16) / 32 : 0),
    y: sill.x < 0 ? 4.56 : .69, cell: -1, sill,
  })));
  const field = crystals(createSnow(), sites), all = { ...GLINT, count: 1 };
  field.step(0, 0, 0, 0, all);
  const base = field.at.slice(), glints = new Set(), solo = new Set();
  let still = 0;
  for (let frame = 0; frame < 30 * 24; frame++) {
    field.step(1 / 30, 4, -2, 1, all);
    const moving = new Set();
    sites.forEach((site, i) => {
      if (!field.flight[i]) return;
      moving.add(site.sill);
      const out = i * 4 + (site.x < 0 ? 2 : 0);
      assert.ok(field.at[out] > base[out]);
      if (field.flight[i] > 1 && field.at[i * 4 + 1] < site.y) glints.add(site.sill);
    });
    if (!moving.size) still++;
    if (moving.size === 1) solo.add([...moving][0]);
    assert.ok(field.flight.filter(v => v > 0).length < sites.length / 3);
  }
  assert.ok(still > 30 * 12, 'both sills rest most of the time, even in steady wind');
  assert.equal(solo.size, 2);
  assert.equal(glints.size, 2);
  field.step(0, 4, -2, 1, all);
  assert.deepEqual(field.at, base);
  assert.ok(field.flight.every(v => !v));
});

test('powder peels off both roof edges and cars in waves, then settles', () => {
  const sites = [];
  roofSites(sites, [-5, 7.5, .08, -5, 7.5, .41, 0, 7.5, .08], false);
  roofSites(sites, [.1, 7.5, -5, .1, 7.5, 0, .45, 7.5, -5], false);
  roofSites(sites, [4, 1.6, -8, 4, 1.6, -6, 5, 1.6, -8], true);
  const field = crystals(createSnow(), sites);
  field.step(0, 0, 0, 0);
  const base = field.at.slice();
  // The front cornice catches the gust before the side street.
  let caught = false;
  for (let i = 0; i < 30 * 10; i++) {
    field.step(1/30, 3, -1.75, 0, GLINT, u => u < 0 ? 1 : 0);
    caught ||= field.flight.some(v => v > 0);
    assert.ok(field.flight.every((v, i) => !v || sites[i].x < 0));
  }
  assert.ok(caught);
  field.step(0, 0, 0, 0);
  const drifting = new Set(), waves = new Set();
  for (let frame = 0; frame < 30 * 20; frame++) {
    field.step(1/30, 3, -1.75, .85);
    assert.ok(field.flight.filter(v => v > 0).length < sites.length / 4);
    sites.forEach((site, i) => {
      if (!field.flight[i]) return;
      const y = field.at[i*4+1];
      assert.ok(y < site.y + .16);
      assert.ok(y - field.last[i*4+1] < .015);
      assert.ok(field.at[i*4] > site.x);
      waves.add(Math.floor(frame / 15));
      if (y < site.y - .28 && field.at[i*4+3] > .2)
        drifting.add(site.y < 2 ? 'car' : site.x < 0 ? 'front' : 'side');
    });
  }
  assert.equal(drifting.size, 3);
  assert.ok(waves.size >= 4);
  for (let i = 0; i < 100; i++) field.step(1/30, 0, 0, 0);
  assert.deepEqual(field.at, base);
  for (const [dt, lift] of [[0, 2], [1/30, 0]]) {
    for (let i = 0; i < 90; i++) field.step(dt, 5, -3, 1, { ...GLINT, lift });
    assert.deepEqual(field.at, base);
    assert.ok(field.flight.every(v => !v));
  }
});

test('gusts lift only some crystals, downwind, without disturbing shovel volume', () => {
  const snow = createSnow(), sites = walkSites(), mass = volume(snow);
  const field = crystals(snow, sites);
  const { wind } = weather(0.4);
  field.step(0, 0, 0, 0);
  const base = field.at.slice();
  field.step(1/60, wind, -wind, 0);
  assert.deepEqual(field.at, base);
  let peak = 0;
  for (let frame = 0; frame < 60 * 12; frame++) {
    field.step(1/60, wind, -wind, 1);
    let lifted = 0;
    for (let k = 0; k < base.length; k += 4) {
      if (field.at[k + 1] <= base[k + 1]) continue;
      assert.ok(field.at[k] > field.last[k] && field.at[k + 2] < field.last[k + 2]);
      assert.ok(field.flight[k / 4] > 0 && field.at[k + 1] < base[k + 1] + .11);
      assert.ok(base[k + 3] > 0);
      lifted++;
    }
    peak = Math.max(peak, lifted);
  }
  assert.ok(peak > 10 && peak < sites.length / 4);
  for (let i = 0; i < 130; i++) field.step(1/60, wind, -wind, 0);
  assert.deepEqual(field.at, base);
  assert.equal(volume(snow), mass);
  for (let i = 0; i < 20; i++) field.step(0, wind, -wind, 1);
  assert.deepEqual(field.at, base);
  field.step(1/60, wind, -wind, 1, { ...GLINT, lift: 0 });
  assert.deepEqual(field.at, base);
  field.step(1/60, wind, -wind, 1, { ...GLINT, count: 0 });
  assert.ok(field.at.every((v, i) => i % 4 !== 3 || v === 0));
});
