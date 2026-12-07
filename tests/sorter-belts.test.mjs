// Parcel sorter: the routing at the two gates.
import test from 'node:test';
import assert from 'node:assert/strict';
import { flip, makeWorld, PACES, routeFor, step } from '../sorter/src/belts.ts';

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
    if (done || now.parcels[0]?.leg !== 'mid') return;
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
