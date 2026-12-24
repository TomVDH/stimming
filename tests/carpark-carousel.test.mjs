// Robot car park, the Carousel: the rings that line up, the lift in the middle, and the way through the bridge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/carousel/site.ts');
const { site: { cars: CARS } } = await import('../carpark/src/site.ts');
const { alone, carOn, tonnes } = await import('../carpark/src/lot.ts');
const { AWAY, CELLS, EACH, faceOf, GAPS, LEVELS, levelY, MID, OWN, PALLETS, PIT, POST, POSTS, TURNS } = await import('../carpark/src/carousel/dims.ts');
const { angleOf, cellOf, FULL, lineFor, open, ringTime, share, short, slideTime, turnsTo } = await import('../carpark/src/carousel/rings.ts');
const run = await import('../carpark/src/carousel/run.ts');
const { doorAt, street } = await import('../carpark/src/street.ts');
const { lane, IN, OUT, place } = await import('../carpark/src/lane.ts');
const { fetch, fill, placeOf, stepAuto, stepRun } = run;

const DT = 0.05, still = () => {}, L = 5.3, W = 2.44;
// The gap between two pallets in plan, from their four side directions. Less than 0 means that they touch.
const box = ({ r, a }) => ({ x: r * Math.sin(a), z: r * Math.cos(a), u: [Math.sin(a), Math.cos(a)], v: [Math.cos(a), -Math.sin(a)] });
function gap(p, q) {
  const a = box(p), b = box(q), dx = a.x - b.x, dz = a.z - b.z;
  if (Math.hypot(dx, dz) > 6) return 1;
  let most = -Infinity;
  for (const [nx, nz] of [a.u, a.v, b.u, b.v]) {
    const half = o => (L * Math.abs(nx * o.u[0] + nz * o.u[1]) + W * Math.abs(nx * o.v[0] + nz * o.v[1])) / 2;
    most = Math.max(most, Math.abs(dx * nx + dz * nz) - half(a) - half(b));
  }
  return most;
}

test('each pallet has its own cell, and each inner ring keeps its gap', () => {
  const seen = new Set();
  for (let p = 0; p < PALLETS; p++) {
    const { l, i, k } = cellOf(p);
    assert.ok(l < LEVELS && k < CELLS[i] && k !== GAPS[i]);
    seen.add([l, i, k].join());
  }
  assert.equal(seen.size, PALLETS);
  assert.equal(EACH, OWN[0] + OWN[1] + OWN[2]);
  assert.ok(levelY(LEVELS - 1) > PIT);
});

test('the line that is ready first brings the car and the gaps together', () => {
  for (let n = 0; n < 60; n++) {
    const at = [n * 0.7 % FULL, n * 1.9 % FULL, n * 2.3 % FULL], i = n % 3, k = 1 + n % (CELLS[i] - 1), to = lineFor(i, k, at, [1.3, 1.3, 1], n % 6);
    const by = turnsTo(to, i, k, at);
    for (let j = 0; j < 3; j++) {
      if (j > i) { assert.equal(by[j], 0); continue; }
      assert.ok(Math.abs(short(angleOf(j, j === i ? k : GAPS[j], at[j] + by[j]) - to)) < 1e-9 && Math.abs(by[j]) <= Math.PI + 1e-9);
    }
    assert.ok(open(i, to));
  }
});

test('a move eases in and out, and a load slows it down', () => {
  let was = 0;
  for (let t = 0; t <= 9; t += DT) { const u = share(12, 1, 0.4, t, 9); assert.ok(u >= was && u <= 1); was = u; }
  assert.equal(share(12, 1, 0.4, 9, 9), 1);
  assert.ok(Math.abs(slideTime(2, 1) / slideTime(2, 2) - 2) < 1e-9 && Math.abs(ringTime(1, 1, 1) / ringTime(1, 1, 1.3) - 1.3) < 1e-9);
});

test('the lanes run straight through the lift, and the car on it looks out of the left door', () => {
  const a = place(0, lane(0, OUT, 0)), b = place(1, lane(1, IN, 0));
  for (const s of [a, b]) assert.ok(Math.hypot(s.x, s.z) < 1e-9 && Math.abs(Math.cos(s.h) - Math.cos(faceOf(AWAY))) < 1e-9 && Math.abs(Math.sin(s.h) - Math.sin(faceOf(AWAY))) < 1e-9);
  assert.ok(place(0, lane(0, OUT, 9)).x < -8 && place(1, lane(1, IN, 9)).x > 8);
});

test('the columns stand clear of the rings and of a car on its way to the lift', () => {
  for (const [j, out] of POSTS.entries()) {
    // A pallet's outer corner on ring j, and its inner end on the next ring.
    assert.ok(Math.hypot(MID[j] + L / 2, W / 2) < out - POST && MID[j + 1] - L / 2 > out + POST);
  }
  for (let a = 0; a < FULL; a += 0.01) if (open(2, a)) for (const t of TURNS) for (const out of POSTS) assert.ok(Math.abs(out * Math.sin(short(a - t))) > W / 2 + POST || Math.abs(short(a - t)) > 1);
  assert.ok(open(1, 0) && !open(1, AWAY));
});

// The rules that hold at every moment.
function check(t) {
  const cars = [...carOn, ...street.away, ...street.doors.flatMap(d => [d.drive, d.gone, ...d.wait.map(w => w.c)])].filter(c => c >= 0);
  assert.equal(new Set(cars).size, CARS);
  assert.equal(cars.length, CARS);
  const { job, lift } = run.works;
  // A door is wide open only with the lift at the street, or a few centimetres below it.
  for (const d of [0, 1]) if (doorAt(d) > 0.99) assert.ok(job && lift.y > -0.05, `door ${d} at ${t}: ${lift.y}`);
  if (street.doors.some(d => ['leave', 'enter'].includes(d.phase))) assert.ok(!lift.time && job.stage === 'change', `the lift moves at ${t}`);
}
// No pallet touches another one on its level.
function apart(t) {
  const all = Array.from({ length: PALLETS }, (_, p) => ({ p, ...placeOf(p) }));
  for (let l = 0; l < LEVELS; l++) {
    const own = all.filter(o => Math.abs(o.y - levelY(l)) < 2.3);
    for (const [n, a] of own.entries()) for (const b of own.slice(n + 1)) assert.ok(gap(a, b) > 0.04, `pallets ${a.p} and ${b.p}: ${gap(a, b)} at ${t}`);
  }
}
const until = (most, each) => { let t = 0; for (; t < most; t += DT) { const moves = stepRun(DT, still); check(t); each?.(t); if (!moves) break; } return t; };
const start = (seed, share) => { fill(seed, share); until(90); };
const first = (l, i) => { let p = l * EACH; for (let j = 0; j < i; j++) p += OWN[j]; return p; };

test('a car of each ring and level comes to the street, and no pallet touches another one', () => {
  for (let n = 0; n < 9; n++) {
    start(n + 1);
    const p = first(n % 3, Math.floor(n / 3)) + n % 7, was = carOn[p];
    fetch(p);
    const t = until(400, at => { if (Math.round(at / DT) % 8 === 0) apart(at); });
    if (process.env.RATE) console.log(`ring ${Math.floor(n / 3)} level ${n % 3}: ${t.toFixed(0)} s`);
    assert.ok(t < 150 && carOn[p] >= 0 && carOn[p] !== was, `${t}`);
  }
});

test('the rings of the next car line up while the lift works', () => {
  start(4);
  const a = first(0, 2) + 5, b = first(2, 2) + 20;
  fetch(a); fetch(b);
  let both = 0;
  until(600, t => { const turns = l => run.works.rings[l].some(r => r.time); if (run.works.job?.p === a && turns(2)) both += DT; if (Math.round(t / DT) % 8 === 0) apart(t); });
  assert.ok(both > 2, `${both} s`);
  assert.ok(!carOn.includes(-1));
});

test('two taps on one level wait for the way back of the first car', () => {
  start(5);
  const a = first(1, 2) + 5, b = first(1, 1) + 8;
  fetch(a); fetch(b);
  const t = until(600, at => { if (Math.round(at / DT) % 8 === 0) apart(at); });
  assert.ok(t < 300 && !carOn.includes(-1));
});

test('two taps wait at most, a new tap can take the place of a car whose rings turn already, and a tap on the car at work does nothing', () => {
  start(2);
  fetch(3);
  for (let i = 0; i < 20; i++) stepRun(DT, still);
  for (const p of [EACH + 9, 2 * EACH + 9, 3]) { fetch(p); for (let i = 0; i < 30; i++) stepRun(DT, still); }
  fetch(2 * EACH + 30);
  assert.deepEqual(run.works.queue, [2 * EACH + 9, 2 * EACH + 30]);
  until(900, t => { if (Math.round(t / DT) % 20 === 0) apart(t); });
  assert.ok(!carOn.includes(-1) && !run.works.job);
});

test('a car that only leaves lets no new car in, and the heaviest car sets the speed of its ring', () => {
  start(3);
  alone.add(8); fetch(8);
  until(300);
  assert.equal(carOn[8], -1);
  const time = w => { tonnes.fill(w); fill(7); until(90); fetch(first(0, 2)); stepRun(DT, still); return run.works.rings[0][2].time; };
  const car = time(1.5), van = time(2.3);
  tonnes.fill(1.5);
  assert.ok(car > 0 && Math.abs(van / car - 1.3) < 1e-6, `${car} ${van}`);
});

test('Slow TV works the rings without end', () => {
  start(6);
  let n = 0;
  for (let t = 0; t < 3600; t += DT) { stepAuto(DT, true); stepRun(DT, () => { n++; }); check(t); }
  if (process.env.RATE) console.log(n, 'cars an hour');
  assert.ok(n > 30, `${n} cars an hour`);
});

test('at rest a few lamps are on, and at work only the lamps over the asked cars', async () => {
  const { due, LAMPS, lampAt, SENSE, sleep, wakeAt, wakeTurn, wanted } = await import('../carpark/src/carousel/sensors.ts');
  const out = new Float32Array(LAMPS), on = () => [...out.keys()].filter(i => out[i] > 0);
  sleep();
  wanted(out, 0, null);
  assert.ok(on().length > 0.1 * LAMPS && on().length < 0.4 * LAMPS);
  assert.equal(new Set([0, 1, 2].flatMap(l => [0, 1, 2].flatMap(i => Array.from({ length: 72 }, (_, n) => lampAt(l, i, n * FULL / 72))))).size, LAMPS);
  assert.ok(wakeAt(1, 1, 2, 3) && !wakeAt(2, 1, 2, 3) && due(2) === 2 + SENSE.stay);
  wakeTurn(2, -20);
  wanted(out, 3, [lampAt(0, 2, 1)]);
  assert.deepEqual(on(), [lampAt(0, 2, 1)]);
  wanted(out, 3 + SENSE.trail + 0.1, []);
  assert.deepEqual(on(), []);
});

await (await import('./carpark-fullness.mjs')).fullness({ ...run, check });
