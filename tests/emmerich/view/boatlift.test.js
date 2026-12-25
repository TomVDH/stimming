import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeBoatLift, waveShare } from '../../../emmerich/src/view/structures.js';

test('each boat gets the wave height and slope at its swell share', () => {
  const boats = [{ x: 10, z: 20 }, { x: -5, z: 0 }];
  // A plane sea: h = k (0.1 x + 0.2 z + 1).
  const heightAt = (x, z, k) => k * (0.1 * x + 0.2 * z + 1);
  const depth = (x) => (x > 0 ? 20 : 0);
  const d = writeBoatLift(boats, heightAt, depth, new Float32Array(8));
  assert.ok(Math.abs(d[0] - 6) < 1e-5 && Math.abs(d[1] - 0.1) < 1e-5 && Math.abs(d[2] - 0.2) < 1e-5);
  // A boat on dry ground does not move.
  assert.deepEqual([d[4], d[5], d[6]], [0, 0, 0]);
});

test('the boat swell share matches the sea waveK', () => {
  assert.equal(waveShare(1), 0);
  assert.equal(waveShare(12), 1);
  assert.ok(waveShare(6) > 0 && waveShare(6) < 1);
});
