// 2D simplex noise with a seeded permutation, plus fbm and domain warp.
import type { Rng } from './rng.ts';

export interface Noise {
  n2(x: number, z: number): number;
  fbm(x: number, z: number, octaves: number, lac?: number, gain?: number): number;
  warp(x: number, z: number, amp: number, freq: number): [number, number];
}

const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;
const GRAD = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];

export function createNoise(rng: Rng): Noise {
  const perm = new Uint8Array(512);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = rng.int(0, i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  function corner(gi: number, x: number, y: number) {
    const t = 0.5 - x * x - y * y;
    if (t < 0) return 0;
    const g = GRAD[gi & 7];
    return t * t * t * t * (g[0] * x + g[1] * y);
  }

  function n2(x: number, z: number) {
    const s = (x + z) * F2;
    const i = Math.floor(x + s);
    const j = Math.floor(z + s);
    const t = (i + j) * G2;
    const x0 = x - (i - t);
    const y0 = z - (j - t);
    const i1 = x0 > y0 ? 1 : 0;
    const j1 = 1 - i1;
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
    const ii = i & 255, jj = j & 255;
    const v = corner(perm[ii + perm[jj]], x0, y0)
      + corner(perm[ii + i1 + perm[jj + j1]], x1, y1)
      + corner(perm[ii + 1 + perm[jj + 1]], x2, y2);
    // The scale maps the simplex range onto [-1, 1]; the clamp guards rounding.
    return Math.max(-1, Math.min(1, 70 * v));
  }

  function fbm(x: number, z: number, octaves: number, lac = 2, gain = 0.5) {
    let sum = 0, amp = 1, freq = 1, norm = 0;
    for (let o = 0; o < octaves; o++) {
      sum += amp * n2(x * freq, z * freq);
      norm += amp;
      amp *= gain;
      freq *= lac;
    }
    return sum / norm;
  }

  function warp(x: number, z: number, amp: number, freq: number): [number, number] {
    return [x + amp * n2(x * freq + 5.2, z * freq + 1.3), z + amp * n2(x * freq - 3.1, z * freq + 7.7)];
  }

  return { n2, fbm, warp };
}
