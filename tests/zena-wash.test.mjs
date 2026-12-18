// Zena Wash: the wall, the drone's moves and the jet footprint.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WALL, toUV, toXY, partAt, rayToWall } from '../drone/zd1000/wash/layout.js';

const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

test('toUV and toXY round-trip', () => {
  const [x, y] = toXY(...toUV(7.5, 12));
  assert.ok(near(x, 7.5) && near(y, 12));
  assert.deepEqual(toUV(WALL.w, WALL.h), [1, 1]);
});

test('partAt names the parts', () => {
  assert.equal(partAt(0.75, 2), 'glass');
  assert.equal(partAt(0.75, 3.6 + 0.6), 'spandrel');
  assert.equal(partAt(1.5, 2), 'mullion');
  assert.equal(partAt(25, 10), 'blank');
});

test('rayToWall hits and misses', () => {
  const h = rayToWall([5, 5, 2.5], [0, 0, -1]);
  assert.ok(h && near(h.x, 5) && near(h.y, 5) && near(h.t, 2.5));
  assert.equal(rayToWall([5, 5, 2.5], [0, 0, 1]), null);
  assert.equal(rayToWall([5, 5, 2.5], [-1, 0, -0.01]), null);
});
