// Scramble crossing: pavement runs beside the Ginza roads stay off roads and out of buildings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Surface } from '../scramble/src/city/surface.ts';
import { Blocks, findPavements, KEEP_CLEAR } from '../scramble/src/city/pavement.ts';

const site = JSON.parse(readFileSync(new URL('../scramble/sites/ginza.json', import.meta.url), 'utf8'));
const surface = new Surface();
for (const r of site.roads) {
  const p = [];
  for (let i = 1; i + 1 < r.length; i += 2) p.push([r[i] * site.unit, r[i + 1] * site.unit]);
  surface.add(p, r[0] * site.unit / 2);
}
const runs = findPavements(site, surface);
const blocks = new Blocks(site);

test('Ginza has kilometres of pavement in many runs', () => {
  const total = runs.reduce((s, r) => s + r.len, 0);
  assert.ok(runs.length > 50, `runs ${runs.length}`);
  assert.ok(total > 5000, `total ${total}`);
});

test('no pavement point lies on a road, in a building or at the junction', () => {
  for (const r of runs) {
    for (let i = 0; i < r.pts.length; i += 2) {
      const x = r.pts[i], z = r.pts[i + 1];
      assert.ok(!surface.has(x, z), 'on a road');
      assert.ok(!blocks.has(x, z), 'in a building');
      assert.ok(Math.hypot(x, z) >= KEEP_CLEAR, 'at the junction');
    }
  }
});

test('each run length matches its points', () => {
  for (const r of runs) {
    assert.equal(r.at.length, r.pts.length / 2);
    assert.ok(Math.abs(r.at[r.at.length - 1] - r.len) < 1e-6);
  }
});

test('a square building contains its centre only', () => {
  const b = new Blocks({ unit: 1, blds: [[10, 0, 0, 10, 0, 10, 10, 0, 10]] });
  assert.ok(b.has(5, 5));
  assert.ok(!b.has(15, 5));
});
