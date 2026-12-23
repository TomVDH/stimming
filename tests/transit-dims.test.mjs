// Transit hub: the pure sizes. Each flight must land on its floor and miss the tracks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BEAM, BLOCK, DECK, FLIGHTS, FLOOR, holeOf, LINE, SIDE, STRIP, SUB, subZ, UNDER } from '../transit/src/dims.ts';

const F = FLIGHTS;
// The flight's strip lies on a line's platform, on the side n, at x.
const onPlatform = (f, side, n, x) => {
  const a = subZ(side, x, n * SUB.edge), b = subZ(side, x, n * SUB.out);
  assert.ok(f.z - f.w / 2 >= Math.min(a, b) && f.z + f.w / 2 <= Math.max(a, b), `z ${f.z} at x ${x} is off ${Math.min(a, b)} to ${Math.max(a, b)}`);
};

test('every flight climbs at 30 degrees inside the block', () => {
  for (const [name, f] of Object.entries(F)) {
    assert.ok(Math.abs(Math.atan2(f.y1 - f.y2, Math.abs(f.x2 - f.x1)) * 180 / Math.PI - 30) < 1e-6, name);
    for (const x of [f.x1, f.x2]) assert.ok(Math.abs(x) < BLOCK.x - 1.5, name);
    assert.ok(f.z + f.w / 2 < BLOCK.front && f.z - f.w / 2 > BLOCK.back, name);
  }
});

test('the flights to the subway land on a platform', () => {
  onPlatform(F.aNear, SIDE.A, 1, F.aNear.x2);
  onPlatform(F.aFar, SIDE.A, -1, F.aFar.x2);
  onPlatform(F.bNear, SIDE.B, 1, F.bNear.x2);
  for (const [f, n] of [[F.crossNear, 1], [F.crossFar, -1]]) {
    onPlatform(f, SIDE.A, n, f.x1);
    onPlatform(f, SIDE.B, n, f.x2);
  }
});

test('the hole of a crossing flight stays inside the upper platform', () => {
  for (const [f, n] of [[F.crossNear, 1], [F.crossFar, -1]]) {
    const h = holeOf(f, 0.6);
    onPlatform(f, SIDE.A, n, h.a);
    onPlatform(f, SIDE.A, n, h.b);
  }
});

test('the lower subway train passes under the upper line', () => {
  const roof = FLOOR.subB - SUB.rise + 3.6, foot = FLOOR.subA - SUB.rise - 0.18 - 0.97;
  assert.ok(foot - roof > 0.5, `${foot - roof}`);
});

test('the platforms and the tubes stay inside the block', () => {
  const x = SUB.half * Math.cos(SUB.turn);
  for (const s of [SIDE.A, SIDE.B]) for (const at of [-x, x]) for (const n of [-1, 1]) {
    const z = subZ(s, at, n * SUB.out);
    assert.ok(z < BLOCK.front && z > BLOCK.back, `${z}`);
  }
  for (const s of [SIDE.A, SIDE.B]) for (const at of [-BLOCK.x, BLOCK.x]) for (const n of [-1, 1]) {
    const z = subZ(s, at, n * SUB.tube);
    assert.ok(z < BLOCK.front && z > BLOCK.back, `${z}`);
  }
});

test('each street line keeps clear of its neighbours', () => {
  // Half widths: bus, tram, train and monorail.
  assert.ok(LINE.bus - 1.275 > STRIP.island[0]);
  assert.ok(LINE.tram1 + 1.325 < STRIP.island[1]);
  assert.ok(LINE.tram1 - LINE.tram2 > 2.65 + 0.3);
  assert.ok(LINE.tram2 - 1.325 > STRIP.broad[0]);
  assert.ok(LINE.train1 + 1.41 < STRIP.broad[1]);
  assert.ok(LINE.train1 - LINE.train2 > 2.82 + 0.5);
  assert.ok(LINE.monorail + 1.475 < DECK.far);
  assert.ok(BEAM.top < FLOOR.monorail && UNDER.monorail < FLOOR.monorail);
});
