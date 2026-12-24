// Robot car park: the two doors, their cars and Slow TV.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/tower/site.ts');
const { site: { cars: CARS } } = await import('../carpark/src/site.ts');
const { carOn } = await import('../carpark/src/lot.ts');
const { EXITS } = await import('../carpark/src/tower/dims.ts');
const { fill, park } = await import('../carpark/src/tower/park.ts');
const { chosen, doorAt, driveAt, gateAt, goneAt, waitAt, street, tableAt } = await import('../carpark/src/street.ts');
const { fetch, halt, run, stepRun } = await import('../carpark/src/tower/run.ts');
const { stepAuto } = await import('../carpark/src/tower/auto.ts');

const DT = 0.05, still = () => {};
const spots = () => street.doors.flatMap((d, i) => [d.drive >= 0 && driveAt(i), d.gone >= 0 && goneAt(i), ...waitAt(i).map(w => w.spot)]).filter(Boolean);
// The rules that hold at every moment.
function check(t) {
  // A pallet at an open door stays there.
  street.doors.forEach((d, i) => { if (d.p >= 0) assert.equal(park.grid.slot[EXITS[i]], d.p); });
  // Every car is in one place.
  const cars = [...carOn, ...street.away, ...street.doors.flatMap(d => [d.drive, d.gone, ...d.wait.map(w => w.c)])].filter(c => c >= 0);
  assert.equal(new Set(cars).size, CARS);
  assert.equal(cars.length, CARS);
  // Cars keep apart, end to end or side by side.
  const on = spots();
  assert.ok(on.length <= 4);
  for (let i = 0; i < on.length; i++) for (let j = 0; j < i; j++) {
    const x = Math.abs(on[i].x - on[j].x), z = Math.abs(on[i].z - on[j].z);
    assert.ok(Math.hypot(x, z) > 4.6 || z > 2.4, `two cars touch at ${t.toFixed(1)} s`);
  }
}

test('two cars of one shift leave and come in together', () => {
  halt();
  fill(4);
  fetch(60);
  for (let t = 0; t < 3; t += DT) stepRun(DT, still);
  fetch(250);
  assert.deepEqual(new Set(chosen()), new Set([60, 250]));
  const seen = new Set();
  let t = 3;
  for (; t < 300; t += DT) {
    const moves = stepRun(DT, still), [a, b] = street.doors;
    check(t);
    assert.equal(a.phase, b.phase);
    if (a.phase !== 'bring') assert.ok(Math.abs(a.t - b.t) < 1e-9 && Math.abs(tableAt(0) + tableAt(1)) < 1e-9);
    if (a.phase === 'enter') assert.equal(gateAt(), 1);
    seen.add(a.phase);
    if (!moves) break;
  }
  assert.equal(seen.size, 8);
  assert.ok(!carOn.includes(-1) && street.doors.every((d, i) => doorAt(i) === 0));
});

test('one car alone uses one door', () => {
  halt();
  fill(2);
  fetch(100);
  let t = 0;
  for (; t < 300; t += DT) { const moves = stepRun(DT, still); check(t); assert.ok(street.doors.filter(d => d.phase !== 'idle').length <= 1); if (!moves) break; }
  assert.ok(t < 200 && !carOn.includes(-1));
});

test('two taps wait when both doors work, and the last one counts', () => {
  halt();
  fill(3);
  for (const p of [10, 280, 20, 30, 40, 40]) fetch(p);
  assert.equal(chosen().length, 2);
  assert.deepEqual(run.queue, [30, 40]);
});

test('Slow TV keeps the garage at work, and stops when a hand comes back', () => {
  halt();
  fill(5);
  let t = 0, busy = 0, rest = 0, long = 0, out = 0, pairs = 0, was = [0, 0];
  for (; t < 1500; t += DT) {
    assert.ok(stepAuto(DT, true));
    const moves = stepRun(DT, () => { out++; });
    check(t);
    if (moves) { busy += DT; rest = 0; } else long = Math.max(long, rest += DT);
    const now = street.doors.map(d => +(d.phase === 'leave'));
    if (now[0] && now[1] && !(was[0] && was[1])) pairs++;
    was = now;
  }
  assert.ok(long < 3.2, `the garage rests for ${long.toFixed(1)} s`);
  assert.ok(out > 18 && pairs > 3 && busy > 1400, `${out} cars, ${pairs} pairs`);
  console.log(`# ${out} cars in ${t.toFixed(0)} s, ${pairs} pairs, longest rest ${long.toFixed(1)} s`);
  let end = 0;
  for (; end < 400; end += DT) { assert.ok(!stepAuto(DT, false)); if (!stepRun(DT, still)) break; }
  assert.ok(end < 300);
});
