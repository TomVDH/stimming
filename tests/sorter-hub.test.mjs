// The hub's timetable: one box a carrier, no overlap, no jump, the right chute.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AFTER, AHEAD, CARRIERS, CHUTE, CHUTES, CROSS, DOORS, FEED, INDUCT, LAP, LOOP, LOOPS, PERIOD, PITCH, SLIDE, SLIDE_SPEED, TURNS,
  carrierAt, doorZ, feedLengths, life, loopAt, parcel, place, spot,
} from '../sorter/src/hub/flow.ts';

const all = [];
for (let l = 0; l < LOOPS.length; l++) for (let c = 0; c < CARRIERS; c++) for (let t = 0; t < TURNS; t++) all.push(parcel(l, c, t));
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

test('a lap closes on itself', () => {
  const a = loopAt(0, 0, spot()), b = loopAt(0, LAP - 1e-6, spot());
  assert.ok(far(a, b) < 1e-3);
  assert.ok(Math.abs(CARRIERS * PITCH - LAP) < 1e-9);
});

test('every life fits in its period', () => {
  for (const p of all) {
    assert.ok(feedLengths(p).all <= AHEAD, 'the feed chain is too long');
    assert.ok(p.ride + AFTER <= PERIOD - AHEAD, 'the ride is too long');
    // A chute stands past both induction lines.
    if (p.chute >= 0) assert.ok(p.ride >= 6);
  }
});

test('each door feeds the collector of its loop', () => {
  for (const p of all) {
    assert.equal(p.door % 3, p.l);
    assert.ok(p.door < DOORS && doorZ(p.door) <= FEED[p.l].turn - 14);
  }
});

test('a carrier holds one box at most', () => {
  for (const run of [0, 311.3, 977.7]) for (let l = 0; l < LOOPS.length; l++) for (let c = 0; c < CARRIERS; c++) {
    const on = [0, 1].map(t => parcel(l, c, t)).filter(p => p.chute >= 0 && life(p, run) >= 0 && life(p, run) <= p.ride);
    assert.ok(on.length <= 1);
  }
});

test('a box on the loop sits on its own carrier', () => {
  const a = spot(), b = spot();
  for (const p of all.filter((_, i) => i % 37 === 0)) {
    if (p.chute < 0) continue;
    const run = p.start + p.ride / 2;
    place(p, run, a); carrierAt(p.l, p.c, run, b);
    assert.ok(far(a, b) < 1e-6);
  }
});

test('a box never jumps while it shows', () => {
  const a = spot(), b = spot(), step = 0.05;
  for (const p of all.filter((_, i) => i % 97 === 0)) {
    if (p.chute < 0) continue;
    place(p, p.start - AHEAD, a);
    for (let t = -AHEAD + step; t < p.ride + AFTER; t += step) {
      place(p, p.start + t, b);
      if (a.shown && b.shown) assert.ok(far(a, b) < step * 2.2, `jump at ${t.toFixed(2)}`);
      Object.assign(a, b);
    }
  }
});

test('boxes keep apart on every belt and carrier', () => {
  for (const run of [0, 123.4, 700.1]) for (let l = 0; l < LOOPS.length; l++) {
    const shown = [];
    for (const p of all) {
      if (p.l !== l || p.chute < 0) continue;
      // Boxes at rest in a cage may touch.
      if (life(p, run) > p.ride + CROSS) continue;
      const s = place(p, run, spot());
      if (s.shown) shown.push(s);
    }
    shown.sort((a, b) => a.z - b.z);
    for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length && shown[j].z - shown[i].z < 0.7; j++) {
      assert.ok(far(shown[i], shown[j]) >= 0.69, `two boxes ${far(shown[i], shown[j]).toFixed(2)} m apart`);
    }
  }
});

test('a box ends at the foot of its own chute', () => {
  for (const p of all.filter((_, i) => i % 53 === 0)) {
    if (p.chute < 0) continue;
    const c = CHUTES[p.l][p.chute];
    const s = place(p, p.start + p.ride + CROSS + SLIDE / SLIDE_SPEED, spot());
    assert.ok(Math.abs(s.x - (c.x + c.out * (CHUTE.edge + CHUTE.run))) < 1e-6);
    assert.ok(Math.abs(s.y - CHUTE.low) < 1e-6 && Math.abs(s.z - c.z) <= 0.5 + 1e-9);
    assert.equal(place(p, p.start + p.ride + AFTER + 0.1, spot()).shown, false);
  }
});

test('the loops and their chutes stay clear of each other', () => {
  for (let l = 1; l < LOOPS.length; l++) {
    const reach = CHUTE.edge + CHUTE.run + 1.2;
    assert.ok(LOOPS[l] - LOOPS[l - 1] - 2 * LOOP.r >= 2 * reach + 2, 'no aisle between two loops');
  }
});
