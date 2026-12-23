import type * as THREE_NS from 'three';
import { clamp, lerp } from '../ui/bar.ts';
import { type Vec4 } from '../types.ts';
import { game } from '../state.ts';
import { came, grow, segs } from './cracks.ts';
export const polyArea = (p: number[]) => { let a = 0; for (let i = 0, n = p.length; i < n; i += 2) { const j = (i + 2) % n; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a / 2; };

/* ---------- shards: faces of the crack graph ---------- */
// Segments split wherever they cross.
// Each face is walked counter-clockwise around the graph.
export function arrange() {
  const hx = game.PW / 2, hy = game.PH / 2;
  const L: Vec4[] = [[-hx, -hy, hx, -hy], [hx, -hy, hx, hy], [hx, hy, -hx, hy], [-hx, hy, -hx, -hy]];
  for (const s of segs) L.push([s.ax, s.ay, s.bx, s.by]);
  for (const s of came) L.push([s.ax, s.ay, s.bx, s.by]);
  const n = L.length, cuts = L.map(() => [0, 1]);
  const order = [...Array(n).keys()].sort((i, j) => Math.min(L[i][0], L[i][2]) - Math.min(L[j][0], L[j][2]));
  for (let ii = 0; ii < n; ii++) {
    const a = L[order[ii]], ax1 = Math.max(a[0], a[2]), ay0 = Math.min(a[1], a[3]), ay1 = Math.max(a[1], a[3]);
    const rx = a[2] - a[0], ry = a[3] - a[1];
    for (let jj = ii + 1; jj < n; jj++) {
      const b = L[order[jj]];
      if (Math.min(b[0], b[2]) > ax1 + 1e-9) break;
      if (Math.min(b[1], b[3]) > ay1 + 1e-9 || Math.max(b[1], b[3]) < ay0 - 1e-9) continue;
      const sx = b[2] - b[0], sy = b[3] - b[1], den = rx * sy - ry * sx;
      if (Math.abs(den) < 1e-14) continue;
      const wx = b[0] - a[0], wy = b[1] - a[1], t = (wx * sy - wy * sx) / den, u = (wx * ry - wy * rx) / den;
      const et = 1e-7 / (Math.hypot(rx, ry) || 1), eu = 1e-7 / (Math.hypot(sx, sy) || 1);
      if (t < -et || t > 1 + et || u < -eu || u > 1 + eu) continue;
      cuts[order[ii]].push(clamp(t));
      cuts[order[jj]].push(clamp(u));
    }
  }
  // Points closer than TOL are one vertex.
  const TOL = 2e-6, CELL = 1e-5, grid = new Map<number, number[]>(), VX: number[] = [], VY: number[] = [];
  const vid = (x: number, y: number) => {
    const gx = Math.round(x / CELL), gy = Math.round(y / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const c = grid.get((gx + i) * 4e6 + gy + j);
      if (c) for (const v of c) if (Math.abs(VX[v] - x) < TOL && Math.abs(VY[v] - y) < TOL) return v;
    }
    const v = VX.length, k = gx * 4e6 + gy;
    VX.push(x);
    VY.push(y);
    if (grid.has(k)) grid.get(k)!.push(v); else grid.set(k, [v]);
    return v;
  };
  const adj: number[][] = [], edges = new Set<number>();
  const link = (u: number, v: number) => {
    if (u === v) return;
    const k = u < v ? u * 1e6 + v : v * 1e6 + u;
    if (edges.has(k)) return;
    edges.add(k);
    (adj[u] ||= []).push(v);
    (adj[v] ||= []).push(u);
  };
  L.forEach((s, i) => {
    const c = cuts[i].sort((p, q) => p - q);
    let prev = vid(s[0], s[1]);
    for (let k = 1; k < c.length; k++) {
      if (c[k] - c[k - 1] < 1e-9 && k < c.length - 1) continue;
      const v = vid(lerp(s[0], s[2], c[k]), lerp(s[1], s[3], c[k]));
      link(prev, v);
      prev = v;
    }
  });
  // Dead ends bound no face.
  const nv = VX.length, deg = new Int32Array(nv), gone = new Uint8Array(nv), stack: number[] = [];
  for (let v = 0; v < nv; v++) { deg[v] = adj[v] ? adj[v].length : 0; if (deg[v] === 1) stack.push(v); }
  while (stack.length) {
    const v = stack.pop()!;
    if (gone[v] || deg[v] !== 1) continue;
    gone[v] = 1;
    deg[v] = 0;
    for (const u of adj[v]) if (!gone[u]) { deg[u]--; if (deg[u] === 1) stack.push(u); }
  }
  // Neighbours sorted by angle, counter-clockwise.
  const nb: number[][] = [];
  for (let v = 0; v < nv; v++) {
    if (gone[v] || !adj[v]) continue;
    nb[v] = adj[v].filter(u => !gone[u]).sort((p, q) => Math.atan2(VY[p] - VY[v], VX[p] - VX[v]) - Math.atan2(VY[q] - VY[v], VX[q] - VX[v]));
  }
  const seen = new Set<number>(), polys: number[][] = [];
  for (let u = 0; u < nv; u++) {
    if (!nb[u]) continue;
    for (const v0 of nb[u]) {
      if (seen.has(u * 1e6 + v0)) continue;
      const poly: number[] = [];
      let a = u, b = v0, guard = 0, area = 0;
      do {
        seen.add(a * 1e6 + b);
        poly.push(VX[a], VY[a]);
        area += VX[a] * VY[b] - VX[b] * VY[a];
        const l = nb[b], i = l.indexOf(a), c = l[(i - 1 + l.length) % l.length];
        a = b;
        b = c;
      } while ((a !== u || b !== v0) && ++guard < 20000);
      if (area > 2e-6 && guard < 20000) polys.push(poly);
    }
  }
  return polys;
}
// Big faces get hidden cracks of their own before they fall.
export function splitBig(polys: number[][], t: number, amax: number) {
  let added = 0;
  for (const p of polys) {
    const area = polyArea(p);
    if (area < amax) continue;
    const pts: THREE_NS.Vector2[] = [];
    for (let i = 0; i < p.length; i += 2) pts.push(new game.THREE.Vector2(p[i], p[i + 1]));
    const tris = game.THREE.ShapeUtils.triangulateShape(pts, []);
    const cuts = Math.min(5, Math.ceil(Math.log2(area / amax)));
    for (let c = 0; c < cuts; c++) {
      // A random inside point: a triangle by area, then a point.
      let pick = Math.random() * area, tri = tris[0];
      for (const tr of tris) {
        const [A, B, C] = tr.map(i => pts[i]);
        pick -= Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) / 2;
        if (pick <= 0) { tri = tr; break; }
      }
      let u = Math.random(), v = Math.random();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const [A, B, C] = tri.map(i => pts[i]);
      const x = A.x + (B.x - A.x) * u + (C.x - A.x) * v, y = A.y + (B.y - A.y) * u + (C.y - A.y) * v;
      const dir = Math.random() * Math.PI;
      grow(x, y, dir, 99, t, () => 0, 0.85, 0.1, null);
      grow(x, y, dir + Math.PI, 99, t, () => 0, 0.85, 0.1, null);
      added++;
    }
  }
  return added;
}
