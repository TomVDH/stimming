// Transit hub, Brussels: where the lamps stand and the strips of light hang.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK, CANOPY, DECK, HALL, railOf, STREET } from '../transit/src/brussels/dims.ts';
import { ROUTES as BUSES } from '../transit/src/brussels/buses.ts';
import { FLOORS } from '../transit/src/brussels/floors.ts';
import { clear, LAMPS_UNDER, offRoads, POSTS, STRIPS } from '../transit/src/brussels/lamps.ts';
import { PLATFORMS, ROADS, TRACKS, TRAMS, TREES } from '../transit/src/brussels/map.ts';
import { fine, nearest, within } from '../transit/src/lines.ts';
import { poseAt } from '../transit/src/ways.ts';

const pose = {}, street = POSTS.filter(p => p.foot < 1), high = POSTS.filter(p => p.foot > 1);

test('the posts stand on the ground or on a platform, in nobody\'s way', () => {
  assert.ok(street.length > 18 && high.length > 25, `${street.length}, ${high.length}`);
  for (const p of street) {
    const at = [p.x, p.z];
    assert.ok(clear(at, 0.2) && offRoads(at) > 0.2, `${at}`);
    for (const { line } of ROADS) assert.ok(nearest(line, at).d > 1.3, `a car meets the post at ${at}`);
    for (const line of TRAMS) assert.ok(nearest(line, at).d > 1.5, `a tram meets the post at ${at}`);
    for (const route of BUSES) for (let i = 0; i < 400; i++) { poseAt(route, i, pose); assert.ok(Math.hypot(pose.x - p.x, pose.z - p.z) > 1.6, `a bus meets the post at ${at}`); }
    for (const t of TREES) assert.ok(Math.hypot(t.at[0] - p.x, t.at[1] - p.z) > 2);
  }
  for (const p of high) {
    assert.ok(PLATFORMS.some(l => within([p.x, p.z], l.line)), `${p.x}, ${p.z}`);
    for (const t of TRACKS) assert.ok(nearest(t, [p.x, p.z]).d > 1.45 + 0.5 && nearest(t, [p.x, p.z]).d > p.reach + 0.4, `an arm hangs over the train at ${p.x}, ${p.z}`);
    assert.ok(p.x > CANOPY.end);
  }
  for (const a of POSTS) for (const b of POSTS) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 3, `two posts at ${a.x}, ${a.z}`);
});

test('nobody walks through a post', () => {
  for (const f of Object.values(FLOORS)) for (const p of POSTS) if (Math.abs(f.y - p.foot) < 0.2) assert.ok(!f.inside(p.x, p.z), `${p.x}, ${p.z}`);
});

test('every street has a lamp near it', () => {
  for (const { line } of ROADS) for (const p of fine(line, 6)) {
    if (p[0] < BLOCK.x0 + 26 || p[0] > BLOCK.x1 - 26 || p[1] < BLOCK.back + 26 || p[1] > BLOCK.front - 6) continue;
    const near = Math.min(...POSTS.map(q => Math.hypot(q.x - p[0], q.z - p[1])), ...LAMPS_UNDER.map(q => Math.hypot(q.x - p[0], q.z - p[1])));
    assert.ok(near < 34, `${near.toFixed(0)} m of dark at ${p}`);
  }
});

test('the strips hang right under a ceiling, over the head of everybody', () => {
  const ceilings = [CANOPY.y, DECK.ceiling, 3.7, STREET.under, HALL - 0.9, railOf('upper') - 1.3];
  for (const s of STRIPS) {
    assert.ok(ceilings.some(y => Math.abs(y - 0.05 - s.y) < 0.01), `${s.y}`);
    assert.ok(s.z < BLOCK.front && s.z > BLOCK.back);
  }
  for (const y of ceilings) assert.ok(STRIPS.some(s => Math.abs(y - 0.05 - s.y) < 0.01), `no light under the ceiling at ${y}`);
  // The shader of the lamps has room for some hundreds.
  assert.ok(POSTS.reduce((s, p) => s + p.ways.length, 0) + LAMPS_UNDER.length < 256);
});
