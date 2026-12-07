// Planetarium: Saturn's winds and colours by latitude.
// Run: node --test tests/planetarium-saturn.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROFILE_N, colourAt, profileData, spinOf, wind } from '../planetarium/src/world/bands.ts';

test('wind: the equatorial jet near 400 m/s, the hexagon jet near 100 m/s', () => {
  assert.ok(wind(0) > 0.4 && wind(0) < 0.45);
  assert.ok(wind(20) > 0.25);
  // The jets poleward alternate east and west.
  assert.ok(wind(47) > 0.09 && wind(75) > 0.09);
  assert.ok(wind(54) < 0 && wind(68) < 0);
  // The two hemispheres match.
  assert.equal(wind(-33), wind(33));
});

test('spinOf: the equator laps the turn in about 10 days', () => {
  const days = 2 * Math.PI / spinOf(0) / 86400;
  assert.ok(days > 9 && days < 12, `${days}`);
  // Near the pole the turn stays finite.
  assert.ok(Number.isFinite(spinOf(90)));
});

test('colourAt: a pale equatorial zone, darker belts, a darker pole', () => {
  const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  assert.ok(lum(colourAt(2)) > lum(colourAt(16)));
  assert.ok(lum(colourAt(2)) > lum(colourAt(88)));
  // The north pole is bluer than the south.
  const n = colourAt(88), s = colourAt(-88);
  assert.ok(n[2] / n[0] > s[2] / s[0]);
});

test('profileData: one RGBA texel per latitude step, the wind in A', () => {
  const d = profileData();
  assert.equal(d.length, PROFILE_N * 4);
  const mid = PROFILE_N / 2;
  assert.ok(Math.abs(d[mid * 4 + 3] - wind(90 / PROFILE_N)) < 1e-6);
});

test('ringAt: the B ring is dense, the Cassini Division and the Encke gap are thin', async () => {
  const { ringAt } = await import('../planetarium/src/world/ringdata.ts');
  assert.ok(ringAt(107000).tau > 1.5);
  assert.ok(ringAt(119000).tau < 0.4);
  assert.equal(ringAt(133600).tau, 0);
  // The C ring is darker than the B ring.
  assert.ok(ringAt(80000).albedo[1] < ringAt(107000).albedo[1]);
  // The F ring is dusty.
  assert.ok(ringAt(140180).dust > 0.5);
});
