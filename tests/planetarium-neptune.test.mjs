// Planetarium: Neptune's winds, colours and clouds by latitude, its place among the worlds.
// Run: node --test tests/planetarium-neptune.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CARRIERS, PROFILE_N, SPOT, carrier, cloudBand, cloudData, colourAt, profileData, spinOf, wind } from '../planetarium/src/world/neptunebands.ts';
import { ORDER, WORLDS } from '../planetarium/src/world/bodies.ts';
import { CUTS } from '../planetarium/src/view/cuts.ts';

test('wind: 0.4 km/s against the turn at the equator, jets near 72 degrees, still at the poles', () => {
  assert.ok(wind(0) < -0.39 && wind(0) > -0.41, `equator ${wind(0)}`);
  let top = 0, at = 0;
  for (let a = 0; a <= 90; a += 0.5) if (wind(a) > top) { top = wind(a); at = a; }
  assert.ok(top > 0.2 && top < 0.3, `jet ${top}`);
  assert.ok(at > 66 && at < 78, `jet at ${at}`);
  // The dark spot's latitude drifts near 0.31 km/s against the turn, as Voyager saw.
  assert.ok(wind(SPOT.lat) < -0.29 && wind(SPOT.lat) > -0.33, `spot ${wind(SPOT.lat)}`);
  assert.equal(wind(90), 0);
  assert.equal(wind(-40), wind(40));
});

test('carrier: a band turns whole at the rate of its centre; other rows keep their own wind', () => {
  for (const [l, lo, hi] of CARRIERS) {
    for (let a = lo; a <= hi; a += 0.5) assert.equal(carrier(a), l, `${a}`);
    assert.equal(spinOf(carrier(lo)), spinOf(carrier(hi)));
  }
  assert.equal(carrier(20), 20);
  assert.equal(carrier(-70), -70);
  // The bands and their eased edges do not overlap.
  const s = [...CARRIERS].sort((a, b) => a[1] - b[1]);
  for (let i = 1; i < s.length; i++) assert.ok(s[i][1] - 3 > s[i - 1][2] + 3);
});

test('colourAt: blue everywhere; the summer south pole is brighter than the winter north', () => {
  const sum = c => c[0] + c[1] + c[2];
  for (let lat = -90; lat <= 90; lat += 5) {
    const [r, g, b] = colourAt(lat);
    assert.ok(b > g && g > r, `${lat}`);
  }
  assert.ok(sum(colourAt(-85)) > sum(colourAt(85)) * 1.2);
  // The belt at the spot's latitude is darker than the equator.
  assert.ok(sum(colourAt(-24)) < sum(colourAt(0)));
});

test('cloudBand: bright clouds form near 44 S and 28 N, none at the equator', () => {
  assert.ok(cloudBand(-44) > 0.9);
  assert.ok(cloudBand(28) > 0.5);
  assert.ok(cloudBand(0) < 0.05);
});

test('profileData and cloudData: four values per texel, south to north', () => {
  const d = profileData(), c = cloudData();
  assert.equal(d.length, PROFILE_N * 4);
  assert.equal(c.length, PROFILE_N * 4);
  for (let i = 0; i < d.length; i++) assert.ok(Number.isFinite(d[i]) && Number.isFinite(c[i]));
  // The equator's texel holds the westward wind in both.
  const i = PROFILE_N / 2;
  assert.ok(d[i * 4 + 3] < -0.39 && c[i * 4 + 1] < -0.39);
});

test('Neptune: an ice giant after Uranus, turning forward, with two cuts', () => {
  const n = WORLDS.neptune;
  assert.equal(n.group, 'Ice giants');
  assert.ok(n.dayH > 16 && n.dayH < 16.2);
  assert.ok(n.tilt > 28 && n.tilt < 28.5);
  assert.equal(ORDER.indexOf('neptune'), ORDER.indexOf('uranus') + 1);
  assert.ok((CUTS.neptune ?? []).length >= 2);
});
