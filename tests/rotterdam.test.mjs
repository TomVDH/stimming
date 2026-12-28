// Transit hub, Rotterdam Centraal: the pure sizes. What comes from the map and what comes from the section must fit together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, BLOCK, DAM, DAM_LINE, EDGE, FLIGHTS, GLASS, leanOf, METRO_HALL, METRO_ISLES, METRO_ROOM, METRO_Y, NORTH, OFFICE_Y, PARK, PASSAGE, PLATFORMS, STAIRS_Z, STEEL, STEPS, STREET, TUBE, TUBE_LINES, tubeY, WALK, wellOf, WELLS, zOf } from '../transit/src/rotterdam/dims.ts';
import { BIKES, BOLLARDS, CANOPIES, ENTRY, HOUSE, METRO, OFFICE, PAVED, ROOFS, STANDS, TRACKS, TRAMS, TREES, TUBES } from '../transit/src/rotterdam/map.ts';
import { APEX, ceiling, CURVE, EAST, EAST_FOOT, HEART, INNER, onWall, SCREEN, SKYLIGHTS, SLOTS, TIP, underside, upside, WALL, WEST, WEST_FOOT } from '../transit/src/rotterdam/hall.ts';
import { CITY, clear, COLUMN, columnsAt, FOLDS, SOLAR, slopeAt } from '../transit/src/rotterdam/glass.ts';
import { LINES, makeTrains, place, RESTING, shown, STOCK, stopOf } from '../transit/src/rotterdam/trains.ts';
import { BEAM, HOLDS, LIVE, pieces, WIRE } from '../transit/src/rotterdam/wires.ts';
import { ARROWS, BEDS, BUS_STOPS, CROSSINGS, GUIDES, groundY, holdsOf, KERBS, LAWNS, LETTERS, LINES as PAINTED, paintY, RACKS, ROAD_SIGNS, SLOPE, SPANS, strokes, TEETH, TRAM_STOPS, WORDS } from '../transit/src/rotterdam/streets.ts';
import { boxes, layer, quads, solidAt } from '../transit/src/rotterdam/layer.ts';
import { inHall, paved, standers } from '../transit/src/rotterdam/people.ts';
import { nearest, path, within } from '../transit/src/lines.ts';

const onBlock = ([x, z]) => x >= BLOCK.x0 - 0.01 && x <= BLOCK.x1 + 0.01 && z >= BLOCK.back - 0.01 && z <= BLOCK.front + 0.01;
const ring = l => [...l, l[0]];
const steps = (a, b, n) => Array.from({ length: Math.floor((b - a) / n) + 1 }, (_, i) => a + i * n);
const area = pieces => pieces.reduce((s, { a, b, lo, hi }) => s + (b - a) * (hi[0] - lo[0] + hi[1] - lo[1]) / 2, 0);

test('a layer keeps its area, with holes that cross, touch and run out over the edge', () => {
  const box = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
  assert.equal(area(layer([box(0, 10, 0, 10)])), 100);
  assert.ok(Math.abs(area(layer([box(0, 10, 0, 10)], [box(2, 4, 2, 4), box(3, 5, 3, 5)])) - 93) < 1e-6);
  assert.ok(Math.abs(area(layer([box(0, 10, 0, 10)], [box(8, 14, -3, 5)])) - 90) < 1e-6);
  // A hole at an angle: a diamond of 8 square metres.
  assert.ok(Math.abs(area(layer([box(0, 10, 0, 10)], [[[5, 3], [7, 5], [5, 7], [3, 5]]])) - 92) < 1e-6);
  assert.ok(Math.abs(area(layer([box(0, 10, 0, 10), box(5, 15, 0, 10)])) - 150) < 1e-6);
});

test('the faces of a layer close it: each side is met by one other side', () => {
  // The volume from the faces is right only for a closed body that faces out.
  const l = layer([[[0, 0], [20, 0], [20, 12], [0, 12]]], [[[4, 3], [9, 5], [6, 9]], [[15, -2], [18, -2], [18, 6], [15, 6]]]);
  let volume = 0;
  for (const q of quads(l, 1, 3)) for (let i = 1; i + 1 < q.length; i++) { const [a, b, c] = [q[0], q[i], q[i + 1]]; volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; }
  assert.ok(Math.abs(volume - 2 * area(l)) < 1e-6, `${volume}, not ${2 * area(l)}`);
  for (const { lo, hi } of boxes(l, 1, 3)) assert.ok(hi.every((v, i) => v > lo[i]));
});

test('the block is 260 by 377 m, and all of the map lies on it', () => {
  assert.deepEqual([BLOCK.x1 - BLOCK.x0, BLOCK.front - BLOCK.back], [260, 377]);
  for (const l of [...TRACKS, ...METRO, ...TRAMS, ...STANDS, ...CANOPIES, ...TUBES, HOUSE, BIKES, ENTRY, METRO_HALL, ...PAVED.map(p => p.line), ...Object.values(ROOFS).map(r => r.line), TREES]) for (const p of l) assert.ok(onBlock(p), `${p}`);
});

test('the levels lie in order', () => {
  const order = [BASE, METRO_Y.bed - METRO_Y.thick, METRO_Y.bed, METRO_Y.rail, METRO_Y.platform, TUBE.floor, METRO_Y.hall, PARK.floor, NORTH, DAM.floor, 0, DAM.under, DAM.top, DAM.rail, DAM.platform, WALK.floor, GLASS.top, OFFICE_Y];
  order.slice(1).forEach((y, i) => assert.ok(y > order[i], `${order[i]} and ${y}`));
});

test('fourteen tracks run through, and each platform lies close to its trains', () => {
  assert.equal(TRACKS.filter(l => l[0][0] === BLOCK.x0 && l[l.length - 1][0] === BLOCK.x1).length, 14);
  for (const { back, front, x0, x1 } of PLATFORMS) {
    assert.ok(front - back > 6 && front - back < 13, `${front - back} m wide`);
    for (const x of steps(x0, x1, 5)) for (const l of TRACKS) {
      if (l[0][0] > x || l[l.length - 1][0] < x) continue;
      const z = zOf(l, x);
      // A train is 1.45 m wide on each side of the middle.
      assert.ok(z < back - 1.45 || z > front + 1.45, `a train at ${x}, ${z} meets the platform from ${back} to ${front}`);
    }
  }
  for (const { back } of PLATFORMS.slice(0, 6)) assert.ok(TRACKS.some(l => Math.abs(zOf(l, 125) + EDGE - back) < 0.6));
});

test('the stairs land in the passage, under the holes in their platform', () => {
  for (const f of FLIGHTS) {
    assert.ok(f.x2 > PASSAGE.x0 && f.x2 < PASSAGE.x1 && f.y2 === DAM.floor && f.y1 === DAM.platform);
    assert.ok(WELLS.some(w => within([f.x1 + Math.sign(f.x2 - f.x1) * 0.4, f.z], w)), `${f.x1}, ${f.z}`);
    // The way between the shops stays free.
    assert.ok(f.x2 < PASSAGE.way[0] || f.x2 > PASSAGE.way[1]);
  }
  STAIRS_Z.forEach((z, i) => assert.ok(z - 2.7 > PLATFORMS[i].back && z + 2.7 < PLATFORMS[i].front + 0.2, `stairs ${i}`));
  const deck = layer([DAM_LINE], WELLS);
  for (const w of WELLS) assert.ok(!solidAt(deck, [(w[0][0] + w[1][0]) / 2, (w[0][1] + w[2][1]) / 2]));
});

test('a train clears the walkway, and the walkway clears the glass roof', () => {
  assert.ok(WALK.floor - 0.5 - DAM.rail > 5.9);
  assert.ok(GLASS.top - 1.9 - WALK.floor > 2.4);
});

test('the metro runs in its own room and tunnels, and its platforms clear its trains', () => {
  for (const l of METRO_ISLES) for (const p of l) {
    assert.ok(within(p, METRO_ROOM), `${p}`);
    for (const t of METRO) assert.ok(nearest(t, p).d > 1.3, `${p}: ${nearest(t, p).d}`);
  }
  for (const s of STEPS.filter(q => q.low === METRO_Y.platform)) {
    assert.ok(METRO_ISLES.some(l => within(s.b, l)), `${s.b} is on no platform`);
    assert.ok(within(s.a, METRO_HALL) && within(s.b, METRO_HALL));
    for (const p of wellOf(s)) for (const t of METRO) assert.ok(nearest(t, p).d > 1.6, `${p} hangs over a track`);
  }
  for (const s of STEPS) assert.ok((s.high - s.low) / Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) < 0.62);
});

test('the rooms under the square lie apart: bicycles, metro and road tunnel', () => {
  for (const p of BIKES) assert.ok(p[1] < TUBE.from - 2);
  for (const l of METRO) for (const x of steps(BLOCK.x0, BLOCK.x1, 10)) if (l[0][0] <= x) assert.ok(zOf(l, x) < 135);
  // Under the bicycles the metro's tunnels keep a slab of soil.
  assert.ok(METRO_Y.hall - METRO_Y.thick - METRO_Y.rail > 3.9);
  for (const l of TUBE_LINES) for (const p of l) assert.ok(p[1] > TUBE.from && p[1] < BLOCK.front, `${p}`);
  assert.ok(tubeY(BLOCK.x0) < -0.5 && tubeY(BLOCK.x0) > -1.5 && tubeY(120) === TUBE.floor);
  assert.ok(STREET.slab - TUBE.floor > 4.2);
});

test('the steel climbs to its tip, and its roofs meet', () => {
  const top = leanOf('top');
  assert.ok(Math.abs(top(208, 161.6) - 31.5) < 0.5);
  assert.ok(Math.abs(top(124.3, 113.5) - 10) < 0.5);
  // On the side to the buses the top and the low roof share a line.
  for (const [x, z] of [[125, 111.8], [140, 74], [160, 23]]) assert.ok(Math.abs(top(x, z) - leanOf('west')(x, z)) < 0.6, `${top(x, z)} and ${leanOf('west')(x, z)}`);
  assert.ok(leanOf('valley')(203.4, 142.5) > 3 && leanOf('valley')(203.4, 142.5) < 4);
  assert.ok(STEEL < 2);
});

test('the hall stands on two feet, and its wood hangs under its steel', () => {
  for (const [name, p, y] of [['tip', TIP, 31.5], ['west corner', WEST, 10], ['inner corner', INNER, 25], ['back end', APEX, 16.7]]) assert.ok(Math.abs(p[1] - y) < 0.6, `${name}: ${p[1]}`);
  assert.ok(WEST_FOOT[1] > 4 && WEST_FOOT[1] < 5 && EAST_FOOT[1] > 2 && EAST_FOOT[1] < 2.5);
  assert.ok(HEART[1] < APEX[1] - 1 && EAST_FOOT[1] < EAST[1] - 1);
  for (const x of steps(118, 214, 3)) for (const z of steps(3, 158, 3)) { const y = upside([x, z]); if (y !== null && nearest(ring(ROOFS.top.line), [x, z]).d > 2) assert.ok(underside([x, z]) < y - 0.3, `${x}, ${z}: ${underside([x, z])} under ${y}`); }
  // The section gives the ceiling over the glass front: 22.5 m at its high end.
  assert.ok(Math.abs(ceiling(193, 114) - 22.5) < 0.3);
});

test('the tip turns round with no step, and stays under its sharp corner', () => {
  CURVE.slice(1).forEach((p, i) => assert.ok(Math.hypot(...p.map((v, k) => v - CURVE[i][k])) < 0.8));
  for (const p of CURVE) assert.ok(Math.hypot(...p.map((v, k) => v - TIP[k])) < 3.5 && p[1] < TIP[1]);
});

test('the skylights, the slots and the screen lie on the hall', () => {
  for (const p of SKYLIGHTS) assert.ok(within(p, ROOFS.top.line), `${p}`);
  const floor = [WEST_FOOT, INNER, HEART].map(p => [p[0], p[2]]);
  for (const p of SLOTS.flat()) assert.ok(within(p, floor), `${p} is not on the ceiling`);
  const wall = WALL.map(p => [p[2], p[1]]);
  for (const z of [SCREEN.from, SCREEN.to]) for (const y of [SCREEN.low, SCREEN.high]) { assert.ok(within([z, y], wall), `${z}, ${y}`); assert.ok(Math.abs(onWall(z, y)[1] - y) < 1e-9); }
});

test('the glass roof has 44 folds, and its solar cells cover what the architects say', () => {
  assert.equal(SOLAR.length, 2 * FOLDS.count);
  for (const [i, runs] of SOLAR.entries()) {
    [...runs, ...clear(i)].sort((a, b) => a[0] - b[0]).reduce((end, [a, b]) => { assert.ok(a === end && b > a, `slope ${i}: ${a} after ${end}`); return b; }, 0);
    assert.ok([...runs, ...clear(i)].some(r => r[1] === FOLDS.rows));
  }
  const { valley, ridge } = slopeAt(0), wide = Math.hypot(ridge - valley, FOLDS.ridge - FOLDS.valley), area = SOLAR.flat().reduce((s, [a, b]) => s + b - a, 0) * FOLDS.step * wide;
  // Published: about 10,000 square metres, or 9,000 to 10,000.
  assert.ok(area > 8400 && area < 10400, `${area}`);
  assert.ok(FOLDS.x0 > GLASS.x0 && FOLDS.x1 < GLASS.x1 && CITY < 0);
});

test('the columns carry the beams, and no trunk stands in a hole over the stairs', () => {
  assert.ok(Math.max(...COLUMN.half.map(p => p[1])) >= 15);
  for (const z of STAIRS_Z) for (const { x, over } of columnsAt()) for (const s of over ? [-3.3, 3.3] : [0]) assert.ok(WELLS.every(w => !within([x, z + s], w)), `${x}, ${z + s}`);
});

test('trains keep right, and each platform track has its platform beside it', () => {
  assert.deepEqual(LINES.map(l => l.n), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  const zs = LINES.map(l => zOf(TRACKS[l.n - 2], 125));
  // Of two tracks with no platform between them, the one on the city side runs east.
  for (const [a, b] of [[2, 3], [4, 6], [7, 8], [9, 11], [12, 13], [14, 15]]) { assert.ok(zs[a - 2] > zs[b - 2]); assert.ok(LINES[a - 2].east && !LINES[b - 2].east, `${a} and ${b}`); }
  for (const l of LINES) {
    const stops = l.runs.some(k => STOCK[k].stand), z = zs[l.n - 2], side = l.right === l.east ? 1 : -1;
    assert.equal(stops, l.n !== 5 && l.n !== 10);
    if (stops) assert.ok(PLATFORMS.some(p => side > 0 ? Math.abs(p.back - z - EDGE) < 0.6 : Math.abs(z - p.front - EDGE) < 0.6), `track ${l.n}`);
  }
});

test('in half an hour every track has its trains: none jumps, and doors open at a stop only', () => {
  const trains = makeTrains(), was = trains.all.map(a => ({ s: a.s, v: a.v, state: a.state })), stood = new Map(), dt = 0.1;
  let most = 0, sum = 0;
  for (let t = 0; t < 1800; t += dt) {
    trains.step(dt);
    trains.all.forEach((a, i) => {
      const b = was[i];
      if (a.state === b.state) { assert.ok(a.s >= b.s && a.s - b.s < 22.1 * dt, `track ${a.track.n}`); assert.ok(Math.abs(a.v - b.v) < 1.2 * dt + 0.12, `track ${a.track.n}: ${b.v} to ${a.v}`); }
      if (a.door > 0) assert.ok(a.state === 'stand' && Math.abs(a.s - stopOf(a)) < 0.03);
      if (a.state === 'stand' && b.state !== 'stand') stood.set(a.track.n, (stood.get(a.track.n) ?? 0) + 1);
      Object.assign(b, { s: a.s, v: a.v, state: a.state });
    });
    const here = trains.all.filter(a => STOCK[a.kind].cars.some((_, i) => shown(a, i))).length;
    most = Math.max(most, here); sum += here * dt / 1800;
  }
  for (const l of LINES) if (l.n !== 5 && l.n !== 10) assert.ok(stood.get(l.n) >= 5, `track ${l.n}: ${stood.get(l.n)}`);
  assert.ok(sum > 5 && sum < 10 && most <= 13, `${sum} trains on average, ${most} at most`);
});

test('a train stands along its platform, clear of it, and its cars keep together', () => {
  for (const track of LINES) for (const kind of new Set(track.runs)) {
    const { cars, stand, long } = STOCK[kind], a = { track, kind, s: stopOf({ track, kind }) };
    cars.forEach((c, i) => {
      const p = place(a, i), n = place(a, Math.min(i + 1, cars.length - 1));
      assert.ok(Math.abs(Math.hypot(p.dx, p.dz) - 1) < 1e-6 && (p.dx > 0) === track.east);
      if (i + 1 < cars.length) assert.ok(Math.abs(Math.hypot(p.x - n.x, p.z - n.z) - (c.long + cars[i + 1].long) / 2) < 0.7);
      for (const q of PLATFORMS) if (p.x > q.x0 && p.x < q.x1) assert.ok(p.z < q.back - 1.45 || p.z > q.front + 1.45);
    });
    // Only the longest train is longer than the block.
    if (stand && kind !== 'hstBlue') assert.ok(long < 205);
  }
});

test('a train rests at the back, before its buffer', () => {
  for (const [i, r] of RESTING.entries()) {
    const line = TRACKS[14 + i], front = place(r, 0);
    assert.ok(Math.abs(front.z - line[0][1]) < 0.1 && front.x + STOCK[r.kind].cars[0].long / 2 < line[line.length - 1][0] - 1.5);
  }
});

test('the wires hang over the middle of each track, under the beams and the walkway', () => {
  assert.ok(Math.abs(WIRE.y - DAM.rail - 5.31) < 1e-9);
  assert.ok(WIRE.y + WIRE.rise < BEAM[0] && WIRE.y + WIRE.rise < WALK.floor - 0.5);
  assert.equal(HOLDS.length, 8);
  LIVE.forEach(({ line, from, to }, t) => {
    const list = pieces(t);
    assert.ok(Math.abs(list[0].a[0] - from) < 1e-9 && Math.abs(list[list.length - 1].b[0] - to) < 1e-9);
    list.forEach((p, i) => { assert.ok(Math.abs(p.a[1] - zOf(line, p.a[0])) < 1e-6 && p.ya > 0.4 && p.ya <= WIRE.rise + 1e-9); if (i) assert.deepEqual(p.a, list[i - 1].b); });
  });
});

test('trees and tram roofs stand clear of the trams, the roads and the ramps', () => {
  for (const p of TREES) {
    for (const l of TRAMS) assert.ok(nearest(l, p).d > 1.6, `${p} stands on a tram track`);
    for (const l of TUBE_LINES) assert.ok(!within(p, l) || (p[0] > TUBE.roof[0] && p[0] < TUBE.roof[1]), `${p} stands in a ramp`);
  }
  for (const l of STANDS) for (const p of l) for (const t of TRAMS) assert.ok(nearest(t, p).d > 1.15, `${p}: ${nearest(t, p).d}`);
});

test('everybody stands on a floor', () => {
  const all = standers(260), at = y => all.filter(p => p.y === y);
  assert.ok(all.length > 240, `${all.length}`);
  for (const p of at(0)) assert.ok(paved([p.x, p.z]) || inHall([p.x, p.z]), `${p.x}, ${p.z}`);
  for (const p of at(DAM.platform)) assert.ok(PLATFORMS.some(q => p.x > q.x0 && p.x < q.x1 && p.z > q.back && p.z < q.front) && WELLS.every(w => !within([p.x, p.z], w)));
  for (const p of at(METRO_Y.platform)) assert.ok(METRO_ISLES.some(l => within([p.x, p.z], l)));
});

const surface = p => PAVED.filter(s => within(p, s.line) && !(s.holes ?? []).some(h => within(p, h))).map(s => s.kind);
const half = l => { const { long, at } = path(l), { x, z } = at(long / 2); return [x, z]; };
const mid = l => l.reduce((s, p) => [s[0] + p[0] / l.length, s[1] + p[1] / l.length], [0, 0]);

test('the bars of each crossing lie on a road or on a cycle path', () => {
  assert.equal(CROSSINGS.length, 11);
  for (const { name, bars } of CROSSINGS) for (const l of bars) assert.ok(surface(half(l)).some(k => k === 'road' || k === 'cycle'), `${name}: ${half(l)}`);
});

test('the paint lies on the block, each word has its letters, and the teeth lie on a road', () => {
  for (const l of [...PAINTED.map(p => p.line), ...GUIDES, ...WORDS.flatMap(strokes)]) for (const p of l) assert.ok(onBlock(p), `${p}`);
  for (const { text } of WORDS) for (const c of text) assert.ok(c === ' ' || LETTERS[c], c);
  for (const { line } of TEETH) assert.ok(surface(mid(line)).length, `${mid(line)}`);
  for (const [x, z] of ARROWS) assert.ok(TUBE_LINES.some(l => within([x + 2, z], l)), `${x}, ${z}`);
  // A word reads from left to right for one who drives to the east: its first letter lies to the north.
  const bus = strokes({ text: 'BUS', at: [0, 0], to: [1, 0], high: 1.6, wide: 0.6 });
  assert.ok(mid(bus[0])[1] < 0 && mid(bus[bus.length - 1])[1] > 0);
  assert.ok(paintY([130, 210]) > STREET.cycle);
});

test('a kerb never crosses a road, a cycle path or a tram track', () => {
  assert.ok(KERBS.length > 20);
  for (const l of KERBS) for (let i = 1; i < l.length; i++) {
    const m = mid([l[i - 1], l[i]]), long = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]), n = [(l[i - 1][1] - l[i][1]) / long, (l[i][0] - l[i - 1][0]) / long];
    assert.ok([0.3, -0.3].some(d => !surface([m[0] + n[0] * d, m[1] + n[1] * d]).some(k => k === 'road' || k === 'cycle')), `${m}`);
    assert.ok(TRAMS.every(t => nearest(t, m).d > 1));
  }
});

test('the beds and the lawns are grass, and the slope ends level with the square', () => {
  for (const i of [...BEDS, ...LAWNS]) assert.equal(PAVED[i]?.kind, 'grass');
  assert.equal(new Set([...BEDS, ...LAWNS]).size, BEDS.length + LAWNS.length);
  for (let x = SLOPE.x0; x <= SLOPE.x1; x += 5) { assert.ok(groundY([x, SLOPE.front]) < 0.01 && groundY([x, SLOPE.back]) < 0.02); assert.ok(groundY([x, 39]) < 1.3); }
  for (const l of RACKS) for (const p of l) assert.ok(!surface(p).includes('road') && !within(p, OFFICE.line), `${p}`);
});

test('no sign, pole or bollard stands on a road or in the way of a tram', () => {
  for (const s of [...ROAD_SIGNS, ...BUS_STOPS, ...TRAM_STOPS]) {
    const p = [s.x, s.z];
    assert.ok(!surface(p).some(k => k === 'road' || k === 'cycle'), `${s.kind} at ${p}`);
    assert.ok(Math.abs(Math.hypot(s.dx, s.dz) - 1) < 0.01);
    assert.ok(TRAMS.every(l => nearest(l, p).d > 2), `${p}`);
  }
  for (const s of TRAM_STOPS) assert.ok(STANDS.some(l => within([s.x, s.z], l)));
  for (const p of SPANS.flat()) { assert.ok(!surface(p).some(k => k === 'road' || k === 'cycle'), `${p}`); assert.ok(TRAMS.every(l => nearest(l, p).d > 1.9), `${p}`); }
  for (const s of SPANS) assert.ok(holdsOf(s).length >= 2);
  for (const p of BOLLARDS) assert.ok(TRAMS.every(l => nearest(l, p).d > 1.2), `${p}`);
});
