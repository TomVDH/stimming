// Robot car park, the glass silo: the lift's trips, which one comes first, and the two doors.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/silo/site.ts');
const { site: { cars: CARS } } = await import('../carpark/src/site.ts');
const { carOn } = await import('../carpark/src/lot.ts');
const { CAR, EMPTY } = await import('../carpark/src/pace.ts');
const { DOORS, place, REACH, TABLES } = await import('../carpark/src/lane.ts');
const { ARM, CELL, DOOR_BAY, FIRST, levelY, PALLETS, RING, SLOTS, STEP } = await import('../carpark/src/silo/dims.ts');
const { first, goShare, goTime, makeRing, nearest, NONE, stopOf, swing, trip } = await import('../carpark/src/silo/lift.ts');
const run = await import('../carpark/src/silo/run.ts');
const { doorAt, street } = await import('../carpark/src/street.ts');
const { fetch, fill, K, R, stepAuto, stepRun, Y } = run;

const DT = 0.05, still = () => {};

test('a turn takes the short way round', () => {
  assert.equal(swing(15, 3), 4);
  assert.equal(swing(3, 13), -6);
  assert.equal(swing(4, 4), 0);
  for (let a = 0; a < RING; a++) for (let b = 0; b < RING; b++) {
    const s = swing(a, b);
    assert.ok(Math.abs(s) <= RING / 2 && (a + s - b) % RING === 0);
  }
});

test('the lift rises and turns at the same time, and stops at the right cell', () => {
  const a = { l: -1, k: 4 }, b = { l: 15, k: 12 }, [m] = trip(0, a, b, a);
  // The lift has no pallet yet, so it takes half the time.
  assert.equal(m.t1, goTime(a, b) / 2);
  let was = { up: 0, round: 0 }, both = false;
  for (let t = 0; t <= m.t1; t += DT) {
    const s = goShare(m, t);
    assert.ok(s.up >= was.up && s.round >= was.round && s.up <= 1 && s.round <= 1);
    if (s.up > was.up && s.round > was.round) both = true;
    was = s;
  }
  assert.ok(both);
  const end = goShare(m, m.t1);
  assert.ok(Math.abs(end.up - 1) < 1e-9 && Math.abs(end.round - 1) < 1e-9);
});

test('the lift and its pallets move at the speed of their load', () => {
  const a = { l: -1, k: 4 }, b = { l: 15, k: 12 }, [go, , back] = trip(0, a, b, a), stays = trip(0, b, b, a);
  for (const pace of [EMPTY, CAR]) {
    const slow = trip(0, a, b, a), fast = trip(0, a, b, a, pace);
    for (const [n, s] of fast.entries()) assert.ok(Math.abs((s.t1 - s.t0) * (n ? pace : 1) - (slow[n].t1 - slow[n].t0)) < 1e-9);
  }
  assert.ok(Math.abs((back.t1 - back.t0) - 2 * (go.t1 - go.t0)) < 1e-9);
  // The lift stands at the pallet, so its one ride is with it.
  assert.equal(stays[0].kind, 'take');
  assert.ok(Math.abs(stays[1].t1 - stays[1].t0 - goTime(b, a)) < 1e-9);
});

test('the nearest trip comes first, and a new car goes to the free cell on the way', () => {
  const near = { from: { l: 2, k: 5 } }, far = { from: { l: 14, k: 12 } };
  assert.equal(first({ l: 1, k: 4 }, [far, near]), near);
  assert.equal(first({ l: 1, k: 4 }, []), null);
  const slot = makeRing(3), door = { l: -1, k: 4 }, i = nearest(slot, door, null);
  assert.equal(slot[i], NONE);
  slot.forEach((p, j) => { if (p === NONE) assert.ok(goTime(door, stopOf(j)) >= goTime(door, stopOf(i))); });
});

test('each door has its own street, on its own side', () => {
  for (const [d, k] of DOOR_BAY.entries()) {
    // The pallet at the door, the door and the turntable stand in one line.
    const bay = place(d, { x: DOORS[d].x + REACH, z: 0, h: Math.PI });
    assert.ok(Math.abs(bay.x - CELL * Math.sin(k * STEP)) < 1e-6 && Math.abs(bay.z - CELL * Math.cos(k * STEP)) < 1e-6);
    assert.ok(Math.sign(TABLES[d].x) === Math.sign(bay.x) && Math.abs(TABLES[d].x) > Math.abs(bay.x));
  }
});

// The rules that hold at every moment.
function check(t) {
  const { silo } = run;
  const cars = [...carOn, ...street.away, ...street.doors.flatMap(d => [d.drive, d.gone, ...d.wait.map(w => w.c)])].filter(c => c >= 0);
  assert.equal(new Set(cars).size, CARS);
  assert.equal(cars.length, CARS);
  for (const [d, b] of silo.bays.entries()) if (doorAt(d) > 0.99) {
    // A door is open only for a pallet at it, or on its last metres.
    assert.ok(b.p >= 0 && K[b.p] === DOOR_BAY[d] && Y[b.p] === 0 && R[b.p] > ARM, `door ${d} at ${t}`);
  }
  if (silo.load >= 0) assert.ok(Math.abs(Y[silo.load] - silo.y) < 1e-4 && R[silo.load] < CELL);
  // No two pallets share a cell. One pallet at most is out of its cell.
  const at = new Set();
  let out = 0;
  for (let p = 0; p < PALLETS; p++) {
    if (R[p] < CELL - 1e-3) { out++; continue; }
    const id = `${K[p]}/${Y[p].toFixed(2)}`;
    assert.ok(!at.has(id), `${id} at ${t}`);
    at.add(id);
  }
  assert.ok(out <= 1, `${out} at ${t}`);
}

test('two taps go to two doors, and every car comes back to rest', () => {
  fill(4);
  fetch(7); fetch(121);
  let t = 0, both = false;
  for (; t < 600; t += DT) {
    const moves = stepRun(DT, still);
    if (Math.round(t / DT) % 5 === 0) check(t);
    if (run.silo.bays.every(b => b.mode !== 'free')) both = true;
    if (!moves) break;
  }
  assert.ok(both && t > 60 && t < 400, `${t}`);
  const { slot, bays } = run.silo;
  assert.ok(!carOn.includes(-1) && bays.every(b => b.mode === 'free'));
  assert.equal([...slot].filter(p => p >= 0).length, PALLETS);
  slot.forEach((p, i) => { if (p >= 0) { const s = stopOf(i); assert.ok(R[p] === Math.fround(CELL) && K[p] === s.k && Math.abs(Y[p] - levelY(s.l)) < 1e-4); } });
});

test('two taps wait at most, and the last one counts', () => {
  fill(5);
  fetch(3); stepRun(DT, still);
  for (const p of [9, 12, 15, 15]) fetch(p);
  assert.deepEqual(run.silo.queue, [12, 15]);
});

test('Slow TV works the silo without end', () => {
  fill(6);
  let n = 0;
  for (let t = 0; t < 3600; t += DT) { stepAuto(DT, true); stepRun(DT, () => { n++; }); if (Math.round(t / DT) % 100 === 0) check(t); }
  if (process.env.RATE) console.log(n, 'cars an hour');
  assert.ok(n > 30, `${n} cars an hour`);
  assert.equal(SLOTS - PALLETS, 16);
});

test('a few lamps rest, a walk wakes the bays that look at you, and work lights only its own cells', async () => {
  const { due, LAMPS, lampOfSlot, SENSE, sleep, stands, wakeCell, wakeTurn, wanted } = await import('../carpark/src/silo/sensors.ts');
  const out = new Float32Array(LAMPS), doors = DOOR_BAY.map(k => [k, false]), on = () => [...out.keys()].filter(i => stands(i) && out[i] > 0);
  sleep();
  wanted(out, 100, null, doors);
  const rest = on().length;
  assert.ok(rest > 15 && rest < 45, `${rest}`);
  assert.ok(wakeCell(100, 6, 8));
  assert.equal(due(100), 100 + SENSE.stay);
  assert.ok(wakeTurn(100, 180) && !wakeTurn(100, -180));
  wanted(out, 100, null, doors);
  assert.ok([...out.keys()].every(i => !stands(i) || i % RING !== 8 || out[i] === 1));
  const cell = lampOfSlot(37);
  wanted(out, 200, [cell], doors);
  assert.deepEqual(on(), [cell]);
  assert.equal(cell % RING, FIRST + 37 % 11);
});

await (await import('./carpark-fullness.mjs')).fullness({ ...run, check });
