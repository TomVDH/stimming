import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { createImpacts } from '../../../emmerich/src/view/aqua/impact.js';

// A renderer stub records calls; it draws nothing.
function stubRenderer() {
  return {
    coordinateSystem: THREE.WebGPUCoordinateSystem,
    setRenderTarget() {}, render() {}, clear() {},
    getClearAlpha: () => 1, getClearColor: (c) => c, setClearColor() {},
    readRenderTargetPixelsAsync: () => Promise.resolve(new Float32Array(48 * 48 * 4)),
  };
}

test('every method createImpacts returns runs without a ReferenceError', () => {
  const bursts = [];
  const fx = { burst: (kind) => bursts.push(kind), dispose() {} };
  const U = { uRipple: { value: null }, uRipWin: { value: new THREE.Vector4() } };
  const w = createImpacts({ renderer: stubRenderer(), scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), uniforms: U, sizeOf: () => 20, fx });
  // Each method gets numeric arguments in its own order.
  const args = { pick: [{ clientX: 0, clientY: 0, target: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }) } }] };
  const skip = new Set(['dispose', 'reset']);
  const called = [];
  for (const [k, v] of Object.entries(w)) {
    if (typeof v !== 'function' || skip.has(k)) continue;
    v(...(args[k] ?? [10, 1, 10, 1, 1, 1, 4, 4, 1]));
    called.push(k);
  }
  for (const k of ['spout', 'splash', 'puff', 'burn', 'soot', 'blast', 'ring', 'drop', 'wakeMark', 'update', 'readAround', 'rippleAt']) assert.ok(called.includes(k), k);
  // spout wakes the field and bursts spray.
  w.reset();
  w.spout(0, 0, 20);
  assert.equal(w.active, true);
  assert.ok(bursts.includes('spray'));
  w.dispose();
});
