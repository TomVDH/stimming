// Yo-yo: the surface nets that skin the hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { distance, surfaceNets } from '../yoyo/src/scene/skin.ts';

const ball = [{ a: [0, 0, 0], b: [0, 0, 0], ra: 0.5, rb: 0.5 }];
const net = surfaceNets((x, y, z) => distance(ball, 0.01, x, y, z), [-0.7, -0.7, -0.7], [0.7, 0.7, 0.7], 0.05);
const point = i => net.positions.slice(i * 3, i * 3 + 3);

test('every vertex lies on the ball', () => {
  assert.ok(net.positions.length > 300);
  for (let i = 0; i < net.positions.length / 3; i++) assert.ok(Math.abs(Math.hypot(...point(i)) - 0.5) < 0.02);
});

test('every triangle faces outward', () => {
  for (let t = 0; t < net.indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map(k => point(net.indices[t + k]));
    const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    assert.ok(n[0] * a[0] + n[1] * a[1] + n[2] * a[2] >= -1e-9);
  }
});
