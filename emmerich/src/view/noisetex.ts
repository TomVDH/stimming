import * as THREE from 'three/webgpu';
import { texture, vec2 } from 'three/tsl';
import { createRng } from '../sim/rng.ts';
import type { V2 } from './tsl.ts';

// A tiling fractal noise texture, built once and shared. A texture read compiles
// and runs far cheaper than procedural noise inside every material.
const NOISE_N = 256;
let noiseTex: THREE.DataTexture | null = null;
export function noiseTexture() {
  if (noiseTex) return noiseTex;
  const rng = createRng('foam-noise');
  const grid = (g: number) => Array.from({ length: g * g }, () => rng.float());
  const octave = (g: number) => {
    const v = grid(g);
    // Smooth value noise that wraps, so the texture tiles.
    return (x: number, y: number) => {
      const fx = (x / NOISE_N) * g, fy = (y / NOISE_N) * g;
      const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const at = (i: number, j: number) => v[((j % g) + g) % g * g + (((i % g) + g) % g)];
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
      const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
      return a + (b - a) * sy;
    };
  };
  const octs = [[8, 0.5], [16, 0.25], [32, 0.15], [64, 0.1]].map(([g, w]) => ({ at: octave(g), w }));
  const data = new Uint8Array(NOISE_N * NOISE_N * 4);
  for (let y = 0; y < NOISE_N; y++) {
    for (let x = 0; x < NOISE_N; x++) {
      let n = 0;
      for (const o of octs) n += o.at(x, y) * o.w;
      const o = (y * NOISE_N + x) * 4;
      data[o] = data[o + 1] = data[o + 2] = Math.round(n * 255);
      data[o + 3] = 255;
    }
  }
  noiseTex = new THREE.DataTexture(data, NOISE_N, NOISE_N, THREE.RGBAFormat, THREE.UnsignedByteType);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  // Mipmaps stop far samples shimmering into pixel noise.
  noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.minFilter = THREE.LinearMipmapLinearFilter;
  noiseTex.generateMipmaps = true;
  noiseTex.needsUpdate = true;
  return noiseTex;
}


// Three reads of the tiling noise at unrelated angles and scales, blended,
// so no grid or repeat shows. scale is the main feature size in metres.
export function organicNoise(xz: V2, scale: number, drift: V2 = vec2(0, 0)) {
  const tex = texture(noiseTexture());
  const rot = (v: V2, a: number) => vec2(v.x.mul(Math.cos(a)).sub(v.y.mul(Math.sin(a))), v.x.mul(Math.sin(a)).add(v.y.mul(Math.cos(a))));
  const a = tex.sample(rot(xz, 0.37).div(scale).add(drift)).x;
  const b = tex.sample(rot(xz, 1.93).div(scale * 0.53).sub(drift.mul(1.4))).x;
  const c = tex.sample(rot(xz, -2.71).div(scale * 2.41).add(drift.yx.mul(0.6))).x;
  return a.mul(0.45).add(b.mul(0.35)).add(c.mul(0.2));
}
