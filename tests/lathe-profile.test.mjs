// Lathe: the radius profile and the round-nose cut.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cut, makeProfile, radiusAt, refill, tear } from '../lathe/src/profile.ts';

test('a cut lowers only the stations under the nose', () => {
  const p = makeProfile(101, 2, 0.5, 0.05);
  const vol = cut(p, { x: 0, tip: 0.3, half: 0.1, bite: 1 });
  assert.ok(vol > 0);
  assert.ok(Math.abs(radiusAt(p, 0) - 0.3) < 1e-6);
  assert.equal(radiusAt(p, 0.5), 0.5);
});

test('the bite limits the radius one step removes', () => {
  const p = makeProfile(101, 2, 0.5, 0.05);
  cut(p, { x: 0, tip: 0.1, half: 0.1, bite: 0.05 });
  assert.ok(Math.abs(radiusAt(p, 0) - 0.45) < 1e-6);
});

test('a cut never goes under the least radius', () => {
  const p = makeProfile(101, 2, 0.5, 0.05);
  cut(p, { x: 0, tip: 0, half: 0.1, bite: 1 });
  assert.ok(Math.abs(radiusAt(p, 0) - 0.05) < 1e-6);
});

test('the removed volume matches the rings taken off', () => {
  const p = makeProfile(1001, 2, 0.5, 0.05);
  const vol = cut(p, { x: 0, tip: 0.4, half: 0.3, bite: 0.1 });
  // A 0.1 deep cut over about 0.6 long, minus the round nose.
  const ring = Math.PI * (0.25 - 0.16);
  assert.ok(vol > ring * 0.3 && vol < ring * 0.6);
});

test('a second pass at the same depth removes nothing', () => {
  const p = makeProfile(101, 2, 0.5, 0.05);
  cut(p, { x: 0, tip: 0.3, half: 0.1, bite: 1 });
  assert.equal(cut(p, { x: 0, tip: 0.3, half: 0.1, bite: 1 }), 0);
});

test('refill puts a fresh blank back and marks it all dirty', () => {
  const p = makeProfile(101, 2, 0.5, 0.05);
  cut(p, { x: 0, tip: 0.3, half: 0.1, bite: 1 });
  refill(p, 0.5);
  assert.equal(radiusAt(p, 0), 0.5);
  assert.equal(p.lo, 0);
  assert.equal(p.hi, 100);
});

test('a flat nose cuts the full width to one depth', () => {
  const p = makeProfile(101, 2, 0.5, 0.05);
  cut(p, { x: 0, tip: 0.3, half: 0.1, cup: 0, bite: 1 });
  assert.ok(Math.abs(radiusAt(p, 0.08) - 0.3) < 1e-6);
  assert.ok(Math.abs(radiusAt(p, 0) - 0.3) < 1e-6);
});

test('a catch digs in and tears the stations under it', () => {
  const p = makeProfile(101, 2, 0.5, 0.05);
  const vol = tear(p, 0, 0.1, 0.02, () => 1);
  assert.ok(vol > 0);
  assert.ok(Math.abs(radiusAt(p, 0) - 0.48) < 1e-6);
  assert.ok(p.tear[50] > 0.99);
  assert.equal(radiusAt(p, 0.5), 0.5);
  assert.equal(p.tear[80], 0);
});

test('a clean cut below a tear takes it off; a fresh blank has none', () => {
  const p = makeProfile(101, 2, 0.5, 0.05);
  tear(p, 0, 0.1, 0.02, () => 1);
  cut(p, { x: 0, tip: 0.45, half: 0.2, bite: 1 });
  assert.equal(p.tear[50], 0);
  tear(p, 0, 0.1, 0.02, () => 1);
  refill(p, 0.5);
  assert.equal(p.tear[50], 0);
});
