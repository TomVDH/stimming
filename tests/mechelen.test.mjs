// Transit hub, Mechelen: the pure sizes. What stands on the map, and what the plan for 2030 adds, must fit together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK, BOXES, BUSES, DECK, edges, feet, flights, HALL, holeOver, LOW, middle, offSlant, PARK, ROAD, ROADS, roadY, ROOMS, SLANT, SLANT_WIDE, stops, STREET, WAVE, waveAt, WELL } from '../transit/src/mechelen/dims.ts';
import { HOUSES, PLATFORMS, ROOF, TANGENT, TRACKS } from '../transit/src/mechelen/map.ts';
import { free, standers } from '../transit/src/mechelen/people.ts';
import { fine, nearest } from '../transit/src/lines.ts';

const onBlock = ([x, z]) => x >= BLOCK.x0 && x <= BLOCK.x1 && z >= BLOCK.back && z <= BLOCK.front;
const steps = (a, b, n) => Array.from({ length: Math.floor((b - a) / n) + 1 }, (_, i) => a + i * n);

test('the block is 250 by 230 m, as in the plan', () => {
  assert.equal(BLOCK.x1 - BLOCK.x0, 250);
  assert.equal(BLOCK.front - BLOCK.back, 230);
});

test('twelve tracks cross the block in order, with no sharp bend', () => {
  assert.equal(TRACKS.length, 12);
  for (const [i, t] of TRACKS.entries()) {
    assert.ok(t[0][0] < BLOCK.x0 && t[t.length - 1][0] > BLOCK.x1);
    if (i) t.forEach((p, k) => assert.ok(p[1] - TRACKS[i - 1][k][1] > 3.1, `tracks ${i} and ${i + 1} at ${p[0]}`));
    t.slice(2).forEach((p, k) => assert.ok(Math.abs(p[1] - 2 * t[k + 1][1] + t[k][1]) < 1.7, `track ${i + 1} at ${p[0]}`));
  }
});

test('each track has its platform beside it, and a train clears every platform', () => {
  assert.deepEqual(PLATFORMS.flatMap(p => p.tracks.split(', ').map(Number)), Array.from({ length: 12 }, (_, i) => i + 1));
  const half = BOXES.train.wide / 2;
  for (const row of PLATFORMS) for (const x of steps(BLOCK.x0, BLOCK.x1, 5)) {
    const { back, front } = edges(row, x);
    assert.ok(front - back > 3.5, `platform ${row.tracks} is ${front - back} m wide at ${x}`);
    for (const [i, t] of TRACKS.entries()) {
      const k = t.findIndex(p => p[0] >= x), [a, b] = [t[k - 1], t[k]], z = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]), off = Math.max(back - z, z - front);
      assert.ok(off > half - 0.05, `track ${i + 1} is ${off} m from platform ${row.tracks} at ${x}`);
      if (row.tracks.split(', ').includes(String(i + 1))) assert.ok(off < 1.8, `platform ${row.tracks} is ${off} m from its track at ${x}`);
    }
  }
});

test('the roof has the length of the one that stands, and lets a train and its wires pass', () => {
  assert.ok(Math.abs(WAVE.x1 - WAVE.x0 - (ROOF.x1 - ROOF.x0)) < 1.5);
  assert.equal(feet().length, 4);
  for (const x of feet()) assert.ok(Math.abs(waveAt(x) - WAVE.trough) < 0.01);
  assert.ok(DECK.platform + WAVE.trough - WAVE.thick - DECK.rail > 6);
  assert.ok(Math.abs(WAVE.crest - 13) < 0.6);
});

test('the levels stand clear of each other', () => {
  assert.ok(Math.abs(DECK.platform - DECK.rail - 0.76) < 0.001);
  assert.ok(DECK.ceiling - STREET.road > BOXES.bus.high + 0.6);
  assert.ok(STREET.slab - LOW.floor > 2.5);
  assert.ok(ROAD.ceiling - ROAD.floor > 4.4);
  for (const [i, y] of PARK.floors.entries()) assert.ok((i ? PARK.floors[i - 1] - PARK.slab : STREET.slab) - y > 2.4);
  // Past the hall the climbing road keeps its height under the deck.
  for (const x of steps(HALL.x1, BLOCK.x1, 5)) assert.ok(DECK.ceiling - roadY(x) > 5);
});

test('the Tangent lies in its rooms, under the bypass', () => {
  assert.equal(TANGENT.length, 2);
  for (const line of ROADS) for (const [x, z] of line) if (x <= BLOCK.x1) assert.ok(z - ROAD.half > ROOMS.tunnel.c - 0.3 && z + ROAD.half < ROOMS.tunnel.d + 0.4, `${x}, ${z}`);
  for (const [x, z] of ROADS[0]) assert.ok(z < edges(PLATFORMS[7], x).front, `${x}, ${z}`);
});

test('the stairs climb at 30 degrees from the hall, stay on their platform, and miss the road and the well', () => {
  assert.equal(flights().length, 16);
  flights().forEach((f, i) => {
    const row = PLATFORMS[i >> 1], hole = holeOver(f);
    assert.ok(Math.abs(Math.atan2(f.y1 - f.y2, Math.abs(f.x1 - f.x2)) - Math.PI / 6) < 0.001);
    for (const x of [hole.a, hole.b]) { const { back, front } = edges(row, x); assert.ok(hole.c > back + 0.4 && hole.d < front - 0.4, `platform ${row.tracks} at ${x}`); }
    for (const x of feet()) assert.ok(x < Math.min(f.x1, f.x2) - 1 || x > Math.max(f.x1, f.x2) + 1, `a foot of the roof stands in the stairs at ${x}`);
    for (const x of [f.x1, f.x2]) assert.ok(offSlant([x, f.z], 1) && (x < WELL.a || x > WELL.b));
    assert.ok(Math.max(f.x1, f.x2) < HALL.x1);
  });
});

test('17 bus stops stand on the car park, clear of each other and of the station', () => {
  assert.equal(stops().length, 17);
  const deep = BUSES.long / 2 * Math.abs(Math.sin(BUSES.turn)) + BUSES.wide / 2, long = BUSES.long / 2 * Math.cos(BUSES.turn) + BUSES.wide / 2;
  for (const [x, z] of stops()) {
    assert.ok(onBlock([x - long, z]) && onBlock([x + long, z]), `${x}`);
    assert.ok(z - deep > BUSES.lane[0] + 3.5 && z + deep < BUSES.lane[1] - 3.5);
  }
  // A bus fits between two stops, across them.
  assert.ok(BUSES.step * Math.abs(Math.sin(BUSES.turn)) - BUSES.wide > BOXES.bus.wide - 0.1);
});

test('the slanted road runs from the city side to the bus station', () => {
  assert.ok(SLANT[0][1] < HALL.back && SLANT[SLANT.length - 1][1] > BUSES.lane[0]);
  for (const p of fine(SLANT, 4)) assert.ok(onBlock(p));
  assert.ok(nearest(SLANT, [WELL.a, WELL.d]).d > SLANT_WIDE);
});

test('the houses stand behind the square, with a height from the surface picture', () => {
  assert.ok(HOUSES.length > 15);
  for (const { high, line } of HOUSES) { assert.ok(high > 2.5 && high < 17); for (const p of line) assert.ok(onBlock(p) && p[1] < -100); }
});

test('everybody stands on a floor of the block', () => {
  const floors = [DECK.platform, 0, STREET.walk, STREET.walk - 0.05, LOW.floor];
  for (const p of standers(260)) {
    assert.ok(onBlock([p.x, p.z]), `${p.x}, ${p.z}`);
    assert.ok(floors.some(y => Math.abs(y - p.y) < 0.01), `${p.y}`);
    if (p.y === DECK.platform) assert.ok(PLATFORMS.some(row => { const { back, front } = edges(row, p.x); return p.z > back + 0.5 && p.z < front - 0.5; }), `${p.x}, ${p.z}`);
    if (p.y === 0) assert.ok(free([p.x, p.z]), `${p.x}, ${p.z}`);
  }
  assert.ok(middle(PLATFORMS[0], 0) < -38);
});
