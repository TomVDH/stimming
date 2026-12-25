// Krakatoa's broken mountain: the file fits the grid, the hollow opens toward the village, and the old ground comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { blast, lastLine, makeWorld, sinkVent, SUMMIT, VENT } from '../volcano/erupt.js';
import { SCAR } from '../volcano/land.js';
import { brokenCourses, CELL, makeLava } from '../volcano/lava.js';
import { CONE, height, loadBroken, setGround, VILLAGE } from '../volcano/terrain.js';

const { heights, hot } = await loadBroken(), down = s => [Math.cos(SCAR) * s, Math.sin(SCAR) * s];
const both = (x, z) => { const old = height(x, z); setGround(heights); const now = height(x, z); setGround(CONE); return [old, now]; };

test('the broken ground is small to load and goes on into the old land', () => {
  assert.ok(statSync(new URL('../volcano/broken.bin', import.meta.url)).size < 300e3);
  assert.equal(heights.length, CONE.length);
  assert.ok(hot.length * 4 === CONE.length && hot.some(v => v > 200));
  for (const [x, z] of [VILLAGE, [-3000, 2000], [0, -1900], [5000, 0]]) { const [old, now] = both(x, z); assert.ok(Math.abs(old - now) < 1.5, `${x}, ${z}: ${old} is now ${now}`); }
});

test('the summit is gone, and the hollow falls away down the scar', () => {
  const [top, floor] = both(0, 0);
  assert.ok(top - floor > 550, `the vent sinks ${top - floor} m`);
  let last = Infinity;
  for (const s of [0, 400, 800, 1200, 1700]) { const now = both(...down(s))[1]; assert.ok(now < last, `the floor rises at ${s} m`); last = now; }
  // Two horns stand over the floor.
  for (const side of [-650, 700]) { const [x, z] = down(250), h = both(x - Math.sin(SCAR) * side, z + Math.cos(SCAR) * side)[1]; assert.ok(h > 1650, `a horn of ${h} m`); }
});

test('the lava runs out of the hollow and down', () => {
  setGround(heights);
  const paths = brokenCourses(), F = makeLava(paths);
  setGround(CONE);
  assert.equal(paths.length, 3);
  F.pool = F.K.crater + 2.6;
  for (let t = 0; t < 300; t += 1 / 30) F.step(1 / 30);
  const reach = paths.map((p, id) => { let k = 0; p.P.forEach((_, i) => { if (F.at(id, i * CELL).depth > 0.03) k = i * CELL; }); return k; });
  assert.ok(Math.max(...reach) > 1500, `${reach}`);
});

test('the vent sinks and comes back, and a broken mountain shows no last line', () => {
  sinkVent(1390);
  const W = makeWorld();
  blast(W, 1);
  assert.equal(W.events[0].y, 1390);
  sinkVent(SUMMIT[1]);
  assert.deepEqual(VENT, [...SUMMIT]);
  W.gloom = 1;
  assert.equal(lastLine(W), 1);
  W.broken = true;
  assert.equal(lastLine(W), 0);
});
