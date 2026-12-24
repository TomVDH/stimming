// Robot car park, the screw tower: the turn, the order of the stops, and the two doors.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/screw/site.ts');
const { site: { cars: CARS } } = await import('../carpark/src/site.ts');
const { carOn } = await import('../carpark/src/lot.ts');
const { DOORS, place, REACH } = await import('../carpark/src/lane.ts');
const { CELL, CELLS, COIL, DOOR_BAY, FOOT, HEAD, PALLETS, PIT, RING, RISE, STEP } = await import('../carpark/src/screw/dims.ts');
const { atStop, bayOf, cellOf, heightOf, nextStop, turnShare, turnTime, twin } = await import('../carpark/src/screw/turn.ts');
const run = await import('../carpark/src/screw/run.ts');
const { doorAt, street } = await import('../carpark/src/street.ts');
const { fetch, fill, stepAuto, stepRun } = run;

const DT = 0.05, still = () => {};

test('a turn eases in and out, and ends at its cell', () => {
  for (const d of [1, -7, 63]) {
    const own = turnTime(0, d);
    let was = 0;
    for (let t = 0; t <= own; t += DT) { const u = turnShare(d, t, own); assert.ok(u >= was && u <= 1); was = u; }
    assert.ok(Math.abs(turnShare(d, own, own) - 1) < 1e-9);
  }
});

test('each cell stays on one spiral line while the tower turns', () => {
  for (const p of [0, 40, 64, 127]) for (let pos = 0; pos < CELLS; pos += 0.7) {
    const line = heightOf(p, pos) - bayOf(p, pos) * RISE, old = heightOf(p, 0) - bayOf(p, 0) * RISE;
    assert.ok(Math.abs(line - old) < 1e-9);
  }
  // The two ramps lie one coil apart on every side.
  assert.ok(Math.abs(RISE * RING / 2 - COIL) < 1e-9);
});

test('a pallet stands at its own door at street level, in line with its turntable', () => {
  for (const [d, k] of DOOR_BAY.entries()) {
    const p = d * CELLS + 17;
    assert.equal(bayOf(p, 17), k);
    assert.equal(heightOf(p, 17), 0);
    const bay = place(d, { x: DOORS[d].x + REACH, z: 0, h: Math.PI });
    assert.ok(Math.abs(bay.x - CELL * Math.sin(k * STEP)) < 1e-6 && Math.abs(bay.z - CELL * Math.cos(k * STEP)) < 1e-6);
  }
  assert.equal(cellOf(twin(17)), 17);
  assert.equal(twin(twin(90)), 90);
});

test('the tower stays over the floor of the pit, and its top clears the street', () => {
  assert.ok(FOOT - (CELLS - 1) * RISE > PIT + 1);
  assert.ok(HEAD - (CELLS - 1) * RISE > 2);
});

test('the shortest turn comes first, and a car across the tower shares the stop', () => {
  assert.equal(nextStop(20, [3, CELLS + 25]), 25);
  assert.deepEqual(atStop(25, [3, 25, CELLS + 25]), [25, CELLS + 25]);
});

// The rules that hold at every moment.
function check(t) {
  const { screw } = run;
  const cars = [...carOn, ...street.away, ...street.doors.flatMap(d => [d.drive, d.gone, ...d.wait.map(w => w.c)])].filter(c => c >= 0);
  assert.equal(new Set(cars).size, CARS);
  assert.equal(cars.length, CARS);
  assert.ok(screw.pos >= 0 && screw.pos <= CELLS - 1);
  for (const [d, b] of screw.bays.entries()) {
    // A door is wide open only with its pallet there.
    if (doorAt(d) > 0.99) assert.ok(b.p >= 0 && Math.abs(cellOf(b.p) - screw.pos) < 0.01, `door ${d} at ${t}`);
    // No car leaves through a shut door.
    if (street.doors[d].phase === 'leave') assert.ok(doorAt(d) > 0.9, `door ${d} at ${t}`);
    if (screw.time > 0 && screw.t < 1) assert.ok(doorAt(d) < 0.01, `door ${d} still open at ${t}`);
  }
}
const until = (most) => { let t = 0; for (; t < most; t += DT) { const moves = stepRun(DT, still); check(t); if (!moves) break; } return t; };

test('two taps across the tower leave at one stop', () => {
  fill(0);
  fetch(50); fetch(twin(50));
  let both = false;
  for (let t = 0; t < 400; t += DT) { const moves = stepRun(DT, still); check(t); if (run.screw.bays.every(b => b.p >= 0)) both = true; if (!moves) break; }
  assert.ok(both && run.screw.pos === 50 && !carOn.includes(-1));
});

test('two taps far apart take two stops, the near one first', () => {
  fill(0);
  fetch(60); fetch(CELLS + 20);
  const stops = [];
  for (let t = 0; t < 600; t += DT) { const moves = stepRun(DT, still); check(t); const { pos, time } = run.screw; if (!time && stops.at(-1) !== pos) stops.push(pos); if (!moves) break; }
  assert.deepEqual(stops, [20, 60]);
  assert.ok(!carOn.includes(-1) && run.screw.bays.every(b => b.p < 0));
});

test('a tap for a car that already stands at a door needs no turn', () => {
  fill(0);
  fetch(24);
  const t = until(200);
  assert.ok(run.screw.pos === 24 && t > 15 && t < 60, `${t}`);
});

test('a tap late in a turn still gives its door the time to open', () => {
  for (const late of [1.5, 0.5, 0.1]) {
    fill(0);
    fetch(30);
    let tapped = false, both = false;
    for (let t = 0; t < 400; t += DT) {
      const { time, t: at } = run.screw;
      if (!tapped && time && time - at < late) { fetch(twin(30)); tapped = true; }
      const moves = stepRun(DT, still);
      check(t);
      if (run.screw.bays.every(b => b.p >= 0)) both = true;
      if (!moves) break;
    }
    assert.ok(tapped && both && run.screw.pos === 30);
  }
});

test('the lamps stay with the asked cars between two stops', () => {
  fill(0);
  fetch(30); fetch(40);
  for (let t = 0; t < 600; t += DT) { const waits = run.screw.queue.length; assert.ok(!waits || run.litFor()?.length, `${t}`); if (!stepRun(DT, still)) break; }
  assert.equal(run.litFor(), null);
});

test('two taps wait at most, and the last one counts', () => {
  fill(0);
  fetch(3); for (let i = 0; i < 20; i++) stepRun(DT, still);
  for (const p of [9, 12, 15, 15]) fetch(p);
  assert.deepEqual(run.screw.queue, [12, 15]);
});

test('Slow TV works the screw without end', () => {
  fill(6);
  let n = 0;
  for (let t = 0; t < 3600; t += DT) { stepAuto(DT, true); stepRun(DT, () => { n++; }); check(t); }
  if (process.env.RATE) console.log(n, 'cars an hour');
  assert.ok(n > 50, `${n} cars an hour`);
});

test('a few lamps rest, a turn of the view wakes the bays that look at you, and work lights only its own cells', async () => {
  const { due, LAMPS, SENSE, sleep, wakeCell, wakeTurn, wanted } = await import('../carpark/src/screw/sensors.ts');
  const out = new Float32Array(LAMPS), on = () => [...out.keys()].filter(i => out[i] > 0);
  sleep();
  wanted(out, 100, null);
  assert.ok(on().length > 15 && on().length < 45);
  assert.ok(wakeCell(100, 30));
  assert.equal(due(100), 100 + SENSE.stay);
  sleep(); wakeCell(100, 30); wanted(out, 100, null);
  for (const i of [29, 30, 31]) assert.equal(out[i], 1);
  sleep();
  assert.ok(wakeTurn(100, 0, 10) && !wakeTurn(100, 360, 10));
  wanted(out, 200, [5, 69]);
  assert.deepEqual(on(), [5, 69]);
  assert.ok(PALLETS === LAMPS);
});

await (await import('./carpark-fullness.mjs')).fullness({ ...run, check });
