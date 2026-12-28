import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sunDirection } from '../../../emmerich/src/view/sunmath.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not within ${tol} of ${b}`);

test('the noon sun stands 39.5 degrees high at latitude 50.5', () => {
  near(sunDirection(12).elevDeg, 39.5, 0.1, 'noon');
});

test('the equinox sun rises at 6:00', () => {
  near(sunDirection(6).elevDeg, 0, 0.1, 'dawn');
});

test('golden hour at 17.2 puts the sun 7.6 degrees high', () => {
  near(sunDirection(17.2).elevDeg, 7.6, 0.1, 'golden hour');
});

test('the sun is under the horizon at 22:00', () => {
  assert.ok(sunDirection(22).elevDeg < 0, `elevation ${sunDirection(22).elevDeg}`);
});

test('the direction is a unit vector at every hour', () => {
  for (let h = 0; h <= 24; h += 0.5) {
    const { x, y, z } = sunDirection(h);
    near(Math.hypot(x, y, z), 1, 1e-9, `length at ${h} h`);
  }
});

test('the sun is east at dawn, south at noon and west at dusk', () => {
  const dawn = sunDirection(6), noon = sunDirection(12), dusk = sunDirection(18);
  near(dawn.x, 1, 1e-9, 'dawn x');
  near(noon.x, 0, 1e-9, 'noon x');
  assert.ok(noon.z > 0, `noon z ${noon.z}`);
  near(dusk.x, -1, 1e-9, 'dusk x');
});
