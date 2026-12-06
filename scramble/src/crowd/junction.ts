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

// The junction's plan: the centre, the side crossings and the diagonals.
export interface Side {
  // Index into the crossings.
  i: number;
  // Unit vector from the centre out along the road.
  ox: number;
  oz: number;
  // Signal group: roads on one axis share a green.
  group: 0 | 1;
}
export interface Layout {
  cx: number;
  cz: number;
  sides: Side[];
  diags: number[];
}

// A diagonal's middle lies this near the centre, in metres.
const DIAG_NEAR = 6;

export function layout(cs: Crossing[]): Layout {
  const mid = (c: Crossing) => [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2];
  let cx = 0, cz = 0;
  for (const c of cs) { const [x, z] = mid(c); cx += x; cz += z; }
  cx /= cs.length || 1; cz /= cs.length || 1;
  const sides: Side[] = [], diags: number[] = [];
  let first: Crossing | null = null;
  cs.forEach((c, i) => {
    const [x, z] = mid(c), d = Math.hypot(x - cx, z - cz);
    if (d < DIAG_NEAR) { diags.push(i); return; }
    first ??= c;
    // A crossing on the same axis as the first one shares its group.
    const group = Math.abs(c.dx * first.dx + c.dz * first.dz) > 0.7 ? 0 : 1;
    sides.push({ i, ox: (x - cx) / d, oz: (z - cz) / d, group });
  });
  return { cx, cz, sides, diags };
}
