// The crossings of the central junction, cut to the kerbs.
import { HAND } from '../city/site.ts';
import type { Site } from '../city/site.ts';
import { Surface, toKerbs } from '../city/surface.ts';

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
  const hand = HAND[site.id];
  if (hand) return hand.centre;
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
  // A hand-placed junction keeps every zebra near its centre.
  if (HAND[site.id]) return all;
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

// Arm zebras: OSM leaves out some zebras, so each wide arm without one gets one.
// The first set-back, the last, and the step, in metres.
const FILL_MIN = 12, FILL_MAX = 40, FILL_STEP = 1;
// The street's width comes from cuts past this set-back.
const FILL_FAR = 15;
// A cut this much wider than the street still lies in the junction box.
const FILL_SLACK = 2.5;
// The zebra stands this far out past the junction box.
const FILL_GAP = 2;
// A zebra covers an arm when its middle lies this near, in metres, and this near the arm's heading, as a cosine.
const COVER_FAR = 45, COVER_DOT = 0.75;
// A parallel zebra, as a cosine, this near in metres, stands beside the new one.
const PARALLEL = 0.9, BESIDE = 8;
// The run along a road that gives an arm's heading, in metres.
const ARM_RUN = 25;
// Two arms closer than about 25 degrees are one arm.
const ARM_SAME = 0.9;
// The longest march from the road middle to a kerb.
const KERB_MAX = 30;
// A median strip narrower than this, in metres, lies inside the zebra.
const MEDIAN = 3;
// A cut counts only where the road runs within about 35 degrees of the arm's heading.
const ALONG = 0.8;
// A zebra more than about 24 degrees off square to its road is slanted.
const SLANT = 0.4;

// The road surface of a site, from its roads alone.
export function surfaceOf(site: Site): Surface {
  const s = new Surface();
  for (const r of roadsOf(site)) s.add(r.p, r.w / 2);
  return s;
}

// The arc length of each vertex.
const arcs = (p: P[]) => p.reduce<number[]>((a, q, i) => (a.push(i ? a[i - 1] + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), a), []);
// The nearest point on a polyline: its arc length, the point and the unit tangent.
function nearest(p: P[], x: number, z: number) {
  const s = arcs(p);
  let best = { d: Infinity, s: 0, x: p[0][0], z: p[0][1], tx: 1, tz: 0 };
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez) || 1;
    const t = Math.max(0, Math.min(L, ((x - ax) * ex + (z - az) * ez) / L));
    const qx = ax + ex / L * t, qz = az + ez / L * t, d = Math.hypot(x - qx, z - qz);
    if (d < best.d) best = { d, s: s[i] + t, x: qx, z: qz, tx: ex / L, tz: ez / L };
  }
  return best;
}
// The point at arc length s, clamped to the ends.
function along(p: P[], s: number): P {
  const a = arcs(p);
  if (s <= 0) return p[0];
  for (let i = 0; i + 1 < p.length; i++) if (s <= a[i + 1]) {
    const k = (s - a[i]) / (a[i + 1] - a[i] || 1);
    return [p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k];
  }
  return p[p.length - 1];
}
// The last road point on a march from (x, z) along (nx, nz).
// The march steps over a median narrower than MEDIAN.
function kerb(surface: Surface, x: number, z: number, nx: number, nz: number): P {
  const on = (k: number) => surface.has(x + nx * k, z + nz * k);
  let k = 0;
  for (;;) {
    while (k < KERB_MAX && on(k + STEP)) k += STEP;
    let j = k + STEP;
    while (j - k < MEDIAN && !on(j)) j += STEP;
    if (k >= KERB_MAX || j - k >= MEDIAN) break;
    k = j;
  }
  return [x + nx * k, z + nz * k];
}

// The missing arm zebras, as kerb-to-kerb lines in metres.
export function armZebras(site: Site, surface: Surface): P[][] {
  const [cx, cz] = junctionCentre(site);
  const roads = roadsOf(site).filter(r => r.w >= WIDE && lineDist(r.p, cx, cz) < ARM).sort((a, b) => b.w - a.w);
  // Each road gives up to two arms: one each way from its nearest point to the centre.
  const arms: { ux: number; uz: number; p: P[]; w: number }[] = [];
  for (const r of roads) {
    const s0 = nearest(r.p, cx, cz).s;
    for (const dir of [-1, 1]) {
      const [ex, ez] = along(r.p, s0 + dir * ARM_RUN), L = Math.hypot(ex - cx, ez - cz);
      if (L < 10) continue;
      const ux = (ex - cx) / L, uz = (ez - cz) / L;
      // The widest road on a heading stands for the arm.
      if (!arms.some(a => a.ux * ux + a.uz * uz > ARM_SAME)) arms.push({ ux, uz, p: r.p, w: r.w });
    }
  }
  const have = cutCrossings(site, surface), out: P[][] = [];
  for (const arm of arms) {
    // The cut across the arm at set-back s, square to the road.
    const cut = (s: number) => {
      const q = nearest(arm.p, cx + arm.ux * s, cz + arm.uz * s), nx = -q.tz, nz = q.tx;
      const a = kerb(surface, q.x, q.z, -nx, -nz), b = kerb(surface, q.x, q.z, nx, nz);
      const ok = Math.abs(q.tx * arm.ux + q.tz * arm.uz) >= ALONG;
      return { a, b, len: ok ? Math.hypot(b[0] - a[0], b[1] - a[1]) : Infinity };
    };
    // The street's own width: the narrowest cut out along the arm.
    let street = Infinity;
    for (let s = FILL_FAR; s <= FILL_MAX; s += FILL_STEP) { const n = cut(s).len; if (n >= 4 && n < Infinity) street = Math.min(street, n); }
    if (street === Infinity) continue;
    // The first cut near the street's width lies past the junction box.
    let s = FILL_MIN;
    while (s <= FILL_MAX && cut(s).len > street + FILL_SLACK) s += FILL_STEP;
    if (s > FILL_MAX) continue;
    const c = cut(s + FILL_GAP);
    if (c.len < 4 || c.len === Infinity) continue;
    // A zebra out along this arm, across its road, already covers it.
    const covers = (k: Crossing) => {
      const mx = (k.a[0] + k.b[0]) / 2 - cx, mz = (k.a[1] + k.b[1]) / 2 - cz, L = Math.hypot(mx, mz);
      if (L > COVER_FAR || (mx * arm.ux + mz * arm.uz) < COVER_DOT * L) return false;
      for (let t = 0; t <= k.len; t += 1) if (lineDist(arm.p, k.a[0] + k.dx * t, k.a[1] + k.dz * t) < arm.w / 2) return true;
      return false;
    };
    // A zebra side by side with the new one, near and parallel, covers it too.
    const cl = c.len, cdx = (c.b[0] - c.a[0]) / cl, cdz = (c.b[1] - c.a[1]) / cl, mx = (c.a[0] + c.b[0]) / 2, mz = (c.a[1] + c.b[1]) / 2;
    const beside = (k: Crossing) => Math.abs(k.dx * cdx + k.dz * cdz) > PARALLEL && crossDist(k, mx, mz) < BESIDE;
    if (have.some(k => covers(k) || beside(k))) continue;
    const k: Crossing = { a: c.a, b: c.b, dx: cdx, dz: cdz, len: cl };
    have.push(k);
    out.push([c.a, c.b]);
  }
  return out;
}

// The indices in site.cross of zebras that cross an arm at a slant.
// A diagonal through the centre is not slanted.
export function slantZebras(site: Site, surface: Surface): number[] {
  const [cx, cz] = junctionCentre(site);
  const roads = roadsOf(site).filter(r => r.w >= WIDE && lineDist(r.p, cx, cz) < ARM).sort((a, b) => b.w - a.w);
  return cutWithSource(site, surface).filter(({ k }) => {
    if (crossDist(k, cx, cz) < DIAG_NEAR) return false;
    // The widest arm road the zebra crosses decides.
    for (const r of roads) for (let t = 0; t <= k.len; t += 1) {
      const x = k.a[0] + k.dx * t, z = k.a[1] + k.dz * t;
      if (lineDist(r.p, x, z) >= r.w / 2) continue;
      const q = nearest(r.p, x, z);
      return Math.abs(k.dx * q.tx + k.dz * q.tz) >= SLANT;
    }
    return false;
  }).map(x => x.i);
}

// The site with slanted arm zebras dropped and missing ones filled in.
export function withArmZebras(site: Site): Site {
  const u = site.unit, flat = (l: P[]) => l.flatMap(([x, z]) => [Math.round(x / u), Math.round(z / u)]);
  // A hand-placed junction swaps OSM's zebras near the centre for its own, with no fill.
  const hand = HAND[site.id];
  if (hand) {
    const far = site.cross.filter(c => { for (let i = 0; i + 1 < c.length; i += 2) if (Math.hypot(c[i] * u, c[i + 1] * u) < NEAR) return false; return true; });
    const roads = (hand.roads ?? []).map(([w, ...p]) => [Math.round(w / u), ...flat(p)]);
    return { ...site, roads: [...site.roads, ...roads], cross: [...far, ...hand.zebras.map(flat)] };
  }
  const surface = surfaceOf(site), slant = new Set(slantZebras(site, surface));
  const kept = { ...site, cross: site.cross.filter((_, i) => !slant.has(i)) };
  const add = armZebras(kept, surface);
  return { ...kept, cross: [...kept.cross, ...add.map(flat)] };
}

// Every crossing near the site centre, cut to the kerbs.
function cutCrossings(site: Site, surface: Surface): Crossing[] {
  return cutWithSource(site, surface).map(x => x.k);
}
// As cutCrossings, with each crossing's index in site.cross.
function cutWithSource(site: Site, surface: Surface) {
  const u = site.unit, out: { k: Crossing; i: number }[] = [];
  for (const [i, c] of site.cross.entries()) {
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
    out.push({ k: { a, b, dx: (b[0] - a[0]) / len, dz: (b[1] - a[1]) / len, len }, i });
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
