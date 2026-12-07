// The hall's parcel paths: colours, drops and the share that rides on.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUS, COLOURS, FALL, GATES, LANES, SINK, PITCH, SLOTS, SPUR, THROUGH, Z0, Z1, armWanted, busPlace, busTarget, busX, distance, rideAhead, stationColour, stationZ, gateColour, gateSide, gateZ, parcelColour, place, target,
} from '../sorter/src/hall/flow.ts';

const spot = () => ({ dx: 0, dy: 0, z: 0, shown: true });

test('a diverted parcel takes a gate of its own colour', () => {
  for (let l = 0; l < LANES.length; l++) for (let s = 0; s < SLOTS; s++) {
    const g = target(l, s);
    if (g >= 0) assert.equal(gateColour(g), parcelColour(l, s));
  }
});

test('about the set share rides to the end', () => {
  let through = 0, all = 0;
  for (let l = 0; l < LANES.length; l++) for (let s = 0; s < SLOTS; s++, all++) if (target(l, s) < 0) through++;
  assert.ok(Math.abs(through / all - THROUGH) < 0.04);
});

test('a parcel turns off at its gate, drops, then hides', () => {
  const g = 5, at = gateZ(g) - Z0, side = gateSide(g);
  assert.equal(place(at - 0.01, g, spot()).dx, 0);
  assert.ok(Math.abs(place(at + 1, g, spot()).dx - side) < 1e-9);
  const falling = place(at + SPUR + FALL * 0.9, g, spot());
  assert.ok(falling.dy < 0 && falling.shown);
  assert.equal(place(at + SPUR + FALL * 1.1, g, spot()).shown, false);
});

test('the last gate sits before the lane ends', () => {
  assert.ok(gateZ(GATES - 1) < Z1);
});

test('an arm closes only for a parcel of its own gate', () => {
  const targets = Int8Array.from({ length: SLOTS }, (_, s) => target(0, s));
  const k = 7, at = gateZ(k) - Z0;
  let wanted = 0;
  for (let run = 0; run < 300; run += 0.17) {
    const near = [...targets.keys()].some(s => targets[s] === k && distance(run, s) >= at - 1.2 && distance(run, s) <= at);
    assert.equal(armWanted(run, targets, k), near);
    if (near) wanted++;
  }
  assert.ok(wanted > 0 && PITCH < 1.2);
});

test('a bus parcel leaves at a station of its own colour, on its own side', () => {
  const seen = new Set();
  for (let j = 0; j < BUS.lanes; j++) for (let s = 0; s < SLOTS; s++) {
    const t = busTarget(j, s);
    if (t < 0) continue;
    assert.equal(stationColour(t), parcelColour(j + 60, s));
    seen.add(stationColour(t));
  }
  assert.equal(seen.size, COLOURS);
});

test('a bus parcel crosses to the edge, drops down the chute, then hides', () => {
  const s = 3, at = stationZ(s) - Z0;
  const out = () => ({ x: 0, dx: 0, dy: 0, z: 0, shown: true });
  for (const j of [0, BUS.lanes - 1]) {
    const side = Math.sign(busX(j));
    assert.equal(busPlace(at - 1, s, j, out()).x, busX(j));
    assert.ok(Math.abs(busPlace(at + BUS.diag, s, j, out()).x - side * BUS.edge) < 1e-9);
    const low = busPlace(at + BUS.diag + BUS.branch, s, j, out());
    assert.ok(Math.abs(low.dy + (BUS.y - 0.9)) < 1e-9 && low.shown);
    const sinking = busPlace(at + BUS.diag + BUS.branch + FALL + 5, s, j, out());
    assert.ok(sinking.dy < -2 && sinking.shown);
    assert.equal(busPlace(at + BUS.diag + BUS.branch + FALL + SINK + 0.1, s, j, out()).shown, false);
  }
});

test('a pit lane box sinks after its drop', () => {
  const g = 5, at = gateZ(g) - Z0 + SPUR + FALL;
  const under = place(at + 6, g, spot(), true);
  assert.ok(under.dy < -2 && under.shown);
  assert.equal(place(at + SINK + 0.1, g, spot(), true).shown, false);
});

test('a picked ride has its station a short way ahead', () => {
  let seed = 0.13;
  const rand = () => (seed = (seed * 7.31 + 0.17) % 1);
  for (const run of [0, 4000, 12345.6]) {
    const { j, slot } = rideAhead(run, rand);
    const to = stationZ(busTarget(j, slot)) - Z0 - distance(run, slot);
    assert.ok(to > 30 && to < 60, `${to}`);
  }
});
