// Planetarium: Jupiter's winds and colours by latitude.
// Run: node --test tests/planetarium-jupiter.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROFILE_N, R_KM, colourAt, profileData, spinOf, wind } from '../planetarium/src/world/jupiterbands.ts';

test('wind: the 24 degree north jet is the fastest, near 150 m/s', () => {
  assert.ok(wind(23.7) > 0.15 && wind(23.7) < 0.16);
  for (let lat = -89; lat < 90; lat += 0.5) assert.ok(wind(lat) <= wind(23.7) + 1e-9, `${lat}`);
  // The equatorial jets flank a slower equator.
  assert.ok(wind(7) > wind(0) && wind(-6.5) > wind(0));
});

test('wind: the Great Red Spot sits between a west jet and an east jet', () => {
  assert.ok(wind(-19) < -0.05);
  assert.ok(wind(-26.5) > 0.04);
  // The wind turns from west to east across its latitude.
  assert.ok(Math.abs(wind(-22.75)) < 0.02);
});

test('wind: still at the poles, finite everywhere', () => {
  assert.equal(wind(90), 0);
  assert.equal(wind(-90), 0);
  assert.ok(Number.isFinite(spinOf(90)));
  // The equator laps the turn in a few weeks.
  const days = 2 * Math.PI / spinOf(0) / 86400;
  assert.ok(days > 50 && days < 80, `${days}`);
  assert.equal(R_KM, 71488);
});

test('colourAt: pale zones, darker belts, a darker pole', () => {
  const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  // Equatorial zone over the north and south equatorial belts.
  assert.ok(lum(colourAt(2)) > lum(colourAt(12)) * 1.5);
  assert.ok(lum(colourAt(-2)) > lum(colourAt(-12)) * 1.5);
  // The tropical zones are pale again.
  assert.ok(lum(colourAt(-23)) > lum(colourAt(-15)));
  assert.ok(lum(colourAt(2)) > lum(colourAt(88)));
  // The belts are red-brown: red over blue.
  const neb = colourAt(12);
  assert.ok(neb[0] > neb[2] * 2);
});

test('profileData: one RGBA texel per latitude step, the wind in A', () => {
  const d = profileData();
  assert.equal(d.length, PROFILE_N * 4);
  const mid = PROFILE_N / 2;
  assert.ok(Math.abs(d[mid * 4 + 3] - wind(90 / PROFILE_N)) < 1e-6);
});
