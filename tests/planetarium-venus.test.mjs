// Planetarium: Venus's cloud-top winds, colours and the dark Y.
// Run: node --test tests/planetarium-venus.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { LAP_H, PROFILE_N, colourAt, driftOf, profileData, wind, yDark } from '../planetarium/src/world/venusclouds.ts';

test('LAP_H: the cloud tops lap Venus in about four days', () => {
  assert.ok(LAP_H / 24 > 4 && LAP_H / 24 < 5, `${LAP_H / 24} days`);
});

test('wind: near 100 m/s to 50 degrees, calm at the poles, even north and south', () => {
  for (let a = 0; a <= 45; a += 5) assert.ok(wind(a) >= 99 && wind(a) < 110, `${a}: ${wind(a)}`);
  assert.equal(wind(90), 0);
  assert.equal(wind(-30), wind(30));
});

test('driftOf: none at the equator; mid-latitudes run ahead; the poles fall behind', () => {
  assert.ok(Math.abs(driftOf(0)) < 1e-9);
  assert.ok(driftOf(45) > 0.5 && driftOf(45) < 1, `45: ${driftOf(45)}`);
  assert.ok(driftOf(85) < 0, `85: ${driftOf(85)}`);
});

test('colourAt: cream everywhere; the polar collar is the brightest', () => {
  const sum = c => c[0] + c[1] + c[2];
  for (let lat = -90; lat <= 90; lat += 5) {
    const [r, g, b] = colourAt(lat);
    assert.ok(r > g && g > b, `${lat}`);
  }
  assert.ok(sum(colourAt(64)) > sum(colourAt(0)));
  assert.deepEqual(colourAt(-40), colourAt(40));
});

test('profileData: RGBA per texel, the drift in A', () => {
  const d = profileData();
  assert.equal(d.length, PROFILE_N * 4);
  assert.ok(Number.isFinite(d[3]) && Number.isFinite(d[d.length - 1]));
});

test('yDark: dark on the stem and the arms, clear between the arms and far ahead', () => {
  assert.ok(yDark(-30, 0) > 0.9);
  assert.ok(yDark(80, 33) > 0.8 && yDark(80, -33) > 0.8);
  assert.ok(yDark(80, 0) < 0.01);
  assert.equal(yDark(150, 0), 0);
});
