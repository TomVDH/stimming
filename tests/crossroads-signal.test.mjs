// Lonely light: the signal's sequence and the night blink.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CYCLE, isNight, lampsAt, nextChange } from '../crossroads/src/signal.ts';

test('the day cycle runs green, amber, red', () => {
  assert.deepEqual(lampsAt(0, 23), { red: 0, amber: 0, green: 1 });
  assert.deepEqual(lampsAt(CYCLE.green + 0.5, 23), { red: 0, amber: 1, green: 0 });
  assert.deepEqual(lampsAt(CYCLE.green + CYCLE.amber + 0.5, 23), { red: 1, amber: 0, green: 0 });
  assert.deepEqual(lampsAt(CYCLE.green + CYCLE.amber + CYCLE.red, 23), { red: 0, amber: 0, green: 1 });
});

test('exactly one lamp shows at every time of the day cycle', () => {
  for (let t = 0; t < 200; t += 0.37) {
    const l = lampsAt(t, 14);
    assert.equal(l.red + l.amber + l.green, 1);
    assert.ok(!(l.red && l.amber), 'red and amber never show together');
  }
});

test('the amber lamp blinks from 00:00 to 06:00', () => {
  assert.ok(isNight(0) && isNight(3.5) && isNight(24 + 2));
  assert.ok(!isNight(6) && !isNight(23.9) && !isNight(12));
  assert.deepEqual(lampsAt(0.1, 2), { red: 0, amber: 1, green: 0 });
  assert.deepEqual(lampsAt(0.6, 2), { red: 0, amber: 0, green: 0 });
});

test('nextChange lands on the next lamp change', () => {
  assert.ok(Math.abs(nextChange(0, 23) - CYCLE.green) < 1e-9);
  assert.ok(Math.abs(nextChange(CYCLE.green + 1, 23) - (CYCLE.amber - 1)) < 1e-9);
  assert.ok(Math.abs(nextChange(0.2, 2) - 0.3) < 1e-9);
  for (let t = 0; t < 100; t += 0.71) {
    for (const h of [3, 23]) {
      const d = nextChange(t, h);
      assert.ok(d > 0);
      assert.notDeepEqual(lampsAt(t + d - 1e-6, h), lampsAt(t + d + 1e-6, h));
    }
  }
});
