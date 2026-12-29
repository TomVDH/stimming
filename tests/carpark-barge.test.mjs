// Robot car park, the balance barge: the cranes, the counterweight, and the hull that they keep level.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The shell needs a browser, so a small stand-in takes its place.
registerHooks({
  resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false;', shortCircuit: true } : next(name, at),
});
await import('../carpark/src/barge/site.ts');
const { site: { cars: CARS } } = await import('../carpark/src/site.ts');
const { carOn, tonnes } = await import('../carpark/src/lot.ts');
const { CAR, EMPTY, VAN } = await import('../carpark/src/pace.ts');
const { DOORS, place, REACH } = await import('../carpark/src/lane.ts');
const { EACH, HALF, HOME, PALLETS, ROW, SLOTS } = await import('../carpark/src/barge/dims.ts');
const { flat, level, poise, stepBalance, TANKS } = await import('../carpark/src/barge/balance.ts');
const { before, bayOf, doorStop, goTime, halfOf, makeHull, NONE, places, rowOf, slideTime, stopOf } = await import('../carpark/src/barge/crane.ts');
const run = await import('../carpark/src/barge/run.ts');
const { doorAt, street } = await import('../carpark/src/street.ts');
const { asked, fetch, fill, moment, settle, sideOf, stepAuto, stepRun, X, Y, Z } = run;

const DT = 0.05, still = () => {}, WEIGHTS = [1.1, 1.5, 2.3];
const load = seed => { for (let c = 0; c < CARS; c++) tonnes[c] = WEIGHTS[(c * 7 + seed) % 3]; };
const ready = seed => { load(seed); fill(seed); settle(); };

test('each half has its own pallets, and no free slot is lost', () => {
  for (let seed = 1; seed < 40; seed++) {
    const slot = makeHull(seed);
    assert.equal([...slot].filter(p => p >= 0).length, PALLETS);
    for (const [i, p] of slot.entries()) {
      if (p >= 0) assert.equal(+(p >= EACH), halfOf(i));
      else if (rowOf(i)) assert.equal(slot[before(i)], NONE);
    }
    for (const c of [0, 1]) assert.ok(places(slot, c).length);
  }
  assert.equal(SLOTS, 112);
});

test('the crane at a door stands in line with its turntable', () => {
  for (const c of [0, 1]) {
    const bay = place(c, { x: DOORS[c].x + REACH, z: 0, h: Math.PI });
    assert.ok(Math.abs(bay.x - doorStop(c).x) < 1e-6 && Math.abs(bay.z) < 1e-6 && doorStop(c).y === 0);
    assert.ok(Math.abs(Math.sin(bay.h) - Math.sin(run.FACE[c])) < 1e-6 && Math.abs(Math.cos(bay.h) - Math.cos(run.FACE[c])) < 1e-6);
  }
});

test('a weight tips its end down, the pumps bring it back, and the hull comes to rest', () => {
  const b = level(0);
  for (let t = 0; t < 3; t += DT) stepBalance(b, 30, DT);
  assert.ok(b.a > 0 && !flat(b));
  let t = 0;
  while (stepBalance(b, 30, DT) && t < 60) t += DT;
  assert.ok(t < 40 && flat(b) && Math.abs(b.water + 30) < 0.1);
  assert.equal(level(1e4).water, -TANKS);
  assert.equal(poise(20, 2, -HOME, 0), -10);
});

test('a crane and its pallets move at the speed of their load', () => {
  ready(5);
  let empty = 0, full = 0;
  const seen = new Set();
  fetch(3);
  fetch(EACH + 9);
  for (let t = 0; t < 300; t += DT) {
    stepRun(DT, still);
    for (const c of run.barge.cranes) {
      const s = c.steps[0];
      if (!s || s.kind === 'meet' || !c.t || seen.has(s)) continue;
      seen.add(s);
      const ride = s.kind === 'go', p = ride ? c.load : s.p, car = p < 0 ? -1 : carOn[p];
      const pace = car < 0 ? EMPTY : tonnes[car] > 2 ? VAN : CAR;
      assert.ok(Math.abs(c.time * pace - (ride ? goTime(c.from, s.to) : slideTime(s.i))) < 1e-9);
      if (ride && p < 0) empty++; else if (ride) full++;
    }
  }
  assert.ok(empty >= 2 && full >= 4);
});

// The rules that hold at every moment.
function check(t) {
  const { barge } = run, { cranes, slot } = barge;
  const cars = [...carOn, ...street.away, ...street.doors.flatMap(d => [d.drive, d.gone, ...d.wait.map(w => w.c)])].filter(c => c >= 0);
  assert.equal(new Set(cars).size, CARS);
  assert.equal(cars.length, CARS);
  // The hull never tips far, and the cranes never meet.
  assert.ok(Math.abs(barge.hull.a) * HALF < 0.95, `tilt ${barge.hull.a * HALF} at ${t}`);
  assert.ok(cranes[1].x - cranes[0].x > 5.59, `cranes at ${t}`);
  for (const [i, c] of cranes.entries()) assert.ok(Math.abs(c.x) <= HOME + 1e-6 && Math.sign(c.x) === (i ? 1 : -1));
  for (const [d, o] of street.doors.entries()) {
    if (o.phase !== 'leave') continue;
    assert.ok(doorAt(d) > 0.9, `door ${d} at ${t}`);
    // A car starts for the quay only from a level hull. The hull moves one step more after the start.
    if (o.t < DT / 2) assert.ok(Math.abs(barge.hull.a) * HALF < 0.055 && Math.abs(barge.hull.v) * HALF < 0.045, `ramp ${d} at ${t}`);
  }
  // No two pallets touch.
  for (let p = 0; p < PALLETS; p++) for (let q = p + 1; q < PALLETS; q++)
    assert.ok(Math.abs(X[p] - X[q]) > 5.29 || Math.abs(Y[p] - Y[q]) > 1.9 || Math.abs(Z[p] - Z[q]) > 2.44, `pallets ${p} and ${q} at ${t}`);
  if (cranes.every(c => c.job === 'free')) for (const [i, p] of slot.entries()) if (p >= 0) { const s = stopOf(i); assert.ok(Math.abs(X[p] - s.x) + Math.abs(Y[p] - s.y) + Math.abs(Z[p] - ROW[rowOf(i)]) < 1e-4); }
}
const finish = (max = 400) => { let t = 0; while (stepRun(DT, still)) { check(t); t += DT; assert.ok(t < max, 'it never ends'); } return t; };

test('one tap brings the car out, and the other crane keeps the hull level', () => {
  for (let seed = 1; seed < 9; seed++) {
    ready(seed);
    const p = seed * 13 % PALLETS, car = carOn[p];
    fetch(p);
    let weighs = false, moves = 0, was = null, worst = 0;
    for (let t = 0; t < 400; t += DT) {
      const on = stepRun(DT, still), w = run.barge.cranes.find(c => c.job === 'weigh' && !c.steps.length);
      check(t);
      worst = Math.max(worst, Math.abs(run.barge.hull.a) * HALF);
      if (w) { weighs = true; if (was !== null) moves += Math.abs(w.x - was); was = w.x; assert.notEqual(sideOf(w.p), sideOf(p)); }
      if (!on) break;
    }
    assert.ok(weighs && moves > 2, `moves ${moves}`);
    assert.notEqual(carOn[p], car);
    assert.ok(flat(run.barge.hull) && Math.abs(moment() + run.barge.hull.water) < 1);
    assert.ok(worst > 0.03, `worst ${worst}`);
  }
});

test('two taps in different halves leave together', () => {
  ready(3);
  fetch(4); fetch(PALLETS - 5);
  const left = [-1, -1];
  for (let t = 0; t < 400; t += DT) {
    const on = stepRun(DT, still);
    check(t);
    for (const [d, o] of street.doors.entries()) if (o.phase === 'leave' && left[d] < 0) left[d] = t;
    if (!on) break;
  }
  assert.ok(left.every(t => t > 0) && Math.abs(left[0] - left[1]) < 16, `${left}`);
});

test('the hull comes level with every heavy car in one half', () => {
  ready(1);
  for (let p = 0; p < PALLETS; p++) if (carOn[p] >= 0) tonnes[carOn[p]] = sideOf(p) ? 2.3 : 1.1;
  settle();
  assert.ok(moment() > 400);
  fetch(4); fetch(PALLETS - 5);
  finish();
  assert.ok(flat(run.barge.hull));
});

test('no crane stops dead', () => {
  ready(2);
  let was = run.barge.cranes.map(c => c.x), speed = [0, 0];
  for (let t = 0; t < 3600; t += DT) {
    stepAuto(DT, true);
    stepRun(DT, still);
    const now = run.barge.cranes.map(c => c.x), v = now.map((x, i) => (x - was[i]) / DT);
    for (const i of [0, 1]) assert.ok(Math.abs(v[i] - speed[i]) < 0.3, `crane ${i} from ${speed[i]} to ${v[i]} at ${t}`);
    was = now; speed = v;
  }
});

test('two taps wait at most, and the last one counts', () => {
  ready(5);
  for (const p of [1, 2, 3, 3]) fetch(p);
  assert.deepEqual(run.barge.queue, [2, 3]);
  const total = finish(800);
  assert.ok(total > 30);
  assert.equal(asked().length, 0);
});

test('300 cars in a row leave no lost slot, and Slow TV stops when it must', () => {
  ready(7);
  let out = 0, was = 0;
  const hour = 3600 * 3;
  for (let t = 0; t < hour; t += DT) {
    stepAuto(DT, true);
    stepRun(DT, still);
    if (Math.round(t / DT) % 9 === 0) check(t);
    const now = street.doors.filter(d => d.phase === 'leave').length;
    if (now > was) out += now - was;
    was = now;
  }
  console.log('cars an hour', Math.round(out / 3));
  assert.ok(out > 100);
  stepAuto(DT, false);
  finish();
  for (const [i, p] of run.barge.slot.entries()) if (p < 0 && rowOf(i)) assert.equal(run.barge.slot[before(i)], NONE);
  assert.ok(bayOf(0) === 0);
});

await (await import('./carpark-fullness.mjs')).fullness({ ...run, fill: (seed, share) => { load(seed); run.fill(seed, share); settle(); }, check });
