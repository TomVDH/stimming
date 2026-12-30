import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { createRig } from '../havoc/src/view/rig.ts';
import { buildWorld } from '../havoc/src/sim/world.ts';

const world = buildWorld('havoc-1');
// A stand-in for the canvas: it keeps the listeners and fires them.
function stage() {
  const on = {};
  return {
    addEventListener: (type, fn) => { on[type] = fn; }, setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => false,
    fire: (type, e = {}) => on[type]({ preventDefault() {}, pointerId: 1, pointerType: 'mouse', button: 0, clientX: 0, clientY: 0, deltaY: 0, ...e }),
  };
}

test('a grab or a scroll during a flight stops the camera there', () => {
  for (const [type, e] of [['pointerdown', {}], ['wheel', { deltaY: 0 }]]) {
    const dom = stage(), camera = new THREE.PerspectiveCamera(28, 16 / 9, 10, 9000), rig = createRig(camera, dom, () => world);
    rig.setMode('default');
    rig.jump(rig.named('home'));
    rig.flyTo(rig.named('village'), 1.4);
    for (let i = 0; i < 20; i++) rig.update(1 / 60);
    const at = camera.position.clone();
    dom.fire(type, e);
    for (let i = 0; i < 120; i++) rig.update(1 / 60);
    assert.ok(camera.position.distanceTo(at) < 1, `${type}: moved ${camera.position.distanceTo(at).toFixed(0)} m`);
  }
});
