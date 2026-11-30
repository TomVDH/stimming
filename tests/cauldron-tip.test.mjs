// Soup cauldron, three.js build: Throw out tips the pot, pours, rocks back and refills.
// Run: node --test tests/cauldron-tip.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTip, TIP } from '../cauldron/src/sim/tip.ts';
import { LOW } from '../cauldron/src/sim/drain.ts';

const run = (tip, secs, dt = 1 / 60) => { const out = []; for (let t = 0; t < secs; t += dt) out.push(tip.step(dt)); return out; };

test('the pot tips to its angle, pours, comes back with one clank and refills once', () => {
  const tip = createTip();
  tip.start();
  const s = run(tip, 6);
  const peak = Math.max(...s.map(x => x.angle));
  assert.ok(Math.abs(peak - TIP.angle) < 0.01, `${peak}`);
  assert.equal(s.filter(x => x.clank).length, 1);
  assert.equal(s.filter(x => x.refill).length, 1);
  // The soup runs out while it pours.
  assert.ok(Math.min(...s.map(x => x.level)) <= LOW + 1e-6);
  assert.ok(s.some(x => x.pour > 0.9));
  // The refill comes after the clank, and it ends upright and full.
  assert.ok(s.findIndex(x => x.refill) > s.findIndex(x => x.clank));
  const end = s[s.length - 1];
  assert.equal(end.active, false);
  assert.equal(end.angle, 0);
  assert.equal(end.level, 0);
});

test('a tip in progress ignores another start, and cancel stops it', () => {
  const tip = createTip();
  tip.start();
  run(tip, 0.5);
  const a = tip.step(1 / 60).angle;
  tip.start();
  assert.ok(Math.abs(tip.step(1 / 60).angle - a) < 0.05);
  tip.cancel();
  assert.equal(tip.active, false);
  assert.equal(tip.step(1 / 60).angle, 0);
});
