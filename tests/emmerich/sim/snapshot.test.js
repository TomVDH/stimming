import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, tickWorld, hashWorld } from '../../../emmerich/src/sim/world.js';
import { snapshotWorld, restoreWorld } from '../../../emmerich/src/sim/snapshot.js';
import { testBlast } from '../../../emmerich/src/sim/testblast.js';
import { startMeteor } from '../../../emmerich/src/sim/meteor.js';

const run = (w, n) => { for (let i = 0; i < n; i++) tickWorld(w); };

test('restore brings the world back to the snapshot, in place', () => {
  const w = buildWorld('havoc-1');
  run(w, 60);
  const h0 = hashWorld(w).hash;
  const s = snapshotWorld(w);
  const fluid = w.fluid, depth = w.fluid.d, debris = w.debris, heights = w.terrain.h;
  testBlast(w, { x: w.layout.points.plateau.x, z: w.layout.points.plateau.z });
  startMeteor(w, { x: w.layout.points.pasture.x, z: w.layout.points.pasture.z, r: 90 });
  run(w, 400);
  assert.notEqual(hashWorld(w).hash, h0);
  restoreWorld(w, s);
  assert.equal(hashWorld(w).hash, h0);
  // Views hold these objects; a restore must keep them.
  assert.equal(w.fluid, fluid);
  assert.equal(w.fluid.d, depth);
  assert.equal(w.debris, debris);
  assert.equal(w.terrain.h, heights);
});

test('a restored world runs on exactly like one that never had havoc', () => {
  const a = buildWorld('havoc-1');
  run(a, 60);
  const s = snapshotWorld(a);
  testBlast(a, { x: a.layout.points.plateau.x, z: a.layout.points.plateau.z });
  run(a, 200);
  restoreWorld(a, s);
  run(a, 120);
  const b = buildWorld('havoc-1');
  run(b, 180);
  assert.equal(hashWorld(a).hash, hashWorld(b).hash);
});

test('the first trigger after calm keeps the calm world; later ones do not replace it', () => {
  const w = buildWorld('havoc-1');
  run(w, 30);
  const calmHash = hashWorld(w).hash;
  testBlast(w, { x: w.layout.points.plateau.x, z: w.layout.points.plateau.z });
  assert.ok(w.calm, 'a calm snapshot exists');
  run(w, 20);
  testBlast(w, { x: w.layout.points.pasture.x, z: w.layout.points.pasture.z });
  run(w, 100);
  restoreWorld(w, w.calm);
  assert.equal(hashWorld(w).hash, calmHash);
  assert.equal(w.havocSince, null);
});
