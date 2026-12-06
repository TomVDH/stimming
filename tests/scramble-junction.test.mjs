// Scramble crossing: the Ginza junction yields its six crossings, cut to the kerbs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Surface, toKerbs } from '../scramble/src/city/surface.ts';
import { findCrossings } from '../scramble/src/crowd/junction.ts';

const site = JSON.parse(readFileSync(new URL('../scramble/sites/ginza.json', import.meta.url), 'utf8'));
const surface = new Surface();
for (const r of site.roads) {
  const p = [];
  for (let i = 1; i + 1 < r.length; i += 2) p.push([r[i] * site.unit, r[i + 1] * site.unit]);
  surface.add(p, r[0] * site.unit / 2);
}

test('Ginza has four side crossings and two diagonals', () => {
  const c = findCrossings(site, surface);
  assert.equal(c.length, 6);
  for (const k of c) assert.ok(k.len > 10 && k.len < 50, `length ${k.len}`);
});

test('each crossing end sits at the road edge', () => {
  for (const k of findCrossings(site, surface)) {
    for (const [e, s] of [[k.a, -1], [k.b, 1]]) {
      assert.ok(surface.has(e[0], e[1]), 'end is on the road');
      assert.ok(!surface.has(e[0] + s * k.dx * 0.6, e[1] + s * k.dz * 0.6), 'just past the end is off the road');
    }
  }
});

test('toKerbs stops at the edge and never runs past the cap', () => {
  const s = new Surface();
  s.add([[-10, 0], [10, 0]], 5);
  const out = toKerbs([[0, -2], [0, 2]], s, 8);
  assert.ok(Math.abs(out[0][1] + 5) < 0.3 && Math.abs(out[1][1] - 5) < 0.3);
});
