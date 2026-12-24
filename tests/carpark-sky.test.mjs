// Robot car park, the Sky garage: a car and its owner in two lifts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/sky/site.ts');
const { site } = await import('../carpark/src/site.ts');
const { alone, carOn } = await import('../carpark/src/lot.ts');
const { AHEAD, CORE, FACE, FLATS, FLOORS, HIGH, levelOf, levelY, LIFT, ROOM, sideOf, signOf, turnOf, WALL } = await import('../carpark/src/sky/dims.ts');
const { schedule, trip, turnAt } = await import('../carpark/src/sky/lift.ts');
const { besideCar, home, spotOf } = await import('../carpark/src/sky/people.ts');
const run = await import('../carpark/src/sky/run.ts');
const { doorAt, street } = await import('../carpark/src/street.ts');
const { lane, IN, OUT, place } = await import('../carpark/src/lane.ts');
const { fetch, fill, headOf, stepAuto, stepRun, TURN, wings, X, Y } = run;

const DT = 0.05, still = () => {};
const seeded = seed => { let s = seed; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
// The rules that hold at every moment.
function check(t) {
  for (const [s, w] of wings.entries()) {
    for (let p = s; p < FLATS; p += 2) {
      // A pallet goes into its room only level with it, and turned to it.
      if (X[p] < LIFT - 1e-3) assert.ok(TURN[p] === 1 && Math.abs(Y[p] - levelY(levelOf(p))) < 1e-4, `pallet ${p} at ${t.toFixed(1)} s`);
      if (p !== w.load && X[p] > ROOM + 1e-3) assert.ok(Math.abs(w.y - Y[p]) < 1e-4, `pallet ${p} slides with no lift at ${t.toFixed(1)} s`);
    }
    if (w.y > 0.01) assert.ok(!['leave', 'enter'].includes(street.doors[s].phase) && !['leave', 'enter'].includes(street.doors[2 + s].phase));
    if (w.y < 0.01) assert.ok(w.turn === 0);
    for (const o of w.people) {
      assert.equal(home[o.p], 0);
      // A person between two floors stands in the lift.
      if (Math.abs(o.x) < WALL.core) assert.ok(o.leg === 'wait' || Math.abs(o.y - w.cabin.y) < 1e-6 || o.leg === 'last' || o.leg === 'lift');
      if (o.leg === 'ride') assert.ok(Math.abs(Math.abs(o.x) - CORE) < 1e-6 && Math.abs(o.y - w.cabin.y) < 0.6);
    }
  }
  for (const [d, o] of street.doors.entries()) if (o.phase === 'leave' || o.phase === 'enter') assert.equal(doorAt(d), 1);
}
const until = (most, stop) => { let t = 0; for (; t < most && !stop?.(t); t += DT) { const moves = stepRun(DT, still); if (Math.round(t / DT) % 3 === 0) check(t); if (!stop && !moves) break; } return t; };
const rest = () => { const t = until(900); assert.ok(t < 890, 'the tower comes to rest'); return t; };

test('the tower: each flat has one room for a car', () => {
  assert.equal(FLATS, 2 * FLOORS);
  assert.equal(site.pallets, FLATS);
  // The pallet can turn in the shaft, and it fits in the room.
  const half = Math.hypot(5.3, 2.44) / 2;
  assert.ok(half < (WALL.side - WALL.room) / 2 && half < FACE && WALL.room - WALL.living > 5.4 && HIGH > 2.6);
  for (let p = 0; p < FLATS; p++) { const { x, z } = spotOf(p); assert.ok(Math.abs(x) > WALL.core + 0.3 && Math.abs(x) < WALL.living - 0.3 && Math.abs(z) < FACE); }
});
test('a trip: the pallet goes home, the next one comes down, and the lift turns it on the way', () => {
  assert.deepEqual(trip(-1, 6, 9).map(s => s.kind), ['ride', 'put', 'ride', 'take', 'ride']);
  assert.deepEqual(trip(4, -1, 9).map(s => s.kind), ['take', 'ride']);
  assert.ok(turnAt(-1, 5, 0) === 0 && turnAt(-1, 5, 1) === 1 && turnAt(5, -1, 1) === 0 && turnAt(3, 5, 0.5) === 1);
  assert.ok(headOf(0, 0) === AHEAD && headOf(1, 1) === turnOf(1));
  for (const v of [1.3, 2]) { const at = pace => schedule([{ kind: 'ride', from: 2, to: 8 }], () => pace, 1)[0].t1; assert.ok(Math.abs(at(1) / at(v) - v) < 1e-9); }
});
test('the car leaves when its owner is there, and the next driver goes up to the flat', () => {
  fill(1, 1);
  for (const p of [0, 7, 20]) {
    const c = carOn[p], w = wings[sideOf(p)];
    assert.equal(home[p], 1);
    fetch(p);
    let left = 0, met = false;
    until(300, t => {
      const d = street.doors[sideOf(p)];
      if (d.phase === 'bring' && w.mode === 'hold' && w.people.some(o => o.out && o.leg === 'there')) met = true;
      if (!left && !carOn.includes(c)) { left = t; assert.equal(w.people.filter(o => o.out).length, 0); }
      return left;
    });
    assert.ok(left > 10 && left < 90, `flat ${p}: out after ${left} s`);
    assert.equal(home[p], 0);
    rest();
    assert.ok(home[p] === 1 && carOn[p] >= 0 && carOn[p] !== c && X[p] === ROOM);
  }
});
test('a car that only leaves takes its owner along, and the flat stays empty', () => {
  fill(2, 1);
  alone.add(9);
  fetch(9);
  rest();
  assert.ok(carOn[9] === -1 && home[9] === 0 && !wings[1].people.length);
  fetch(9);
  rest();
  assert.ok(carOn[9] >= 0 && home[9] === 1);
});
test('both sides work at one time, and each race has a winner', () => {
  fill(3, 1);
  const wins = { car: 0, owner: 0 };
  let both = 0;
  for (const p of [2, 4, 21, 19]) fetch(p);
  const seen = new Set();
  until(900, () => {
    if (wings.every(w => w.mode !== 'rest')) both++;
    for (const w of wings) for (const o of w.people) if (!o.out && !seen.has(o)) { if (o.leg === 'last' && Math.abs(o.x) > 4 && X[o.p] > ROOM) { wins.owner++; seen.add(o); } else if (X[o.p] === ROOM && w.p !== o.p) { wins.car++; seen.add(o); } }
    return wings.every(w => w.mode === 'rest' && !w.queue.length && !w.people.length);
  });
  assert.ok(both > 100 && wins.car + wins.owner >= 1, JSON.stringify(wins));
  rest();
});
test('random work ends well, at every fullness, and a home has its owner', () => {
  for (const [seed, part] of [[11, 1], [12, 0.6], [13, 0.1]]) {
    fill(seed, part);
    const rnd = seeded(seed);
    until(1500, () => { if (rnd() < 0.02) { const p = Math.floor(rnd() * FLATS); if (rnd() < 0.3) alone.add(p); fetch(p); } return false; });
    rest();
    for (let p = 0; p < FLATS; p++) assert.equal(home[p], +(carOn[p] >= 0), `flat ${p}`);
  }
});
test('each side has a street in front and one at the back', () => {
  for (const s of [0, 1]) {
    const out = place(s, lane(s, OUT, 0)), into = place(2 + s, lane(2 + s, IN, 0));
    for (const o of [out, into]) assert.ok(Math.hypot(o.x - signOf(s) * LIFT, o.z) < 1e-9);
    assert.ok(place(s, lane(s, OUT, 20)).z > FACE + 10 && Math.abs(besideCar(s).x) < LIFT - 1.3);
  }
});
test('the lamps: a home with its owner, and at work only the rooms of the asked cars', async () => {
  const { due, LAMPS, SENSE, wakeAt, wakeTurn, wanted } = await import('../carpark/src/sky/sensors.ts');
  const out = new Float32Array(LAMPS), on = (a, b) => [...out.keys()].slice(a, b).filter(i => out[i]), all = new Array(FLATS).fill(1), none = new Array(FLATS).fill(0);
  wanted(out, 0, () => null, all);
  assert.ok(on(0, FLATS).length > 2 && on(0, FLATS).length < 0.5 * FLATS && on(FLATS, 2 * FLATS).length > 0.4 * FLATS);
  assert.ok(wakeAt(1, 8) && !wakeAt(2, 8) && due(2) === 2 + SENSE.stay);
  wakeTurn(2, -20);
  wanted(out, 100, s => (s ? [] : [4]), none);
  assert.deepEqual(on(0), [4, 2 * FLATS, 2 * FLATS + 1]);
});

await (await import('./carpark-fullness.mjs')).fullness({ ...run, check, seconds: 900 });
