// Robot car park, the Robot valet field: rows of cars bumper to bumper, and the robots that move the cars in front.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/field/site.ts');
const { site } = await import('../carpark/src/site.ts');
const { alone, carOn } = await import('../carpark/src/lot.ts');
const { BANKS, CABINS, CELL, CELLS, cellX, cellZ, colOf, DEEP, HANDS, HOLDERS, INS, kindOf, LANE, OUTS, PLACES, ROBOTS, rowOf, SPARE } = await import('../carpark/src/field/dims.ts');
const { ends, inFront, room, spread } = await import('../carpark/src/field/yard.ts');
const { PACE, runTime } = await import('../carpark/src/field/traffic.ts');
const run = await import('../carpark/src/field/run.ts');
const { doorAt, street } = await import('../carpark/src/street.ts');
const { lane, IN, OUT, place } = await import('../carpark/src/lane.ts');
const { fetch, fill, home, placeOf, placesFor, stepAuto, stepRun } = run;

const DT = 0.05, still = () => {}, L = 4.9, W = 2.3;
const near = (a, b, l, w) => Math.abs(a.x - b.x) < l && Math.abs(a.z - b.z) < w;
const seeded = seed => { let s = seed; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
// The rules that hold at every moment.
function check(t) {
  const { robots } = run.works;
  for (const [i, r] of robots.entries()) for (const o of robots.slice(0, i)) assert.ok(!near(r, o, L, W), `two robots touch at ${t.toFixed(1)} s`);
  for (const [i, r] of robots.entries()) {
    if (carOn[HANDS + i] < 0) continue;
    for (let p = 0; p < HANDS; p++) if (carOn[p] >= 0) assert.ok(!near(placeOf(p), r, L, W), `a car touches the one on holder ${p} at ${t.toFixed(1)} s`);
  }
  // A cabin's door is open while a car drives, and no robot with a car is in the cabin then.
  for (const [d, o] of street.doors.entries()) if (o.phase === 'leave' || o.phase === 'enter') {
    assert.equal(doorAt(d), 1);
    const at = { x: cellX(colOf(CELLS[OUTS + d])), z: cellZ(rowOf(CELLS[OUTS + d])) };
    assert.ok(!robots.some((r, i) => (d >= CABINS.length || carOn[HANDS + i] >= 0) && near(r, at, L, W)), `a robot is in the way at ${t.toFixed(1)} s`);
  }
}
const until = (most, stop) => { let t = 0; for (; t < most && !stop?.(t); t += DT) { const moves = stepRun(DT, still); if (Math.round(t / DT) % 3 === 0) check(t); if (!stop && !moves) break; } return t; };
const rest = () => { const t = until(900); assert.ok(t < 890, 'the field comes to rest'); return t; };

test('the field has a holder for each place, cabin and robot', () => {
  assert.equal(PLACES, 84);
  assert.equal(new Set(CELLS).size, HANDS);
  assert.equal(HOLDERS, site.pallets);
  assert.ok(CELLS.every((i, p) => kindOf(i) === (p < OUTS ? 'place' : p < INS ? 'out' : 'in')));
  assert.ok(L < CELL && W < LANE);
});
test('a row: its ends, its room and the cars in front', () => {
  const bank = s => [...s].map(c => c === 'x');
  assert.deepEqual(ends(bank('..xx..')).map(o => o.n), [1, 4]);
  assert.deepEqual(ends(bank('......')).map(o => o.n), [2, 3]);
  assert.deepEqual(ends(bank('xxxxxx')), []);
  assert.deepEqual([bank('..xx..'), bank('......'), bank('x.....')].map(room), [4, 6, 5]);
  const all = () => true, none = () => false;
  assert.deepEqual(inFront(1, all, none), [0]);
  assert.deepEqual(inFront(4, all, none), [5]);
  assert.deepEqual(inFront(2, all, none), [0, 1]);
  assert.deepEqual(inFront(3, n => n < 5, none), [4]);
  const full = spread(BANKS.length, PLACES - SPARE, 1, seeded(3));
  assert.equal(new Set(full).size, PLACES - SPARE);
});
test('a car deep in a row: the cars in front move first, and it leaves alone', () => {
  fill(1, 1);
  // The third car of a full row has two cars in front of it.
  const b = BANKS.findIndex((_, i) => Array.from({ length: DEEP }, (_, n) => carOn[i * DEEP + n]).every(c => c >= 0)), p = b * DEEP + 2, c = carOn[p], front = [carOn[p - 2], carOn[p - 1]];
  alone.add(p);
  fetch(p);
  let left = 0;
  until(400, t => { if (!left && !carOn.includes(c)) left = t; return left; });
  assert.ok(left > 20 && left < 120, `out after ${left} s`);
  for (const o of front) assert.ok(carOn.includes(o));
  rest();
  assert.equal([...carOn].filter(o => o >= 0).length, PLACES - SPARE - 1);
  for (const o of front) assert.ok(Math.floor(carOn.indexOf(o) / DEEP) !== b);
});
test('a car that comes in does not stand in front of one with an earlier flight, if there is a choice', () => {
  let choices = 0;
  for (let seed = 1; seed < 30; seed++) {
    fill(seed, 0.6);
    const c = carOn[carOn.findIndex(o => o >= 0)];
    home[c] = 600;
    const good = p => [p - 1, p + 1].every(q => q < 0 || Math.floor(q / DEEP) !== Math.floor(p / DEEP) || carOn[q] < 0 || carOn[q] === c || home[carOn[q]] > home[c]), ps = placesFor(c, -1);
    if (!ps.some(good)) continue;
    choices++;
    assert.ok(good(ps[0]), `seed ${seed}: place ${ps[0]}`);
  }
  assert.ok(choices > 20);
});
test('all robots work at one time', () => {
  fill(3, 1);
  const rnd = seeded(5);
  let most = 0, cabins = 0;
  until(600, () => { if (run.works.wants.length < 5) fetch(Math.floor(rnd() * PLACES)); most = Math.max(most, run.works.robots.filter(r => r.c >= 0).length); cabins = Math.max(cabins, street.doors.filter(d => d.phase !== 'idle').length); return false; });
  assert.equal(most, ROBOTS);
  assert.ok(cabins >= 4, `${cabins} doors`);
  rest();
});
test('cars that wait in every row with room do not stop the field', () => {
  for (const seed of [11, 21, 31]) {
    fill(seed, 1);
    const short = BANKS.map((_, b) => Array.from({ length: DEEP }, (_, n) => b * DEEP + n).filter(p => carOn[p] >= 0)).filter(l => l.length && l.length < DEEP);
    for (const l of short) fetch(l[Math.floor(l.length / 2)]);
    rest();
    assert.equal(run.works.wants.length, 0);
  }
});
test('robots with random work never meet and never stop, at every fullness', () => {
  for (const [seed, share] of [[11, 1], [12, 1], [13, 0.6], [14, 0.2]]) {
    fill(seed, share);
    const rnd = seeded(seed);
    let n = 0, last = 0, was = carOn.join();
    const t = until(1200, t => {
      if (run.works.wants.length < 6 && rnd() < 0.05) { const p = Math.floor(rnd() * PLACES); if (rnd() < 0.3) alone.add(p); fetch(p); alone.delete(p); n++; }
      const now = carOn.join();
      if (now !== was) { was = now; last = t; }
      assert.ok(t - last < 90, `the field stands still at ${t.toFixed(0)} s`);
      return false;
    });
    if (process.env.RATE) console.log(`# seed ${seed}: ${n} taps in ${t.toFixed(0)} s, ${[...carOn].filter(c => c >= 0).length} cars`);
    rest();
  }
});
test('the speeds: no car, a car and a van', () => {
  for (const v of [1.3, 2]) assert.ok(Math.abs(runTime(0, 5, 1) / runTime(0, 5, v) - v) < 1e-9);
  assert.ok(PACE.pull * 4 < 0.3 * 9.81, 'an empty robot pulls at less than a third of g');
});
test('each cabin has its own street', () => {
  for (const [k, r] of CABINS.entries()) {
    const out = place(k, lane(k, OUT, 0)), into = place(k + 3, lane(k + 3, IN, 0));
    assert.ok(Math.hypot(out.x - cellX(0), out.z - cellZ(r)) < 1e-9 && Math.hypot(into.x + cellX(0), into.z - cellZ(r)) < 1e-9);
  }
});
test('the lamps: a few at rest, and at work only those over the cars that move', async () => {
  const { due, LAMPS, lampAt, SENSE, wakeAt, wakeTurn, wanted } = await import('../carpark/src/field/sensors.ts');
  const out = new Float32Array(LAMPS), on = () => [...out.keys()].filter(i => out[i]);
  wanted(out, 0, null);
  assert.ok(on().length > 0.1 * LAMPS && on().length < 0.3 * LAMPS);
  assert.ok(wakeAt(1, CELLS[30]) && !wakeAt(2, CELLS[30]) && due(2) === 2 + SENSE.stay);
  wakeTurn(2, -20);
  wanted(out, 3, [lampAt(CELLS[7])]);
  assert.deepEqual(on(), [lampAt(CELLS[7])]);
  wanted(out, 3 + SENSE.trail + 0.1, []);
  assert.deepEqual(on(), []);
});

await (await import('./carpark-fullness.mjs')).fullness({ ...run, check, seconds: 900, most: (PLACES - SPARE) / HOLDERS });
