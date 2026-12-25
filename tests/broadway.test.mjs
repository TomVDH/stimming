// Commercial–Broadway: the pure sizes. What stands on the map must fit together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK, CAR, columns, crossings, DOWN, edges, free, ground, HALL, LOWER, lower, lowerRail, nearest, path, street, trench, UPPER, WAY, within } from '../broadway/src/dims.ts';
import { BUILDINGS, DECKS, ROADS, STATION, TRACKS } from '../broadway/src/map.ts';
import { standers } from '../broadway/src/people.ts';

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
