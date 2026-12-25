// Robot car park, the Pencil towers: three slim towers, and lift trips that do two jobs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/pencil/site.ts');
const { site } = await import('../carpark/src/site.ts');
const { alone, carOn, tonnes } = await import('../carpark/src/lot.ts');
const { ALL, EACH, FACE, FIRST, FLOORS, HIGH, levelOf, levelY, PALLETS, PLACES, RACK, SPARE, START, TOWERS, towerOf, towerX } = await import('../carpark/src/pencil/dims.ts');
const { pair, rack, rideTime, schedule, trip } = await import('../carpark/src/pencil/lift.ts');
const run = await import('../carpark/src/pencil/run.ts');
const { doorAt, street } = await import('../carpark/src/street.ts');
const { lane, IN, OUT, place } = await import('../carpark/src/lane.ts');
const { fetch, fill, stepAuto, stepRun, towers, X, Y } = run;

const DT = 0.05, still = () => {}, W = 2.44;
const seeded = seed => { let s = seed; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
// The rules that hold at every moment.
function check(t) {
  for (const [k, w] of towers.entries()) {
    const own = Array.from({ length: EACH[k] }, (_, n) => START[k] + n);
    for (const a of own) for (const b of own) if (b > a && Math.abs(Y[a] - Y[b]) < HIGH - 0.25) assert.ok(Math.abs(X[a] - X[b]) >= W, `pallets ${a} and ${b} touch at ${t.toFixed(1)} s`);
    // A pallet between two racks stands level with a floor.
    if (w.load >= 0) assert.ok(Math.abs(Y[w.load] - w.y) < 1e-4);
    // Both doors are shut while the lift is away from the street.
    if (w.y > 0.01) for (const d of [k, TOWERS + k]) if (w.mode !== 'bring') assert.ok(['idle', 'bring'].includes(street.doors[d].phase), `door ${d} is open at ${t.toFixed(1)} s`);
    if (w.y > 0.01) assert.ok(!['leave', 'enter'].includes(street.doors[k].phase) && !['leave', 'enter'].includes(street.doors[TOWERS + k].phase));
  }
  for (const [d, o] of street.doors.entries()) if (o.phase === 'leave' || o.phase === 'enter') assert.equal(doorAt(d), 1);
}
const until = (most, stop) => { let t = 0; for (; t < most && !stop?.(t); t += DT) { const moves = stepRun(DT, still); if (Math.round(t / DT) % 3 === 0) check(t); if (!stop && !moves) break; } return t; };
const rest = () => { const t = until(900); assert.ok(t < 890, 'the towers come to rest'); return t; };

test('three towers: a pallet for each place but the free ones', () => {
  assert.equal(PLACES.reduce((a, b) => a + b), ALL);
  assert.equal(PALLETS, ALL - TOWERS * SPARE);
  assert.equal(site.pallets, PALLETS);
  for (const t of FLOORS.keys()) {
    const slot = rack(PLACES[t], START[t], SPARE, seeded(5));
    assert.deepEqual([...slot].filter(p => p >= 0), Array.from({ length: EACH[t] }, (_, n) => START[t] + n));
    assert.ok(towerOf(START[t]) === t && towerOf(START[t] + EACH[t] - 1) === t && FIRST[t] <= ALL);
  }
  assert.ok(RACK > W);
});
test('one trip does two jobs: the new car goes up on the way to the next one', () => {
  const slot = Int16Array.from({ length: 20 }, (_, i) => i);
  // Free places on floors 1 and 8. The next car is on floor 9.
  slot[2] = slot[17] = -1;
  // The lift rides faster with no car, so the low place saves time.
  assert.deepEqual(pair(slot, [18], 1), { put: 2, take: 18 });
  // Nothing waits: also the lowest free place.
  assert.deepEqual(pair(slot, [], 1), { put: 2, take: -1 });
  // Of two cars, the short trip comes first.
  assert.equal(pair(slot, [18, 4], 1).take, 4);
  const steps = trip(slot, -1, 77, 2, 18);
  assert.deepEqual(steps.map(s => s.kind), ['ride', 'put', 'ride', 'take', 'ride']);
  assert.ok(slot[2] === 77 && slot[18] === -1);
  // The same work with a ride back to the street in the middle.
  const back = [...steps.slice(0, 2), { kind: 'ride', from: 1, to: -1 }, { kind: 'ride', from: -1, to: 9 }, ...steps.slice(3)];
  const [one, two] = [steps, back].map(l => schedule(l, () => 1, 77).at(-1).t1);
  assert.ok(one < two, `${one} s for both, and ${two} s one by one`);
});
test('the speeds: no car, a car and a van', () => {
  for (const v of [1.3, 2]) assert.ok(Math.abs(rideTime(0, 6, 1) / rideTime(0, 6, v) - v) < 1e-9);
  assert.equal(tonnes.length, PALLETS + TOWERS);
});
test('one car: it goes out at the front, the next one comes in at the back, and the lift puts it away', () => {
  fill(1, 1);
  for (const t of FLOORS.keys()) {
    const p = START[t] + EACH[t] - 1, c = carOn[p];
    fetch(p);
    let left = 0;
    until(300, v => { if (!left && !carOn.includes(c)) left = v; return left; });
    assert.ok(left > 8 && left < 60, `tower ${t}: out after ${left} s`);
    rest();
    assert.ok(carOn[p] >= 0 && carOn[p] !== c && towers[t].load < 0);
  }
});
test('three lifts work at one time, and a tap that waits shares the trip', () => {
  fill(2, 1);
  for (const t of FLOORS.keys()) for (const n of [1, 6, 12]) fetch(START[t] + n);
  let most = 0, shared = 0;
  until(900, () => {
    most = Math.max(most, towers.filter(w => w.mode !== 'rest').length);
    if (towers.some(w => w.mode === 'bring' && w.steps[1]?.kind === 'put')) shared++;
    return towers.every(w => w.mode === 'rest' && !w.queue.length);
  });
  assert.equal(most, 3);
  assert.ok(shared > 0);
  rest();
});
test('random work in every tower ends well, at every fullness', () => {
  for (const [seed, part] of [[11, 1], [12, 0.6], [13, 0.1]]) {
    fill(seed, part);
    const rnd = seeded(seed);
    until(1200, () => { if (rnd() < 0.02) { const p = Math.floor(rnd() * PALLETS); if (rnd() < 0.3) alone.add(p); fetch(p); } return false; });
    rest();
    for (const [t, w] of towers.entries()) assert.deepEqual([...w.slot].filter(p => p >= 0).sort((a, b) => a - b), Array.from({ length: EACH[t] }, (_, n) => START[t] + n));
  }
});
test('each tower has a street in front and one at the back', () => {
  for (const t of FLOORS.keys()) {
    const out = place(t, lane(t, OUT, 0)), into = place(TOWERS + t, lane(TOWERS + t, IN, 0)), off = place(t, lane(t, OUT, 20)), come = place(TOWERS + t, lane(TOWERS + t, IN, 20));
    for (const s of [out, into]) assert.ok(Math.hypot(s.x - towerX(t), s.z) < 1e-9);
    assert.ok(off.z > FACE + 10 && come.z < -FACE - 10);
  }
  assert.ok(levelOf(5) === 2 && levelY(-1) === 0);
});
test('the lamps: a few at rest, and at work only those of the asked cars', async () => {
  const { due, LAMPS, SENSE, towerAt, wakeAt, wakeTurn, wanted } = await import('../carpark/src/pencil/sensors.ts');
  const out = new Float32Array(LAMPS), on = () => [...out.keys()].filter(i => out[i]);
  wanted(out, 0, () => null);
  assert.ok(on().length > 0.1 * LAMPS && on().length < 0.4 * LAMPS);
  assert.ok(wakeAt(1, 1, 8) && !wakeAt(2, 1, 8) && due(2) === 2 + SENSE.stay);
  wakeTurn(2, -20);
  wanted(out, 3, t => (t === 0 ? [7] : []));
  assert.deepEqual(on(), [7, ALL, ALL + 1, ALL + 2]);
  wanted(out, 3 + SENSE.trail + 0.1, () => []);
  assert.deepEqual(on(), [ALL, ALL + 1, ALL + 2]);
  assert.equal(towerAt(ALL + 2), 2);
});

await (await import('./carpark-fullness.mjs')).fullness({ ...run, check, seconds: 900 });
