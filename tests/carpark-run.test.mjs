// Robot car park: the Tower's ways in and out, their cars and Slow TV.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/tower/site.ts');
const { site } = await import('../carpark/src/site.ts');
const { carOn } = await import('../carpark/src/lot.ts');
const { ENTRIES, EXITS, PALLETS, R } = await import('../carpark/src/tower/dims.ts');
const { fill, slot } = await import('../carpark/src/tower/park.ts');
const { chosen, doorAt, driveAt, gateAt, goneAt, waitAt, street } = await import('../carpark/src/street.ts');
const { fetch, halt, layout, rowOf, run, stepRun } = await import('../carpark/src/tower/run.ts');
const { stepAuto } = await import('../carpark/src/tower/auto.ts');

const DT = 0.05, still = () => {};
const fresh = seed => { fill(seed); halt(); };
const spots = () => street.doors.flatMap((d, i) => [d.drive >= 0 && driveAt(i), d.gone >= 0 && goneAt(i), ...waitAt(i).map(w => w.spot)]).filter(Boolean);
const at = new Float32Array(3 * PALLETS), bare = () => [...carOn.keys()].filter(p => carOn[p] < 0);
// The rules that hold at every moment.
function check(t) {
  // A pallet at an open door stays there.
  street.doors.forEach((d, i) => { if (d.p >= 0) assert.equal(slot[[...EXITS, ...ENTRIES][i]], d.p); });
  // Every car is in one place.
  const cars = [...carOn, ...street.away, ...street.doors.flatMap(d => [d.drive, d.gone, ...d.wait.map(w => w.c)])].filter(c => c >= 0);
  assert.equal(new Set(cars).size, site.cars);
  assert.equal(cars.length, site.cars);
  // Cars keep apart, end to end or side by side.
  const on = spots();
  for (let i = 0; i < on.length; i++) for (let j = 0; j < i; j++) {
    const x = Math.abs(on[i].x - on[j].x), z = Math.abs(on[i].z - on[j].z);
    assert.ok(Math.hypot(x, z) > 4.6 || z > 2.4, `two cars touch at ${t.toFixed(1)} s`);
  }
  // Pallets of one row never share a place.
  layout(at);
  const seen = new Map();
  for (let p = 0; p < PALLETS; p++) {
    const key = at[3 * p + 2], list = seen.get(key) ?? [];
    for (const q of list) assert.ok(Math.abs(at[3 * p] - at[3 * q]) > 0.99 || Math.abs(at[3 * p + 1] - at[3 * q + 1]) > 0.99, `pallets ${p} and ${q} touch at ${t.toFixed(1)} s`);
    seen.set(key, [...list, p]);
  }
}
// At rest an empty pallet stands at each way in. Slow TV also leaves empty pallets elsewhere.
const rests = (more = false) => {
  const own = ENTRIES.map(i => slot[i]);
  if (more) for (const [r, p] of own.entries()) assert.ok(carOn[p] < 0 || !bare().some(q => rowOf(q) === r));
  else assert.deepEqual(new Set(bare()), new Set(own));
  assert.ok(street.doors.every((d, i) => d.phase === 'idle' && doorAt(i) === 0));
};

test('the street starts empty, and the next cars drive in one by one', () => {
  fresh(4);
  assert.ok(spots().length === 0 && street.doors.every((d, i) => d.wait.length === 0 && d.due === +(i >= R)));
  const came = new Map();
  let t = 0;
  for (; t < 60 && stepRun(DT, still); t += DT) {
    street.doors.forEach((d, i) => { if (d.wait.length && !came.has(i)) came.set(i, t); });
    if (Math.round(t / DT) % 5 === 0) check(t);
  }
  assert.ok(came.size === R && new Set(came.values()).size === R && Math.max(...came.values()) < 10, [...came.values()].join());
  assert.ok(t < 20 && spots().length === R);
});

test('four cars leave and four come in at one time', () => {
  fresh(4);
  rests();
  // The next cars are there already.
  for (let t = 0; t < 60 && stepRun(DT, still); t += DT);
  for (let r = 0; r < R; r++) fetch(slot[EXITS[r] + 24]);
  assert.equal(chosen().length, R);
  const side = new Array(R).fill(0);
  let t = 0, most = 0;
  for (; t < 300; t += DT) {
    const moves = stepRun(DT, still);
    if (Math.round(t / DT) % 5 === 0) check(t);
    const goes = street.doors.slice(0, R).filter(d => d.gone >= 0).length, comes = street.doors.slice(R).filter(d => d.phase === 'enter').length;
    most = Math.max(most, goes + comes);
    // A row's new car comes in while its old one drives off.
    for (let r = 0; r < R; r++) if (street.doors[r].phase === 'leave' && street.doors[R + r].phase === 'enter') side[r] += DT;
    street.doors.forEach((d, i) => { if (d.phase === 'enter') assert.ok(gateAt(i - R) === 1 && doorAt(i) === 1); if (d.phase === 'leave') assert.equal(doorAt(i), 1); });
    if (!moves) break;
  }
  // Five cars on the move need three rows at work at one time.
  assert.ok(t < 150 && most >= 5 && side.every(s => s > 2), `${t.toFixed(0)} s, ${most} cars on the move, side by side for ${side.map(s => s.toFixed(1))} s`);
  rests();
});

test('one car alone uses one row', () => {
  fresh(2);
  fetch(100);
  const r = rowOf(100);
  let t = 0;
  for (; t < 300; t += DT) {
    const moves = stepRun(DT, still);
    if (Math.round(t / DT) % 5 === 0) check(t);
    assert.ok(street.doors.every((d, i) => d.phase === 'idle' || i % R === r));
    if (!moves) break;
  }
  assert.ok(t < 150);
  rests();
});

test('two taps wait in a busy row, and the last one counts', () => {
  fresh(3);
  for (const p of [10, 20, 30, 40, 40]) fetch(p);
  assert.deepEqual(chosen(), [10]);
  assert.deepEqual(run.queue, [30, 40]);
  // Another row starts at once.
  fetch(PALLETS - 5);
  assert.equal(chosen().length, 2);
  let t = 0;
  for (; t < 600; t += DT) if (!stepRun(DT, still)) break;
  assert.ok(t < 400 && !run.queue.length);
  rests();
});

test('Slow TV keeps the garage at work, and stops when a hand comes back', () => {
  fresh(5);
  let t = 0, busy = 0, rest = 0, long = 0, out = 0, most = 0;
  for (; t < 1500; t += DT) {
    assert.ok(stepAuto(DT, true));
    const moves = stepRun(DT, () => { out++; });
    if (Math.round(t / DT) % 20 === 0) check(t);
    if (moves) { busy += DT; rest = 0; } else long = Math.max(long, rest += DT);
    most = Math.max(most, chosen().length);
  }
  assert.ok(long < 3.2, `the garage rests for ${long.toFixed(1)} s`);
  assert.ok(out > 40 && most > 4 && busy > 1400, `${out} cars, ${most} pallets at one time`);
  console.log(`# ${out} cars in ${t.toFixed(0)} s, ${most} pallets at one time, longest rest ${long.toFixed(1)} s`);
  let end = 0;
  for (; end < 400; end += DT) { assert.ok(!stepAuto(DT, false)); if (!stepRun(DT, still)) break; }
  assert.ok(end < 300);
  rests(true);
});

await (await import('./carpark-fullness.mjs')).fullness({ fill: (seed, share) => { fill(seed, share); halt(); }, fetch, stepRun, stepAuto, check, seconds: 700, rush: false });
