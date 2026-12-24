// Tests for bloomPass in shared/three-post.ts on three 0.187 and on the 0.170 pass shape.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build as bundle } from 'esbuild';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// Node cannot load the shell's CDN imports; the module needs only quality().
const shell = { name: 'shell', setup(b) {
  b.onResolve({ filter: /stim\.js$/ }, () => ({ path: 'shell', namespace: 'shell' }));
  b.onLoad({ filter: /.*/, namespace: 'shell' }, () => ({ contents: "export const quality = () => 'high';" }));
} };
const { outputFiles } = await bundle({ entryPoints: [fileURLToPath(new URL('../shared/three-post.ts', import.meta.url))], plugins: [shell], bundle: true, write: false, format: 'esm', target: 'es2022', logLevel: 'silent' });
const { bloomPass } = await import(`data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`);

// The lens dirt draws on a canvas; the test needs only its calls.
const ink = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
const doc = globalThis.document;
const build = Pass => {
  globalThis.document = { ...doc, createElement: () => ({ getContext: () => ink }) };
  try {
    return bloomPass(THREE, Pass, { strength: 0.5, radius: 0.5, threshold: 2, renderer: { getPixelRatio: () => 1 } });
  } finally { globalThis.document = doc; }
};

const RADII = [3, 5, 7, 9, 11];
const falloff = r => Array.from({ length: r }, (_, i) => Math.exp(-0.5 * i * i / (r / 2.5) ** 2));

test('r187: each layer keeps the round falloff of 0.170, two texels per tap', () => {
  const bloom = build(UnrealBloomPass);
  bloom.separableBlurMaterials.forEach((m, layer) => {
    const w = falloff(RADII[layer]), sum = w[0] + 2 * w.slice(1).reduce((a, b) => a + b, 0);
    const { centerWeight, gaussianWeights, gaussianOffsets } = m.uniforms;
    assert.equal(gaussianWeights.value.length, m.defines.KERNEL_PAIRS);
    assert.equal(gaussianOffsets.value.length, m.defines.KERNEL_PAIRS);
    // Splits each tap back into its two texels, as the GPU's linear filter does.
    const texel = { 0: centerWeight.value };
    gaussianOffsets.value.forEach((at, k) => {
      const lo = Math.floor(at), f = at - lo;
      texel[lo] = (texel[lo] ?? 0) + gaussianWeights.value[k] * (1 - f);
      texel[lo + 1] = (texel[lo + 1] ?? 0) + gaussianWeights.value[k] * f;
    });
    for (const [i, v] of Object.entries(texel)) assert.ok(Math.abs(v - (w[i] ?? 0) / sum) < 1e-9, `layer ${layer}, texel ${i}`);
  });
});

test('r187: the spline read, the dirt and the squared strength are in the shader', () => {
  const fs = (build(UnrealBloomPass)).compositeMaterial.fragmentShader;
  assert.equal(fs.match(/bic\(blurTexture[1-5], vUv\)/g)?.length, 5);
  assert.doesNotMatch(fs, /texture2D\(\s*blurTexture/);
  assert.equal(fs.split('3.0 * bloomStrength * bloomStrength *').length, 2);
  assert.match(fs, /gl_FragColor\.rgb \*= 1\.0 \+ uDirtK \* texture2D\(tDirt, vUv\)\.rgb;\s*\}$/);
});

test('0.170: the layers and the strength stay as they were', () => {
  // The parts of the 0.170 pass that bloomPass edits.
  class Old extends UnrealBloomPass {
    constructor(...a) {
      super(...a);
      this.separableBlurMaterials = RADII.map(r => ({ defines: { KERNEL_RADIUS: r }, uniforms: { gaussianCoefficients: { value: [] } }, dispose() {} }));
      this.compositeMaterial.fragmentShader = 'void main() {\n gl_FragColor = bloomStrength * ( texture2D(blurTexture1, vUv) + texture2D(blurTexture2, vUv) );\n}';
    }
  }
  const bloom = build(Old);
  bloom.separableBlurMaterials.forEach((m, i) => assert.deepEqual(m.uniforms.gaussianCoefficients.value, falloff(RADII[i])));
  const fs = bloom.compositeMaterial.fragmentShader;
  assert.equal(fs.match(/bic\(blurTexture[12], vUv\)/g)?.length, 2);
  assert.equal(fs.split('bloomStrength').length, 2);
});
