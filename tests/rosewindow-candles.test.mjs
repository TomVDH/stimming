// Rose window: the candle order, from the back to the rose.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeCandles } from '../rosewindow/candles.js';

// back: the back row in view.
const light = (list, c = makeCandles(), back = 2) => ({ c, done: list.map(i => c.toggle(i, back)) });

test('the three rows in view, back to front, complete the order on the last candle', () => {
  assert.deepEqual(light([4, 5, 2, 3, 0, 1]).done, [false, false, false, false, false, true]);
  assert.equal(light([5, 4, 2, 3, 1, 0]).done.at(-1), true);
});

test('a narrow stage shows two rows; one row makes no order', () => {
  assert.deepEqual(light([3, 2, 0, 1], makeCandles(), 1).done, [false, false, false, true]);
  assert.ok(!light([0, 1], makeCandles(), 0).done.includes(true));
  assert.ok(!light([0, 1], makeCandles(), -1).done.includes(true));
});

test('another order does not count', () => {
  assert.ok(!light([0, 1, 2, 3, 4, 5]).done.includes(true));
  assert.ok(!light([4, 2, 5, 3, 0, 1]).done.includes(true));
});

test('a candle put out breaks the order until the nave is dark', () => {
  const { c } = light([4, 5, 2]);
  c.toggle(2);
  assert.ok(!light([2, 3, 0, 1], c).done.includes(true));
  c.setAll(false);
  assert.equal(light([4, 5, 2, 3, 0, 1], c).done.at(-1), true);
});

test('the Candles action does not complete the order', () => {
  const c = makeCandles();
  c.setAll(true);
  assert.equal(c.toggle(0, 2), false);
  assert.equal(c.toggle(0, 2), false);
});
