// Night light map on a 1 m grid: R is lamp light, G is window light, 0 to 255.
import { makeGridSpec, HALF } from '../sim/grid.ts';
import type { Point } from '../sim/grid.ts';
import type { Structures } from '../sim/structures.ts';

export const LIGHT = makeGridSpec(2 * HALF, 1);
export const LIT_KINDS = new Set(['house', 'shop', 'pub', 'church', 'stall']);
const LAMP_R = 28, LAMP_CORE = 6.5;
const WINDOW_R = 14, WINDOW_FALL = 3.6;
// Below this hp a building has collapsed and its windows are dark.
const LIT_HP = 30;

// Smooth fade to zero at r, so pools have no rim.
const taper = (d: number, r: number) => { const t = Math.min(1, Math.max(0, (r - d) / (0.6 * r))); return t * t * (3 - 2 * t); };

function stampMax(out: Uint8Array, c: number, x0: number, x1: number, z0: number, z1: number, fn: (x: number, z: number) => number) {
  const N = LIGHT.n;
  for (let iz = LIGHT.toIz(z0); iz <= LIGHT.toIz(z1); iz++) {
    for (let ix = LIGHT.toIx(x0); ix <= LIGHT.toIx(x1); ix++) {
      const v = fn(LIGHT.cx(ix), LIGHT.cz(iz));
      if (v <= 0) continue;
      const o = (iz * N + ix) * 4 + c;
      // Pools add up, so two lamps brighten the ground between them.
      out[o] = Math.min(255, out[o] + Math.round(v * 255));
    }
  }
}

export function nightLightData(lamps: Point[], S: Structures, out = new Uint8Array(LIGHT.n * LIGHT.n * 4)) {
  out.fill(0);
  for (const l of lamps) {
    stampMax(out, 0, l.x - LAMP_R, l.x + LAMP_R, l.z - LAMP_R, l.z + LAMP_R, (x, z) => {
      const d = Math.sqrt((x - l.x) * (x - l.x) + (z - l.z) * (z - l.z));
      // A soft inverse-square pool with a broad core.
      return taper(d, LAMP_R) / (1 + (d / LAMP_CORE) * (d / LAMP_CORE));
    });
  }
  for (let i = 0; i < S.count; i++) {
    const b = S.list[i];
    if (!LIT_KINDS.has(b.kind) || S.hp[i] < LIT_HP) continue;
    // Local axes match layout.insideObb.
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw), m = Math.max(b.w, b.d) / 2 + WINDOW_R;
    stampMax(out, 1, b.x - m, b.x + m, b.z - m, b.z + m, (x, z) => {
      const dx = x - b.x, dz = z - b.z;
      const u = Math.abs(dx * c - dz * s) - b.w / 2, v = Math.abs(dx * s + dz * c) - b.d / 2;
      if (u < 0 && v < 0) return 0;
      const d = Math.sqrt(Math.max(u, 0) ** 2 + Math.max(v, 0) ** 2);
      return 0.75 * Math.exp(-Math.pow(d / WINDOW_FALL, 1.3)) * taper(d, WINDOW_R);
    });
  }
  return out;
}
