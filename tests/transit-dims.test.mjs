// Transit hub: the pure sizes. Each flight must land on its floor and miss the tracks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AVENUE, BIKE_RAMP, BLOCK, COLS, cycleZ, FLIGHTS, FLOOR, HALL_X, holeOf, LANES, LINE, PARK, PARKED, PARKING, PIERS, RING, SIDE, SQUARE, SQUARE_BACK, STATION, STRIP, SUB, subZ, UNDER } from '../transit/src/dims.ts';

const F = FLIGHTS;
// The flight's strip lies on a line's platform, on the side n, at x.
const onPlatform = (f, side, n, x) => {
  const a = subZ(side, x, n * SUB.edge), b = subZ(side, x, n * SUB.out);
  assert.ok(f.z - f.w / 2 >= Math.min(a, b) && f.z + f.w / 2 <= Math.max(a, b), `z ${f.z} at x ${x} is off ${Math.min(a, b)} to ${Math.max(a, b)}`);
};

test('every flight climbs at 30 degrees inside the block', () => {
  for (const [name, f] of Object.entries(F)) {
    assert.ok(Math.abs(Math.atan2(f.y1 - f.y2, Math.abs(f.x2 - f.x1)) * 180 / Math.PI - 30) < 1e-6, name);
    for (const x of [f.x1, f.x2]) assert.ok(x > BLOCK.x0 + 1.5 && x < BLOCK.x1 - 1.5, name);
    assert.ok(f.z + f.w / 2 < BLOCK.front && f.z - f.w / 2 > BLOCK.back, name);
  }
});

test('the flights to the subway land on a platform', () => {
  onPlatform(F.aNear, SIDE.A, 1, F.aNear.x2);
  onPlatform(F.aFar, SIDE.A, -1, F.aFar.x2);
  onPlatform(F.bNear, SIDE.B, 1, F.bNear.x2);
  onPlatform(F.bFar, SIDE.B, -1, F.bFar.x2);
  for (const [f, n] of [[F.crossNear, 1], [F.crossFar, -1]]) {
    onPlatform(f, SIDE.A, n, f.x1);
    onPlatform(f, SIDE.B, n, f.x2);
  }
});

test('the long flights to the lower line miss the upper one', () => {
  for (const [f, n] of [[F.bNear, 1], [F.bFar, -1]]) for (let x = Math.min(f.x1, f.x2); x <= Math.max(f.x1, f.x2); x += 0.5) {
    assert.ok(n * (f.z - subZ(SIDE.A, x, n * SUB.out)) > f.w / 2, `x ${x}`);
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
  for (const s of [SIDE.A, SIDE.B]) for (const at of [BLOCK.x0, BLOCK.x1]) for (const n of [-1, 1]) {
    const z = subZ(s, at, n * SUB.tube);
    assert.ok(z < BLOCK.front && z > BLOCK.back, `${z}`);
  }
});

test('the lanes fit the road, and the trams keep clear of their platforms', () => {
  // Half widths: bus 1.275, tram 1.325, car 0.9.
  const { right, left } = LANES, { north, south, kerb, mid, median } = AVENUE;
  assert.ok(right.kerb + 1.275 < STRIP.road[0] && left.kerb - 1.275 > STRIP.road[1]);
  assert.ok(north.kerb + 1.275 < kerb[1] && south.kerb - 1.275 > kerb[0]);
  assert.ok(north.inner - 1 > mid + median / 2 && south.inner + 1 < mid - median / 2);
  for (const l of [right, left, north, south]) for (const [a, b] of [[l.kerb, l.mid], [l.mid, l.inner]]) assert.ok(Math.abs(a - b) > 1.275 + 1 + 0.8);
  assert.ok(right.inner - left.inner > 3);
  assert.ok(LINE.tram1 + 1.325 < STRIP.trams[0] && LINE.tram2 - 1.325 > STRIP.trams[1]);
  assert.ok(LINE.tram1 - LINE.tram2 > 2.65 + 0.5);
});

test('the trains fit between the station platforms, and the platforms are wide', () => {
  const [t1, t2, t3, t4, t5, t6] = STATION.tracks, [p1, p2, p3] = STATION.platforms;
  for (const [t, edge] of [[t1, p1[0]], [t2, p1[1]], [t3, p2[0]], [t4, p2[1]], [t5, p3[0]], [t6, p3[1]]]) {
    const gap = Math.abs(t - edge) - 1.41;
    assert.ok(gap > 0.1 && gap < 0.35, `${gap}`);
  }
  assert.ok(t2 - t3 > 2.82 + 1 && t4 - t5 > 2.82 + 1);
  for (const p of STATION.platforms) assert.ok(p[0] - p[1] >= 8);
  assert.ok(t1 + 1.41 < STRIP.station[0] - 0.5 && t6 - 1.41 > STRIP.station[1] + 0.5);
});

test('the station stands clear of the street and its flights land in the hall', () => {
  // A bendy bus or a van passes under the viaduct.
  assert.ok(UNDER.station - FLOOR.road > 4.5);
  assert.ok(HALL_X > AVENUE.kerb[1]);
  for (const x of PIERS) assert.ok(x < AVENUE.kerb[0] - 0.5 || x > AVENUE.kerb[1] + 0.5 || x === AVENUE.mid, `${x}`);
  for (const f of [F.p1Left, F.p1Right, F.p2Left, F.p2Right, F.p3Left, F.p3Right]) assert.ok(f.x2 > HALL_X + 1.5);
  assert.ok(F.p1Left.z + 1.2 < STATION.platforms[0][0] - 2 && F.p1Left.z - 1.2 > STATION.platforms[0][1] + 2);
});

test('the square fills the ground behind the station, strip by strip', () => {
  const strips = [SQUARE.fore, SQUARE.busOut, SQUARE.near, SQUARE.trams, SQUARE.far, SQUARE.busIn, SQUARE.plaza];
  assert.equal(strips[0][0], BLOCK.back);
  assert.equal(strips.at(-1)[1], SQUARE_BACK);
  strips.slice(1).forEach(([z], i) => assert.equal(z, strips[i][1]));
  // Two buses pass on a bus road; a tram clears each platform.
  for (const [a, b] of [SQUARE.busOut, SQUARE.busIn]) assert.ok(a - b >= 2 * 2.55 + 1.5);
  const [t1, t2] = SQUARE.tracks;
  assert.ok(t1 + 1.325 < SQUARE.trams[0] && t2 - 1.325 > SQUARE.trams[1] && t1 - t2 > 2.65 + 0.5);
  assert.ok(SQUARE.cross[0] + 1.8 < SQUARE.stand[0] && SQUARE.cross[1] - 1.8 > SQUARE.stand[1]);
  assert.ok(SQUARE.door[0] > HALL_X && SQUARE.door[1] < BLOCK.x1);
});

test('the ring lies in the block, and its lanes and the trams clear its island', () => {
  assert.ok(RING.x - RING.out > BLOCK.x0 && RING.z - RING.out > SQUARE_BACK && RING.z + RING.out < BLOCK.back);
  assert.ok(RING.inner - 1.275 > RING.island && RING.outer + 1.275 < RING.out && RING.outer - RING.inner > 2.55 + 0.8);
  assert.ok(Math.abs((SQUARE.trams[0] + SQUARE.trams[1]) / 2 - RING.z) < 0.01);
  // The lanes that reach the ring fit between its kerbs.
  for (const l of [AVENUE.north, AVENUE.south]) assert.ok(Math.abs(l.mid - RING.x) + 1.275 < RING.half);
});

test('the lawns are convex, lie in the square and leave paths; the trees stand on them', () => {
  const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const within = (line, p) => new Set(line.map((a, i) => Math.sign(side(a, line[(i + 1) % line.length], p)))).size === 1;
  const all = [PARK.corner, ...PARK.lawns];
  for (const { line, trees } of all) {
    assert.equal(new Set(line.map((a, i) => Math.sign(side(a, line[(i + 1) % line.length], line[(i + 2) % line.length])))).size, 1);
    for (const [x, z] of line) assert.ok(x > BLOCK.x0 && x < BLOCK.x1 && z > SQUARE_BACK && z < SQUARE.plaza[0] - 5, `${x} ${z}`);
    for (const p of trees) assert.ok(within(line, p), `${p}`);
  }
  // No corner of a lawn comes within 2.4 m of another lawn's edge.
  for (const a of all) for (const b of all) if (a !== b) for (const p of a.line) b.line.forEach((q, i) => {
    const r = b.line[(i + 1) % b.line.length], dx = r[0] - q[0], dz = r[1] - q[1];
    const t = Math.min(1, Math.max(0, ((p[0] - q[0]) * dx + (p[1] - q[1]) * dz) / (dx * dx + dz * dz)));
    assert.ok(Math.hypot(p[0] - q[0] - t * dx, p[1] - q[1] - t * dz) > 2.4, `${p} and ${q}`);
  });
});

test('the bike park fits the concourse, and its bicycles stand clear of the columns and the ramp', () => {
  assert.ok(PARKED.length > 300, `${PARKED.length}`);
  assert.ok(FLOOR.concourse + PARKING.tier + 1.1 < UNDER.street, 'the upper level has headroom');
  for (const { x, z } of PARKED) {
    assert.ok(x > PARKING.x0 && x < BLOCK.x1 - 1 && z - 0.9 > PARKING.z0 && z + 0.9 < BLOCK.front - 0.6, `${x} ${z}`);
    for (const cx of COLS.x) for (const cz of COLS.z) assert.ok(Math.abs(x - cx) > 0.6 || Math.abs(z - cz) > 1.2, `a column at ${cx}, ${cz}`);
    assert.ok(z + 0.95 < BIKE_RAMP.z - BIKE_RAMP.w / 2, 'the ramp');
  }
});

test('the cycle path lies on the front pavement, clear of the holes in it, and meets its crossing without a step', () => {
  for (let x = -100; x < 100; x += 0.5) {
    const [a, b] = cycleZ(x), [c] = cycleZ(x + 0.5);
    assert.ok(b - a > 1.15 && b < BLOCK.front && a > STRIP.road[0] + 2.5 && Math.abs(c - a) < 0.1, `${x}: ${a} to ${b}`);
    for (const f of [FLIGHTS.pavement, BIKE_RAMP]) { const h = holeOf(f, FLOOR.pavement - UNDER.street); if (x > h.a - 1 && x < h.b + 1) assert.ok(a > h.d, `the hole at ${x}`); }
  }
});
