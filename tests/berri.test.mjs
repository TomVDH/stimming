// Transit hub, Berri-UQAM: the map lies on the block, the levels lie in order, and every train has room.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AIR, BASE, BLOCK, BOXES, COLUMNS, EDGE, ground, HALL, LEVELS, MIDDLE, PLATFORMS, ROOMS, sinks, soilAt, SPIRE, SUNK, TILES, toRoad, TRACKS, TUNNEL } from '../transit/src/berri/dims.ts';
import { HOUSES, LAND, ROADS, TREES } from '../transit/src/berri/map.ts';
import { standers } from '../transit/src/berri/people.ts';
import { nearest, path, within } from '../transit/src/lines.ts';

const { x0, x1, back, front } = BLOCK, on = ([x, z], more = 0.06) => x >= x0 - more && x <= x1 + more && z >= back - more && z <= front + more;
const solid = (x, y, z) => soilAt(x, z).some(s => s.low < y && (s.high === Infinity ? ground(x, z) : s.high) > y);
const stays = (x, y, z) => soilAt(x, z).some(s => s.sinks === 'solid' && s.low < y && s.high > y);

test('the block has the size that Tom chose, and the map stays on it', () => {
  assert.deepEqual([x1 - x0, front - back], [257, 245]);
  for (const { line } of [...ROADS, ...HOUSES]) for (const p of line) assert.ok(on(p), `${p}`);
  for (const { way } of TRACKS) for (const p of way) assert.ok(on(p), `${p}`);
  for (const p of TREES) assert.ok(on(p) && toRoad(p) > 0, `tree ${p}`);
});
test('the platforms lie at their published depths, in the right order', () => {
  assert.deepEqual(['orange', 'green', 'yellow'].map(l => LEVELS[l].platform), [-10.7, -16.8, -27.4]);
  const { orange: o, green: g, yellow: y } = LEVELS;
  const up = [BASE, y.bed, y.rail, y.platform, y.ceiling, g.bed, g.rail, g.platform, g.ceiling, o.bed, o.rail, o.platform, o.ceiling, HALL.floor, HALL.ceiling, 0];
  up.slice(1).forEach((v, i) => assert.ok(v > up[i], `${v} over ${up[i]}`));
  assert.equal(SUNK.front, y.ceiling);
});
test('the ground is that of the city: level to the north, and 4 m lower at rue Sainte-Catherine', () => {
  for (const r of LAND.high) assert.equal(r.length, 33);
  assert.equal(LAND.high.length, 36);
  for (const [x, z, y] of [[0, -17, 0], [-100, -20, -0.6], [100, -20, -3.2], [128, 40, -3.7], [0, 101, -0.6], [-60, -122, 0.1]]) assert.ok(Math.abs(ground(x, z) - y) < 0.6, `${x}, ${z}: ${ground(x, z)}`);
  for (const { name, line } of ROADS) { const way = path(line); for (let s = 0; s + 2 < way.long; s += 2) { const a = way.at(s), b = way.at(s + 2); assert.ok(Math.abs(ground(a.x, a.z) - ground(b.x, b.z)) < 0.25, `${name} at ${a.x}, ${a.z}`); } }
});
test('each platform is 152 m long, 3.8 m wide or more, and lies in its room', () => {
  assert.equal(PLATFORMS.length, 6);
  for (const { line, outline } of PLATFORMS) {
    const k = line === 'green' ? 1 : 0, at = outline.map(p => p[k]);
    assert.ok(Math.abs(Math.max(...at) - Math.min(...at) - 152) < 0.1, line);
    const wall = outline.at(-1)[1 - k];
    for (const p of outline.slice(0, -2)) { assert.ok(Math.abs(p[1 - k] - wall) > 3.8, `${line} at ${p}`); assert.ok(Math.abs(nearest(MIDDLE[line], p).d - EDGE) < 0.05); }
  }
});
test('a train of nine cars fits the platform, and its room and tunnel let it through', () => {
  const { long, gap, wide, high } = BOXES.metro;
  assert.ok(Math.abs(9 * long + 8 * gap - 152.4) < 0.1);
  for (const { line, way } of TRACKS) {
    const { rail } = LEVELS[line], l = path(way);
    for (let s = 1; s < l.long; s += 1.5) { const p = l.at(s), c = Math.cos(p.turn), d = Math.sin(p.turn); for (const off of [-wide / 2 - 0.1, 0, wide / 2 + 0.1]) for (const y of [rail + 0.05, rail + high + 0.2]) assert.ok(!solid(p.x - d * off, y, p.z + c * off), `${line} at ${p.x.toFixed(1)}, ${y}, ${p.z.toFixed(1)}`); }
    for (const c of COLUMNS) if (c.low < rail + high && c.high > rail) assert.ok(nearest(way, [c.x, c.z]).d > wide / 2 + 0.9, `column ${c.x}, ${c.z}`);
  }
});
test('the two streets stay over the station, and no room breaks through the ground', () => {
  for (const r of AIR) for (const x of [r.x0 + 0.1, r.x1 - 0.1]) for (const z of [r.z0 + 0.1, r.z1 - 0.1]) assert.ok(ground(x, z) - r.y1 > 0.6, `${x}, ${z}`);
  for (let x = x0 + 1; x < x1; x += 4) assert.ok(stays(x, ground(x, -18) - 0.3, -18));
  for (let z = back + 1; z < front; z += 4) assert.ok(stays(0, ground(0, z) - 0.3, z));
});
test('when the ground sinks, all three lines are open to the side that faces the viewer', () => {
  // From rue Saint-Denis: nothing that stays stands before the orange platforms, or over the yellow ones.
  for (const x of [-100, -60, -25, 30]) for (let z = -8; z < front; z += 3) assert.ok(!stays(x, -9.5, z), `${x}, ${z}`);
  for (const x of [-70, -20, 20, 70]) for (const y of [-22, -10, -3]) assert.ok(!stays(x, y, 100));
  // The green platforms are open on both sides.
  for (let z = 12; z < 101; z += 3) for (const x of [-20, 16]) assert.ok(!stays(x, -15, z));
  // From rue Saint-Hubert: the orange platforms again.
  for (const x of [-100, -60, -25, 30]) for (let z = back + 1; z < -26; z += 3) assert.ok(!stays(x, -9.5, z), `${x}, ${z}`);
  assert.ok(sinks(60, -2) === 'front' && sinks(60, 50) === 'front' && sinks(60, -70) === 'earth' && sinks(60, -18) === 'solid' && sinks(0, 60) === 'solid');
});
test('each wall of a room lies on the edge of a tile', () => {
  for (const r of AIR) { for (const x of [r.x0, r.x1]) assert.ok(TILES.x.some(v => Math.abs(v - x) < 1e-4), `x ${x}`); for (const z of [r.z0, r.z1]) assert.ok(TILES.z.some(v => Math.abs(v - z) < 1e-4), `z ${z}`); }
  assert.ok(TUNNEL.high > BOXES.metro.high + 0.4 + 0.2);
});
test('the big houses have their measured heights', () => {
  const roof = n => HOUSES.find(h => h.name === n).roof;
  assert.ok(Math.abs(roof('library') - 21) < 1 && Math.abs(roof('university') - 17.2) < 1 && Math.abs(roof('terminal') - 5.7) < 1);
  assert.ok(within([SPIRE.x, SPIRE.z], HOUSES.find(h => h.name === 'university').line));
});
test('everybody stands on a floor, and clear of the tracks, the roads and the columns', () => {
  const all = standers(320);
  assert.ok(all.length > 310);
  for (const { x, y, z } of all) {
    const line = Object.keys(LEVELS).find(l => LEVELS[l].platform === y);
    if (line) assert.ok(PLATFORMS.some(p => p.line === line && within([x, z], p.outline)) && x > ROOMS[line].x0 && x < ROOMS[line].x1);
    else if (y === HALL.floor) assert.ok(x > HALL.x0 && x < HALL.x1);
    else assert.ok(toRoad([x, z]) > 0.5 && sinks(x, z) === 'solid');
    for (const c of COLUMNS) assert.ok(y < c.low - 1 || y > c.high || Math.abs(c.x - x) > 0.6 || Math.abs(c.z - z) > 0.6);
  }
});
