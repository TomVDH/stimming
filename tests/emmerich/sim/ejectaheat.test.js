import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ejectaHeat, EJECTA_HOLD, DEBRIS_HOT } from '../../../emmerich/src/sim/debris.js';
import { EJECTA_TTL } from '../../../emmerich/src/sim/meteor.js';

test('ejecta hold full heat through a long flight', () => {
  assert.equal(ejectaHeat(0), 1);
  // The highest ejecta fly about 8.6 s; most land after 3 to 6 s.
  assert.equal(ejectaHeat(EJECTA_HOLD), 1);
  assert.ok(EJECTA_HOLD >= 150);
});

test('ejecta cool to dark rock before they sink away', () => {
  assert.equal(ejectaHeat(DEBRIS_HOT), 0);
  assert.equal(ejectaHeat(DEBRIS_HOT + 100), 0);
  assert.ok(DEBRIS_HOT < EJECTA_TTL, 'cold rock shows before the fade');
  let last = 1;
  for (let age = 0; age <= DEBRIS_HOT; age += 10) {
    const h = ejectaHeat(age);
    assert.ok(h <= last && h >= 0 && h <= 1, `monotone at ${age}`);
    last = h;
  }
  const mid = ejectaHeat((EJECTA_HOLD + DEBRIS_HOT) / 2);
  assert.ok(mid > 0.4 && mid < 0.6);
});
