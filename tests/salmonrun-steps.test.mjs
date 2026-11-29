// Salmon run: the eight diorama steps of the year. Run: node --test tests/salmonrun-steps.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, stepAt } from '../salmonrun/src/keeper/steps.ts';
import { SHOTS } from '../salmonrun/src/keeper/shots.ts';

const at = (season, t) => ({ year: 1, season, t, flow: 1, hour: 12, weather: 0 });

test('eight steps in the order of the life cycle', () => {
  assert.deepEqual(STEPS.map(s => s.id), ['summer', 'return', 'run', 'spawn', 'death', 'eggs', 'fry', 'sea']);
});

test('each moment of the year falls in its step', () => {
  assert.equal(stepAt(at('summer', 0.5)).id, 'summer');
  assert.equal(stepAt(at('fall', 0)).id, 'return');
  assert.equal(stepAt(at('fall', 0.24)).id, 'return');
  assert.equal(stepAt(at('fall', 0.25)).id, 'run');
  assert.equal(stepAt(at('fall', 0.6)).id, 'spawn');
  assert.equal(stepAt(at('fall', 0.9)).id, 'death');
  assert.equal(stepAt(at('fall', 1)).id, 'death');
  assert.equal(stepAt(at('winter', 0.5)).id, 'eggs');
  assert.equal(stepAt(at('spring', 0.2)).id, 'fry');
  assert.equal(stepAt(at('spring', 0.8)).id, 'sea');
});

test('the steps cover each season with no gap', () => {
  for (const season of ['summer', 'fall', 'winter', 'spring']) {
    for (let t = 0; t <= 1; t += 0.01) assert.ok(stepAt(at(season, t)), `${season} ${t}`);
  }
});

test('every step names a shot, a light and a weather', () => {
  for (const s of STEPS) {
    assert.ok(SHOTS[s.shot], s.id);
    assert.ok(s.hour >= 0 && s.hour < 24, s.id);
    assert.ok(s.weather >= 0 && s.weather <= 1, s.id);
    assert.ok(s.name.length > 0, s.id);
  }
});
