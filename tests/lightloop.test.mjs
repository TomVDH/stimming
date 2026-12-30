// Light loop: plain lamps share one loop with a fixed limit, and a lamp with a shadow keeps its own code.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { lampLoop, loopLights } from '../shared/lightloop-tsl.ts';

test('plain lamps go through the loop, a lamp with a shadow does not', () => {
  const sun = new THREE.DirectionalLight(), a = new THREE.SpotLight(), b = new THREE.SpotLight();
  sun.castShadow = true;
  const node = lampLoop([sun, a, b], 4);
  assert.deepEqual(node.getBuiltinLights(), [sun]);
  assert.equal(node._dataNodes.get('SpotLight').maxCount, 4);
});

test('the loop ends at its limit, whatever the count says', () => {
  const node = lampLoop([new THREE.PointLight()], 3), data = node._dataNodes.get('PointLight'), count = data.countNode;
  let seen = null;
  // The setup of three.js reads the count from the node, so a reader in its place sees the limit.
  const lamps = Object.getPrototypeOf(data), { setup } = lamps;
  lamps.setup = function() { seen = this.countNode; };
  try {
    const fresh = lampLoop([new THREE.PointLight()], 3)._dataNodes.get('PointLight'), own = fresh.countNode;
    fresh.setup({});
    assert.notEqual(seen, own);
    assert.equal((seen.node ?? seen).method, 'min');
    assert.equal(fresh.countNode, own);
  } finally { lamps.setup = setup; }
  assert.equal(data.countNode, count);
});

test('the renderer gets the loop for each scene', () => {
  const lighting = loopLights(THREE, { most: 2 }), node = lighting.createNode([new THREE.SpotLight()]);
  assert.equal(node._dataNodes.get('SpotLight').maxCount, 2);
});
