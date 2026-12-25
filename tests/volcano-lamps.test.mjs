// Volcano's dark village: far rows first, on the clock of the boom, and every lamp comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { blast, C_SOUND, makeWorld, step } from '../volcano/erupt.js';
import { darkShare, makeLamps } from '../volcano/lamps.js';

const FAR = [7900, 8100, 8300, 8500, 8700];
/** Plays a blast; returns when each house goes dark and when it is lit again. */
function play(over, secs = 90) {
  const W = makeWorld(), L = makeLamps(FAR), out = [], lit = [];
  blast(W, 1, over);
  for (let t = 0; t < secs; t += 1 / 60) {
    step(W, 1 / 60); L.step(1 / 60, W.rings);
    L.level.forEach((v, i) => { if (v < 0.05) out[i] ??= t; else if (out[i] !== undefined && v > 0.95) lit[i] ??= t; });
  }
  return { L, out, lit };
}

test('a strong blast darkens every house as the front passes, and all come back after 45 s', () => {
  const { L, out, lit } = play(1);
  FAR.forEach((d, i) => assert.ok(out[i] - d / C_SOUND > 0 && out[i] - d / C_SOUND < 0.6, `house ${i}: ${out[i]}`));
  assert.deepEqual([...out].sort((a, b) => a - b), out);
  lit.forEach(t => assert.ok(t > 43 && t < 85, `${t}`));
  assert.equal(lit.length, FAR.length);
  assert.ok(L.level.every(v => v === 1) && !L.moving);
});

test('a plain full blast makes the lamps dip and puts none out', () => {
  assert.equal(darkShare(0), 0);
  assert.equal(darkShare(1), 1);
  const { L, out } = play(0, 40);
  assert.equal(out.length, 0);
  assert.ok(L.level.every(v => v === 1));
});

test('reset lights the village', () => {
  const W = makeWorld(), L = makeLamps(FAR);
  blast(W, 1, 1);
  for (let t = 0; t < 30; t += 1 / 60) { step(W, 1 / 60); L.step(1 / 60, W.rings); }
  assert.ok(L.level.every(v => v === 0));
  L.reset();
  assert.ok(L.level.every(v => v === 1));
});
