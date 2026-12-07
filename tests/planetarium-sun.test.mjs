// Planetarium: the Sun's size, glare and light from each world.
// Run: node --test tests/planetarium-sun.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { sunAngle, glareOf, gainOf, sunLight } from '../planetarium/src/world/sunmath.ts';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('sunAngle: 0.27 degrees from Earth, a tenth of that from Saturn', () => {
  near(sunAngle(1) * 180 / Math.PI, 0.2666, 1e-3);
  near(sunAngle(9.583) * 180 / Math.PI, 0.2666 / 9.583, 1e-4);
});

test('glare and gain fall with distance', () => {
  assert.ok(glareOf(9.583) < glareOf(1) / 3);
  assert.ok(gainOf(9.583) < gainOf(1) / 2);
  near(gainOf(1), 1);
});

test('sunLight: strips across the disc set behind the ground, reddened by the air', () => {
  const eye = [0, 0, 8], a = sunAngle(1), limb = Math.asin(1 / 8);
  const at = x => [Math.sin(x), 0, -Math.cos(x)];
  const none = () => [1, 1, 1];
  assert.deepEqual(sunLight(eye, at(0), a, none), [0, 0, 0]);
  assert.deepEqual(sunLight(eye, [0, 0, 1], a, none), [1, 1, 1]);
  near(sunLight(eye, at(limb), a, none)[0], 0.5, 0.02);
  // An air that dims blue more than red, below 1.01 radii.
  const air = r => r < 1.01 ? [0.6, 0.3, 0.1] : [1, 1, 1];
  const L = sunLight(eye, at(limb + a * 0.5), a, air);
  assert.ok(L[0] > L[2], 'red over blue');
  assert.ok(L[0] < 1);
});
