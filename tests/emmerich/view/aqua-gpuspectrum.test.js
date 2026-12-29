import { test } from 'node:test';
import assert from 'node:assert/strict';
import { instancedArray } from 'three/tsl';
import { createGpuSpectrum } from '../../../emmerich/src/view/aqua/gpuspectrum.js';

const kwOf = (M) => instancedArray(new Float32Array(M * M * 4), 'vec4');
const sys = (hs, dir) => ({ hs, tp: 8, dir, gamma: 3.3, spread: 4 });
const four = [sys(2, 0), sys(1, 1), sys(0.5, 2), sys(0.3, 3)];

test('set packs up to four systems per side and marks the pass dirty', () => {
  const G = createGpuSpectrum({ M: 4, size: 10 }, new Float32Array(64), kwOf(4));
  G.dirty = false;
  G.set({ systems: four, damp: 0, cut: 0.5 }, { systems: [], damp: 0, cut: 0.5 }, 0.3);
  assert.equal(G.dirty, true);
});
test('set refuses a fifth system', () => {
  const G = createGpuSpectrum({ M: 4, size: 10 }, new Float32Array(64), kwOf(4));
  assert.throws(() => G.set({ systems: [...four, four[0]], damp: 0, cut: 0.5 }));
});
test('the kernel is a compute node', () => {
  const G = createGpuSpectrum({ M: 4, size: 10 }, new Float32Array(64), kwOf(4));
  assert.ok(G.kernel.isComputeNode);
});
