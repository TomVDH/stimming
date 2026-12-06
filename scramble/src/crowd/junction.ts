// The crossings of the central junction, cut to the kerbs.
import type { Site } from '../city/site.ts';
import { toKerbs } from '../city/surface.ts';
import type { Surface } from '../city/surface.ts';

export interface Crossing {
  // Kerb ends, in metres: x east, z south.
  a: [number, number];
  b: [number, number];
  // Unit direction from a to b, and the length.
  dx: number;
  dz: number;
  len: number;
}

// A crossing belongs to the junction when a point lies this near the centre.
const NEAR = 50;
const STEP = 0.25;

export function findCrossings(site: Site, surface: Surface): Crossing[] {
  const u = site.unit, out: Crossing[] = [];
  for (const c of site.cross) {
    let pts: [number, number][] = [];
    for (let i = 0; i + 1 < c.length; i += 2) pts.push([c[i] * u, c[i + 1] * u]);
    if (!pts.some(([x, z]) => Math.hypot(x, z) < NEAR)) continue;
    pts = toKerbs(pts, surface);
    // The first and last points on the road are the kerbs.
    let a: [number, number] | null = null, b: [number, number] | null = null;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / STEP));
      for (let k = 0; k <= n; k++) {
        const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
        if (!surface.has(x, z)) continue;
        if (!a) a = [x, z];
        b = [x, z];
      }
    }
    if (!a || !b) continue;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 4) continue;
    out.push({ a, b, dx: (b[0] - a[0]) / len, dz: (b[1] - a[1]) / len, len });
  }
  return out;
}
