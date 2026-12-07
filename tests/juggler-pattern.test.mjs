// Juggler: Shannon's rule, the needed height, the beats and the break.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addBall, DWELL, EMPTY_MIN, emptyTime, flightTime, H_START, makeSim, N_START, neededHeight, seeded, setHeight, step } from '../juggler/src/pattern.ts';

const run = (sim, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) step(sim, 1 / 60); };

test('the needed height for 3, 5 and 7 balls', () => {
  assert.ok(Math.abs(neededHeight(3) - 0.126) < 0.001);
  assert.ok(Math.abs(neededHeight(5) - 0.636) < 0.001);
  assert.ok(Math.abs(neededHeight(7) - 1.538) < 0.001);
});

test('the needed height satisfies (F + D) H = (V + D) N', () => {
  for (const n of [3, 5, 7]) {
    const h = neededHeight(n);
    assert.ok(Math.abs((flightTime(h) + DWELL) * 2 - (EMPTY_MIN + DWELL) * n) < 1e-9);
    assert.ok(Math.abs(emptyTime(n, h) - EMPTY_MIN) < 1e-9);
  }
});

test('three balls cascade without a drop', () => {
  const sim = makeSim(seeded(1));
  run(sim, 30);
  assert.equal(sim.mode, 'juggle');
  assert.equal(sim.balls.length, N_START);
});

test('taps add balls up to five, then six breaks and three come back', () => {
  const sim = makeSim(seeded(2));
  for (const n of [4, 5]) {
    run(sim, 3);
    addBall(sim);
    run(sim, 6);
    assert.equal(sim.mode, 'juggle');
    assert.equal(sim.balls.length, n);
  }
  addBall(sim);
  run(sim, 1.5);
  assert.equal(sim.mode, 'loose');
  assert.equal(addBall(sim), false);
  run(sim, 4);
  assert.equal(sim.mode, 'juggle');
  assert.equal(sim.balls.length, N_START);
});

test('a higher throw holds seven balls', () => {
  const sim = makeSim(seeded(3));
  setHeight(sim, 1.6);
  for (let n = 3; n < 7; n++) { run(sim, 3); addBall(sim); }
  run(sim, 10);
  assert.equal(sim.mode, 'juggle');
  assert.equal(sim.balls.length, 7);
});

test('a very high pattern breaks by its throw error', () => {
  const sim = makeSim(seeded(4));
  setHeight(sim, 3);
  let broke = false;
  for (let i = 0; i < 60 * 60 && !broke; i++) { step(sim, 1 / 60); broke = sim.mode === 'loose'; }
  assert.ok(broke);
});

test('the start height holds five and not six', () => {
  assert.ok(neededHeight(5) < H_START && neededHeight(6) > H_START);
});
