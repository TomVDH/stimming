// Planetarium: the moons shown as points: their orbits, the way they run, their dots.
// Run: node --test tests/planetarium-satellites.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { SATS, dotPx, satAt } from '../planetarium/src/world/satellites.ts';
import { WORLDS } from '../planetarium/src/world/bodies.ts';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const R = WORLDS.saturn.rKm;

test("Saturn's seven moons obey Kepler's third law within 2 %", () => {
  const sats = SATS.saturn;
  assert.equal(sats.length, 7);
  // GM = 4 pi^2 a^3 / P^2, in km^3/s^2; Saturn's is 3.7931e7.
  for (const s of sats) {
    const gm = 4 * Math.PI ** 2 * s.aKm ** 3 / (s.days * 86400) ** 2;
    assert.ok(Math.abs(gm / 3.7931e7 - 1) < 0.02, `${s.name}: ${gm}`);
  }
});

test('satAt: the orbit radius in world radii, run the way the world turns', () => {
  for (const s of SATS.saturn) {
    const p = satAt(s, R, 12345), q = satAt(s, R, 12345 + 60);
    near(Math.hypot(...p), s.aKm / R, 1e-9);
    // p x (q - p) points up the axis: a turn about +y.
    const v = q.map((x, i) => x - p[i]);
    assert.ok(p[2] * v[0] - p[0] * v[2] > 0, s.name);
  }
});

test("satAt: Iapetus leans 15.5 degrees off the equator; one period comes round", () => {
  const ia = SATS.saturn.find(s => s.name === 'Iapetus');
  let top = 0;
  for (let k = 0; k < 360; k++) top = Math.max(top, satAt(ia, R, k / 360 * ia.days * 86400)[1]);
  near(Math.asin(top / (ia.aKm / R)) * 180 / Math.PI, 15.47, 0.05);
  const a = satAt(ia, R, 0), b = satAt(ia, R, ia.days * 86400);
  a.forEach((x, i) => near(x, b[i], 1e-6));
});

test('dotPx: 1.5 to 4 px, Titan the largest', () => {
  const px = SATS.saturn.map(dotPx);
  for (const d of px) assert.ok(d >= 1.5 && d <= 4);
  assert.equal(Math.max(...px), dotPx(SATS.saturn.find(s => s.name === 'Titan')));
});
