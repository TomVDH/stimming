// Planetarium: Uranus's winds and colours by latitude, its place among the worlds.
// Run: node --test tests/planetarium-uranus.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROFILE_N, colourAt, profileData, wind } from '../planetarium/src/world/uranusbands.ts';
import { ORDER, WORLDS } from '../planetarium/src/world/bodies.ts';
import { CUTS } from '../planetarium/src/view/cuts.ts';

test('wind: against the turn at the equator, jets near 58 degrees, still at the poles', () => {
  assert.ok(wind(0) < -0.06 && wind(0) > -0.1, `equator ${wind(0)}`);
  let top = 0, at = 0;
  for (let a = 0; a <= 90; a += 0.5) if (wind(a) > top) { top = wind(a); at = a; }
  assert.ok(top > 0.23 && top < 0.27, `jet ${top}`);
  assert.ok(at > 54 && at < 62, `jet at ${at}`);
  // The wind turns from against to with the turn between 20 and 28 degrees.
  assert.ok(wind(20) < 0 && wind(28) > 0);
  assert.equal(wind(90), 0);
  assert.equal(wind(-35), wind(35));
});

test('colourAt: the summer cap is paler than the disc; the winter pole is dimmer', () => {
  const sum = c => c[0] + c[1] + c[2];
  assert.ok(sum(colourAt(80)) > sum(colourAt(0)) * 1.2);
  assert.ok(sum(colourAt(-80)) < sum(colourAt(0)));
  // Cyan: green and blue over red, everywhere.
  for (let lat = -90; lat <= 90; lat += 5) {
    const [r, g, b] = colourAt(lat);
    assert.ok(g > r && b > r, `${lat}`);
  }
});

test('profileData: RGB and wind per texel, south to north', () => {
  const d = profileData();
  assert.equal(d.length, PROFILE_N * 4);
  for (let i = 0; i < d.length; i++) assert.ok(Number.isFinite(d[i]));
  // The texel nearest 58 degrees north holds the jet.
  const i = Math.round((58 + 90) / 180 * PROFILE_N - 0.5);
  assert.ok(d[i * 4 + 3] > 0.23);
});

test('WORLDS.uranus: on its side, turning backward about the IAU north pole, an ice giant in the tray', () => {
  const u = WORLDS.uranus;
  // The IAU north pole leans 82.23 degrees; the backward day makes 97.77.
  assert.equal(u.tilt, 82.23);
  assert.ok(u.dayH < 0 && Math.abs(Math.abs(u.dayH) - 17.2479) < 1e-3);
  assert.ok(Math.abs(u.rKm * (1 - u.flat) - (25559 - 24973)) < 1);
  assert.equal(u.group, 'Ice giants');
  assert.ok(ORDER.includes('uranus'));
  assert.ok(CUTS.uranus.length >= 2);
});
