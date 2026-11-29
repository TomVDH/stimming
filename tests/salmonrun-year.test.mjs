// The Salmon run year clock. Run: node --test tests/salmonrun-year.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLOOD, SEASONS, flowAt, makeYear } from '../salmonrun/src/keeper/year.ts';

const ORDER = SEASONS.map(s => s.id);

test('seasons run in order and the year turns after spring', () => {
  const y = makeYear();
  const heard = [];
  y.onSeason((s, year) => heard.push(`${s}${year}`));
  // One step past 480 s: a sum of thirtieths falls a hair short.
  for (let i = 0; i <= 480 * 30; i++) y.step(1 / 30);
  assert.deepEqual(heard, ['fall1', 'winter1', 'spring1', 'summer2']);
  assert.equal(y.at().year, 2);
  assert.equal(y.at().season, 'summer');
});

test('the four lengths make an eight-minute year', () => {
  assert.deepEqual(SEASONS.map(s => s.length), [120, 150, 90, 120]);
});

test('skip lands on the next season start', () => {
  const y = makeYear();
  y.step(48);
  assert.equal(y.at().season, 'summer');
  assert.ok(Math.abs(y.at().t - 0.4) < 1e-9);
  const s = y.skip();
  assert.equal(s.season, 'fall');
  assert.equal(s.t, 0);
  y.skip(); y.skip();
  const back = y.skip();
  assert.equal(back.season, 'summer');
  assert.equal(back.year, 2);
});

test('skip tells the season listeners once each', () => {
  const y = makeYear();
  const heard = [];
  y.onSeason(s => heard.push(s));
  y.skip(); y.skip();
  assert.deepEqual(heard, ['fall', 'winter']);
});

test('flow follows the schedule', () => {
  assert.equal(flowAt('summer', 0.5), 0.6);
  assert.equal(flowAt('winter', 0.3), FLOOD);
  assert.equal(flowAt('spring', 0.5), 1.5);
  for (let t = 0.1; t <= 1; t += 0.01) {
    const q = flowAt('fall', t);
    assert.ok(q >= 1.5 && q <= 3, `fall ${t.toFixed(2)}: ${q}`);
  }
});

test('flow has no jump at season edges', () => {
  for (let k = 0; k < ORDER.length; k++) {
    const a = ORDER[k], b = ORDER[(k + 1) % ORDER.length];
    assert.ok(Math.abs(flowAt(a, 1) - flowAt(b, 0)) < 0.05, `${a} to ${b}`);
  }
});

test('the year state carries the season light', () => {
  const y = makeYear();
  assert.equal(y.at().hour, 15.5);
  assert.equal(y.skip().hour, 9);
  assert.equal(y.at().weather, 0.45);
  assert.equal(y.skip().hour, 17.2);
  assert.equal(y.skip().weather, 0.15);
});
