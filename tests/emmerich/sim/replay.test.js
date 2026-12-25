import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, tickWorld, hashWorld } from '../../../emmerich/src/sim/world.js';
import { testBlast } from '../../../emmerich/src/sim/testblast.js';

// The HUD rewind rebuilds from the seed and replays to the first trigger.
test('rebuild plus replay restores the world from before the havoc', () => {
  const w = buildWorld('havoc-1');
  for (let i = 0; i < 200; i++) tickWorld(w);
  const before = hashWorld(w).hash;
  testBlast(w, { x: w.layout.points.square.x, z: w.layout.points.square.z });
  assert.equal(w.havocSince, 200);
  for (let i = 0; i < 90; i++) tickWorld(w);
  assert.notEqual(hashWorld(w).hash, before);
  const again = buildWorld('havoc-1');
  for (let i = 0; i < w.havocSince; i++) tickWorld(again);
  assert.equal(hashWorld(again).hash, before);
});
