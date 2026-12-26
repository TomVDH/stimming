// Commercial–Broadway: the pure sizes. What stands on the map must fit together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK, CAR, columns, crossings, DOWN, edges, free, ground, HALL, LOWER, lower, lowerRail, nearest, path, street, trench, UPPER, WAY, within } from '../transit/src/broadway/dims.ts';
import { BUILDINGS, DECKS, ROADS, STATION, TRACKS } from '../transit/src/broadway/map.ts';
import { standers } from '../transit/src/broadway/people.ts';
import { LINES, LONG, makeTrains, MIDS, place, shown } from '../transit/src/broadway/trains.ts';
import { TRAINS } from '../shared/vehicles/sizes.ts';

const onBlock = ([x, z]) => x > BLOCK.x0 && x < BLOCK.x1 && z > BLOCK.back && z < BLOCK.front;
const walk = function* (line, step = 2) { const p = path(line); for (let s = 0; s <= p.long; s += step) { const q = p.at(s); if (onBlock([q.x, q.z])) yield [q.x, q.z]; } };

test('the trench is as deep and as wide as the city measured it', () => {
  for (let x = LOWER.x0; x <= LOWER.x1; x += 5) {
    const t = trench(x), wide = t.south - t.north, floor = t.floorSouth - t.floorNorth, deep = street(x, t.south) - t.floor;
    assert.ok(wide > 46 && wide < 53, `${wide} m across at ${x}`);
    assert.ok(floor > 22 && floor < 27, `${floor} m floor at ${x}`);
    assert.ok(deep > 17 && deep < 20, `${deep} m deep at ${x}`);
  }
  assert.ok(Math.abs(street(0, -20)) < 1);
});

test('the ground runs on without a cliff over the banks', () => {
  for (let x = BLOCK.x0; x <= BLOCK.x1; x += 9) for (let z = BLOCK.back; z < BLOCK.front; z += 0.5) assert.ok(Math.abs(ground(x, z + 0.5) - ground(x, z)) < 5, `${x}, ${z}`);
});

test('the lower tracks lie on the floor, clear of the platform and of each other', () => {
  for (const line of [TRACKS.lowerNorth, TRACKS.lowerSouth, TRACKS.freight]) for (const [x, z] of walk(line)) {
    const t = trench(x), over = lowerRail(x) - t.floor;
    assert.ok(z > t.floorNorth - 0.5 && z < t.floorSouth + 0.5, `${x}, ${z} is off the floor`);
    assert.ok(over > 0.35 && over < 1.6, `the rail is ${over} m over the floor at ${x}`);
  }
  for (const [x, z] of walk(TRACKS.lowerSouth)) assert.ok(nearest(TRACKS.freight, [x, z]).d > 4, `${x}`);
  for (const line of [TRACKS.lowerNorth, TRACKS.lowerSouth]) for (const [x, z] of walk(line)) if (x > LOWER.x0 && x < LOWER.x1) {
    const gap = Math.max(edges(x).north - z, z - edges(x).south);
    assert.ok(gap > CAR.wide / 2 - 0.2 && gap < CAR.wide / 2 + 0.3, `${gap} m from the platform at ${x}`);
  }
});

test('the guideway clears the streets, and no column stands on a street, a track or a bridge', () => {
  for (const line of [TRACKS.upperWest, TRACKS.upperEast]) {
    for (const p of walk(line)) for (const r of ROADS) if (nearest(r.line, p).d < r.wide / 2) assert.ok(WAY.under - street(...p) > 4.5, `${p}`);
    const all = columns(line);
    assert.ok(all.length > 5);
    for (const { x, z } of all) assert.ok(free([x, z]), `${x}, ${z}`);
    all.slice(1).forEach((c, i) => assert.ok(Math.hypot(c.x - all[i].x, c.z - all[i].z) < 50));
  }
});

test('a train at an upper platform stands beside it, and never in it', () => {
  for (const [line, edge] of [[TRACKS.upperWest, STATION.island], [TRACKS.upperEast, STATION.island], [TRACKS.upperEast, STATION.outer]]) {
    const near = [...walk(line)].map(p => nearest([...edge, edge[0]], p).d).filter(d => d < 3);
    assert.ok(near.length > 30 && near.every(d => d > CAR.wide / 2 - 0.25), `${Math.min(...near)}`);
  }
});

test('the stairs go from the hall to the lower platform', () => {
  assert.equal(DOWN.x1, HALL.x1);
  assert.ok(Math.abs(DOWN.y2 - lower(DOWN.x2)) < 0.1 && DOWN.x2 < LOWER.x1);
  assert.ok(DOWN.z - DOWN.w / 2 > edges(DOWN.x2).north + 1.5 && DOWN.z + DOWN.w / 2 < edges(DOWN.x2).south - 1.5);
});

test('each bridge spans the whole trench', () => {
  for (const [name, deck] of Object.entries(DECKS)) for (const z of [-30, -45, -60, -68]) assert.equal(crossings(deck, z).length, 2, `${name} at ${z}`);
});

test('no building stands in the trench, on a big street or in the station', () => {
  for (const { line } of BUILDINGS) for (const p of line) {
    const t = trench(p[0]);
    assert.ok(p[1] > t.south || p[1] < t.north, `${p}`);
    assert.ok(!Object.values(STATION).slice(0, 2).some(s => within(p, s)), `${p}`);
  }
});

test('everybody stands on a floor of the block', () => {
  for (const p of standers(200)) {
    assert.ok(onBlock([p.x, p.z]));
    const floors = [UPPER, HALL.y, lower(p.x), street(p.x, p.z)];
    assert.ok(floors.some(y => Math.abs(y - p.y) < 0.01), `${p.x}, ${p.y}, ${p.z}`);
  }
});

test('each train keeps right, and its doors open to its platform only', () => {
  const sides = Object.fromEntries(LINES.map(l => [l.id, [l.right, l.left]]));
  assert.deepEqual(sides, { upperEast: [true, true], upperWest: [false, true], lowerSouth: [false, true], lowerNorth: [false, true] });
});

test('a train at its stop stands along its platform', () => {
  for (const track of LINES) {
    const train = { track, state: 'stand', s: track.stop }, spots = MIDS.map((_, i) => place(train, i));
    if (track.id.startsWith('lower')) for (const p of spots) assert.ok(p.x - 9 > LOWER.x0 && p.x + 9 < LOWER.x1, `${track.id} at ${p.x}`);
    else for (const p of spots) assert.ok(nearest([...STATION.island, STATION.island[0]], [p.x, p.z]).d < 2.2, `${track.id} at ${p.x}, ${p.z}`);
    const floor = spots[0].y + TRAINS.metro.floor;
    assert.ok(Math.abs(floor - (track.id.startsWith('lower') ? lower(spots[0].x) : UPPER)) < 0.01);
  }
});

test('trains run at real speed, stop, open their doors only at a stop, and come back', () => {
  const trains = makeTrains(), seen = new Map(LINES.map(l => [l, new Set()])), dt = 1 / 30;
  const was = trains.all.map(a => ({ s: a.s, v: a.v, state: a.state }));
  for (let t = 0; t < 400; t += dt) {
    trains.step(dt);
    trains.all.forEach((a, i) => {
      const b = was[i];
      seen.get(a.track).add(a.state);
      assert.ok(a.v <= 14 && a.v >= 0);
      if (a.state === b.state && a.state !== 'away') {
        assert.ok(a.s >= b.s - 1e-9 && a.s - b.s <= 14 * dt + 1e-9, `${a.track.id} jumps`);
        assert.ok(a.v - b.v < 1.05 * dt && b.v - a.v < 1.3 * dt, `${a.track.id}: ${(a.v - b.v) / dt} m/s2`);
      }
      if (a.door > 0) assert.ok(a.state === 'stand' && a.s === a.track.stop, `${a.track.id} opens a door on the way`);
      Object.assign(b, { s: a.s, v: a.v, state: a.state });
    });
  }
  for (const [l, states] of seen) assert.equal(states.size, 4, l.id);
});

test('a train is off the block before it goes away, and the cars keep their distance', () => {
  for (const track of LINES) {
    for (const s of [0, track.way.long + LONG]) MIDS.forEach((_, i) => { const p = place({ track, s }, i); if (shown({ track, state: 'out', s }, i)) assert.ok(!onBlock([p.x, p.z]), `${track.id} at ${s}`); });
    for (let s = LONG; s < track.way.long; s += 3) for (let i = 1; i < MIDS.length; i++) {
      const a = place({ track, s }, i - 1), b = place({ track, s }, i), d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      assert.ok(Math.abs(d - 17.02) < 0.25, `${track.id}: ${d} m between two cars at ${s}`);
    }
  }
});
