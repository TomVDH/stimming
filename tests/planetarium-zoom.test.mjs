// Planetarium: the zoom's stops, followers, glide and night-side swing.
// Run: node --test tests/planetarium-zoom.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { weights, pullBack, follow, glide, eyeDir, sinkTo, distanceFor, zoomText, orbitScale, orbitText, NOTCH, Z_MAX, FIT_Z } from '../planetarium/src/view/zoom.ts';
import { WORLDS, axisOf } from '../planetarium/src/world/bodies.ts';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const DEG = Math.PI / 180;

test('weights: one framing at each stop, summing to 1 between', () => {
  assert.deepEqual(weights(0), [1, 0, 0]);
  assert.deepEqual(weights(1), [0, 1, 0]);
  assert.deepEqual(weights(2), [0, 0, 1]);
  assert.deepEqual(weights(5), [0, 0, 1]);
  for (const z of [0.3, 0.9, 1.4, 1.7]) near(weights(z).reduce((a, b) => a + b), 1);
});

test('pullBack: none to the full view, x32 at the far end', () => {
  near(pullBack(0), 1);
  near(pullBack(NOTCH), 1);
  near(pullBack(Z_MAX), 32);
  assert.equal(zoomText(Z_MAX), 'full ×32');
  assert.equal(zoomText(0), 'long');
});

test('orbitScale: the full view at the notch, near below it, far past it', () => {
  near(orbitScale(NOTCH), 1);
  near(orbitScale(Z_MAX), 1 / 32);
  // The nearest stop: three 20 % steps over the whole disc (Tom, 2026-12-07).
  near(orbitScale(0), 1.2 * 1.2 * 1.2 * 0.9 / 0.66);
  // A box twice the globe closes in twice as far.
  near(orbitScale(0, 2), 2 * 1.2 * 1.2 * 1.2 * 0.9 / 0.66);
  assert.equal(orbitText(0, 2), 'near ×4.7');
  // The eye stays above the ground at the nearest zoom, on a tall stage.
  assert.ok(distanceFor(0.66 * 400 * orbitScale(0), 800, 25) > 1.1);
  assert.equal(orbitText(NOTCH), 'full');
  assert.equal(orbitText(Z_MAX), 'full ×32');
  assert.equal(orbitText(0), 'near ×2.4');
  assert.equal(orbitText(1.5), 'near ×1.2');
});

test('follow: firm followers land on the target and never pass it', () => {
  let x = 0, v = 0, max = 0;
  for (let i = 0; i < 400; i++) { [x, v] = follow(x, 1, v, 0.32, 1 / 60, true); max = Math.max(max, x); }
  assert.ok(max <= 1);
  near(x, 1, 1e-3);
});

test('glide: an even S-curve with no jolt at either end', () => {
  assert.deepEqual(glide(0), [0, 0]);
  near(glide(1)[0], 1); near(glide(1)[1], 0);
  near(glide(0.5)[0], 0.5);
});

test("sinkTo: Saturn's equator plane opens by the blade angle at the long lens", () => {
  const n = axisOf(WORLDS.saturn), psi = 100 * DEG;
  const e = sinkTo(psi, n, 4 * DEG);
  near(Math.asin(dot(eyeDir(psi, e), n)) / DEG, 4, 1e-6);
  // The full view's eye sees the rings open about 20 degrees, on the same face.
  const full = Math.asin(dot(eyeDir(0, 0), n)) / DEG;
  assert.ok(full > 18 && full < 22);
  assert.ok(e < 0 && e > -20 * DEG);
});

test('distanceFor: a longer lens stands farther back for the same size', () => {
  assert.ok(distanceFor(300, 800, 9) > distanceFor(300, 800, 25));
  assert.ok(distanceFor(100, 800, 25) > distanceFor(300, 800, 25));
  // The limb sits at the given radius on screen.
  const d = distanceFor(300, 800, 25), t = Math.asin(1 / d);
  near(Math.tan(t) / Math.tan(12.5 * DEG) * 400, 300, 1e-6);
});

test('FIT_Z: a visit lands with the disc 0.9 of the open stage', () => {
  near(orbitScale(FIT_Z) * 0.66, 0.9);
  assert.ok(FIT_Z > 0 && FIT_Z < NOTCH);
});
