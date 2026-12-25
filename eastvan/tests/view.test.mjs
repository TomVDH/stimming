// Tests for the View stop's data: the format, the bake's maths, the baked file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { packView, readView } from '../viewdata.js';
import { openGround, sample, unpredict } from '../bake/dem.mjs';
import { between, cut, join, meet } from '../bake/index.mjs';
import { sunAt, wallOn, span } from '../bake/calendar.mjs';
import { sunsetBearing } from '../bake/alleys.mjs';
import { cover } from '../bake/vista.mjs';
import { SPOTS, area, simplify, outerRings, cull, sink } from '../bake/view.mjs';

const box = (x, z, s, base, h) => ({ ring: [[x, z], [x + s, z], [x + s, z + s], [x, z + s]], mid: [x + s / 2, z + s / 2], base, h, kind: 1 });

test('a packed view reads back the same', () => {
  const solids = [box(-100, -400, 20, 12.3, 45.6), { ...box(3.25, -200, 9.5, -2, 6), kind: 0 }, box(-9000.5, -4000, 30, 5, 120)];
  const land = Float32Array.from([0, 1.5, -3.2, 1400.1, 7, 8]);
  const out = readView(packView({ cols: 3, rings: 2, bearing: 322 }, solids, land).buffer);
  assert.equal(out.head.bearing, 322);
  assert.deepEqual(out.solids, solids.map(({ ring, base, h, kind }) => ({ ring, base, h, kind })));
  out.land.forEach((v, i) => assert.ok(Math.abs(v - land[i]) < 0.051));
});

test('a value past int16 stops the bake', () => {
  assert.throws(() => packView({ cols: 0, rings: 0 }, [box(-17000, 0, 5, 0, 5)], new Float32Array()), RangeError);
});

test('the float predictor comes undone', () => {
  const vals = [1.5, -20.25, 963.5], planes = Buffer.alloc(12), one = Buffer.alloc(4);
  vals.forEach((v, x) => { one.writeFloatBE(v); for (let k = 0; k < 4; k++) planes[x + k * 3] = one[k]; });
  for (let i = 11; i > 0; i--) planes[i] = (planes[i] - planes[i - 1]) & 255;
  const out = new Float32Array(3);
  unpredict(planes, 3, out, 0);
  assert.deepEqual([...out], vals);
});

test('opening removes a tower and keeps a slope', () => {
  const w = 21, src = Float32Array.from({ length: w * w }, (_, i) => i % w);
  src[10 * w + 10] += 80;
  const g = openGround(src, w, w, 2);
  assert.ok(Math.abs(sample(g, w, w, 10, 10) - 10) < 0.01);
  assert.ok(Math.abs(sample(g, w, w, 5.5, 8) - 5.5) < 0.01);
});

test('simplify drops points on a straight wall only', () => {
  const r = simplify([[0, 0], [5, 0.1], [10, 0], [10, 10], [0, 10]], 1);
  assert.equal(r.length, 4);
  assert.ok(Math.abs(Math.abs(area(r)) - 100) < 1);
});

test('split outer ways join into one ring', () => {
  const p = (lat, lon) => ({ lat, lon });
  const rings = outerRings([{ role: 'outer', geometry: [p(0, 0), p(0, 1), p(1, 1)] }, { role: 'outer', geometry: [p(0, 0), p(1, 0), p(1, 1)] }]);
  assert.equal(rings.length, 1);
  assert.equal(rings[0].length, 5);
});

test('the cull drops a hidden house and keeps a tower behind it', () => {
  const front = box(-50, -400, 100, 0, 60), house = box(-5, -700, 10, 0, 8), tower = box(-5, -900, 10, 0, 300);
  assert.deepEqual(cull([front, house, tower], 60), [front, tower]);
});

test('the curve hides about 17 m at 16 km', () => assert.ok(Math.abs(sink(16000) - 17.5) < 0.5));

for (const spot of Object.values(SPOTS)) test(`${spot.file} holds the city, in size and in frame`, () => {
  const file = readFileSync(new URL(`../data/${spot.file}`, import.meta.url));
  assert.ok(file.length <= 700 * 1024, `${file.length} bytes`);
  const { head, solids, land } = readView(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  const dist = s => Math.hypot(...s.ring[0]);
  assert.ok(solids.length > 700, `${solids.length} solids`);
  // Each alley falls toward downtown.
  assert.ok(head.profile[5] - head.profile.at(-1) > 2);
  assert.ok(solids.every(s => s.ring.length >= 3 && s.h > 0 && dist(s) > 4));
  // Downtown: over 100 towers past 60 m, 3 to 7 km out.
  assert.ok(solids.filter(s => s.h > 60 && dist(s) > 3000 && dist(s) < 10500).length > 100);
  // The North Shore peaks stand over 900 m; Cathedral Mountain is the top.
  assert.ok(Math.max(...land) > 900 && Math.max(...land) < 1750);
});

test('a building covers its own bins, by its nearest wall', () => {
  // A wall 20 m wide and 100 m to the west, 10 m over the eye.
  const c = cover([[-100, -10], [-100, 10], [-110, 10], [-110, -10]], 10, 0, 0, 0);
  assert.ok(Math.abs(c.slope - 0.1) < 1e-6);
  assert.ok(Math.abs((c.from + c.to) / 2 - 30) < 0.01 && Math.abs(c.to - c.from - 11.42) < 0.1);
});

test('the sun sets due west at the equinox and far north-west in June', () => {
  assert.ok(Math.abs(sunsetBearing(80, -0.8) - 271) < 1.5);
  assert.ok(Math.abs(sunsetBearing(172, -0.8) - 309) < 1.5);
  assert.ok(Math.abs(sunsetBearing(355, -0.8) - 234) < 1.5);
});

test('the sun stands where the almanac puts it', () => {
  // Vancouver, 21 June 2027: highest near 20:14 UTC, at 64.2 degrees.
  const noon = sunAt(Date.UTC(2027, 5, 21, 20, 14));
  assert.ok(Math.abs(noon.az - 180) < 1.5 && Math.abs(noon.up - 64.2) < 0.2, JSON.stringify(noon));
  // Sunset that day: 04:22 UTC, with the disc's edge on the horizon.
  assert.ok(Math.abs(sunAt(Date.UTC(2027, 5, 22, 4, 22)).up + 0.27) < 0.35);
  // Sunrise on 21 December: 16:05 UTC.
  assert.ok(Math.abs(sunAt(Date.UTC(2027, 11, 21, 16, 5)).up + 0.27) < 0.35);
});

test('a wall across the ray hides the sun; a wall beside it does not', () => {
  const ring = [[-100, -5], [-100, 5], [-110, 5], [-110, -5]];
  assert.equal(wallOn(ring, 0, 0, -1, 0), 100);
  assert.equal(wallOn(ring, 0, 20, -1, 0), Infinity);
});

test('span gives the longest run', () => {
  const t = [1, 1, 0, 1, 1, 1, 0].map((on, i) => ({ on, ms: i }));
  assert.deepEqual(span(t, v => v.on).map(v => v.ms), [3, 5]);
});

test('an alley is cut at the street, and joined where no street stands', () => {
  const street = [[50, -20], [50, 20]];
  assert.equal(meet([0, 0], [100, 0], ...street), 0.5);
  assert.deepEqual(cut([[0, 0], [100, 0]], [street]), [[[0, 0], [50, 0]], [[50, 0], [100, 0]]]);
  // The street and the alley share a corner.
  assert.equal(cut([[0, 0], [50, 0], [100, 0]], [street]).length, 2);
  const parts = [[[0, 0], [50, 0]], [[100, 0], [50, 0]]];
  assert.equal(join(parts, () => false).length, 1);
  assert.equal(join(parts, () => true).length, 2);
  assert.equal(between(271, 90), 1);
});
