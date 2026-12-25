import test from 'node:test';
import assert from 'node:assert/strict';
import { floorHit as hit, refocus, share } from '../shared/diorama/focus.ts';
import { ENDS, FLOORS } from '../transit/src/focus.ts';
import { BLOCK, FLOOR } from '../transit/src/dims.ts';

const floorHit = (a, b) => hit(a, b, FLOORS, ENDS);
const NEAR = 0.2, KEYS = ['x', 'y', 'z'];
const mix = (focus, base, zoom) => Object.fromEntries(KEYS.map(k => [k, focus[k] + (base[k] - focus[k]) * share(zoom, NEAR)]));

test('a ray meets the first floor: the station, the road, or the underground through the cut face', () => {
  assert.ok(Math.abs(floorHit({ x: 0, y: 80, z: 60 }, { x: 0, y: 8.7, z: -40 }).y - FLOOR.station) < 1e-9);
  assert.ok(Math.abs(floorHit({ x: 0, y: 40, z: 60 }, { x: 0, y: 0, z: 5 }).y) < 1e-9);
  const low = floorHit({ x: 0, y: 5, z: 120 }, { x: 0, y: -5.4, z: 10 });
  assert.ok(Math.abs(low.y - FLOOR.concourse) < 1e-9 && low.z < BLOCK.front);
  assert.equal(floorHit({ x: 0, y: 5, z: 60 }, { x: 0, y: 20, z: 0 }), null);
});

test('a zoom in keeps the point under the pointer in its place, step by step', () => {
  const base = { x: -7, y: -6, z: -53 }, hit = { x: 20, y: 0, z: -100 };
  let focus = { ...base }, zoom = 1, look = mix(focus, base, zoom);
  for (const to of [0.9, 0.6, 0.35, NEAR]) {
    focus = refocus(hit, base, focus, zoom, to, NEAR);
    const now = mix(focus, base, to);
    for (const k of KEYS) assert.ok(Math.abs((now[k] - hit[k]) - (look[k] - hit[k]) * to / zoom) < 1e-9);
    zoom = to;
    look = now;
  }
  // Back at the first view the block's own point is in the middle again.
  assert.deepEqual(mix(focus, base, 1), base);
});
