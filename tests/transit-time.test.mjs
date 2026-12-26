import test from 'node:test';
import assert from 'node:assert/strict';
import { dayAt } from '../shared/daytime.js';
import { carsAt, MOST, peopleAt } from '../transit/src/busy.ts';
import { HOURS, paceAt } from '../transit/src/hours.ts';

test('the afternoon keeps the height of the sun that the hub was built in', () => {
  const built = 47 / Math.hypot(36, 47, 86);
  assert.ok(Math.abs(dayAt(HOURS.afternoon).key[1] - built) < 0.01);
});
test('the hours run through the day, and only dusk and night are dark', () => {
  const all = Object.values(HOURS);
  assert.deepEqual([...all].sort((a, b) => a - b), all);
  for (const [k, h] of Object.entries(HOURS)) assert.equal(dayAt(h).night > 0.5, k === 'dusk' || k === 'night', k);
});
test('the rush hours are by far the busiest, and the night is quiet', () => {
  const p = Object.fromEntries(Object.entries(HOURS).map(([k, h]) => [k, peopleAt(h)]));
  assert.ok(p.rush > 4 * p.noon && p.golden > 3 * p.afternoon, JSON.stringify(p));
  assert.ok(p.night < 150 && p.afternoon > 600 && p.afternoon < 1000, JSON.stringify(p));
  assert.ok(carsAt(HOURS.night) < 15 && carsAt(HOURS.rush) > 1.2 * carsAt(HOURS.noon));
  for (let h = 0; h < 24; h += 0.05) {
    assert.ok(peopleAt(h) <= MOST.people && carsAt(h) <= MOST.cars, `${h}`);
    assert.ok(Math.abs(peopleAt(h + 0.05) - peopleAt(h)) < 250, `a jump at ${h}`);
  }
});
test('the day that runs by itself takes about 20 minutes, and the night goes fastest', () => {
  let h = 0, sec = 0;
  for (; h < 24; sec++) h += paceAt(h, 1);
  assert.ok(sec > 17 * 60 && sec < 23 * 60, `${sec} s`);
  assert.ok(paceAt(2, 1) > 2.9 * paceAt(12, 1));
});
