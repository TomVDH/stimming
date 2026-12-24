// Robot car park, the Paternoster: the shape of a loop, the short way round, and the two doors of each loop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/paternoster/site.ts');
const { site: { cars: CARS } } = await import('../carpark/src/site.ts');
const { alone, carOn, tonnes } = await import('../carpark/src/lot.ts');
const { DOORS, lane, OUT: WAY_OUT, IN, place } = await import('../carpark/src/lane.ts');
const { ARM, CABIN, CABINS, LOOPS, loopX, OUT, PALLETS, ROUND, STEP, TALL } = await import('../carpark/src/paternoster/dims.ts');
const { chainAt, nearest, palletAt, pinAt, placeOf, tripShare, tripTime, wayTo } = await import('../carpark/src/paternoster/loop.ts');
const run = await import('../carpark/src/paternoster/run.ts');
const { doorAt, street } = await import('../carpark/src/street.ts');
const { fetch, fill, loops, stepAuto, stepRun } = run;

const DT = 0.05, still = () => {};

test('no cabin touches another one, at any place of the loop', () => {
  for (let pos = 0; pos < 1; pos += 0.004) {
    const all = Array.from({ length: CABINS }, (_, n) => palletAt(placeOf(n, pos)));
    for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) {
      const gap = Math.max(Math.abs(a.x - b.x) - CABIN.wide, Math.abs(a.y - b.y) - CABIN.high);
      assert.ok(gap > 0.1, `${gap} at ${pos}`);
    }
  }
});

test('the loop is one smooth line: a cabin never jumps, and its arm keeps its length', () => {
  const D = 0.002;
  let speed = null;
  for (let u = -ROUND; u < ROUND; u += D) {
    const a = pinAt(u), b = pinAt(u + D), c = chainAt(u), v = [(b.x - a.x) / D, (b.y - a.y) / D];
    assert.ok(Math.abs(Math.hypot(a.x - c.x, a.y - c.y) - ARM) < 1e-9);
    assert.ok(Math.abs(a.x) < OUT + 1e-9 && palletAt(u).y > -1e-9 && a.y < TALL);
    assert.ok(Math.hypot(...v) < 2.2);
    if (speed) assert.ok(Math.hypot(v[0] - speed[0], v[1] - speed[1]) < 0.03, `${u}`);
    speed = v;
  }
  assert.ok(Math.abs(palletAt(0).x) < 1e-9 && Math.abs(palletAt(0).y) < 1e-9);
});

test('a loop takes the short way round, and the near tap comes first', () => {
  assert.equal(Math.round(wayTo(0, 3)), 3);
  assert.equal(Math.round(wayTo(0, 23)), -3);
  assert.equal(Math.round(wayTo(25, 1)), 2);
  for (let n = 0; n < CABINS; n++) assert.ok(Math.abs(wayTo(11, n)) <= CABINS / 2 + 1e-9);
  assert.equal(nearest(0, [9, 24]), 24);
});

test('a trip eases in and out, and a car or a van slows it down', () => {
  const own = tripTime(9, 1);
  let was = 0;
  for (let t = 0; t <= own; t += DT) { const u = tripShare(9, t, own); assert.ok(u >= was && u <= 1); was = u; }
  assert.ok(Math.abs(tripTime(9, 2) - own / 2) < 1e-9 && Math.abs(tripTime(9, 1.3) - own / 1.3) < 1e-9);
});

test('the lanes start at the lowest cabin: out at the front and in at the back', () => {
  for (let g = 0; g < LOOPS; g++) {
    const a = place(g, lane(g, WAY_OUT, 0)), b = place(LOOPS + g, lane(LOOPS + g, IN, 0));
    for (const s of [a, b]) assert.ok(Math.abs(s.x - loopX(g)) < 1e-9 && Math.abs(s.z) < 1e-9);
    assert.ok(place(g, lane(g, WAY_OUT, 20)).z > 19 && place(LOOPS + g, lane(LOOPS + g, IN, 20)).z < -19);
    assert.ok(Math.abs(Math.sin(a.h) - Math.sin(b.h)) < 1e-9 && Math.abs(Math.cos(a.h) - Math.cos(b.h)) < 1e-9);
    assert.equal(DOORS[g].z, loopX(g));
  }
});

// The rules that hold at every moment.
const before = loops.map(l => l.pos);
function check(t) {
  const cars = [...carOn, ...street.away, ...street.doors.flatMap(d => [d.drive, d.gone, ...d.wait.map(w => w.c)])].filter(c => c >= 0);
  assert.equal(new Set(cars).size, CARS);
  assert.equal(cars.length, CARS);
  for (const [g, l] of loops.entries()) {
    const both = [street.doors[g], street.doors[LOOPS + g]];
    // A door is wide open only with its cabin at the lowest point.
    for (const d of [g, LOOPS + g]) if (doorAt(d) > 0.99) assert.ok(l.p >= 0 && Math.abs(wayTo(l.pos, l.p % CABINS)) < 0.01 || !l.time, `door ${d} at ${t}`);
    // A loop never moves with a car on its way through a door.
    if (l.pos !== before[g] && l.time) for (const d of both) assert.ok(!['leave', 'enter', 'clear'].includes(d.phase), `loop ${g} at ${t}`);
    // Only one of the two doors changes a car.
    assert.ok(both.filter(d => d.phase !== 'idle').length < 2);
    before[g] = l.pos;
  }
}
const until = (most) => { let t = 0; for (; t < most; t += DT) { const moves = stepRun(DT, still); check(t); if (!moves) break; } return t; };
const start = (seed, share) => { fill(seed, share); until(60); };

test('four loops serve four cars at one time', () => {
  start(1);
  for (let g = 0; g < LOOPS; g++) fetch(g * CABINS + (loops[g].pos + 13) % CABINS);
  let most = 0, leave = 0;
  const t = (() => { let t = 0; for (; t < 200; t += DT) { const moves = stepRun(DT, still); check(t); most = Math.max(most, loops.filter(l => l.time).length); leave = Math.max(leave, street.doors.filter(d => d.phase === 'leave').length); if (!moves) break; } return t; })();
  assert.ok(most === LOOPS && leave > 1 && t < 90, `${most} loops, ${leave} cars, ${t} s`);
  assert.ok(!carOn.includes(-1));
});

test('the heaviest load sets the speed of its loop', () => {
  start(4, 0);
  const at = () => (loops[0].pos + 8) % CABINS;
  const go = () => { fetch(at()); while (!loops[0].time) stepRun(DT, still); return loops[0].time; };
  const empty = go(); until(200);
  tonnes.fill(1.5);
  const car = go(); until(200);
  tonnes.fill(2.3);
  const van = go(); until(200);
  tonnes.fill(1.5);
  assert.ok(Math.abs(van / empty - 2) < 1e-6 && Math.abs(van / car - 1.3) < 1e-6, `${empty} ${car} ${van}`);
});

test('two taps wait at most, the last one counts, and a tap for the car at the door does nothing', () => {
  start(2);
  const { pos } = loops[0], n = i => (pos + i) % CABINS;
  fetch(n(5));
  for (let i = 0; i < 20; i++) stepRun(DT, still);
  assert.equal(loops[0].p, n(5));
  for (const i of [9, 12, 5, 7, 7]) fetch(n(i));
  assert.deepEqual(loops[0].queue, [n(12), n(7)]);
  until(400);
  assert.equal(loops[0].pos, n(12));
});

test('a car that only leaves lets no new car in, and a tap on the lowest cabin needs no trip', () => {
  start(3);
  const p = loops[1].pos + CABINS;
  alone.add(p);
  fetch(p);
  const t = until(200);
  assert.ok(carOn[p] < 0 && t < 25, `${t}`);
  fetch(p);
  until(200);
  assert.ok(carOn[p] >= 0);
});

test('Slow TV works the loops without end', () => {
  start(6);
  let n = 0;
  for (let t = 0; t < 3600; t += DT) { stepAuto(DT, true); stepRun(DT, () => { n++; }); check(t); }
  if (process.env.RATE) console.log(n, 'cars an hour');
  assert.ok(n > 150, `${n} cars an hour`);
});

test('a few lamps rest, a touch and a turn wake more, and work lights only the asked cabins of its loop', async () => {
  const { due, LAMPS, SENSE, sleep, wakeCabin, wakeTurn, wanted } = await import('../carpark/src/paternoster/sensors.ts');
  const out = new Float32Array(LAMPS), on = () => [...out.keys()].filter(i => out[i] > 0), rest = () => null;
  assert.equal(LAMPS, PALLETS);
  sleep();
  wanted(out, 100, rest);
  assert.ok(on().length > 15 && on().length < 40);
  assert.ok(wakeCabin(100, CABINS));
  assert.equal(due(100), 100 + SENSE.stay);
  wanted(out, 101, rest);
  for (const i of [CABINS, CABINS + 1, 2 * CABINS - 1]) assert.equal(out[i], 1);
  sleep();
  assert.ok(wakeTurn(100, 30) && !wakeTurn(100, 390));
  wanted(out, 200, g => (g === 1 ? [CABINS + 5] : []));
  assert.deepEqual(on(), [CABINS + 5]);
  // The lamps stay with a tap that waits between two trips.
  start(8);
  const n = i => (loops[0].pos + i) % CABINS;
  for (const p of [n(3), n(7)]) fetch(p);
  for (let t = 0; t < 300; t += DT) { const waits = loops[0].queue.length; assert.ok(!waits || run.litFor(0)?.length); if (!stepRun(DT, still)) break; }
  assert.equal(run.litFor(0), null);
});

await (await import('./carpark-fullness.mjs')).fullness({ ...run, check, seconds: 900 });
