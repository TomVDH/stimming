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
const { EXITS } = await import('../carpark/src/tower/dims.ts');
const { fill, park } = await import('../carpark/src/tower/park.ts');
const { driveAt, goneAt, street, waitAt } = await import('../carpark/src/street.ts');
const { fetch, halt, run, stepRun } = await import('../carpark/src/tower/run.ts');
const { nearDoors, rushOn, startRush, stepRush, stopRush } = await import('../carpark/src/tower/rush.ts');
const { anyCar } = await import('../carpark/src/tower/auto.ts');

const DT = 0.05, LINE = site.line;
const fresh = seed => { halt(); stopRush(); fill(seed); };
const step = () => { stepRush(); return stepRun(DT, () => {}); };
// Every car is in one place, and the cars on the street keep apart.
function check(t) {
  const cars = [...carOn, ...street.away, ...street.doors.flatMap(d => [d.drive, d.gone, ...d.wait.map(w => w.c)])].filter(c => c >= 0);
  assert.equal(cars.length, site.cars);
  assert.equal(new Set(cars).size, site.cars);
  street.doors.forEach((d, i) => { if (d.p >= 0) assert.equal(park.grid.slot[EXITS[i]], d.p); });
  const on = street.doors.flatMap((d, i) => [d.drive >= 0 && driveAt(i), d.gone >= 0 && goneAt(i), ...waitAt(i).map(w => w.spot)]).filter(Boolean);
  for (let i = 0; i < on.length; i++) for (let j = 0; j < i; j++) {
    const x = Math.abs(on[i].x - on[j].x), z = Math.abs(on[i].z - on[j].z);
    assert.ok(Math.hypot(x, z) > 4.6 || z > 2.4, `two cars touch at ${t.toFixed(1)} s`);
  }
}

test('a line comes to both doors, and the tower empties it', () => {
  for (const seed of [3, 8, 21]) {
    fresh(seed);
    startRush();
    assert.ok(rushOn());
    let t = 0, out = 0, longest = 0, near = 0, was = [0, 0];
    for (; t < 1800; t += DT) {
      const moves = step();
      check(t);
      longest = Math.max(longest, ...street.doors.map(d => d.wait.length));
      if (nearDoors().length) near += DT;
      const now = street.doors.map(d => +(d.phase === 'leave'));
      now.forEach((v, i) => { if (v && !was[i]) out++; });
      was = now;
      if (!moves) break;
    }
    assert.ok(t < 1200, `the rush ends: ${t.toFixed(0)} s`);
    assert.equal(longest, LINE + 1);
    assert.equal(out, 2 * LINE);
    assert.ok(!rushOn() && !run.busy && near > 30);
    assert.ok(street.doors.every(d => d.wait.length === 1 && d.phase === 'idle') && !carOn.includes(-1));
    console.log(`# ${out} cars in ${t.toFixed(0)} s: ${(out / t * 3600).toFixed(0)} an hour, near ${near.toFixed(0)} s`);
  }
});

test('taps and new rushes at any time never stop the tower', () => {
  fresh(5);
  let t = 0;
  for (; t < 6000; t += DT) {
    if (t < 4500 && Math.random() < DT / 25) fetch(anyCar());
    if (t < 4500 && Math.random() < DT / 200) startRush();
    if (!step() && t > 4500) break;
    check(t);
  }
  assert.ok(t < 5999 && !rushOn() && !carOn.includes(-1));
});
