// Load order: world/terrain runs first.
import './terrain.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { TILE } from './base.ts';

// Mapped roads (tools/carpaths.py): the car paths, joined end to end into long runs.
// A run is { k, pts }: its class, and its points 12 m apart as x along the line and z out from it.
export interface Road {
  // The road class: 0 is motorway.
  k: number;
  // Points: x, z, and the lane's offset from the middle line.
  // A raw path holds x and z only.
  pts: number[][];
}
// A snapped point; s holds its smoothed copy.
type Snap = number[] & { s?: number[] };
export const ROADS = (() => {
  const raw: Road[] = [], Pb = ROUTE.paths || [];
  for (let i = 0; i + 1 < Pb.length; i += 2) {
    if (Pb[i] === 65535) raw.push({ k: Pb[i + 1], pts: [] });
    else if (raw.length) raw[raw.length - 1].pts.push([Pb[i] / 65535 * TILE, -Pb[i + 1] / 100]);
  }
  // Metres to the nearest kerb, from the road map.
  const rd = ROUTE.rd, rw = ROUTE.rw, rh = rd ? rd.length / rw : 0;
  const tex = (c: number, r: number) => rd![Math.min(Math.max(r, 0), rh - 1) * rw + ((c % rw) + rw) % rw];
  const kerb = (x: number, t: number) => {
    const u = x / TILE * rw - 0.5, v = t / 4 - 0.5, c = Math.floor(u), r = Math.floor(v), fu = u - c, fv = v - r;
    return ((tex(c, r) * (1 - fu) + tex(c + 1, r) * fu) * (1 - fv) + (tex(c, r + 1) * (1 - fu) + tex(c + 1, r + 1) * fu) * fv) / 10 - 4;
  };
  // A path that leaves the mapped roads is a bake fault: it carries no cars.
  const paths = raw.filter(q => q.pts.length > 2 && (!rd || q.pts.filter(([x, z]) => kerb(x, -z) > 1.5).length < 0.3 * q.pts.length));
  const used = new Uint8Array(paths.length), runs: Road[] = [];
  const unit = (a: number[], b: number[]) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  // q continues p when their ends meet within 20 m and head the same way.
  const fits = (p: number[][], q: number[][]) => {
    const a = p[p.length - 1], b = q[0];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 20) return false;
    const u = unit(p[p.length - 2], a), v = unit(b, q[1]);
    return u[0] * v[0] + u[1] * v[1] > 0.7;
  };
  for (let i = 0; i < paths.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const k = paths[i].k;
    let pts = paths[i].pts;
    for (let grew = true; grew;) {
      grew = false;
      // The same class first, then any other; a motorway keeps its class and its direction.
      for (const same of [true, false]) for (let j = 0; j < paths.length && !grew; j++) {
        if (used[j] || (same ? paths[j].k !== k : k === 0 || paths[j].k === 0)) continue;
        const q = paths[j].pts, qr = k === 0 ? null : q.slice().reverse();
        const all = fits(pts, q) ? pts.concat(q) : qr && fits(pts, qr) ? pts.concat(qr) : fits(q, pts) ? q.concat(pts) : qr && fits(qr, pts) ? qr.concat(pts) : null;
        if (all) { pts = all; used[j] = 1; grew = true; }
      }
    }
    // The joined run gets even points again.
    const cum = [0], even: number[][] = [];
    for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
    for (let d = 0, j = 0; d <= cum[cum.length - 1]; d += 12) {
      while (cum[j + 1] < d) j++;
      const f = (d - cum[j]) / (cum[j + 1] - cum[j] || 1);
      even.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f]);
    }
    if (!rd) { runs.push({ k, pts: even.map(([x, z]) => [x, z, 1.6]) }); continue; }
    // Each point moves to the painted road's middle, found across the road.
    // Its lane sits half way to the kerb; no paint across it means no road.
    const fit = even.map(([x, z], j): Snap | null => {
      const a = even[Math.max(j - 1, 0)], b = even[Math.min(j + 1, even.length - 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      if (-z > 496) return null;
      let best: [number, number, boolean] | null = null;
      for (let s0 = -8; s0 <= 8; s0 += 0.5) {
        if (kerb(x + nx * s0, -(z + nz * s0)) >= 0) continue;
        let s1 = s0;
        while (s1 + 0.5 <= 8 && kerb(x + nx * (s1 + 0.5), -(z + nz * (s1 + 0.5))) < 0) s1 += 0.5;
        // The painted span nearest the mapped point is its road.
        const mid = (s0 + s1) / 2;
        if (!best || Math.abs(mid) < Math.abs(best[0])) best = [mid, (s1 - s0) / 2 + 0.25, s0 <= -8 || s1 >= 8];
        s0 = s1;
      }
      if (!best || Math.abs(best[0]) > 6) return null;
      // A span that runs past the search is a square or a junction: the point stays.
      if (best[2]) return [x, z, 1.6];
      return [x + nx * best[0], z + nz * best[0], Math.min(Math.max(best[1] * 0.5, 0.8), 1.9)];
    });
    // A light smoothing keeps the snapped line from stepping texel by texel.
    for (let j = 0; j < fit.length; j++) {
      if (!fit[j]) continue;
      const nb = [fit[j - 1], fit[j], fit[j + 1]].filter(Boolean);
      fit[j]!.s = [0, 1, 2].map(c => nb.reduce((t, q) => t + q![c], 0) / nb.length);
    }
    // The run breaks where its road leaves the map; short pieces carry no cars.
    let piece: number[][] = [];
    for (const q of [...fit, null]) {
      if (q) { piece.push(q.s!); continue; }
      if (piece.length >= 8) runs.push({ k, pts: piece });
      piece = [];
    }
  }
  if (!rd) return runs;
  // Both lanes must stay on paint along the shader's curve, or the run breaks there.
  const onPaint = (P: number[][], i: number) => {
    const N = P.length - 1, p0 = P[Math.max(i - 1, 0)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, N)];
    for (let f = 0; f < 1; f += 0.25) {
      const f2 = f * f, f3 = f2 * f, h0 = 2 * f3 - 3 * f2 + 1, h1 = f3 - 2 * f2 + f, h2 = 3 * f2 - 2 * f3, h3 = f3 - f2;
      const d0 = 6 * f2 - 6 * f, d1 = 3 * f2 - 4 * f + 1, d3 = 3 * f2 - 2 * f, out = [0, 0];
      for (const c of [0, 1]) out[c] = h0 * p1[c] + h1 * (p2[c] - p0[c]) / 2 + h2 * p2[c] + h3 * (p3[c] - p1[c]) / 2;
      const tx = d0 * (p1[0] - p2[0]) + d1 * (p2[0] - p0[0]) / 2 + d3 * (p3[0] - p1[0]) / 2;
      const tz = d0 * (p1[1] - p2[1]) + d1 * (p2[1] - p0[1]) / 2 + d3 * (p3[1] - p1[1]) / 2;
      const tl = Math.hypot(tx, tz) || 1, w = p1[2] + (p2[2] - p1[2]) * f;
      for (const sd of [-1, 1]) if (kerb(out[0] - tz / tl * w * sd, -(out[1] + tx / tl * w * sd)) > 0.5) return false;
    }
    return true;
  };
  for (let pass = 0; pass < 3; pass++) {
    const next: Road[] = [];
    for (const { k, pts: P } of runs) {
      let from = 0;
      for (let i = 0; i < P.length; i++) {
        if (i < P.length - 1 && onPaint(P, i)) continue;
        if (i + 1 - from >= 8) next.push({ k, pts: P.slice(from, i + 1) });
        from = i + 1;
      }
    }
    if (next.length === runs.length) break;
    runs.length = 0;
    runs.push(...next);
  }
  return runs;
})();
// A long class 0 run is open motorway; it carries its own lamps on the Linth plain.
export const MOTORWAY = ROADS.filter(q => q.k === 0 && q.pts.length > 34);
export const onMotorway = (x: number) =>MOTORWAY.some(q => { const a = q.pts[0][0], b = q.pts[q.pts.length - 1][0]; return x > Math.min(a, b) && x < Math.max(a, b); });
// The headlights nearest the eye, for the house walls: lamp x and z, heading x and z; then strength.
export const NB = 6;
export const BEAMU = { uCarP: { value: Array.from({ length: NB }, () => new THREE.Vector4()) }, uCarK: { value: new Float32Array(NB) } };
