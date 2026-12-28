// Transit hub, Cologne: the pure sizes. What comes from the map and what is a guess must fit together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, BED, BLOCK, BOXES, BRIDGE, CITY, climb, DECK, DOM, ground, HALL, hollow, inHall, PEAKS, QUAY, RAIL, ROOM, STEPS, TERRACE, toTrack, WATER } from '../transit/src/cologne/dims.ts';
import { BANK, CATHEDRAL, CITY as LINES, DECK as DECKS, HALL as CORNERS, HOUSES, KINGS, LAWNS, LOTS, PLATFORMS, ROOFS, RUNS, STOPS, TERRACE as TERRACES, TRACKS, TREES } from '../transit/src/cologne/map.ts';
import { open, standers } from '../transit/src/cologne/people.ts';
import { fine, nearest, within } from '../transit/src/lines.ts';

const onBlock = ([x, z]) => x >= BLOCK.x0 - 0.01 && x <= BLOCK.x1 + 0.01 && z >= BLOCK.back - 0.01 && z <= BLOCK.front + 0.01;
const ring = l => [...l, l[0]];
const span = (l, k) => Math.max(...l.map(p => p[k])) - Math.min(...l.map(p => p[k]));

test('the block is 460 by 220 m, as Tom chose, and the map stays on it', () => {
  assert.equal(BLOCK.x1 - BLOCK.x0, 460);
  assert.equal(BLOCK.front - BLOCK.back, 220);
  for (const line of [CATHEDRAL, BANK, ROOFS, TREES, KINGS, ...STOPS, ...DECKS, ...TERRACES, ...LAWNS, ...LOTS, ...TRACKS, ...PLATFORMS.map(p => p.line), ...HOUSES.map(h => h.line)]) for (const p of line) assert.ok(onBlock(p), `${p}`);
});

test('the levels lie in order: river, Stadtbahn, quay, square, terrace, rails, platforms', () => {
  const order = [BASE, BED, WATER, CITY.floor, CITY.rail, CITY.platform, CITY.ceiling, QUAY.y, 0, TERRACE.top, DECK.top, RAIL, RAIL + 0.76];
  order.slice(1).forEach((y, i) => assert.ok(y > order[i], `${order[i]} and ${y}`));
  assert.equal(TERRACE.top, 5);
  // A lorry of 3.3 m passes under the viaduct, as the map says, and a Stadtbahn train under its ceiling.
  assert.ok(DECK.top - DECK.thick > 3.3 && TERRACE.top - TERRACE.thick > 4);
  assert.ok(CITY.ceiling - CITY.rail > BOXES.city.high + 0.5);
});

test('the cathedral has its published size', () => {
  assert.ok(Math.abs(span(CATHEDRAL, 0) - 144.58) < 2, `${span(CATHEDRAL, 0)}`);
  assert.ok(Math.abs(span(CATHEDRAL, 1) - 86.25) < 2, `${span(CATHEDRAL, 1)}`);
  assert.ok(DOM.tower > 157 && DOM.tower < 157.5 && DOM.ridge === 61.1 && DOM.middle === 109);
  for (const p of [...DOM.towers, DOM.crossing, DOM.choir]) assert.ok(within(p, CATHEDRAL), `${p}`);
});

test('eleven ways run from the hall to the bridge with no sharp turn', () => {
  assert.equal(RUNS.length, 11);
  for (const [i, line] of RUNS.entries()) {
    assert.ok(line[0][1] > 300 && line.at(-1)[0] < -420, `track ${i + 1}`);
    line.slice(2).forEach((c, k) => {
      const [a, b] = [line[k], line[k + 1]], turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
      assert.ok(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < 0.36, `track ${i + 1} at ${b}`);
    });
  }
  // Six tracks cross the bridge, in pairs.
  const ends = RUNS.map(l => Math.round(l.at(-1)[1]));
  assert.ok(new Set(ends).size <= 6);
});

test('a train clears every platform', () => {
  for (const { tracks, line } of PLATFORMS) for (const p of fine(ring(line), 2)) if (Math.abs(p[0]) < 1e3 && p[1] < BLOCK.front - 1) assert.ok(toTrack(p) > 1.35, `${tracks} at ${p}: ${toTrack(p)}`);
});

test('the tracks lie on the viaduct or on the bridge', () => {
  for (const l of TRACKS) for (const p of fine(l, 4)) if (p[0] > BRIDGE.x) assert.ok(DECKS.some(d => within(p, d) || nearest(ring(d), p).d < 0.1), `${p}`);
  else assert.ok(BRIDGE.pairs.some(z => Math.abs(z - p[1]) < BRIDGE.half - 0.8), `${p} hangs beside the bridge`);
});

test('the old hall spans tracks 2 to 7, and 255 m', () => {
  assert.ok(Math.abs(HALL.long - 255) < 2 && Math.abs(HALL.half * 2 - 64) < 1.5);
  CORNERS.slice(0, 2).forEach((c, i) => { const p = inHall(0, i ? HALL.half : -HALL.half); assert.ok(Math.hypot(c[0] - p[0], c[1] - p[1]) < 0.01); });
  // Across the hall, 20 m from its south end.
  const inside = RUNS.filter(l => { const [a, b] = [inHall(20, -HALL.half), inHall(20, HALL.half)]; return l.some((q, i) => { const p = l[i - 1]; if (!p) return false; const s = (u, v, w) => Math.sign((v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])); return s(a, b, p) !== s(a, b, q) && s(p, q, a) !== s(p, q, b); }); });
  assert.deepEqual(inside.map(l => RUNS.indexOf(l) + 1), [2, 3, 4, 5, 6, 7]);
});

test('the glass peaks clear the wires of the trains', () => {
  assert.ok(PEAKS.low - RAIL > 6 && PEAKS.side > PEAKS.low && PEAKS.peak > PEAKS.side && PEAKS.peak < HALL.foot + HALL.rise);
});

test('the stairs climb from the square to the terrace', () => {
  const { a, b, up, deep, long } = STEPS, at = (u, v) => [a[0] + (b[0] - a[0]) * u + up[0] * v, a[1] + (b[1] - a[1]) * u + up[1] * v];
  assert.ok(Math.abs(long - 70) < 1);
  assert.equal(climb(at(0.5, -0.5)), null);
  assert.ok(ground(at(0.5, 0.2)) < 0.4 && ground(at(0.5, deep - 0.1)) === TERRACE.top);
});

test('the Stadtbahn runs through hollow ground, and its trains clear the platforms', () => {
  for (const l of LINES) for (const p of fine(l, 3)) assert.ok(hollow(p), `${p}`);
  for (const s of STOPS) for (const p of s) if (p[0] < BLOCK.x1 - 0.1) assert.ok(within(p, ROOM), `${p}`);
  for (const s of STOPS) for (const p of fine(ring(s), 2)) if (p[0] < BLOCK.x1 - 1) assert.ok(Math.min(...LINES.map(l => nearest(l, p).d)) > 1.2, `${p}`);
});

test('the river lies past the quay, under the bridge', () => {
  for (const p of BANK) assert.ok(p[0] < QUAY.x - 10 && p[0] > BLOCK.x0 + 20);
  assert.ok(BRIDGE.x > Math.max(...BANK.map(p => p[0])));
});

test('everybody stands on a floor, off the roads, the rails and the houses', () => {
  const all = standers(320);
  assert.ok(all.length > 300, `${all.length}`);
  for (const p of all) {
    const at = [p.x, p.z];
    assert.ok(onBlock(at));
    if (p.y > RAIL) assert.ok(toTrack(at) > 2 && PLATFORMS.some(l => within(at, l.line)), `${at}`);
    else if (p.y < -9) assert.ok(STOPS.some(l => within(at, l)), `${at}`);
    else assert.ok(open(at) && Math.abs(p.y - ground(at)) < 1e-9, `${at}`);
  }
});
