// Parcel sorter: the routing at the two gates.
import test from 'node:test';
import assert from 'node:assert/strict';
import { flip, JAM_ZONE, mainDist, makeWorld, PACES, PITCH, routeFor, step } from '../sorter/src/belts.ts';

const calm = PACES.calm;
const half = () => 0.5;

// Runs one parcel to its cage; no other parcel spawns.
function run(w, onStep = () => {}) {
  step(w, 0.001, calm, half);
  w.since = -1e9;
  const id = w.parcels[0].id;
  for (let i = 0; i < 2000; i++) {
    onStep(w);
    const hit = step(w, 0.02, calm, half).find(a => a.parcel.id === id);
    if (hit) return hit;
  }
  assert.fail('the parcel never reached a cage');
}

for (const [a, b, cage] of [
  ['turn', 'straight', 0],
  ['turn', 'turn', 0],
  ['straight', 'turn', 1],
  ['straight', 'straight', 2],
]) {
  test(`gates ${a} and ${b} send a parcel to cage ${cage}`, () => {
    const w = makeWorld();
    w.gates[0] = a;
    w.gates[1] = b;
    assert.equal(routeFor(w.gates), cage);
    assert.equal(run(w).cage, cage);
    assert.equal(w.parcels.length, 0);
  });
}

test('a flip after a parcel passes the gate does not move it', () => {
  const w = makeWorld();
  let done = false;
  const hit = run(w, now => {
    const p = now.parcels[0];
    if (done || p?.leg !== 'mid' || p.s <= JAM_ZONE) return;
    flip(now, 0);
    done = true;
  });
  assert.ok(done);
  assert.equal(hit.cage, 2);
});

test('an arrival says if the cage has the parcel colour', () => {
  const right = makeWorld();
  right.gates[0] = 'straight';
  right.gates[1] = 'turn';
  assert.equal(run(right).right, true);
  // The rig picks colour 1 for 0.5; cage 2 holds colour 2.
  assert.equal(run(makeWorld()).right, false);
});

test('parcels spawn with a gap and the pace grows', () => {
  const w = makeWorld();
  for (let i = 0; i < 500; i++) step(w, 0.02, calm, half);
  const s = w.parcels.map(p => p.leg === 'feed' ? p.s : Infinity).filter(Number.isFinite);
  assert.ok(w.parcels.length >= 2);
  for (let i = 1; i < s.length; i++) assert.ok(s[i - 1] - s[i] > 1);
  assert.ok(speedAfter(150) > speedAfter(0) * 1.3);
});

function speedAfter(t) {
  const w = makeWorld();
  step(w, 0.001, calm, half);
  w.t = t;
  const s0 = w.parcels[0].s;
  step(w, 0.1, calm, half);
  return (w.parcels[0].s - s0) / 0.1;
}

// A world with one parcel just past the far gate.
function past(s = 0.4) {
  const w = makeWorld();
  step(w, 0.001, calm, half);
  w.since = -1e9;
  Object.assign(w.parcels[0], { leg: 'mid', s });
  return w;
}

test('an arm that closes onto a parcel jams and ends the run', () => {
  const w = past();
  w.run = 5;
  assert.equal(flip(w, 0), 'jam');
  assert.equal(w.jam[0], w.parcels[0].id);
  assert.equal(w.run, 0);
  step(w, 1, calm, half);
  assert.equal(w.parcels[0].s, 0.4);
});

test('a parcel clear of the arm does not jam it', () => {
  assert.equal(flip(past(JAM_ZONE + 0.1), 0), 'flip');
});

test('an arm that opens never jams', () => {
  const w = past();
  w.gates[0] = 'turn';
  assert.equal(flip(w, 0), 'flip');
});

test('a tap on a jammed gate frees the parcel straight on', () => {
  const w = past();
  flip(w, 0);
  assert.equal(flip(w, 0), 'clear');
  assert.equal(w.gates[0], 'straight');
  assert.equal(w.jam[0], null);
  step(w, 0.5, calm, half);
  assert.ok(w.parcels[0].s > 0.4);
});

test('parcels bunch up behind a jam and never overlap', () => {
  const w = past();
  flip(w, 0);
  w.since = 0;
  for (let i = 0; i < 1500; i++) step(w, 0.02, calm, half);
  const d = w.parcels.map(mainDist).sort((a, b) => b - a);
  assert.ok(d.length >= 3);
  for (let i = 1; i < d.length; i++) assert.ok(d[i - 1] - d[i] >= PITCH - 1e-9);
  assert.ok(w.parcels.every(p => p.id === w.jam[0] || p.leg === 'feed'));
  // The queue fills the feed and then the hatch holds back.
  const n = w.parcels.length;
  for (let i = 0; i < 500; i++) step(w, 0.02, calm, half);
  assert.equal(w.parcels.length, n);
});

test('the run counts right parcels and a wrong one ends it', () => {
  const w = makeWorld();
  w.gates[1] = 'turn';
  w.run = 3;
  assert.equal(run(w).run, 4);
  w.gates[1] = 'straight';
  w.since = 0;
  w.due = 0;
  assert.equal(run(w).run, 0);
  assert.equal(w.run, 0);
});
