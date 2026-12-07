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

// A crossing belongs to the junction when a point lies this near the site centre.
const NEAR = 50;
const STEP = 0.25;
// The junction centre is a road vertex this near the site centre, in metres.
const CENTRE_NEAR = 40, MEET = 4, WIDE = 6;
// An arm is a road that runs this near the junction centre.
const ARM = 16;
// A piece of crossing this near a longer one, end to end, is a copy of it.
const SAME = 1.5;

type P = [number, number];
const roadsOf = (site: Site) => site.roads.map(r => {
  const p: P[] = [];
  for (let i = 1; i + 1 < r.length; i += 2) p.push([r[i] * site.unit, r[i + 1] * site.unit]);
  return { p, w: r[0] * site.unit };
});
// The distance from a point to a polyline.
function lineDist(p: P[], x: number, z: number) {
  let d = Infinity;
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], ex = bx - ax, ez = bz - az, L = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L));
    d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t));
  }
  return d;
}

// The junction centre: the road vertex near the site centre where the most wide roads meet.
export function junctionCentre(site: Site): P {
  const roads = roadsOf(site);
  let best: { x: number; z: number; n: number } | null = null;
  for (const { p } of roads) for (const [x, z] of p) {
    if (Math.hypot(x, z) > CENTRE_NEAR) continue;
    let n = 0;
    for (const r of roads) if (r.w >= WIDE && r.p.some(([a, b]) => Math.hypot(a - x, b - z) < MEET)) n++;
    if (!best || n > best.n || (n === best.n && Math.hypot(x, z) < Math.hypot(best.x, best.z))) best = { x, z, n };
  }
  return best ? [best.x, best.z] : [0, 0];
}

// The distance from a point to a crossing's line between its kerbs.
const crossDist = (c: Crossing, x: number, z: number) => {
  const t = Math.max(0, Math.min(c.len, (x - c.a[0]) * c.dx + (z - c.a[1]) * c.dz));
  return Math.hypot(c.a[0] + c.dx * t - x, c.a[1] + c.dz * t - z);
};

// The junction's crossings: on a road that reaches the centre, one per zebra.
export function findCrossings(site: Site, surface: Surface): Crossing[] {
  const all = cutCrossings(site, surface), [cx, cz] = junctionCentre(site);
  const arms = roadsOf(site).filter(r => lineDist(r.p, cx, cz) < ARM);
  // Some point of the crossing lies on an arm.
  const onArm = all.filter(c => {
    for (let t = 0; t <= c.len; t += 1) {
      const x = c.a[0] + c.dx * t, z = c.a[1] + c.dz * t;
      if (arms.some(r => lineDist(r.p, x, z) < r.w / 2)) return true;
    }
    return false;
  });
  // A piece that lies along a longer crossing is a copy of part of it.
  return onArm.filter(c => !onArm.some(o => o !== c && o.len > c.len && crossDist(o, c.a[0], c.a[1]) < SAME && crossDist(o, c.b[0], c.b[1]) < SAME));
}

// Every crossing near the site centre, cut to the kerbs.
function cutCrossings(site: Site, surface: Surface): Crossing[] {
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

// A diagonal's line passes this near the centre, in metres.
const DIAG_NEAR = 8;

// centre: the junction centre; without it, the mean of the crossing middles.
export function layout(cs: Crossing[], centre?: [number, number]): Layout {
  const mid = (c: Crossing) => [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2];
  let cx = 0, cz = 0;
  for (const c of cs) { const [x, z] = mid(c); cx += x; cz += z; }
  cx /= cs.length || 1; cz /= cs.length || 1;
  if (centre) [cx, cz] = centre;
  const sides: Side[] = [], diags: number[] = [];
  let first: Crossing | null = null;
  cs.forEach((c, i) => {
    const [x, z] = mid(c), d = Math.hypot(x - cx, z - cz);
    if (crossDist(c, cx, cz) < DIAG_NEAR) { diags.push(i); return; }
    first ??= c;
    // A crossing on the same axis as the first one shares its group.
    const group = Math.abs(c.dx * first.dx + c.dz * first.dz) > 0.7 ? 0 : 1;
    sides.push({ i, ox: (x - cx) / d, oz: (z - cz) / d, group });
  });
  return { cx, cz, sides, diags };
}
