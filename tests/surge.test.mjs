import test from 'node:test';
import assert from 'node:assert/strict';
import { SURGE } from '../shared/surge-fx.js';
import { surgeAt, surgeMap, surgeSpeed, WAKES } from '../shared/surge-map.js';

const box = { x: -5000, z: -5000, size: 10000, n: 101 };
const run = { from: [[0, 0]], speed: 90, release: 300, friction: 0.2 };

test('on flat ground the front is round, slows down and stops where its energy ends', () => {
  const map = surgeMap(() => 0, box, run);
  const ways = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 2 * Math.PI; return surgeAt(map, 1000 * Math.cos(a), 1000 * Math.sin(a))[0]; });
  assert.ok(Math.max(...ways) / Math.min(...ways) < 1.06, `${Math.min(...ways)} to ${Math.max(...ways)} s`);
  // 300 m of height at 0.2 a metre is 1500 m of run.
  assert.ok(Math.abs(map.run - 1500) < 130, `${map.run} m`);
  const [, , vx, vz] = surgeAt(map, 2500, 0);
  assert.ok(Math.hypot(vx, vz) < WAKES[0]);
  assert.ok(surgeAt(map, 1200, 0)[2] < surgeAt(map, 400, 0)[2]);
});

test('a slope carries the front farther than flat ground, and it points down the slope', () => {
  const slope = surgeMap((x) => -0.3 * x, box, run), flat = surgeMap(() => 0, box, run);
  assert.ok(surgeAt(slope, 3500, 0)[0] < surgeAt(flat, 3500, 0)[0] / 3);
  const [t, y, vx, vz] = surgeAt(slope, 3000, 0);
  assert.ok(vx > 50 && Math.abs(vz) < 8 && Math.abs(y + 900) < 1 && t > 3000 / 90);
});

test('a high ridge stops the front; the ground behind it stays clear for long', () => {
  const ridge = x => 900 * Math.exp(-(((x - 1000) / 220) ** 2));
  const map = surgeMap((x) => ridge(x), box, { ...run, release: 500 });
  assert.ok(Math.hypot(...surgeAt(map, 1600, 0).slice(2)) < WAKES[0]);
  assert.ok(Math.hypot(...surgeAt(map, -600, 0).slice(2)) > 40);
});

test('a second start with a delay joins the first', () => {
  const map = surgeMap(() => 0, box, { ...run, from: [[0, 0], [3000, 0, 20]] });
  assert.ok(Math.abs(surgeAt(map, 3000, 0)[0] - 20) < 2.5);
});

test('the front never passes its top speed, and the map holds numbers only', () => {
  assert.ok(surgeSpeed(1e6, 90) <= 90 && surgeSpeed(-1, 90) < WAKES[0]);
  const map = surgeMap((x, z) => 400 * Math.sin(x / 700) * Math.cos(z / 900), box, { ...run, release: SURGE.release });
  assert.ok(map.data.every(Number.isFinite));
});
