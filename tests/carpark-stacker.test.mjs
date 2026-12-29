// Robot car park, the Autostacker: belts, four lifts, one line of belts to the street, and the jams.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/stacker/site.ts');
const { site } = await import('../carpark/src/site.ts');
const { alone, carOn } = await import('../carpark/src/lot.ts');
const { AISLE, BAY, BAYS, BELT, CELL, cellX, colOf, COLS, EXIT, floorOf, floorY, HIGH, HOLDERS, LANE, liftOf, LIFTS } = await import('../carpark/src/stacker/dims.ts');
const { PACE, reach, runTime, share, start } = await import('../carpark/src/stacker/belts.ts');
const run = await import('../carpark/src/stacker/run.ts');
const { doorAt, street } = await import('../carpark/src/street.ts');
const { lane, IN, OUT, place } = await import('../carpark/src/lane.ts');
const { fetch, fill, free, placeOf, stepAuto, stepRun } = run;

const DT = 0.05, still = () => {}, L = 4.9, W = 1.96, JAM = PACE.jam;
const seeded = seed => { let s = seed; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
// The rules that hold at every moment.
function check(t) {
  const { trips, lifts, belts } = run.works, at = carOn.reduce((l, c, p) => (c >= 0 ? [...l, { p, ...placeOf(p) }] : l), []);
  for (const a of trips) {
    for (const b of at) if (b.p !== a.p && Math.abs(a.at.y - b.y) < HIGH - 0.6) assert.ok(Math.abs(a.at.x - b.x) >= L || Math.abs(a.at.z - b.z) >= W, `cars on ${a.p} and ${b.p} touch at ${t.toFixed(1)} s`);
    // A car at a lift's shaft stands on the lift.
    if (Math.abs(a.at.z - AISLE) < 0.9 && Math.abs(a.at.x - cellX(LIFTS[a.k])) < CELL - 0.1) assert.ok(Math.abs(lifts[a.k].y - a.at.y) < 1e-3, `a car at an open shaft at ${t.toFixed(1)} s, ${a.stage}`);
    for (const i of a.holds) assert.equal(belts[i], a);
  }
  assert.ok(trips.length <= 16);
  assert.equal(new Set(trips.map(o => o.p)).size, trips.length);
  for (const [d, o] of street.doors.entries()) if (o.phase === 'leave' || o.phase === 'enter') assert.equal(doorAt(d), 1);
}
const until = (most, stop) => { let t = 0; for (; t < most && !stop?.(t); t += DT) { const moves = stepRun(DT, still); if (Math.round(t / DT) % 3 === 0) check(t); if (!stop && !moves) break; } return t; };
// Many jams with no tap take long.
const rest = () => { const t = until(3000); assert.ok(t < 2990, 'the garage comes to rest'); return t; };

test('the building: 96 bays, and each lift serves three columns', () => {
  assert.equal(BAYS, 96);
  assert.equal(HOLDERS, site.pallets);
  for (let c = 0; c < COLS; c++) assert.ok(Math.abs(c - LIFTS[liftOf(c)]) <= 1);
  assert.ok(BELT - AISLE === LANE && AISLE - BAY === LANE && W < LANE && L < CELL);
});
test('a belt: the speeds, the furthest free belt, and a run that stops on its way', () => {
  for (const v of [1.3, 2]) assert.ok(Math.abs(runTime(5, 1) / runTime(5, v) - v) < 1e-9);
  assert.equal(reach(9, 0, () => true), 0);
  assert.equal(reach(9, 0, i => i !== 4), 5);
  assert.equal(reach(9, 0, i => i !== 8), 9);
  const r = start({ x: 0, y: 0, z: 0 }, { x: 5, y: 0, z: 0 }, 1, 0.5);
  assert.ok(Math.abs(share(r, r.time) - 0.5) < 1e-9);
});
test('one car: it goes out on the left, and the next one comes to a free bay', () => {
  PACE.jam = 0;
  for (const b of [0, 13, 95]) {
    fill(1, 1);
    const c = carOn[b];
    fetch(b);
    let left = 0;
    until(400, t => { if (!left && !carOn.includes(c)) left = t; return left; });
    assert.ok(left > 10 && left < 110, `bay ${b}: out after ${left} s`);
    rest();
    assert.ok(carOn[b] >= 0 && carOn[b] !== c);
  }
  PACE.jam = JAM;
});
test('a jam: the car stands askew until a tap frees it, or until the belt frees itself', () => {
  PACE.jam = 1;
  fill(2, 1);
  fetch(40);
  until(60, () => run.works.trips.some(t => t.stuck >= 0));
  const [t] = run.works.trips;
  assert.ok(t.stuck >= 0 && t.skew > 0.5);
  const x = { ...t.at };
  until(5, () => false);
  assert.deepEqual(t.at, x);
  PACE.jam = 0;
  assert.ok(!free(3));
  fetch(t.p);
  assert.ok(t.stuck < 0);
  until(4, () => false);
  assert.notDeepEqual(t.at, x);
  rest();
  // No tap: it goes on by itself.
  PACE.jam = 1;
  fill(3, 1);
  alone.add(50);
  fetch(50);
  rest();
  assert.equal(carOn[50], -1);
  PACE.jam = JAM;
});
test('four lifts work at one time, and cars share the line of belts', () => {
  fill(4, 1);
  let lifts = 0, line = 0;
  const rnd = seeded(4);
  until(600, () => {
    for (const [k, o] of run.works.lifts.entries()) if (!o.queue.length) fetch(COLS * Math.floor(8 * rnd()) + 3 * k + Math.floor(3 * rnd()));
    lifts = Math.max(lifts, run.works.lifts.filter(o => o.trip).length);
    line = Math.max(line, run.works.trips.filter(t => t.at.z === BELT).length);
    return false;
  });
  assert.equal(lifts, 4);
  assert.ok(line >= 3, `${line} cars on the line`);
  rest();
});
test('random work with many jams never stops the garage, and no two cars touch', () => {
  for (const [seed, part, jam] of [[11, 1, 0.05], [12, 1, 0.4], [13, 0.6, 0.05], [14, 0.1, 0.4]]) {
    PACE.jam = jam;
    fill(seed, part);
    const rnd = seeded(seed);
    let last = 0, n = 0, was = carOn.join();
    until(1500, t => {
      if (rnd() < 0.02) { const b = Math.floor(rnd() * BAYS); if (rnd() < 0.3) alone.add(b); fetch(b); alone.delete(b); n++; }
      const now = carOn.join();
      if (now !== was) { was = now; last = t; }
      assert.ok(t - last < 200, `the garage stands still at ${t.toFixed(0)} s`);
      return false;
    });
    if (process.env.RATE) console.log(`# seed ${seed}: ${n} taps, ${[...carOn].filter(c => c >= 0).length} cars`);
    rest();
  }
  PACE.jam = JAM;
});
test('each end of the line has its own street', () => {
  const out = place(0, lane(0, OUT, 0)), into = place(1, lane(1, IN, 0));
  assert.ok(Math.hypot(out.x - cellX(0), out.z - BELT) < 1e-9 && Math.hypot(into.x - cellX(COLS - 1), into.z - BELT) < 1e-9);
  assert.ok(floorY(0) > 4 && floorOf(95) === 7 && colOf(95) === 11 && EXIT === BAYS);
});
test('the lamps: a few at rest, and at work only those over the cars that move', async () => {
  const { due, LAMPS, SENSE, wakeAt, wakeTurn, wanted } = await import('../carpark/src/stacker/sensors.ts');
  const out = new Float32Array(LAMPS), on = () => [...out.keys()].filter(i => out[i]);
  wanted(out, 0, null);
  assert.ok(on().length > 0.1 * LAMPS && on().length < 0.3 * LAMPS);
  assert.ok(wakeAt(1, 40) && !wakeAt(2, 40) && due(2) === 2 + SENSE.stay);
  wakeTurn(2, -20);
  wanted(out, 3, [7]);
  assert.deepEqual(on(), [7]);
  wanted(out, 3 + SENSE.trail + 0.1, []);
  assert.deepEqual(on(), []);
});

await (await import('./carpark-fullness.mjs')).fullness({ ...run, check, seconds: 900, most: BAYS / HOLDERS });
