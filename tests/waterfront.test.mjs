// Transit hub, Vancouver Waterfront: the pure sizes. What comes from the map and what is a guess must fit together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, BED, BLOCK, BOXES, FERRY, feet, moored, PIER, PLATFORM, PLAZA, RAIL, SLIPS, STAIRS, STATION, street, through, toTrack, WALK, wall, WATER, WELL, YARD } from '../transit/src/waterfront/dims.ts';
import { COACH, HALL, HOUSES, METRO, PIER as RAFT, PLAZA as DECK, ROADS, SHORE, STATION as HOUSE, TOWERS, TRACKS, TREES } from '../transit/src/waterfront/map.ts';
import { paved, standers } from '../transit/src/waterfront/people.ts';
import { nearest, path, spans, within } from '../transit/src/lines.ts';

const onBlock = ([x, z]) => x >= BLOCK.x0 - 0.01 && x <= BLOCK.x1 + 0.01 && z >= BLOCK.back - 0.01 && z <= BLOCK.front + 0.01;
const steps = (a, b, n) => Array.from({ length: Math.floor((b - a) / n) + 1 }, (_, i) => a + i * n);
const ring = l => [...l, l[0]];

test('the block is 210 by 325 m, as in the plan', () => {
  assert.equal(BLOCK.x1 - BLOCK.x0, 210);
  assert.equal(BLOCK.front - BLOCK.back, 325);
  for (const line of [HOUSE, HALL, DECK, METRO, COACH, RAFT, SHORE, ...HOUSES.map(h => h.line), ...TOWERS.map(h => h.line), ...TRACKS.map(t => t.line), TREES]) for (const p of line) assert.ok(onBlock(p), `${p}`);
});

test('the levels lie in order: water, pier, yard, platforms, walkway, street', () => {
  const order = [BASE, BED, PIER.hull, WATER, PIER.deck, YARD, RAIL.yard, PLATFORM.coach, PLATFORM.metro, WALK.floor, 0, WALK.roof, STATION.column, STATION.cornice, STATION.top];
  order.slice(1).forEach((y, i) => assert.ok(y > order[i], `${order[i]} and ${y}`));
  assert.ok(YARD < -8 && YARD > -9 && WATER > -14.5 && WATER < -13);
});

test('the street falls to the east, and has no step', () => {
  assert.ok(Math.abs(street(0, 72)) < 1, `${street(0, 72)}`);
  assert.ok(street(-60, 73) > street(20, 97) - 0.8 && street(20, 97) > street(120, 100) + 1);
  for (const x of steps(BLOCK.x0, BLOCK.x1, 5)) for (const z of steps(50, BLOCK.front, 5)) {
    assert.ok(Math.abs(street(x + 0.1, z) - street(x, z)) < 0.02 && Math.abs(street(x, z + 0.1) - street(x, z)) < 0.02, `${x}, ${z}`);
    assert.ok(street(x, z) > -5 && street(x, z) < 3);
  }
});

test('the wall behind the street stands clear of every track', () => {
  for (const x of steps(BLOCK.x0, BLOCK.x1, 5)) {
    const { top, foot } = wall(x);
    assert.ok(top > foot, `${x}`);
    for (const { line } of TRACKS) line.forEach((b, i) => { const a = line[i - 1]; if (a && a[0] > x !== b[0] > x) assert.ok(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) < foot - 1.7, `${x}`); });
  }
});

test('a train clears both platforms, and each platform has a track on both sides', () => {
  for (const [name, line, half, xs] of [['metro', METRO, BOXES.metro.wide / 2, steps(-62, -32, 5)], ['coach', COACH, BOXES.coach.wide / 2, steps(-62, 105, 5)]]) for (const x of xs) {
    const [[a, b]] = spans(line, x), zs = TRACKS.flatMap(t => t.line.flatMap((q, i) => { const p = t.line[i - 1]; return p && p[0] > x !== q[0] > x ? [p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])] : []; }));
    const back = Math.max(...zs.filter(z => z < (a + b) / 2)), front = Math.min(...zs.filter(z => z > (a + b) / 2));
    for (const off of [a - back, front - b]) assert.ok(off > half - 0.1 && off < half + 1.6, `${name} at ${x}: ${off}`);
  }
});

test('the metro and the main line run through the block', () => {
  for (const [z, kind] of [[31.16, 'metro'], [21.06, 'metro'], [6.48, 'main'], [16.74, 'main']]) {
    const line = through(TRACKS.flatMap(t => t.line).find(p => p[0] === BLOCK.x0 && Math.abs(p[1] - z) < 0.3), kind);
    assert.ok(line[line.length - 1][0] > BLOCK.x1 - 1, `from ${z}`);
    line.slice(1).forEach((p, i) => assert.ok(p[0] > line[i][0], `${p}`));
  }
});

test('trains pass under the plaza, the hall and the walkway', () => {
  assert.ok(PLAZA.top - PLAZA.thick - RAIL.yard > BOXES.coach.high + 1);
  assert.ok(WALK.floor - 0.5 - RAIL.metro > BOXES.metro.high + 1);
  // The tallest wagon carries two containers, 6.2 m over the rails.
  assert.ok(WALK.floor - 0.5 - RAIL.yard > 5.9, `${WALK.floor - 0.5 - RAIL.yard}`);
});

test('the walkway starts in the hall, ends at the pier, and its feet stand off the tracks', () => {
  const [a] = WALK.line, b = WALK.line[WALK.line.length - 1];
  assert.ok(nearest(ring(HALL), a).d < 1 || within(a, HALL));
  assert.ok(nearest(ring(RAFT), b).d < 10);
  assert.ok(Math.abs(path(WALK.line.slice(0, 4)).long - 114) < 2);
  for (const { x, z, turn } of feet()) for (const s of [-2, 2]) {
    const p = [x - Math.sin(turn) * s, z + Math.cos(turn) * s];
    assert.ok(toTrack(p) > 1.95, `${p}: ${toTrack(p)}`);
    assert.ok(nearest(ROADS.filter(r => r.name === 'West Waterfront Road').flatMap(r => r.line).sort((q, r) => q[0] - r[0]), p).d > 4.5, `${p} stands on the road`);
  }
});

test('the stairs run from their platform to the hall', () => {
  for (const [i, { a, b, low, high }] of STAIRS.entries()) {
    assert.ok(within(a, i ? COACH : METRO), `${a}`);
    assert.ok(within(b, HALL) || nearest(ring(HALL), b).d < 1.5, `${b}`);
    assert.ok((high - low) / Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.6);
  }
  for (const p of [[WELL.a, WELL.c], [WELL.b, WELL.c], [WELL.b, WELL.d], [WELL.a, WELL.d]]) assert.ok(within(p, HALL), `${p}`);
});

test('a ferry fits in each dock, on the block, and touches no pier', () => {
  for (const slip of SLIPS) {
    const [x, z] = moored(slip), [u, v] = slip.way;
    for (const s of steps(-FERRY.long / 2, FERRY.long / 2, 1)) for (const w of [-FERRY.wide / 2, FERRY.wide / 2]) {
      const p = [x + u * s - v * w, z + v * s + u * w];
      assert.ok(!within(p, RAFT) && onBlock(p), `${p}`);
    }
  }
});

test('the streets keep off the old station, and the towers stand across the street from it', () => {
  for (const p of HOUSE) for (const r of ROADS) assert.ok(nearest(r.line, p).d > r.wide / 2, `${p} on ${r.name}`);
  for (const { line } of TOWERS) for (const p of line) assert.ok(p[1] > nearestStreet(p), `${p}`);
  function nearestStreet([x]) { return 72.8 + (x + 62.9) * 0.29; }
});

test('everybody stands on a floor of the block', () => {
  const all = standers(240);
  assert.ok(all.length > 230, `${all.length}`);
  for (const p of all) {
    assert.ok(onBlock([p.x, p.z]));
    const flat = [PLATFORM.metro, PLATFORM.coach, PLAZA.top, PIER.deck].some(y => y === p.y);
    if (!flat) assert.ok(Math.abs(p.y - street(p.x, p.z)) < 1e-6 && paved([p.x, p.z]), `${p.x}, ${p.z}`);
  }
});
