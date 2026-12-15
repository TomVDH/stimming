import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHOWCASE_IDS, SPACE_TRIO_IDS, SPACE_TRIO_UNTIL, spaceTrioOpen, spaceTrioDue, createRerollLimiter, localDay, evenDeal } from '../shared/menu/controls.js';

function storage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('the showcase fills two dials without repetition, plus the rare Sonder', () => {
  assert.equal(SHOWCASE_IDS.length, 25);
  assert.equal(new Set(SHOWCASE_IDS).size, 25);
  const toys = JSON.parse(readFileSync(new URL('../toys.json', import.meta.url), 'utf8'));
  for (const id of SHOWCASE_IDS) {
    assert.ok(toys[id], `${id} exists`);
    assert.notEqual(toys[id].number, null, `${id} is on the main shelf`);
    assert.notEqual(toys[id].archive, true, `${id} is not archived`);
  }
});

test('the even deal ends with the year', () => {
  assert.equal(evenDeal(new Date(2026, 11, 31, 23)), true);
  assert.equal(evenDeal(new Date(2027, 0, 1)), false);
});

test('localDay uses the local calendar date', () => {
  assert.equal(localDay(new Date(2026, 0, 2, 23, 59)), '2026-01-02');
  assert.equal(localDay(new Date(2026, 11, 31)), '2026-12-31');
});

test('five re-rolls are available per local day', () => {
  let now = new Date(2026, 11, 1, 12);
  const limiter = createRerollLimiter(storage(), false, () => now);
  assert.equal(limiter.available(), true);
  for (let i = 0; i < 5; i++) assert.equal(limiter.consume(), true);
  assert.equal(limiter.available(), false);
  assert.equal(limiter.consume(), false);
  now = new Date(2026, 11, 2, 0);
  assert.equal(limiter.available(), true);
  assert.equal(limiter.consume(), true);
});

test('godmode permits unlimited re-rolls without writing state', () => {
  const store = storage();
  const limiter = createRerollLimiter(store, true);
  assert.equal(limiter.consume(), true);
  assert.equal(limiter.consume(), true);
  assert.equal(limiter.available(), true);
  assert.equal(store.getItem('stimming.reroll.day'), null);
});

test('unavailable storage leaves re-roll usable', () => {
  const broken = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
  };
  const limiter = createRerollLimiter(broken);
  assert.equal(limiter.available(), true);
  assert.equal(limiter.consume(), true);
  assert.equal(createRerollLimiter(null).consume(), true);
});

test('the Out there trio names three live toys in one series', () => {
  const toys = JSON.parse(readFileSync(new URL('../toys.json', import.meta.url), 'utf8'));
  assert.deepEqual(SPACE_TRIO_IDS, ['starchart', 'planetarium', 'deepfield']);
  for (const id of SPACE_TRIO_IDS) {
    assert.ok(toys[id], `${id} exists`);
    assert.equal(toys[id].series, 'outthere', `${id} is in Out there`);
    assert.notEqual(toys[id].archive, true, `${id} is not archived`);
  }
});

test('the trio is due on 60% of rolls until 2026-12-21', () => {
  assert.equal(SPACE_TRIO_UNTIL, '2026-12-21');
  const during = new Date(2026, 11, 7, 12);
  assert.equal(spaceTrioDue(during, 0), true);
  assert.equal(spaceTrioDue(during, 0.59), true);
  assert.equal(spaceTrioDue(during, 0.6), false);
  assert.equal(spaceTrioDue(new Date(2026, 11, 20, 23, 59), 0.1), true);
  assert.equal(spaceTrioDue(new Date(2026, 11, 21, 0, 0), 0.1), false);
  assert.equal(spaceTrioDue(new Date(2027, 0, 1), 0), false);
  assert.equal(spaceTrioOpen(new Date(2026, 11, 20, 23, 59)), true);
  assert.equal(spaceTrioOpen(new Date(2026, 11, 21)), false);
});
