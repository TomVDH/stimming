// The hall's parcel paths: colours, drops and the share that rides on.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FALL, GATES, LANES, SLOTS, SPUR, THROUGH, Z0, gateColour, gateSide, gateZ, parcelColour, place, target,
} from '../sorter/src/hall/flow.ts';

const spot = () => ({ dx: 0, dy: 0, z: 0, shown: true });

test('a diverted parcel takes a gate of its own colour', () => {
  for (let l = 0; l < LANES.length; l++) for (let s = 0; s < SLOTS; s++) {
    const g = target(l, s, 3);
    if (g >= 0) assert.equal(gateColour(g), parcelColour(l, s));
  }
});

test('about the set share rides to the end', () => {
  let through = 0, all = 0;
  for (let l = 0; l < LANES.length; l++) for (let s = 0; s < SLOTS; s++, all++) if (target(l, s, 1) < 0) through++;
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
  assert.ok(gateZ(GATES - 1) < 20);
});
