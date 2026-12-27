// Transit hub, Brussels: the pure sizes. What stands on the map must fit together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK, BOXES, canopies, CANOPY, DECK, DEEP, HALL, HALLS, holeOver, leftOf, lineAt, lowOf, railOf, ROOM, STAIRS, STREET } from '../transit/src/brussels/dims.ts';
import { BUILDINGS, METRO, PLATFORMS, STANDS, STREETS, SWITCHES, TRACKS, TRAMS, VIADUCT } from '../transit/src/brussels/map.ts';
import { standers, standY } from '../transit/src/brussels/people.ts';
import { WAYS } from '../transit/src/brussels/tracks.ts';
import { fine, nearest, path, spans, within } from '../transit/src/lines.ts';

const onBlock = ([x, z]) => x > BLOCK.x0 && x < BLOCK.x1 && z > BLOCK.back && z < BLOCK.front;
const through = WAYS.filter(w => w.length > 4);
const area = l => Math.abs(l.reduce((s, b, i) => { const a = l[(i || l.length) - 1]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

test('the block is 250 by 245 m, as Tom chose', () => {
  assert.equal(BLOCK.x1 - BLOCK.x0, 250);
  assert.equal(BLOCK.front - BLOCK.back, 245);
});

test('19 tracks come in from the platforms, and each finds its way through the switches to the city', () => {
  assert.equal(through.length, 19);
  for (const w of through) {
    assert.ok(w[w.length - 1][0] > BLOCK.x1 + 40, `${w[0]} ends at ${w[w.length - 1]}`);
    // A train runs no sharp bend.
    fine(w, 5).slice(2).forEach((p, i, all) => { if (i > 1) { const [a, b] = [all[i - 2], all[i - 1]], t = Math.atan2(p[1] - b[1], p[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); assert.ok(Math.abs(t) < 0.35, `${b}`); } });
  }
  assert.ok(SWITCHES.length > 30);
});

test('the tracks lie on the viaduct, all along it', () => {
  for (const w of through) for (const p of fine(w, 6)) {
    const decks = [VIADUCT.deck, VIADUCT.bridge, VIADUCT.past];
    assert.ok(decks.some(d => within(p, d) || nearest([...d, d[0]], p).d < 0.6), `${p}`);
  }
});

test('a train clears every platform', () => {
  const half = BOXES.train.wide / 2;
  for (const { tracks, line } of PLATFORMS) for (const t of TRACKS) for (const p of fine(t, 4)) if (p[0] > BLOCK.x0) {
    assert.ok(!within(p, line), `a track runs through platform ${tracks} at ${p}`);
    assert.ok(nearest([...line, line[0]], p).d > half - 0.05, `${nearest([...line, line[0]], p).d} m from platform ${tracks} at ${p}`);
  }
});

test('the covered street has room for a tram, and the platforms lie 0.7 m over the rails', () => {
  assert.ok(DECK.ceiling - STREET.road > BOXES.tram.high + 0.7);
  assert.ok(Math.abs(DECK.platform - DECK.rail - 0.7) < 0.1);
  // No solid part of the viaduct stands on the tram tracks.
  for (const t of TRAMS) for (const p of fine(t, 2)) if (onBlock(p) && p[1] < 20 && p[1] > -56 && p[0] < 30) assert.ok(!within(p, VIADUCT.east), `${p}`);
});

test('the roofs over the platforms end before the platforms do', () => {
  assert.ok(canopies().length >= 8);
  for (const l of canopies()) assert.ok(Math.max(...l.map(p => p[0])) <= CANOPY.end + 0.01);
});

test('the levels under the street stand clear of each other', () => {
  assert.ok(STREET.under - HALL > 4);
  assert.ok(HALL - ROOM.slab - DEEP.upper > 3.5);
  assert.ok(railOf('upper') - 0.4 - ROOM.slab - DEEP.lower > 3.4);
  assert.equal(DEEP.lower, -17.75);
  assert.ok(lowOf('lower') < DEEP.lower);
});

test('the metro platforms and tracks stand in the station\'s room, and a train clears them', () => {
  assert.equal(STANDS.length, 6);
  for (const { level, line } of STANDS) {
    for (const [x, z] of line) assert.ok(x > ROOM.x0 + 0.5 && x < ROOM.x1 - 0.5 && z > ROOM.north && z < BLOCK.front, `${x}, ${z}`);
    for (const kind of ['Metro', 'Tram']) for (const p of fine(METRO[`${level}${kind}`], 4)) {
      assert.ok(p[0] > ROOM.x0 + 1.5 && p[0] < ROOM.x1 - 1.5, `${p}`);
      assert.ok(!within(p, line) && nearest([...line, line[0]], p).d > 1, `${level} ${kind} at ${p}`);
    }
  }
  // On each level a metro and a tram share the wide platform, on two sides that change place.
  assert.equal(lineAt('upper', [-21, 0]), 'metro');
  assert.equal(lineAt('lower', [-21, 0]), 'tram');
});

test('the stairs climb no steeper than an escalator does, and land on a floor', () => {
  for (const [name, s] of Object.entries(STAIRS)) assert.ok(Math.atan2(s.y0 - s.y1, Math.abs(s.z1 - s.z0)) < 33 * Math.PI / 180, name);
  const { street, upper, lower } = STAIRS, hall = ({ x }, z) => HALLS.some(h => x > h.a && x < h.b && z > h.c && z < h.d);
  assert.ok(hall(upper, upper.z0));
  assert.ok(HALLS.some(h => street.x > h.a && street.x < h.b));
  assert.ok(within([lower.x, lower.z1 - 1], STANDS.find(s => s.level === 'lower' && area(s.line) > 700).line));
  assert.ok(holeOver(lower).c < lower.z0);
});

test('the streets cover the block outside the viaduct and the buildings', () => {
  for (const kind of ['road', 'tram', 'walk', 'square', 'island']) assert.ok(STREETS.some(s => s.kind === kind), kind);
  // Avenue Fonsny runs through, from end to end.
  for (let x = BLOCK.x0 + 2; x < BLOCK.x1; x += 10) assert.ok(STREETS.some(s => s.kind === 'road' && spans(s.line, x).some(([a, b]) => b > 60 && a < 75 && b - a > 3)), `${x}`);
});

test('the tower stands whole on the block, 150 m high', () => {
  const tower = BUILDINGS.filter(b => b.part === 'tower' && b.top[0] > 140);
  for (const { line } of tower) for (const p of line) assert.ok(onBlock(p), `${p}`);
  assert.ok(Math.max(...tower.map(b => b.top[0])) > 148 && Math.max(...tower.map(b => b.top[0])) < 155);
});

test('everybody stands on a floor of the block', () => {
  for (const p of standers(170)) {
    assert.ok(onBlock([p.x, p.z]), `${p.x}, ${p.z}`);
    assert.ok([DECK.platform, STREET.walk, HALL, ...['upper', 'lower'].map(l => standY(l, [p.x, p.z]))].some(y => Math.abs(y - p.y) < 0.01), `${p.y}`);
  }
});

test('the helpers for lines and outlines', () => {
  const square = [[0, 0], [10, 0], [10, 10], [0, 10]];
  assert.equal(area(leftOf(square, 4)), 40);
  assert.deepEqual(spans(square, 5), [[0, 10]]);
  assert.ok(within([5, 5], square) && !within([11, 5], square));
  assert.equal(path([[0, 0], [3, 4]]).long, 5);
  assert.equal(nearest([[0, 0], [10, 0]], [4, 3]).d, 3);
});
