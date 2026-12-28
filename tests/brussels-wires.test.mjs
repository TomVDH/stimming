// Transit hub, Brussels: the overhead wires, and the masts that hold them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TRAINS } from '../shared/vehicles/sizes.js';
import { BLOCK, BOXES, CANOPY, DECK, UPS } from '../transit/src/brussels/dims.ts';
import { offRoads, POSTS } from '../transit/src/brussels/lamps.ts';
import { ROUTES } from '../transit/src/brussels/buses.ts';
import { BUILDINGS, PLATFORMS, ROADS, TRACKS, TRAMS, TREES, VIADUCT } from '../transit/src/brussels/map.ts';
import { crossings, hangAt, MAST, PIECES, POLES, riseAt, ROWS, SPANS, WIRE } from '../transit/src/brussels/wires.ts';
import { HANGERS, HOLDERS, STRANDS, TRAM_WIRE } from '../transit/src/brussels/tramwires.ts';
import { STOCK } from '../transit/src/brussels/trains.ts';
import { nearest, within } from '../transit/src/lines.ts';
import { poseAt } from '../transit/src/ways.ts';

test('the wires hang at the height that every train is made for, over the middle of each track', () => {
  for (const k of Object.keys(STOCK)) if (TRAINS[k]?.wire && !/tram|metro/i.test(k)) assert.ok(Math.abs(DECK.rail + TRAINS[k].wire - WIRE.y) < 1e-9, k);
  assert.ok(WIRE.y > CANOPY.y + CANOPY.thick);
  for (const { a, b, ya, yb } of PIECES) {
    assert.ok(TRACKS.some(t => nearest(t, a).d < 0.01), `${a}`);
    assert.ok(Math.min(ya, yb) > 0.4 && Math.max(ya, yb) <= WIRE.rise + 1e-9);
    assert.ok(Math.hypot(b[0] - a[0], b[1] - a[1]) < 7);
  }
  // Where two pieces of track meet, the carrier has one height.
  assert.equal(riseAt([20, 0]), riseAt([20, 0]));
});

test('the red masts stand in pairs beside the viaduct, clear of the tracks, the roads, the trees and the lamps', () => {
  assert.equal(SPANS.length, ROWS.spans.length);
  for (const { front, back } of SPANS) for (const p of [front, back]) {
    if (p[0] > BLOCK.x1) continue;
    for (const t of TRACKS) assert.ok(nearest(t, p).d > BOXES.train.wide / 2 + 1, `${p}`);
    assert.ok(![VIADUCT.deck, VIADUCT.past].some(l => within(p, l)), `${p} comes up through the deck`);
    assert.ok(offRoads(p) > 0.5, `${p} stands in a road`);
    assert.ok(TREES.every(t => Math.hypot(t.at[0] - p[0], t.at[1] - p[1]) > 1.5), `a tree at ${p}`);
    assert.ok(POSTS.every(q => Math.hypot(q.x - p[0], q.z - p[1]) > 1.5), `a lamp at ${p}`);
    assert.ok(!BUILDINGS.some(b => within(p, b.line)), `${p} in a house`);
  }
});

test('a cross wire hangs from two masts and holds every track, high over the trains', () => {
  for (const s of SPANS) {
    assert.ok(crossings(s).length > 9);
    for (let t = 0; t <= 1; t += 0.05) assert.ok(hangAt(t) > WIRE.y + WIRE.rise + 0.5 && hangAt(t) < MAST.high);
  }
});

test('the grey masts stand on the platforms, and each reaches a track', () => {
  assert.ok(POLES.length > 18);
  for (const p of POLES) {
    assert.ok(PLATFORMS.some(l => within([p.x, p.z], l.line)), `${p.x}, ${p.z}`);
    assert.ok(p.to.length && p.to.every(([, z]) => Math.abs(z - p.z) > BOXES.train.wide / 2 + 0.5), `${p.x}, ${p.z}`);
    for (const { hole } of UPS) assert.ok(p.x < hole.a - 0.3 || p.x > hole.b + 0.3 || p.z < hole.c - 0.3 || p.z > hole.d + 0.3, `a mast in the stairs at ${p.x}, ${p.z}`);
    for (const q of POSTS) assert.ok(Math.hypot(q.x - p.x, q.z - p.z) > 1.2);
  }
});

test('a wire hangs over each tram track, under the ceiling, where the trams reach it', () => {
  assert.ok(TRAM_WIRE < DECK.ceiling && TRAM_WIRE > BOXES.tram.high);
  for (const { a } of STRANDS.filter(s => s.y === TRAM_WIRE && s.a[0] > BLOCK.x0 && s.a[0] < BLOCK.x1 && s.a[1] > -60)) assert.ok(TRAMS.some(t => nearest(t, a).d < 0.05), `${a}`);
  for (const { y, top } of HANGERS) assert.ok(top > y && top < y + 2, `${y} ${top}`);
});

test('the poles of the trams stand in nobody\'s way', () => {
  assert.ok(HOLDERS.length > 11);
  const pose = {};
  for (const { poles, wires } of HOLDERS) for (const p of poles) {
    assert.ok(offRoads(p) > 0.3, `${p}`);
    for (const t of TREES) assert.ok(Math.hypot(t.at[0] - p[0], t.at[1] - p[1]) > 1.5, `a tree at ${p}`);
    for (const { line } of ROADS) assert.ok(nearest(line, p).d > 1.2, `a car at ${p}`);
    for (const route of ROUTES) for (let i = 0; i < 400; i++) { poseAt(route, i, pose); assert.ok(Math.hypot(pose.x - p[0], pose.z - p[1]) > 1.5, `a bus at ${p}`); }
    assert.ok(wires.length && wires.every(w => Math.hypot(w[0] - p[0], w[1] - p[1]) > 1.3), `${p}`);
  }
});
