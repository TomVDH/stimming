// Robot car park: rush hour on the Tower.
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
const { driveAt, goneAt, street, waitAt } = await import('../carpark/src/street.ts');
const { fetch, halt, layout, moving, stepRun } = await import('../carpark/src/tower/run.ts');
const { nearDoors, rushOn, startRush, stepRush, stopRush } = await import('../carpark/src/tower/rush.ts');
const { anyCar } = await import('../carpark/src/tower/auto.ts');

const DT = 0.05, LINE = site.line;
const fresh = (seed, share) => { fill(seed, share); halt(); stopRush(); };
let slow = 0;
const step = () => { const t = performance.now(); stepRush(); const moves = stepRun(DT, () => {}); slow = Math.max(slow, performance.now() - t); return moves; };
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

test('a line comes to each way in, and the tower empties it', () => {
  for (const seed of [3, 8, 21]) {
    fresh(seed);
    startRush();
    assert.ok(rushOn());
    let t = 0, out = 0, longest = 0, near = 0, was = [];
    for (; t < 1800; t += DT) {
      const moves = step();
      if (Math.round(t / DT) % 10 === 0) check(t);
      longest = Math.max(longest, ...street.doors.map(d => d.wait.length));
      if (nearDoors().length) near += DT;
      const now = street.doors.slice(0, R).map(d => +(d.phase === 'leave'));
      now.forEach((v, i) => { if (v && !was[i]) out++; });
      was = now;
      if (!moves) break;
    }
    assert.ok(t < 600, `the rush ends: ${t.toFixed(0)} s`);
    assert.equal(longest, LINE + 1);
    assert.equal(out, R * LINE);
    assert.ok(!rushOn() && !moving() && near > 30);
    assert.ok(street.doors.every((d, i) => d.wait.length === +(i >= R) && d.phase === 'idle') && bare().length === R);
    console.log(`# ${out} cars in ${t.toFixed(0)} s: ${(out / t * 3600).toFixed(0)} an hour, near ${near.toFixed(0)} s, slowest step ${slow.toFixed(0)} ms`);
  }
});

test('a rush fills an empty tower, and ends in a tower of any fullness', () => {
  for (const [seed, share] of [[2, 0], [6, 0.03], [7, 0.5], [9, 0.95]]) {
    fresh(seed, share);
    const was = PALLETS - bare().length;
    startRush();
    let t = 0;
    for (; t < 900; t += DT) { const moves = step(); if (Math.round(t / DT) % 20 === 0) check(t); if (!moves) break; }
    const now = PALLETS - bare().length;
    console.log(`# ${was} cars to ${now} in ${t.toFixed(0)} s`);
    assert.ok(t < 600 && !rushOn() && !moving());
    if (!share) assert.equal(now, R * LINE);
    if (share > 0.4) assert.equal(now, was);
  }
});

test('taps and new rushes at any time never stop the tower', () => {
  fresh(5);
  let t = 0;
  for (; t < 6000; t += DT) {
    if (t < 4500 && Math.random() < DT / 12) fetch(anyCar());
    if (t < 4500 && Math.random() < DT / 200) startRush();
    if (!step() && t > 4500) break;
    if (Math.round(t / DT) % 50 === 0) check(t);
  }
  assert.ok(t < 5999 && !rushOn() && bare().length === R);
});
