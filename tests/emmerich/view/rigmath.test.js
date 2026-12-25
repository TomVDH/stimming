import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clampOrbit, damp, marchHeightfield, focusDistance } from '../../../emmerich/src/view/rigmath.js';

const DEG = Math.PI / 180;
const flat = () => 10;

test('a ray straight down hits a flat field at the right distance', () => {
  const d = marchHeightfield(flat, [0, 100, 0], [0, -1, 0], 2000);
  assert.ok(Math.abs(d - 90) < 0.1, `distance ${d}`);
});

test('a slanted ray hits within 0.1 m', () => {
  const s = Math.SQRT1_2;
  const d = marchHeightfield(flat, [0, 110, 0], [s, -s, 0], 2000);
  assert.ok(Math.abs(d - 100 * Math.SQRT2) < 0.1, `distance ${d}`);
});

test('a ray pointing up misses; focus falls back to the pivot distance', () => {
  assert.equal(marchHeightfield(flat, [0, 100, 0], [0, 1, 0], 2000), null);
  assert.equal(focusDistance(null, 400), 400);
  assert.equal(focusDistance(123, 400), 123);
});

test('a ray that starts under the ground reports zero, not NaN', () => {
  assert.equal(marchHeightfield(flat, [0, 5, 0], [1, 0, 0], 2000), 0);
});

test('clampOrbit limits polar and distance and wraps azimuth', () => {
  const o = clampOrbit({ polar: 0.1, dist: 5, az: 7 });
  assert.ok(Math.abs(o.polar - 25 * DEG) < 1e-9);
  assert.equal(o.dist, 60);
  assert.ok(o.az >= 0 && o.az < 2 * Math.PI && Math.abs(o.az - (7 - 2 * Math.PI)) < 1e-9);
  const hi = clampOrbit({ polar: 2, dist: 1e5, az: -1 });
  assert.ok(Math.abs(hi.polar - 70 * DEG) < 1e-9);
  assert.equal(hi.dist, 2600);
  assert.ok(hi.az > 0);
});

test('damp converges within 1e-3 after 5 s at lambda 4', () => {
  let v = 0;
  for (let i = 0; i < 300; i++) v = damp(v, 50, 4, 1 / 60);
  assert.ok(Math.abs(v - 50) < 1e-3, `value ${v}`);
});
