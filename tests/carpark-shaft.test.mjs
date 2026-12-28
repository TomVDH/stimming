// Robot car park, the sunk shafts: the lift's plan, its clock and the two doors.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/shaft/site.ts');
const { site: { cars: CARS } } = await import('../carpark/src/site.ts');
const { carOn } = await import('../carpark/src/lot.ts');
const { CELL, COL, EACH, levelY, MID, PALLETS, SLOTS } = await import('../carpark/src/shaft/dims.ts');
const { before, fetchSteps, levelOf, makeWell, NONE, PACE, schedule, storeSteps } = await import('../carpark/src/shaft/lift.ts');
const { CAR, EMPTY, goneAt, timeOf, VAN } = await import('../carpark/src/pace.ts');
const { anyCar, fetch, fill, shafts, stepAuto, stepRun, X, Y } = await import('../carpark/src/shaft/run.ts');
const { doorAt, street } = await import('../carpark/src/street.ts');

const DT = 0.05, still = () => {};
const sound = slot => {
  assert.equal(new Set([...slot].filter(p => p >= 0)).size, [...slot].filter(p => p >= 0).length);
  // No free slot hides behind a pallet.
  slot.forEach((p, i) => { if (p === NONE && before(i) >= 0) assert.equal(slot[before(i)], NONE); });
};
// Works the steps on a copy, and checks that the way is free each time.
function work(slot, steps, load = NONE, at = -1) {
  for (const s of steps) {
    if (s.kind === 'ride') { assert.equal(s.from, at); assert.notEqual(s.to, at); at = s.to; continue; }
    assert.equal(levelOf(s.i), at);
    if (before(s.i) >= 0) assert.equal(slot[before(s.i)], NONE);
    if (s.kind === 'take') { assert.equal(load, NONE); assert.equal(slot[s.i], s.p); slot[s.i] = NONE; load = s.p; }
    else { assert.equal(load, s.p); assert.equal(slot[s.i], NONE); slot[s.i] = s.p; load = NONE; }
  }
  return { load, at };
}

test('the lift can bring every car, and put each one away', () => {
  for (const seed of [1, 2, 3]) for (let p = 0; p < EACH; p++) {
    const slot = makeWell(0, seed), copy = slot.slice();
    sound(slot);
    assert.equal([...slot].filter(v => v >= 0).length, EACH);
    const end = work(copy, fetchSteps(slot, p, 5), NONE, 5);
    assert.deepEqual(end, { load: p, at: -1 });
    work(copy, storeSteps(slot, p), p);
    assert.deepEqual(copy, slot);
    sound(slot);
  }
});

test('five hundred cars in a row leave the shaft sound', () => {
  const slot = makeWell(0, 9);
  let at = 0;
  for (let n = 0; n < 500; n++) {
    fetchSteps(slot, (n * 31) % EACH, at);
    at = levelOf(storeSteps(slot, (n * 31) % EACH)[1].i);
    sound(slot);
  }
});

test('the lift and its pallets move at the speed of their load', () => {
  for (const pace of [EMPTY, CAR, VAN]) {
    for (let p = 0; p < EACH; p++) {
      const slot = makeWell(0, 4), of = () => pace;
      let load = false, rides = 0;
      for (const s of [...schedule(fetchSteps(slot, p, 5), 0, of), null, ...schedule(storeSteps(slot, p), 0, of, p)]) {
        if (!s) { assert.ok(load); continue; }
        const ride = s.kind === 'ride', most = ride ? timeOf(s.far, PACE.lift, PACE.pull) : timeOf(s.far, PACE.slide, PACE.shove);
        assert.ok(Math.abs((s.t1 - s.t0) * (ride && !load ? EMPTY : pace) - most) < 1e-9);
        if (ride) rides++; else load = s.kind === 'take';
      }
      assert.ok(rides >= 2);
    }
  }
});

test('a move starts and ends at rest, and never passes its top speed', () => {
  for (const d of [1, CELL, 33]) {
    const T = timeOf(d, 1.6, 0.7);
    assert.ok(Math.abs(goneAt(d, 1.6, 0.7, T) - d) < 1e-9 && goneAt(d, 1.6, 0.7, 0) === 0);
    for (let t = 0; t < T; t += 0.05) {
      const by = goneAt(d, 1.6, 0.7, t + 0.05) - goneAt(d, 1.6, 0.7, t);
      assert.ok(by >= 0 && by <= 1.6 * 0.05 + 1e-9);
    }
  }
});

// The rules that hold at every moment.
function check(t) {
  const cars = [...carOn, ...street.away, ...street.doors.flatMap(d => [d.drive, d.gone, ...d.wait.map(w => w.c)])].filter(c => c >= 0);
  assert.equal(new Set(cars).size, CARS);
  assert.equal(cars.length, CARS);
  for (const [s, w] of shafts.entries()) {
    // The door is open only with the pallet in the cabin, or on its last metres.
    if (doorAt(s) > 0.99) assert.ok(w.p >= 0 && Math.abs(Y[w.p]) < 0.03 && X[w.p] === Math.fround(MID[s]), `door ${s} at ${t}`);
    if (w.load >= 0) assert.ok(Math.abs(Y[w.load] - w.y) < 1e-4);
  }
  // No two pallets touch.
  for (let a = 0; a < PALLETS; a++) for (let b = a + 1; b < PALLETS; b++)
    assert.ok(Math.abs(X[a] - X[b]) > CELL - 0.01 || Math.abs(Y[a] - Y[b]) > 0.45, `${a} and ${b} at ${t}`);
}

test('both lifts work at the same time, and every car comes back to rest', () => {
  fill(4);
  fetch(7); fetch(EACH + 21);
  assert.ok(shafts.every(w => w.mode === 'fetch'));
  let t = 0;
  for (; t < 400; t += DT) { const moves = stepRun(DT, still); if (Math.round(t / DT) % 5 === 0) check(t); if (!moves) break; }
  assert.ok(t > 40 && t < 300, `${t}`);
  assert.ok(!carOn.includes(-1) && shafts.every(w => w.mode === 'rest'));
  for (const [s, w] of shafts.entries()) w.slot.forEach((p, i) => { if (p >= 0) assert.ok(Math.abs(X[p] - MID[s] - COL[i % 4]) < 1e-4 && Math.abs(Y[p] - levelY(levelOf(i))) < 1e-4); });
});

test('taps wait for their own lift, two at most', () => {
  fill(5);
  for (const p of [3, 9, 12, 15, 15, 60]) fetch(p);
  assert.deepEqual(shafts.map(w => [w.p, ...w.queue]), [[3, 12, 15], [60]]);
});

test('Slow TV works both lifts without end', () => {
  fill(6);
  let n = 0;
  for (let t = 0; t < 3600; t += DT) { stepAuto(DT, true); stepRun(DT, () => { n++; }); if (Math.round(t / DT) % 200 === 0) check(t); }
  assert.ok(n > 50, `${n} cars an hour`);
  assert.equal(SLOTS - EACH, 6);
  assert.ok(anyCar() >= 0);
});

test('a few lamps rest in each shaft, and the light goes with the lift', async () => {
  const { due, SENSE, sleep, wakeLevel, wanted } = await import('../carpark/src/shaft/sensors.ts');
  const out = new Float32Array(60), row = i => (i >> 1) % 15, below = f => [...out.keys()].filter(i => row(i) && f(i));
  sleep();
  wanted(out, 100, [null, null]);
  for (const s of [0, 1]) { const n = below(i => (i >= 30) === !!s && out[i] === 1).length; assert.ok(n >= 2 && n <= 8, `${n}`); }
  assert.equal(due(100), Infinity);
  assert.ok(wakeLevel(100, 1, 6));
  wanted(out, 100, [null, null]);
  assert.ok([5, 6, 7].every(l => out[30 + (l + 1) * 2] === 1));
  assert.equal(due(100), 100 + SENSE.stay);
  wanted(out, 200, [{ row: 4, hold: false }, null]);
  assert.deepEqual(below(i => i < 30 && out[i] > 0), [8, 9]);
});

await (await import('./carpark-fullness.mjs')).fullness({ fill, fetch, stepRun, stepAuto, check });
