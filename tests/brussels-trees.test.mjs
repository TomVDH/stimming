// Transit hub, Brussels: the street trees.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROUTES } from '../transit/src/brussels/buses.ts';
import { BLOCK } from '../transit/src/brussels/dims.ts';
import { FLOORS } from '../transit/src/brussels/floors.ts';
import { BUILDINGS, ROADS, TRAMS, TREES } from '../transit/src/brussels/map.ts';
import { LOOKS, PLANTS } from '../transit/src/brussels/trees.ts';
import { ZEBRAS } from '../transit/src/brussels/zebras.ts';
import { nearest, within } from '../transit/src/lines.ts';
import { poseAt } from '../transit/src/ways.ts';

test('each tree of the map stands, with its own kind and a true size', () => {
  assert.equal(PLANTS.length, TREES.length);
  assert.ok(TREES.length > 55);
  for (const p of PLANTS) {
    assert.ok(LOOKS[p.kind] && p.high > 4.5 && p.high < 17, `${p.kind} ${p.high}`);
    assert.ok(p.at[0] > BLOCK.x0 && p.at[0] < BLOCK.x1 && p.at[1] > BLOCK.back && p.at[1] < BLOCK.front);
    assert.ok(!BUILDINGS.some(b => within(p.at, b.line)), `a tree in a house at ${p.at}`);
  }
  assert.ok(new Set(PLANTS.map(p => p.kind)).size > 5);
});

test('nothing that drives meets a trunk, and nobody walks through one', () => {
  const pose = {};
  for (const { at } of PLANTS) {
    for (const { line } of ROADS) assert.ok(nearest(line, at).d > 1.2, `a car at ${at}`);
    for (const line of TRAMS) assert.ok(nearest(line, at).d > 1.5, `a tram at ${at}`);
    for (const route of ROUTES) for (let i = 0; i < 400; i++) { poseAt(route, i, pose); assert.ok(Math.hypot(pose.x - at[0], pose.z - at[1]) > 1.5, `a bus at ${at}`); }
    for (const z of ZEBRAS) assert.ok(nearest([[...z.a], [...z.b]], at).d > z.half * 0.6, `a crossing at ${at}`);
    for (const f of Object.values(FLOORS)) if (Math.abs(f.y - 0.15) < 0.01) assert.ok(!f.inside(...at), `${at}`);
  }
});
