// Soup cauldron, three.js build: the drain runs the level down and back up.
// Run: node --test tests/cauldron-drain.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDrain, LOW } from '../cauldron/src/sim/drain.ts';

const run = (d, secs, dt = 1 / 60) => { const out = []; for (let t = 0; t < secs - 1e-9; t += dt) out.push(d.step(dt)); return out; };

test('the level rests at 0 before a drain', () => {
  const d = createDrain();
  assert.deepEqual(d.step(1 / 60), { level: 0, refill: false, active: false, down: 0 });
});

test('the level runs down, refills once, and comes back', () => {
  const d = createDrain();
  d.start();
  const a = run(d, 0.7);
  const mid = a.at(-1).level;
  assert.ok(mid < 0 && mid > LOW, `${mid}`);
  const b = run(d, 1.9);
  const all = [...a, ...b];
  assert.equal(all.filter(s => s.refill).length, 1);
  assert.equal(b.at(-1).level, 0);
  assert.equal(b.at(-1).active, false);
});

test('a second start mid-drain does nothing', () => {
  const d = createDrain();
  d.start();
  run(d, 0.5);
  d.start();
  const s = d.step(1 / 60);
  assert.ok(s.level < -0.05, `${s.level}`);
});
