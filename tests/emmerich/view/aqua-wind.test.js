import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { createParticleView } from '../../../emmerich/src/view/particles.js';
import toy from '../../../emmerich/src/view/fxstyles/toy.js';

const heightTexture = () => new THREE.DataTexture(new Float32Array(4), 2, 2, THREE.RedFormat, THREE.FloatType);
const fakeRenderer = () => ({ compute: () => {}, computeAsync: async () => {}, getDrawingBufferSize: (v) => v.set(960, 540) });

test('setWind sets the view wind; 0 and 0 switch the pull off', () => {
  const view = createParticleView(new THREE.Scene(), { time: 0 }, { renderer: fakeRenderer(), terrainView: { heightTexture }, style: { ...toy, shipped: {} } });
  assert.deepEqual(view.wind, { x: 0, z: 0, on: 0 });
  view.setWind(3, -2);
  assert.deepEqual(view.wind, { x: 3, z: -2, on: 1 });
  view.setWind(0, 0);
  assert.equal(view.wind.on, 0);
  view.dispose();
});

test('each particle view keeps its own wind', () => {
  const make = () => createParticleView(new THREE.Scene(), { time: 0 }, { renderer: fakeRenderer(), terrainView: { heightTexture }, style: { ...toy, shipped: {} } });
  const a = make(), b = make();
  a.setWind(4, 1);
  assert.deepEqual(b.wind, { x: 0, z: 0, on: 0 });
  assert.notEqual(a.ctx.uWind, b.ctx.uWind);
  a.dispose(); b.dispose();
});

test('each pool takes up the wind at its own rate', () => {
  const view = createParticleView(new THREE.Scene(), { time: 0 }, { renderer: fakeRenderer(), terrainView: { heightTexture }, style: { ...toy, shipped: {} } });
  assert.equal(view.poolValues('spray').windK, 0.3);
  assert.equal(view.poolValues('smoke').windK, 0.6);
  // A pool without a rate ignores the wind.
  assert.equal(view.poolValues('embers').windK, 0);
  view.setPool('spray', 'windK', 1.5);
  assert.equal(view.poolValues('spray').windK, 1.5);
  view.dispose();
});
