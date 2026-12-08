// Scramble crossing: road markings lie on the Ginza roads and stay off the zebras.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Surface, toKerbs } from '../scramble/src/city/surface.ts';
import { findMarks, STOP_AT, WHITE } from '../scramble/src/city/marks.ts';

const site = JSON.parse(readFileSync(new URL('../scramble/sites/ginza.json', import.meta.url), 'utf8'));
const u = site.unit, surface = new Surface(), roads = [];
for (const r of site.roads) {
  const pts = [];
  for (let i = 1; i + 1 < r.length; i += 2) pts.push([r[i] * u, r[i + 1] * u]);
  surface.add(pts, r[0] * u / 2);
  roads.push({ pts, w: r[0] * u });
}
const cross = site.cross.map(c => { const p = []; for (let i = 0; i + 1 < c.length; i += 2) p.push([c[i] * u, c[i + 1] * u]); return p; });
const marks = findMarks(roads, cross, surface);
const strips = [];
for (let i = 0; i < marks.length; i += 6) strips.push(marks.slice(i, i + 6));

test('Ginza has kilometres of lines and many stop lines', () => {
  const lines = strips.filter(s => s[4] < 0.3), stops = strips.filter(s => s[4] > 0.3);
  const km = lines.reduce((a, s) => a + Math.hypot(s[2] - s[0], s[3] - s[1]), 0) / 1000;
  assert.ok(km > 5, `km ${km}`);
  assert.ok(stops.length > 20, `stops ${stops.length}`);
  assert.ok(stops.every(s => s[5] === WHITE));
});

test('every strip lies on the road', () => {
  for (const [x0, z0, x1, z1] of strips) {
    assert.ok(surface.has((x0 + x1) / 2, (z0 + z1) / 2), 'off the road');
  }
});

test('no lane line runs into a zebra', () => {
  const zebras = new Surface();
  for (const c of cross) zebras.add(toKerbs(c, surface), STOP_AT - 0.3);
  for (const [x0, z0, x1, z1, w] of strips) {
    if (w > 0.3) continue;
    for (const t of [0.05, 0.5, 0.95]) assert.ok(!zebras.has(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t), 'on a zebra');
  }
});
