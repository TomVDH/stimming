// Salmon run: the tally and the winter scour. Run: node --test tests/salmonrun-tally.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRY_PER_REDD, MARINE, nextRun, scourStep } from '../salmonrun/src/keeper/tally.ts';
import { makeRedds } from '../salmonrun/src/keeper/redds.ts';

test('the next run follows the fry, clamped to 40 to 160', () => {
  assert.equal(FRY_PER_REDD, 500);
  assert.equal(MARINE, 0.015);
  assert.equal(nextRun(0), 40);
  assert.equal(nextRun(20 * 250), 75);
  assert.equal(nextRun(1e6), 160);
});

test('a redd is lost after 4 s of water over 1.5 m/s', () => {
  const r = makeRedds().add(1, 1);
  for (let t = 0; t < 4.1; t += 0.1) scourStep(r, 1.6, 0.1);
  assert.equal(r.alive, false);
});

test('a redd holds in water under 1.5 m/s', () => {
  const r = makeRedds().add(1, 1);
  for (let t = 0; t < 60; t += 0.1) scourStep(r, 1.4, 0.1);
  assert.equal(r.alive, true);
});

test('a short surge does not take a redd', () => {
  const r = makeRedds().add(1, 1);
  for (let k = 0; k < 10; k++) {
    for (let t = 0; t < 3; t += 0.1) scourStep(r, 1.8, 0.1);
    for (let t = 0; t < 3; t += 0.1) scourStep(r, 1.0, 0.1);
  }
  assert.equal(r.alive, true);
});
