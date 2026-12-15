import test from 'node:test';
import assert from 'node:assert/strict';
import { levelsAt } from '../sonder/mix.js';

test('the street is loud below and the rooftop loud above', () => {
  const low = levelsAt(0, 0), high = levelsAt(1, 0);
  assert.ok(low.street > 0.9 && high.street < 0.05);
  assert.ok(high.roof > low.roof * 3);
});

test('traffic thins out late at night', () => {
  const dusk = levelsAt(0.2, 0), late = levelsAt(0.2, 1);
  assert.ok(late.street < dusk.street * 0.5 && late.road < dusk.road);
  assert.equal(late.roof, dusk.roof);
});
