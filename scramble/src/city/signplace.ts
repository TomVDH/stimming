// Sign spots: a few big screens on the walls that face the junction,
// and blade signs standing out from street walls.
import type { Site } from './site.ts';
import type { Surface } from './surface.ts';
import { heightOf, rand } from './heights.ts';

export const SCREEN = 0, BLADE = 1;
export interface Sign {
  kind: number;
  // The point on the wall line under the sign's middle, and the wall's outward normal.
  x: number;
  z: number;
  nx: number;
  nz: number;
  // Bottom and top in metres.
  y0: number;
  y1: number;
  // Width along the wall for a screen; reach out from the wall for a blade.
  w: number;
  design: number;
}

// The most screens and blades; how near the centre each may stand, in metres.
const SCREENS = 6, SCREEN_NEAR = 130, SCREEN_SEEN = 0.25, BLADES = 90, BLADE_NEAR = 260;
// One blade spot every BLADE_GAP metres of wall; about this share gets a sign.
const BLADE_GAP = 9, BLADE_SHARE = 0.35;
// A blade's reach from the wall and its shortest height, in metres.
const BLADE_W = 1.6, BLADE_H = 5;
export const SCREEN_DESIGNS = 8, BLADE_DESIGNS = 12;

// view: the unit ground direction to the Iso eye; screens that face it score more.
export function findSigns(site: Site, surface: Surface, hMin: number, hMax: number, view: [number, number] = [0, 0]): Sign[] {
  const u = site.unit, screens: (Sign & { score: number; b: number })[] = [], blades: Sign[] = [];
  site.blds.forEach((b, bi) => {
    const n = (b.length - 1) / 2;
    if (n < 3) return;
    const h = heightOf(b, bi, u, hMin, hMax);
    const P = (k: number): [number, number] => [b[1 + 2 * (k % n)] * u, b[2 + 2 * (k % n)] * u];
    let area = 0;
    for (let k = 0; k < n; k++) { const [ax, az] = P(k), [bx, bz] = P(k + 1); area += ax * bz - bx * az; }
    let best: (Sign & { score: number; b: number }) | null = null;
    for (let k = 0; k < n; k++) {
      const [ax, az] = P(k), [bx, bz] = P(k + 1);
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 5) continue;
      const tx = (bx - ax) / len, tz = (bz - az) / len;
      // Positive area winds one way; the outward normal is to the right of the edge then.
      const nx = area > 0 ? tz : -tz, nz = area > 0 ? -tx : tx;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, d = Math.hypot(mx, mz);
      if (![3, 6, 10].some(s => surface.has(mx + nx * s, mz + nz * s))) continue;
      // A screen hangs on a tall street wall near the junction.
      // With a view given, the screen must face the Iso eye.
      const toEye = nx * view[0] + nz * view[1], seen = view[0] || view[1] ? toEye > SCREEN_SEEN : true;
      if (d < SCREEN_NEAR && len >= 10 && h >= 14 && seen) {
        const score = len - d * 0.2 + 20 * Math.max(0, toEye);
        if (!best || score > best.score) {
          const w = Math.min(len * 0.7, 18), y1 = h - 1.5, y0 = y1 - Math.min(w * 0.56, h * 0.4);
          best = { kind: SCREEN, x: mx, z: mz, nx, nz, y0, y1, w, design: 0, score, b: bi };
        }
      }
      // Blades stand along street walls above the shop fronts.
      if (d < BLADE_NEAR && h >= 9) {
        for (let s = 1.5; s < len - 1.5; s += BLADE_GAP) {
          const seed = bi * 31.7 + k * 7.3 + s;
          if (rand(seed) > BLADE_SHARE) continue;
          const y0 = 3.5 + rand(seed + 0.3) * 2, y1 = Math.min(h - 1, y0 + BLADE_H + rand(seed + 0.6) * 4);
          if (y1 - y0 < 4) continue;
          blades.push({ kind: BLADE, x: ax + tx * s, z: az + tz * s, nx, nz, y0, y1, w: BLADE_W, design: Math.floor(rand(seed + 0.9) * BLADE_DESIGNS) });
        }
      }
    }
    if (best) screens.push(best);
  });
  screens.sort((a, b) => b.score - a.score);
  const out: Sign[] = screens.slice(0, SCREENS).map((s, i) => ({ kind: s.kind, x: s.x, z: s.z, nx: s.nx, nz: s.nz, y0: s.y0, y1: s.y1, w: s.w, design: i % SCREEN_DESIGNS }));
  blades.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  return out.concat(blades.slice(0, BLADES));
}
