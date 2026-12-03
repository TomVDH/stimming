import test from 'node:test';
import assert from 'node:assert/strict';
import { NOISE, NOISE_HASH, NOISE_SIMPLEX, NOISE_VALUE, nsFbmGlsl } from '../shared/noise.js';

test('shared/noise follows the shared shader contract cleanly', () => {
  for (const chunk of [NOISE_HASH, NOISE_VALUE, NOISE_SIMPLEX, NOISE]) {
    assert.doesNotMatch(chunk, /\b(uniform|varying)\b/);
    assert.doesNotMatch(chunk, /\bvoid\s+main\s*\(/);
    assert.doesNotMatch(chunk, /\b(texture2D|gl_FragColor)\b/);
  }

  // Every top-level GLSL function uses the ns prefix with zero duplicates.
  const fns = [...NOISE.matchAll(/(?:^|\n)(?:float|vec2|vec3|vec4)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/g)].map(m => m[1]);
  assert.ok(fns.length >= 15);
  assert.equal(new Set(fns).size, fns.length);
  for (const name of fns) assert.match(name, /^ns/);

  // nsHash12 keeps the exact Hoskins 0.1031 constants used across Frost and K2 toys.
  assert.match(NOISE_HASH, /0\.1031/);
  assert.match(NOISE_HASH, /33\.33/);
  assert.match(NOISE_VALUE, /nsHash12/);
});

test('nsFbmGlsl validates identifiers and parameters and emits 2D/3D GLSL', () => {
  const fbm2 = nsFbmGlsl('myFbm', 'nsValue2', { octaves: 5, lacunarity: 2.1, gain: 0.45, dim: 2 });
  assert.match(fbm2, /^float myFbm\(vec2 p\)/);
  assert.match(fbm2, /for \(int i = 0; i < 5; i\+\+\)/);
  assert.match(fbm2, /nsValue2\(p\)/);

  const fbm3 = nsFbmGlsl('mySfbm3', 'nsSimplex3', { octaves: 3, dim: 3 });
  assert.match(fbm3, /^float mySfbm3\(vec3 p\)/);
  assert.match(fbm3, /nsSimplex3\(p\)/);

  assert.throws(() => nsFbmGlsl('bad-name'));
  assert.throws(() => nsFbmGlsl('ok', 'bad;fn'));
  assert.throws(() => nsFbmGlsl('ok', 'nsValue2', { octaves: 0 }));
  assert.throws(() => nsFbmGlsl('ok', 'nsValue2', { dim: /** @type {any} */ (4) }));
});
