import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShift, stateAt, clockText } from '../depanneur/src/night/shift.ts';

test('closing time and the three rows', () => {
  assert.equal(stateAt(22.99).sign, true);
  assert.equal(stateAt(23.01).sign, false);
  assert.equal(stateAt(23.01).fridge, false);
  assert.deepEqual(stateAt(23).rows, [true, true, false]);
  assert.deepEqual(stateAt(23 + 1/60).rows, [true, false, false]);
  assert.deepEqual(stateAt(23 + 2/60).rows, [false, false, false]);
});

test('eight minutes to half past midnight, with no catch-up after sleep', () => {
  const shift = createShift();
  shift.step(3600);
  assert.ok(Math.abs(shift.hour - 21 - 3.5/4800) < 1e-10);
  for (let i = 1; i < 4800; i++) shift.step(0.1);
  assert.equal(shift.hour, 24.5);
  assert.equal(clockText(shift.hour), '00:30');
  shift.set(24);
  assert.equal(clockText(shift.hour), '00:00');
  shift.set(21);
  assert.equal(stateAt(shift.hour).fridge, true);
});
