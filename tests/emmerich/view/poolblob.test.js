import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { createParticleView, BLOB, POOL_FIELDS } from '../../../emmerich/src/view/particles.js';

const heightTexture = () => new THREE.DataTexture(new Float32Array(4), 2, 2, THREE.RedFormat, THREE.FloatType);
const fakeRenderer = () => ({ compute: () => {}, computeAsync: async () => {}, getDrawingBufferSize: (v) => v.set(960, 540) });

test('fire blob fields start at the old Toy constants', () => {
  assert.deepEqual(BLOB, { heat: 1, heatCover: 0, hotTime: 0.5, coreLight: 0, wobble: 0.24, churn: 0.3 });
  for (const k of Object.keys(BLOB)) assert.ok(POOL_FIELDS.includes(k), k);
  const view = createParticleView(new THREE.Scene(), { time: 0 }, { renderer: fakeRenderer(), terrainView: { heightTexture } });
  const pu = view.pools.fire.pu;
  assert.equal(pu.heatEdge.value, 0.62);
  assert.equal(pu.hotIn.value, 0.05);
  const v = view.poolValues('fire');
  for (const [k, d] of Object.entries(BLOB)) assert.equal(v[k], d, k);
  view.dispose();
});

test('heat cover and hot time move the derived edges', () => {
  const view = createParticleView(new THREE.Scene(), { time: 0 }, { renderer: fakeRenderer(), terrainView: { heightTexture } });
  view.setPool('fire', 'heatCover', 1);
  view.setPool('fire', 'hotTime', 0.8);
  const pu = view.pools.fire.pu;
  assert.equal(pu.heatEdge.value, 0);
  assert.ok(Math.abs(pu.hotIn.value - 0.08) < 1e-12);
  view.dispose();
});

test('a burst after reset starts a fresh live window', () => {
  const view = createParticleView(new THREE.Scene(), { time: 0 }, { renderer: fakeRenderer(), terrainView: { heightTexture }, now: () => 0 });
  const burst = () => { view.burst('sparks', { x: 0, y: 0, z: 0, n: 10 }); view.sync(); };
  burst();
  burst();
  assert.equal(view.stats().live.sparks, 20);
  view.reset();
  burst();
  assert.equal(view.stats().live.sparks, 10);
  view.dispose();
});
