// Robot car park: the lanes at a turntable, on the Shaft.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../carpark/src/shaft/site.ts';
import { bendAt, DOORS, FAR, HALF, IN, lane, OUT, WAIT } from '../carpark/src/lane.ts';

test('the lanes run on without a jump, and stand clear of each other', () => {
  for (const d of DOORS.keys()) for (const way of [OUT, IN]) for (let s = 0; s < FAR; s += 0.1) {
    const a = lane(d, way, s), b = lane(d, way, s + 0.1);
    assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 0.1) < 1e-3, `a jump at ${s}`);
    // The car looks along its lane: away from the garage on the way out.
    const drive = way === OUT ? 10 : -10;
    assert.ok(Math.abs((b.x - a.x) * drive - Math.cos(a.h)) < 0.02 && Math.abs((b.z - a.z) * drive + Math.sin(a.h)) < 0.02);
  }
  for (const d of DOORS.keys()) assert.ok(Math.abs(lane(d, IN, WAIT, -HALF).z - lane(d, OUT, WAIT, -HALF).z) > 1.5);
});

test('the two doors mirror each other', () => {
  for (const way of [OUT, IN]) for (let s = 0; s < FAR; s += 1) {
    const [a, b] = DOORS.map((_, d) => lane(d, way, s));
    assert.ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.z + b.z) < 1e-9);
  }
});

test('a car signals to the side of the bend ahead, and not on the straight street', () => {
  for (const d of DOORS.keys()) {
    // A car comes in down its lane, and a car leaves up its lane.
    for (const [way, to, from] of [[IN, -1, WAIT], [OUT, 1, 0]]) {
      const turn = bendAt(d, way, from, to), end = lane(d, way, from + to * 10), start = lane(d, way, from);
      // A growing h turns the car to its left: 1.
      assert.equal(turn, Math.sign(end.h - start.h));
      assert.notEqual(turn, 0);
      assert.equal(bendAt(d, way, 30, to), 0);
    }
  }
  // The doors mirror each other, so their cars signal to opposite sides.
  assert.equal(bendAt(0, IN, WAIT, -1), -bendAt(1, IN, WAIT, -1));
});
