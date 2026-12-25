import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TICK, createClock, setScale, advance, alpha } from '../../../emmerich/src/sim/clock.js';

test('one frame at 1x is one tick', () => {
  assert.equal(advance(createClock(), TICK), 1);
});

test('0.25x needs four frames per tick', () => {
  const c = createClock();
  setScale(c, 0.25);
  let total = 0;
  for (let i = 0; i < 4; i++) total += advance(c, TICK);
  assert.equal(total, 1);
});

test('2x runs two ticks; 0x runs none', () => {
  const c = createClock();
  setScale(c, 2);
  assert.equal(advance(c, TICK), 2);
  setScale(c, 0);
  assert.equal(advance(c, 1), 0);
});

test('a long pause runs at most 4 ticks and drops the backlog', () => {
  const c = createClock();
  assert.equal(advance(c, 600), 4);
  assert.ok(c.acc < TICK && c.acc >= 0);
  assert.ok(alpha(c) >= 0 && alpha(c) <= 1);
});

test('setScale rejects other speeds', () => {
  assert.throws(() => setScale(createClock(), 3));
});

test('render time rises every frame at 120 fps, between 30 Hz ticks', () => {
  const c = createClock();
  let last = -1, rises = 0;
  for (let f = 0; f < 120; f++) {
    advance(c, 1 / 120);
    const t = c.tick * TICK + alpha(c) * TICK;
    if (t > last + 1e-9) rises++;
    last = t;
  }
  assert.equal(rises, 120);
  assert.ok(Math.abs(last - 1) < 1e-6, `one second took ${last}`);
});
