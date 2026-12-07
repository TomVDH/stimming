// Yo-yo: the string physics and the flick speed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AXLE, DISC, downAccel, G, LENGTH, makeYoyo, minSpin, step, throwDown, tug, wind } from '../yoyo/src/yoyo.ts';
import { push, speed } from '../yoyo/src/flick.ts';

const run = (y, seconds) => { for (let i = 0; i < seconds * 240; i++) step(y, 1 / 240); };

test('the yo-yo falls at g / (1 + I / (m r²))', () => {
  assert.ok(Math.abs(downAccel() - G / (1 + (0.5 * DISC * DISC) / (AXLE * AXLE))) < 1e-9);
  const y = makeYoyo();
  throwDown(y, 1);
  run(y, 0.25);
  assert.ok(Math.abs(y.v - (1 + downAccel() * 0.25)) < 1e-6);
});

test('a throw ends asleep at the end of the string', () => {
  const y = makeYoyo();
  assert.ok(throwDown(y, 2));
  run(y, 1);
  assert.equal(y.phase, 'sleep');
  assert.equal(y.s, LENGTH);
});

test('a tug brings a sleeper home', () => {
  const y = makeYoyo();
  throwDown(y, 2);
  run(y, 1);
  assert.ok(tug(y));
  run(y, 1);
  assert.equal(y.phase, 'held');
  assert.equal(y.s, 0);
});

test('a tug just over the minimum spin still gets home', () => {
  const y = makeYoyo();
  y.phase = 'sleep';
  y.s = LENGTH;
  y.spin = minSpin() * 1.001;
  assert.ok(tug(y));
  run(y, 2);
  assert.equal(y.phase, 'held');
});

test('a tug fails under the minimum spin', () => {
  const y = makeYoyo();
  y.phase = 'sleep';
  y.s = LENGTH;
  y.spin = minSpin() * 0.99;
  assert.equal(tug(y), false);
  assert.equal(y.s, LENGTH);
});

test('a long sleep goes limp, and a bearing sleeps longer', () => {
  const slept = axle => {
    const y = makeYoyo(axle);
    throwDown(y, 2);
    run(y, 20);
    assert.equal(y.phase, 'limp');
    assert.equal(tug(y), false);
    return y.slept;
  };
  assert.ok(slept('bearing') > slept('fixed') * 2);
});

test('a slow lift winds a limp yo-yo back to the hand', () => {
  const y = makeYoyo('fixed');
  throwDown(y, 2);
  run(y, 8);
  wind(y, 0.1);
  assert.ok(y.s < LENGTH && y.s > 0);
  wind(y, 1);
  assert.equal(y.phase, 'held');
});

test('the flick speed covers the last 80 ms and stops with the hand', () => {
  const list = [];
  for (let t = 0; t <= 160; t += 16) push(list, t, t / 1000);
  assert.ok(Math.abs(speed(list, 160) - 1) < 0.2);
  assert.equal(speed(list, 400), 0);
});
