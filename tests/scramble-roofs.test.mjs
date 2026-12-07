// Scramble crossing: roof clutter stands on Ginza's roofs, clear of the edges.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { edgeDist, findRoofItems, HUT, inside, TANK, UNIT } from '../scramble/src/city/roofplace.ts';

const site = JSON.parse(readFileSync(new URL('../scramble/sites/ginza.json', import.meta.url), 'utf8'));
const items = findRoofItems(site, 14, 48);
const rings = site.blds.map(b => { const r = []; for (let i = 1; i + 1 < b.length; i += 2) r.push([b[i] * site.unit, b[i + 1] * site.unit]); return r; });

test('Ginza roofs get huts, tanks and many air-con units', () => {
  const n = k => items.filter(i => i.kind === k).length;
  assert.ok(n(HUT) > 100, `huts ${n(HUT)}`);
  assert.ok(n(TANK) > 20, `tanks ${n(TANK)}`);
  assert.ok(n(UNIT) > 300, `units ${n(UNIT)}`);
});

test('each item stands inside one roof and clear of its edge', () => {
  for (const it of items) {
    const ring = rings.find(r => inside(r, it.x, it.z));
    assert.ok(ring, 'on no roof');
    assert.ok(edgeDist(ring, it.x, it.z) >= 1.2 + Math.max(it.w, it.d) / 2 - 1e-6, 'too near the edge');
    assert.ok(it.y >= 14 || it.y > 0);
  }
});

test('items on one roof do not overlap', () => {
  for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
    const p = items[a], q = items[b];
    if (p.y !== q.y) continue;
    assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= (Math.max(p.w, p.d) + Math.max(q.w, q.d)) / 2, 'overlap');
  }
});
