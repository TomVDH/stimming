/* ---------- cracks: line segments in pane coordinates, y up ---------- */
// The frame is FH tall; its width follows the panel's shape.
import { type Seg } from '../values.ts';
import { mode } from '../util.ts';
import { clamp, lerp, rnd, TAU } from '../ui/bar.ts';
import { type Branch, type BreakMode, type RadialPt, type Vec2, type Vec3, type WebInfo } from '../types.ts';
import { game } from '../state.ts';
import { NCELL } from '../render/shaders.ts';
import { CAPS } from '../render/rendering.ts';
import { reduce } from '../main.ts';
export const FH = 2, FB = 0.07, FD = 0.08, T = 0.026, GLOW = 0.05;
// Each segment: ends, birth times on the crack clock, width and glint.
export const segs: Seg[] = [], tips: Vec3[] = [];
// A coarse grid finds nearby segments quickly.
export const GC = 0.12, cells = new Map<number, Seg[]>();
export const cellKey = (i: number, j: number) => (i + 500) * 1000 + j + 500;
export const L2X = -0.6, L2Y = 0.8;
// Lead came: cell edges that stop cracks and bound shards, never drawn.
export const came: Seg[] = [];
export function addSeg(ax: number, ay: number, bx: number, by: number, ta: number, tb: number, w: number, hidden = false) {
  const l = Math.hypot(bx - ax, by - ay) || 1;
  // Cracks across the light catch more of it.
  const g = (0.3 + 0.7 * Math.abs((-(by - ay) / l) * L2X + ((bx - ax) / l) * L2Y) ** 3) * rnd(0.55, 1);
  const s: Seg = { ax, ay, bx, by, ta, tb, w, g, m: 0, x0: Math.min(ax, bx), x1: Math.max(ax, bx), y0: Math.min(ay, by), y1: Math.max(ay, by) };
  (hidden ? came : segs).push(s);
  for (let i = Math.floor(s.x0 / GC); i <= Math.floor(s.x1 / GC); i++) for (let j = Math.floor(s.y0 / GC); j <= Math.floor(s.y1 / GC); j++) {
    const k = cellKey(i, j);
    if (cells.has(k)) cells.get(k)!.push(s); else cells.set(k, [s]);
  }
}
// Where a radial first reaches radius r from the centre.
export function onRadial(pts: RadialPt[], cx: number, cy: number, r: number): Vec3 | null {
  let pd = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay, , ta] = pts[i - 1], [bx, by, , tb] = pts[i], dd = Math.hypot(bx - cx, by - cy);
    if (dd >= r) {
      const f = clamp((r - pd) / Math.max(1e-9, dd - pd));
      return [lerp(ax, bx, f), lerp(ay, by, f), lerp(ta, tb, f)];
    }
    pd = dd;
  }
  return null;
}

// Where p→q first meets a crack or the edge, as a fraction.
export function firstHit(px: number, py: number, qx: number, qy: number): [number, boolean] {
  const rx = qx - px, ry = qy - py, hx = game.PW / 2, hy = game.PH / 2;
  let best = 1, hit = false;
  const edge = (t: number) => { if (t < best) { best = t; hit = true; } };
  if (qx > hx) edge((hx - px) / rx);
  if (qx < -hx) edge((-hx - px) / rx);
  if (qy > hy) edge((hy - py) / ry);
  if (qy < -hy) edge((-hy - py) / ry);
  const x0 = Math.min(px, qx), x1 = Math.max(px, qx), y0 = Math.min(py, qy), y1 = Math.max(py, qy);
  game.mark0++;
  for (let i = Math.floor(x0 / GC); i <= Math.floor(x1 / GC); i++) {
    for (let j = Math.floor(y0 / GC); j <= Math.floor(y1 / GC); j++) {
      for (const s of cells.get(cellKey(i, j)) || []) {
        if (s.m === game.mark0 || s.x1 < x0 || s.x0 > x1 || s.y1 < y0 || s.y0 > y1) continue;
        s.m = game.mark0;
        const sx = s.bx - s.ax, sy = s.by - s.ay, den = rx * sy - ry * sx;
        if (Math.abs(den) < 1e-14) continue;
        const wx = s.ax - px, wy = s.ay - py, t = (wx * sy - wy * sx) / den, u = (wx * ry - wy * rx) / den;
        if (t > 1e-6 && t < best && u >= -1e-9 && u <= 1 + 1e-9) { best = t; hit = true; }
      }
    }
  }
  return [Math.max(0, best), hit];
}
// A crack runs on, wandering, until it reaches len or meets another.
export function grow(x: number, y: number, dir: number, len: number, t0: number, rate: (d: number) => number, w: number, wander: number, branches: Branch[] | null) {
  const step = game.S * 0.034, pts: RadialPt[] = [[x, y, 0, t0 + rate(0)]];
  let d = 0;
  while (d < len - 1e-6) {
    dir += (Math.random() - 0.5) * wander;
    const l = Math.min(step * rnd(0.6, 1.4), len - d);
    const [f, hit] = firstHit(x, y, x + Math.cos(dir) * l, y + Math.sin(dir) * l);
    const qx = x + Math.cos(dir) * l * f, qy = y + Math.sin(dir) * l * f;
    if (l * f > 1e-7) {
      addSeg(x, y, qx, qy, t0 + rate(d), t0 + rate(d + l * f), w);
      d += l * f;
      x = qx;
      y = qy;
      pts.push([x, y, d, t0 + rate(d)]);
    }
    if (hit) return { x, y, dir, pts, open: false };
    if (branches && d > game.S * 0.06 && Math.random() < 0.08) {
      branches.push([x, y, dir + (Math.random() < 0.5 ? -1 : 1) * rnd(0.35, 0.75), (len - d) * rnd(0.3, 0.75), t0 + rate(d)]);
    }
  }
  return { x, y, dir, pts, open: true };
}
// One ring of a web: arcs between neighbouring radials at radius r.
// The arcs sag slightly inward and stop at any crack.
export function ringAt(cx: number, cy: number, rads: RadialPt[][], r: number, skip: number, w: number) {
  const n = rads.length;
  for (let k = 0; k < n; k++) {
    if (Math.random() < skip) continue;
    let A = onRadial(rads[k], cx, cy, r), B = onRadial(rads[(k + 1) % n], cx, cy, r);
    if (!A || !B) continue;
    if (Math.random() < 0.5) [A, B] = [B, A];
    const aa = Math.atan2(A[1] - cy, A[0] - cx);
    let ab = Math.atan2(B[1] - cy, B[0] - cx) - aa;
    ab -= Math.round(ab / TAU) * TAU;
    if (Math.abs(ab) > 1.6) continue;
    let x = A[0], y = A[1], t = Math.max(A[2], B[2]) + rnd(0.01, 0.05);
    const parts = 3;
    for (let p = 1; p <= parts; p++) {
      const sag = p < parts ? r * rnd(0.92, 0.98) : 0;
      const qx = p < parts ? cx + Math.cos(aa + (ab * p) / parts) * sag : B[0];
      const qy = p < parts ? cy + Math.sin(aa + (ab * p) / parts) * sag : B[1];
      const [f, hit] = firstHit(x, y, qx, qy);
      const ex = lerp(x, qx, f), ey = lerp(y, qy, f), dt = Math.hypot(ex - x, ey - y) / (game.S * 2.2);
      if (dt > 0) addSeg(x, y, ex, ey, t, t + dt, w);
      x = ex;
      y = ey;
      t += dt;
      if (hit) break;
    }
  }
}
// Web shapes per glass: radial count, reach, rings and run time.
// Tempered shows only a small bruise until it crazes.
// The laminate's web is dense, with many close rings.
export const WEB: Record<BreakMode, (hard: boolean) => { n: number; len: () => number; r1: number; gr: number; m: number; skip: (j: number) => number; T1: number; wander: number; branch: boolean }> = {
  annealed: hard => ({
    n: hard ? 11 + Math.floor(Math.random() * 4) : 7 + Math.floor(Math.random() * 5),
    len: () => game.S * (hard ? rnd(0.9, 1.7) : rnd(0.14, 0.42) * (Math.random() < 0.3 ? 2.2 : 1)),
    r1: game.S * rnd(0.03, 0.05), gr: rnd(1.55, 1.85), m: hard ? 5 : 2 + Math.floor(Math.random() * 3),
    skip: j => 0.12 + 0.08 * j, T1: hard ? 0.3 : 0.55, wander: 0.3, branch: true,
  }),
  tempered: () => ({
    n: 4 + Math.floor(Math.random() * 3), len: () => game.S * rnd(0.014, 0.045),
    r1: game.S * rnd(0.008, 0.012), gr: 1.7, m: 1, skip: () => 0.3, T1: 0.12, wander: 0.5, branch: false,
  }),
  // Armored glass only bruises: a tight bullseye of short cracks.
  armored: hard => ({
    n: (hard ? 10 : 7) + Math.floor(Math.random() * 4), len: () => game.S * rnd(0.015, hard ? 0.06 : 0.035),
    r1: game.S * rnd(0.008, 0.012), gr: 1.45, m: hard ? 4 : 3, skip: () => 0.15, T1: 0.14, wander: 0.4, branch: false,
  }),
  // Sugar glass splits at once into a few big chunks.
  rice: () => ({
    n: 5 + Math.floor(Math.random() * 3), len: () => game.S * rnd(1.2, 2),
    r1: game.S * rnd(0.1, 0.16), gr: 2.2, m: 1, skip: () => 0.3, T1: 0.1, wander: 0.22, branch: false,
  }),
  laminated: hard => ({
    n: (hard ? 20 : 14) + Math.floor(Math.random() * 6),
    len: () => game.S * rnd(0.26, 0.6) * (Math.random() < 0.3 ? 1.6 : 1),
    r1: game.S * rnd(0.018, 0.028), gr: rnd(1.36, 1.5), m: hard ? 8 : 5 + Math.floor(Math.random() * 3),
    skip: j => 0.04 + 0.05 * j, T1: 0.5, wander: 0.36, branch: true,
  }),
};
// A web: radial cracks with branches, linked by ring cracks.
export function web(cx: number, cy: number, hard: boolean): WebInfo {
  const W = WEB[mode()](hard), t0 = game.cClock, T1 = W.T1 * (reduce ? 0.5 : 1);
  const rate = (d: number) => T1 * (d / game.S) ** 0.8;
  const n = W.n, a0 = Math.random() * TAU, rads: RadialPt[][] = [], branches: Branch[] | null = W.branch ? [] : null;
  for (let k = 0; k < n; k++) {
    const ang = a0 + (k + rnd(-0.3, 0.3)) * (TAU / n);
    const r = grow(cx, cy, ang, W.len(), t0, rate, 1, W.wander, branches);
    rads.push(r.pts);
    if (r.open && mode() !== 'tempered' && mode() !== 'armored') tips.push([r.x, r.y, r.dir]);
  }
  for (const [x, y, dir, len, tb] of branches || []) {
    const r = grow(x, y, dir, len, tb, d => rate(d) * 0.8, 0.8, 0.3, null);
    if (r.open) tips.push([r.x, r.y, r.dir]);
  }
  // Rings sit at roughly geometric radii.
  for (let j = 0; j < W.m; j++) ringAt(cx, cy, rads, W.r1 * W.gr ** j, W.skip(j), 0.7);
  let end = t0;
  for (const s of segs) if (s.tb > end) end = s.tb;
  game.growEnd = Math.max(game.growEnd, end);
  // The crack's run ticks as it goes, quicker near the start.
  const ticks: number[] = [];
  for (let i = 0; i < 12; i++) ticks.push(rate(game.S * 0.5 * ((i + 1) / 12) ** 1.5) * rnd(0.85, 1.15));
  return { x: cx, y: cy, end, ticks, rNext: W.r1 * W.gr ** W.m };
}
// Tempered glass crazes at once into small dice.
// Dice are Voronoi cells of a jittered grid of seeds.
// A crack wave runs out from the impact over every cell edge.
// Seeds clump into blocks; each block falls as one body.
export function craze(cx: number, cy: number, t0: number, cap: number) {
  const n0 = cap < CAPS ? 900 : 1500, c = Math.sqrt((game.PW * game.PH) / n0);
  const nx = Math.max(4, Math.round(game.PW / c)), ny = Math.max(4, Math.round(game.PH / c)), cw = game.PW / nx, ch = game.PH / ny;
  const hx = game.PW / 2, hy = game.PH / 2, N = nx * ny, SX = new Float64Array(N), SY = new Float64Array(N);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    SX[j * nx + i] = -hx + (i + 0.5 + rnd(-0.42, 0.42)) * cw;
    SY[j * nx + i] = -hy + (j + 0.5 + rnd(-0.42, 0.42)) * ch;
  }
  // Points closer than TOL are one vertex, so neighbours share corners.
  const TOL = 1e-7, CELL = 1e-6, grid = new Map<number, number[]>(), VX: number[] = [], VY: number[] = [];
  const vid = (x: number, y: number) => {
    const gx = Math.round(x / CELL), gy = Math.round(y / CELL);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const g = grid.get((gx + a) * 4e7 + gy + b);
      if (g) for (const v of g) if (Math.abs(VX[v] - x) < TOL && Math.abs(VY[v] - y) < TOL) return v;
    }
    const v = VX.length, key = gx * 4e7 + gy;
    VX.push(x);
    VY.push(y);
    if (grid.has(key)) grid.get(key)!.push(v); else grid.set(key, [v]);
    return v;
  };
  // Keep the part of polygon P where a·x + b·y ≤ k.
  const clip = (P: Vec2[], a: number, b: number, k: number) => {
    const out: Vec2[] = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], d1 = a * p[0] + b * p[1] - k, d2 = a * q[0] + b * q[1] - k;
      if (d1 <= 0) out.push(p);
      if ((d1 < 0 && d2 > 0) || (d1 > 0 && d2 < 0)) { const f = d1 / (d1 - d2); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
    }
    return out;
  };
  // Each cell: a box, cut by the bisector to each near seed.
  const cellV: number[][] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, px = SX[k], py = SY[k];
    const x0 = Math.max(-hx, px - 2.5 * cw), x1 = Math.min(hx, px + 2.5 * cw), y0 = Math.max(-hy, py - 2.5 * ch), y1 = Math.min(hy, py + 2.5 * ch);
    let P: Vec2[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    for (let b = Math.max(0, j - 2); b <= Math.min(ny - 1, j + 2); b++) for (let a = Math.max(0, i - 2); a <= Math.min(nx - 1, i + 2); a++) {
      const m = b * nx + a;
      if (m === k) continue;
      P = clip(P, SX[m] - px, SY[m] - py, (SX[m] ** 2 + SY[m] ** 2 - px * px - py * py) / 2);
    }
    const ids: number[] = [];
    for (const [x, y] of P) { const v = vid(x, y); if (ids[ids.length - 1] !== v) ids.push(v); }
    while (ids.length > 1 && ids[0] === ids[ids.length - 1]) ids.pop();
    cellV.push(ids);
  }
  // Cracks run along every cell edge inside the pane.
  const far = Math.max(...[[-hx, -hy], [hx, -hy], [-hx, hy], [hx, hy]].map(([x, y]) => Math.hypot(x - cx, y - cy)));
  const waveT = reduce ? 0.1 : 0.26, speed = far / waveT;
  const tAt = (x: number, y: number) => t0 + Math.hypot(x - cx, y - cy) / speed;
  const onRim = (u: number, v: number) => (Math.abs(VX[u] - VX[v]) < TOL && Math.abs(Math.abs(VX[u]) - hx) < TOL) || (Math.abs(VY[u] - VY[v]) < TOL && Math.abs(Math.abs(VY[u]) - hy) < TOL);
  const drawn = new Set<number>(), first = segs.length;
  cellV.forEach((ids, k) => {
    for (let e = 0; e < ids.length; e++) {
      const u = ids[e], v = ids[(e + 1) % ids.length], key = u < v ? u * 1e6 + v : v * 1e6 + u;
      if (drawn.has(key) || onRim(u, v)) continue;
      drawn.add(key);
      addSeg(VX[u], VY[u], VX[v], VY[v], tAt(VX[u], VY[u]), tAt(VX[v], VY[v]), 0);
    }
    // Near the impact each die splits again, into wedges.
    if (Math.hypot(SX[k] - cx, SY[k] - cy) < game.S * 0.12) {
      for (const u of ids) addSeg(SX[k], SY[k], VX[u], VY[u], tAt(SX[k], SY[k]), tAt(VX[u], VY[u]), 0);
    }
  });
  // The fine net glints less than a running crack.
  for (let i = first; i < segs.length; i++) segs[i].g *= 0.5;
  // The outline of a set of cells: edges that no neighbour cancels.
  const outline = (list: number[]) => {
    const dir = new Map<number, Vec2>();
    for (const k of list) {
      const ids = cellV[k];
      for (let e = 0; e < ids.length; e++) {
        const u = ids[e], v = ids[(e + 1) % ids.length];
        if (dir.has(v * 1e6 + u)) dir.delete(v * 1e6 + u); else dir.set(u * 1e6 + v, [u, v]);
      }
    }
    const next = new Map<number, number>();
    for (const [u, v] of dir.values()) { if (next.has(u)) return null; next.set(u, v); }
    const start = next.keys().next().value, p: number[] = [];
    let u: number | undefined = start;
    do { p.push(VX[u!], VY[u!]); u = next.get(u!); } while (u !== undefined && u !== start && p.length <= 2 * next.size);
    return u === start && p.length === 2 * next.size ? p : null;
  };
  const cellPoly = (k: number) => cellV[k].flatMap(v => [VX[v], VY[v]]);
  // Blocks tile the seed grid: single dice near the impact, bigger far off.
  const own = new Uint8Array(N);
  let polys: number[][] = [];
  for (let bias = 0; bias < 4; bias++) {
    own.fill(0);
    polys = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (own[j * nx + i]) continue;
      const d = Math.hypot(SX[j * nx + i] - cx, SY[j * nx + i] - cy) / game.S;
      const mx = 1 + Math.min(2 + bias, Math.floor(d * 3.2 + bias + Math.random() * 1.2));
      let w = Math.min(nx - i, 1 + Math.floor(Math.random() * mx)), h = Math.min(ny - j, 1 + Math.floor(Math.random() * mx));
      const free = (w2: number, h2: number) => { for (let b = j; b < j + h2; b++) for (let a = i; a < i + w2; a++) if (own[b * nx + a]) return false; return true; };
      while (w > 1 && !free(w, 1)) w--;
      while (h > 1 && !free(w, h)) h--;
      const list: number[] = [];
      for (let b = j; b < j + h; b++) for (let a = i; a < i + w; a++) { own[b * nx + a] = 1; list.push(b * nx + a); }
      const p = list.length > 1 ? outline(list) : null;
      // A block whose outline will not close falls as single dice.
      if (p) polys.push(p); else for (const k of list) polys.push(cellPoly(k));
    }
    if (polys.length <= cap) break;
  }
  return { polys, end: t0 + waveT };
}
// Seeds on a jittered grid, in pane units 0 to 1, with a colour each.
export function makeCells() {
  let sd = 7;
  const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const cols = Math.max(3, Math.round(Math.sqrt((NCELL * game.PW) / game.PH))), rows = Math.floor(NCELL / cols);
  game.cellSeeds = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) game.cellSeeds.push([(i + 0.5 + (r() - 0.5) * 0.7) / cols, (j + 0.5 + (r() - 0.5) * 0.7) / rows, Math.floor(r() * 6)]);
  while (game.cellSeeds.length < NCELL) game.cellSeeds.push([99, 99, 0]);
}
// The came: each cell's Voronoi outline, shared edges once.
export function addCame() {
  came.length = 0;
  if (game.glass !== 'stained') return;
  const hx = game.PW / 2, hy = game.PH / 2, P: Vec2[] = game.cellSeeds.filter(c => c[0] < 2).map(([u, v]) => [(u - 0.5) * game.PW, (v - 0.5) * game.PH]);
  const clip = (Q: Vec2[], a: number, b: number, k: number) => {
    const o: Vec2[] = [];
    for (let i = 0; i < Q.length; i++) {
      const p = Q[i], q = Q[(i + 1) % Q.length], d1 = a * p[0] + b * p[1] - k, d2 = a * q[0] + b * q[1] - k;
      if (d1 <= 0) o.push(p);
      if ((d1 < 0 && d2 > 0) || (d1 > 0 && d2 < 0)) { const f = d1 / (d1 - d2); o.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
    }
    return o;
  };
  const seen = new Set<string>(), key = (x: number, y: number) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)}`;
  for (const [px, py] of P) {
    let Q: Vec2[] = [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]];
    for (const [qx, qy] of P) if (qx !== px || qy !== py) Q = clip(Q, qx - px, qy - py, (qx * qx + qy * qy - px * px - py * py) / 2);
    for (let i = 0; i < Q.length; i++) {
      const [ax, ay] = Q[i], [bx, by] = Q[(i + 1) % Q.length];
      // Edges on the frame and edges seen twice add nothing.
      if ((Math.abs(ax - bx) < 1e-7 && Math.abs(Math.abs(ax) - hx) < 1e-7) || (Math.abs(ay - by) < 1e-7 && Math.abs(Math.abs(ay) - hy) < 1e-7)) continue;
      const k = [key(ax, ay), key(bx, by)].sort().join('|');
      if (seen.has(k) || Math.hypot(bx - ax, by - ay) < 1e-6) continue;
      seen.add(k);
      addSeg(ax, ay, bx, by, 0, 0, 0, true);
    }
  }
}
// At the burst, every open end runs to the next crack.
export function extend(t: number) {
  const now = () => 0;
  for (const [x, y, dir] of tips.splice(0)) grow(x, y, dir, 99, t, now, 0.9, 0.12, null);
}
