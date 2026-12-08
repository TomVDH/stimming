// Green wave redesign sim: one offset gives both directions a wave.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSim, IDEAL, CYCLE } from '../greenwave/next/sim.js';

// The mean count of standing cars per direction, after a settle.
function standing(offset) {
  const s = makeSim({ warm: 60 });
  s.offset = offset;
  s.step(200);
  let a = 0, b = 0;
  for (let k = 0; k < 300; k++) { s.step(1); a += s.stoppedIn(0); b += s.stoppedIn(1); }
  return [a / 300, b / 300];
}

test('the sweet spot is half the cycle', () => {
  assert.equal(IDEAL, CYCLE / 2);
});

test('the sweet spot beats every offset 4 s or more away, in both directions', () => {
  const best = standing(IDEAL);
  for (const off of [0, 8, 14, 22, 28, 32]) {
    const r = standing(off);
    assert.ok(best[0] < r[0], `outbound: ${best[0]} at ${IDEAL} against ${r[0]} at ${off}`);
    assert.ok(best[1] < r[1], `inbound: ${best[1]} at ${IDEAL} against ${r[1]} at ${off}`);
  }
});

test('both directions do about as well at the sweet spot', () => {
  const [a, b] = standing(IDEAL);
  assert.ok(Math.abs(a - b) <= 0.3 * Math.max(a, b) + 1, `outbound ${a}, inbound ${b}`);
});
