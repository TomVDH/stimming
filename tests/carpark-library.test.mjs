// Robot car park, Under the library: the robots that share the aisles, the three lifts, and the ways through the plaza.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/library/site.ts');
const { carOn, tonnes } = await import('../carpark/src/lot.ts');
const { site } = await import('../carpark/src/site.ts');
const D = await import('../carpark/src/library/dims.ts');
const { baysOf, cell, cellX, cellZ, CELL, COLS, CREW, EACH, kindOf, LANE, levelOf, LEVELS, levelY, LIFTS, PALLETS, RAISE, ROBOTS, ROWS } = D;
const { book, cellsOf, PACE, route, runTime, share } = await import('../carpark/src/library/traffic.ts');
const run = await import('../carpark/src/library/run.ts');
const { doorAt, street } = await import('../carpark/src/street.ts');
const { lane, IN, OUT, place } = await import('../carpark/src/lane.ts');
const { cellOf, fetch, fill, placeOf, stepAuto, stepRun } = run;

const DT = 0.05, still = () => {}, L = 5.3, W = 2.44;
const near = (a, b, l, w) => Math.abs(a.x - b.x) < l && Math.abs(a.z - b.z) < w;
let closest = Infinity;
// The rules that hold at every moment.
function check(t) {
  const { robots, lifts, bays } = run.works, at = Array.from({ length: PALLETS }, (_, p) => placeOf(p));
  for (const [i, r] of robots.entries()) for (const o of robots.slice(0, i)) if (Math.abs(r.y - o.y) < 2) {
    closest = Math.min(closest, Math.max(Math.abs(r.x - o.x) / CELL, Math.abs(r.z - o.z) / LANE));
    assert.ok(!near(r, o, L, W), `two robots touch at ${t.toFixed(1)} s`);
  }
  for (const r of robots) {
    // A robot on a level stands on floor: over a lift's hole only while the lift is there.
    for (const [k, lift] of lifts.entries()) if (near(r, { x: 0, z: cellZ(LIFTS[k]) }, CELL / 2 + 1, LANE / 2)) assert.ok(Math.abs(lift.y - r.y) < 1e-3, `a robot at an open hole at ${t.toFixed(1)} s`);
    if (!r.job || ['go', 'hook', 'wait'].includes(r.job.stage)) continue;
    for (let p = 0; p < PALLETS; p++) if (p !== r.job.p && levelOf(p) === r.l && Math.abs(at[p].y - r.y) < 2) assert.ok(!near(at[p], r, L, W), `a pallet touches another one at ${t.toFixed(1)} s`);
  }
  for (const [l, own] of bays.entries()) for (const [i, p] of own.entries()) if (p >= 0) assert.ok(kindOf(l, i) === 'bay' && levelOf(p) === l);
  for (const [d, o] of street.doors.entries()) if (o.phase === 'leave' || o.phase === 'enter') assert.ok(Math.abs(lifts[d % 3].y + RAISE) < 1e-6 && !lifts[d % 3].time && doorAt(d) === 1);
}
const until = (most, stop) => { let t = 0; for (; t < most && !stop(t); t += DT) { stepRun(DT, still); if (Math.round(t / DT) % 3 === 0) check(t); } return t; };
const rest = (most = 600) => { const t = until(most, () => !stepRun(0, still)); assert.ok(t < most, 'the garage comes to rest'); return t; };

test('the hall has a bay for each pallet, and some stay free', () => {
  assert.equal(EACH.reduce((a, b) => a + b), PALLETS);
  assert.equal(CREW.reduce((a, b) => a + b), ROBOTS);
  for (let l = 0; l < LEVELS; l++) {
    const free = baysOf(l).length - EACH[l];
    assert.ok(free >= 4 && free <= 6, `${free} free bays on level ${l}`);
    // A robot with a pallet gets from each bay to a lane.
    for (const i of baysOf(l)) assert.ok([i - 1, i + 1, i - COLS, i + COLS].some(j => j >= 0 && j < ROWS[l] * COLS && kindOf(l, j) === 'lane'), `bay ${i}`);
  }
  assert.ok(L < CELL && W < LANE);
});
test('a way goes round what is busy, or waits', () => {
  const rows = 9, open = () => true, to = i => ({ rows, open, goal: j => j === i, busy: new Map() });
  // One straight run on an empty floor.
  const plain = route(to(cell(1, 8)), cell(1, 0), 10, 1);
  assert.equal(plain.length, 1);
  assert.ok(Math.abs(plain[0].t1 - 10 - runTime(cell(1, 0), cell(1, 8), 1)) < 1e-9);
  assert.equal(share(plain[0], plain[0].t1), 1);
  assert.deepEqual(cellsOf(cell(1, 3), cell(3, 3)), [cell(1, 3), cell(2, 3), cell(3, 3)]);
  // A robot that rests in the way: the way goes round it.
  const round = { ...to(cell(1, 8)), busy: new Map([[cell(1, 4), [[-Infinity, Infinity]]]]) };
  assert.ok(route(round, cell(1, 0), 10, 1).length > 1);
  // In a narrow lane the robot waits until the other one is gone.
  const slim = { ...to(cell(1, 8)), open: i => Math.floor(i / COLS) === 1, busy: new Map([[cell(1, 4), [[-Infinity, 60]]]]) };
  const waits = route(slim, cell(1, 0), 10, 1), busy = new Map();
  book(busy, 0, waits);
  assert.ok(busy.get(cell(1, 4))[0][0] >= 60);
  assert.equal(route({ ...slim, busy: round.busy }, cell(1, 0), 10, 1), null);
  // Not before its time.
  assert.ok(route(to(cell(1, 8)), cell(1, 0), 10, 1, 99).at(-1).t1 >= 99);
});
test('one car: a robot fetches it, it leaves on the left, and the next one comes in on the right', () => {
  fill(1, 1);
  const p = 100, c = carOn[p];
  fetch(p);
  let left = 0;
  const t = until(300, t => { if (!left && !carOn.includes(c)) left = t; return t > 1 && !run.works.robots.some(r => r.job); });
  assert.ok(left > 10 && left < 75, `out after ${left} s`);
  assert.ok(t < 160 && carOn[p] >= 0 && carOn[p] !== c, `done after ${t} s`);
  rest();
});
test('a robot under its own pallet does not drive first', () => {
  fill(2, 1);
  const r = run.works.robots[4], p = run.works.bays[r.l][r.at];
  fetch(p);
  assert.ok(r.job.p === p && !r.runs.length);
  rest();
});
test('three lifts work at one time, and eight robots', () => {
  fill(3, 1);
  for (const r of [...run.works.robots]) fetch([...run.works.bays[r.l]].find(p => p >= 0 && !run.works.robots.some(o => o.job?.p === p)));
  assert.equal(run.works.robots.filter(r => r.job).length, ROBOTS);
  let most = 0;
  until(600, t => { most = Math.max(most, run.works.lifts.filter(o => o.job).length); return t > 1 && !run.works.robots.some(r => r.job); });
  assert.equal(most, 3);
  rest();
});
test('robots with random work never meet, in three garages', () => {
  for (const seed of [11, 12, 13]) {
    fill(seed, 0.9);
    // The same work each time.
    let n = 0, s = seed;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    const t = until(1500, () => { if (run.works.queue.length < 2) { fetch(Math.floor(rnd() * PALLETS)); n++; } return false; });
    if (process.env.RATE) console.log(`# seed ${seed}: ${n} fetches in ${t.toFixed(0)} s, closest ${closest.toFixed(3)} cells`);
    assert.ok(n > 90, `${n} fetches`);
    rest();
  }
});
test('the speeds: no car, a car and a van', () => {
  for (const v of [0.5, 1.3, 2]) assert.ok(Math.abs(runTime(0, 5, 1) / runTime(0, 5, v) - v) < 1e-9);
  assert.ok(PACE.pull * 4 < 0.25 * 9.81, 'an empty robot pulls at less than a quarter g');
  assert.ok(tonnes.length === PALLETS + 3 * (1 + site.line));
});
test('each lift has one street to each side', () => {
  for (const [k, r] of LIFTS.entries()) {
    const out = place(k, lane(k, OUT, 0)), into = place(k + 3, lane(k + 3, IN, 0)), off = place(k, lane(k, OUT, 20)), come = place(k + 3, lane(k + 3, IN, 20));
    for (const s of [out, into]) assert.ok(Math.hypot(s.x - cellX(4), s.z - cellZ(r)) < 1e-9);
    assert.ok(off.x < -19 && come.x > 19);
  }
  assert.ok(levelY(0) < -3);
});
test('the lamps: a few at rest, and at work only those over the asked cars', async () => {
  const { due, LAMPS, lampAt, SENSE, wakeAt, wakeTurn, wanted } = await import('../carpark/src/library/sensors.ts');
  const out = new Float32Array(LAMPS), on = () => [...out.keys()].filter(i => out[i]);
  wanted(out, 0, null);
  assert.ok(on().length > 0.1 * LAMPS && on().length < 0.3 * LAMPS);
  assert.ok(wakeAt(1, 2, 40) && !wakeAt(2, 2, 40) && due(2) === 2 + SENSE.stay);
  wakeTurn(2, -20);
  wanted(out, 3, [lampAt(1, 7)]);
  assert.deepEqual(on(), [lampAt(1, 7)]);
  wanted(out, 3 + SENSE.trail + 0.1, []);
  assert.deepEqual(on(), []);
  fill(4, 1);
  for (let p = 0; p < PALLETS; p++) { const { l, i } = cellOf(p); assert.equal(run.works.bays[l][i], p); }
});

await (await import('./carpark-fullness.mjs')).fullness({ ...run, check, seconds: 900 });
