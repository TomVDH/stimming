// Damaged ground: gardens, props and roads follow craters, and a Reset puts them back.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { stripWatch, drapeWatch } from '../havoc/src/view/strip.ts';
import { createGround, stamp, GC } from '../havoc/src/sim/ground.ts';
import { stampCrater } from '../havoc/src/sim/terrain.ts';
import { FINE } from '../havoc/src/sim/grid.ts';

const flat = () => ({ ground: createGround(), terrain: { h: new Float32Array(FINE.n ** 2).fill(5), dirty: null, bedDirty: null, version: 0 } });

test('an item on a crater rim rises with it, one in the bowl goes, and a Reset restores both', () => {
  const w = flat(), items = [{ x: 0, z: 0 }, { x: 26, z: 0 }];
  const mesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.Material(), 2);
  items.forEach((p, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, 5, p.z)));
  const before = mesh.instanceMatrix.array.slice(), sync = stripWatch(w, [{ mesh, items }]);
  stampCrater(w.terrain, 0, 0, 20, 8);
  stamp(w.ground, GC.STRIPPED, 0, 0, 20, 255);
  sync();
  const m = mesh.instanceMatrix.array;
  assert.equal(m[0], 0, 'the item in the bowl has no size');
  assert.equal(m[16], 1, 'the item on the rim stands');
  assert.ok(m[16 + 13] > 5.5, `the rim lifts it to ${m[29]}`);
  Object.assign(w, { ground: createGround() });
  w.terrain.h.fill(5);
  w.terrain.version = 0;
  sync.reset();
  sync();
  assert.deepEqual([...m], [...before]);
});

test('a draped mesh follows the ground, keeps its winding side, and leaves bridge decks alone', () => {
  const w = flat(), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 5.1, 0, 0, 9, 0], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, -1, 0, 0, -1, 0], 3));
  const drape = drapeWatch(w, geo, (i) => i === 1);
  stampCrater(w.terrain, 0, 0, 20, 8);
  drape();
  const pos = geo.getAttribute('position'), nrm = geo.getAttribute('normal');
  assert.ok(pos.getY(0) < -2, `the bowl takes it down to ${pos.getY(0)}`);
  assert.ok(nrm.getY(0) < 0, 'its normals stay on the same side');
  assert.equal(pos.getY(1), 9);
});
