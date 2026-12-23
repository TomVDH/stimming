// The piece's span along the stroke, beside plane c.
import { clamp, lerp, rnd } from './util.ts';
import { type AutoStroke, type Box3I, type PeekStroke, type StageRay, type Stroke, type UserStroke, type VoxelHit } from './types.ts';
import { game } from './state.ts';
import { scrape } from './sound.ts';
import { curlStart, loose, shapeCurl } from './shavings.ts';
import { bl, onPlane } from './scene.ts';
import { dirty, split } from './pieces.ts';
import { nowS } from './main.ts';
import { wake } from './loop.ts';
import { rayIn, toStage } from './frames.ts';
import { at3, bond, box, chatAx, chatPitch, co, COORD, DIM, owner, scoredFrom, scorePlanes, STRIDE } from './bar.ts';
import { OX, OZ, SCORE, type Vec3 } from './values.ts';
export function span(st: Stroke) {
  let lo = 99, hi = -1;
  for (const id of st.pc.cells) {
    const cp = COORD[st.p][id];
    if (cp !== st.c - 1 && cp !== st.c) continue;
    const ct = COORD[st.t][id];
    if (ct < lo) lo = ct;
    if (ct > hi) hi = ct;
  }
  st.lo = lo;
  st.hi = hi;
}
// The nearest cell plane, pulled onto an earlier score nearby.
// Returns -1 when the piece is one cell thin.
export function snapPlane(bx: Box3I, p: number, ref: number) {
  if (bx.lo[p] + 1 > bx.hi[p]) return -1;
  let c = Math.round(ref), near = 1.2;
  for (const k of scorePlanes[p]) if (Math.abs(ref - k) < near) { near = Math.abs(ref - k); c = k; }
  return clamp(c, bx.lo[p] + 1, bx.hi[p]);
}
// The axis locks to the stroke's main direction.
// The line snaps to the grid.
export function settle(st: Stroke) {
  const p0 = st.pts[0], p1 = st.pts[st.pts.length - 1], u = (st.a + 1) % 3, v = (st.a + 2) % 3;
  const du = p1[u] - p0[u], dv = p1[v] - p0[v];
  if (Math.hypot(du, dv) < (st.outside ? 0.45 : 1.05)) return false;
  st.t = Math.abs(du) >= Math.abs(dv) ? u : v;
  st.p = st.t === u ? v : u;
  st.dirT = (st.t === u ? du : dv) >= 0 ? 1 : -1;
  st.c = snapPlane(st.box, st.p, (st.outside ? p1 : p0)[st.p]);
  if (st.c < 0) { st.dead = true; return true; }
  span(st);
  if (st.lo > st.hi) { st.dead = true; return true; }
  st.s = st.s0 = p0[st.t];
  for (const q of st.pts) { st.smin = Math.min(st.smin, q[st.t]); st.smax = Math.max(st.smax, q[st.t]); }
  return true;
}
// The outermost cell beside the line, as a face coordinate.
export function surfAt(st: Stroke, i: number) {
  i = clamp(i, st.lo, st.hi);
  if (st.surf[i] !== 127) return st.surf[i];
  co[st.t] = i;
  let top = -1;
  for (let m = 0; m < DIM[st.a]; m++) {
    co[st.a] = m;
    co[st.p] = st.c - 1;
    const lo = at3();
    co[st.p] = st.c;
    if (owner[lo] === st.pc.id || owner[at3()] === st.pc.id) { if (st.sg > 0) top = m; else if (top < 0) top = m; }
  }
  return (st.surf[i] = top < 0 ? st.F : st.sg > 0 ? top + 1 : top);
}
// Cuts one column down to depth cells under the face.
// Returns 0 no cut, 1 a deeper groove, 2 a fresh score.
export function scoreColumn(st: Stroke, i: number, depth: number) {
  const a = st.a, p = st.p, top = surfAt(st, i) - (st.sg > 0 ? 1 : 0), id = st.pc.id;
  let cut = 0, fresh = false;
  co[st.t] = i;
  for (let k = 0; k < depth; k++) {
    const m = top - k * st.sg;
    if (m < 0 || m >= DIM[a]) break;
    co[a] = m;
    co[p] = st.c - 1;
    const lo = at3();
    if (owner[lo] !== id || owner[lo + STRIDE[p]] !== id || bond[p][lo]) continue;
    bond[p][lo] = 1;
    scoredFrom[p][lo] = a * 2 + (st.sg > 0 ? 0 : 1);
    chatAx[p][lo] = st.t + 1;
    if (!k) fresh = true;
    cut++;
  }
  return cut ? (fresh ? 2 : 1) : 0;
}
// The blade sinks this many cells per cell it travels through soap.
export const BITE = 0.3;
// The share of the piece's bonds across the stroke's plane that are cut.
export function cutShare(st: Stroke) {
  const id = st.pc.id;
  let all = 0, cut = 0;
  for (const c of st.pc.cells) {
    if (COORD[st.p][c] !== st.c - 1 || owner[c + STRIDE[st.p]] !== id) continue;
    all++;
    if (bond[st.p][c]) cut++;
  }
  return all ? cut / all : 0;
}
export const severed = (st: Stroke) => cutShare(st) >= 1;
// A cut this deep snaps the rest when the blade lifts.
export const SNAP = 0.7;
// Where the blade meets the soap, on the stage.
// rest, when given, gets the same point in the bar's frame.
export const EP: Vec3 = [0, 0, 0];

export function makeStroke(kind: 'user'): UserStroke;
export function makeStroke(kind: 'auto'): AutoStroke;
export function makeStroke(kind: 'peek'): PeekStroke;
export function makeStroke(kind: 'user' | 'auto' | 'peek'): Stroke {
  return {
    kind, pc: game.bar, box, outside: false, a: -1, sg: 0, F: 0, t: -1, p: -1, c: 0, lo: 0, hi: -1, s: 0, s0: 0, smin: 1e9, smax: -1e9,
    pts: [], ray: null, cols: new Uint8Array(64), worn: new Uint8Array(64), surf: new Int8Array(64).fill(127), done: false, dead: false,
    mode: '', shave: null, gap: 0.45, moved: 0, speed: 0, dirT: 1, id: -1, front: null, born: nowS(),
    deep: false, cut: SCORE,
  };
}
export function bindFace(st: Stroke, hit: VoxelHit, prev: StageRay | null) {
  st.a = hit.a;
  st.sg = hit.sg;
  st.F = hit.F;
  if (prev) { const q = onPlane(rayIn(prev, st.pc), st.a, st.F); if (q) st.pts.push(q); }
}
export function follow(st: Stroke, rs: StageRay) {
  if (st.a < 0 || st.dead) return;
  const q = onPlane(rayIn(rs, st.pc), st.a, st.F);
  if (!q) return;
  if (st.t < 0) {
    st.pts.push(q);
    if (!settle(st) || st.dead) return;
  }
  push(st, q[st.t]);
}
export function push(st: Stroke, s: number) {
  if (st.dead) return;
  s = clamp(s, st.lo - 7.5, st.hi + 9);
  const s0 = st.s, ds = s - s0, lo0 = st.smin, hi0 = st.smax;
  st.s = s;
  if (Math.abs(ds) > 0.02) st.dirT = ds > 0 ? 1 : -1;
  if (s < st.smin) st.smin = s;
  if (s > st.smax) st.smax = s;
  if (st.done) return;
  const inside = s > st.lo - 0.05 && s < st.hi + 1.05;
  // Travel through soap sinks the blade; a deep stroke drops it to the mat.
  const full = st.box.hi[st.a] - st.box.lo[st.a] + 1;
  if (st.deep || st.outside) st.cut = full;
  else if (inside) st.cut = Math.min(full, st.cut + Math.abs(ds) * BITE);
  // The blade cuts each column it crosses down to its depth.
  // st.cols holds each column's depth, so a column cuts only when deeper.
  // A groove cut deeper peels no curl.
  const d = Math.floor(st.cut), i0 = Math.max(st.lo, Math.floor(Math.min(s0, s))), i1 = Math.min(st.hi, Math.floor(Math.max(s0, s)));
  let changed = false;
  for (let i = i0; i <= i1; i++) {
    if (st.cols[i] >= d) continue;
    st.cols[i] = d;
    const r = scoreColumn(st, i, d);
    if (r) changed = true;
    if (r !== 2) st.worn[i] = 1;
  }
  if (changed) {
    st.cutAny = true;
    dirty.add(st.pc);
    scorePlanes[st.p].add(st.c);
    pitchOf(st);
    // A cut that reaches all the way down parts the soap.
    if (severed(st)) { through(st); return; }
  }
  // Fresh travel is new ground beyond this stroke's reach, on unscored soap.
  let fresh = s > hi0 ? s - Math.max(s0, hi0) : s < lo0 ? Math.min(s0, lo0) - s : 0;
  if (st.worn[clamp(Math.floor(s), 0, 63)]) fresh = 0;
  if (inside) st.moved += fresh > 0 ? Math.abs(ds) : Math.abs(ds) * 0.3;
  // The preset path cuts right through once it crosses the piece.
  const thru = st.kind === 'auto' && st.mode === 'through';
  if (thru && st.smin <= st.lo + 0.35 && st.smax >= st.hi + 0.65) { through(st); return; }
  shaveAlong(st, ds, inside, Math.max(0, fresh));
}
// The blade chatters at a steady rate, so a fast stroke spaces ridges wide.
// The first stroke on a plane sets its pitch, so ridges never seam.
export function pitchOf(st: Stroke) {
  const P = chatPitch[st.p];
  if (!P[st.c]) P[st.c] = lerp(0.25, 0.8, clamp(((st.smax - st.smin) / Math.max(0.05, nowS() - st.born) - 5) / 70));
}
export function through(st: Stroke) {
  st.done = true;
  const id = st.pc.id;
  for (const c of st.pc.cells) {
    if (COORD[st.p][c] !== st.c - 1) continue;
    if (owner[c + STRIDE[st.p]] !== id) continue;
    bond[st.p][c] = 2;
    if (!chatAx[st.p][c]) chatAx[st.p][c] = st.t + 1;
  }
  pitchOf(st);
  const f = surfAt(st, Math.floor(st.s)), bx = st.box;
  bl.to = st.sg > 0 ? f - bx.lo[st.a] : bx.hi[st.a] + 1 - f;
  if (st.shave) { loose(st.shave); st.shave = null; }
  split(st);
}
// Only fresh travel peels a curl; a pass along an old groove makes none.
export function shaveAlong(st: Stroke, ds: number, inside: boolean, fresh: number) {
  if (!ds) return;
  const dir = ds > 0 ? 1 : -1;
  if (st.shave && (st.shave.dir !== dir || !inside || !fresh)) { loose(st.shave); st.shave = null; st.gap = rnd(0.6, 1.5); }
  if (!inside || !fresh) return;
  st.gap -= fresh;
  if (!st.shave && st.gap <= 0 && st.s > st.lo + 0.45 && st.s < st.hi + 0.55) st.shave = curlStart(st, dir);
  const sh = st.shave;
  if (!sh) return;
  sh.L += fresh * 0.9;
  edgePoint(st, sh.O, sh.Or);
  shapeCurl(sh);
  if (sh.L >= sh.Lmax) { loose(sh); st.shave = null; st.gap = rnd(0.75, 2.4); }
}
export function edgePoint(st: Stroke, out: Vec3, rest?: Vec3) {
  EP[st.t] = clamp(st.s, st.lo - 1.8, st.hi + 3.3);
  EP[st.p] = st.c;
  EP[st.a] = surfAt(st, Math.floor(st.s));
  if (rest) { rest[0] = EP[0] - OX; rest[1] = EP[1]; rest[2] = EP[2] - OZ; }
  return toStage(st.pc, EP, out);
}
export function endStroke() {
  const st = game.stroke;
  if (!st) return;
  if (st.shave) { loose(st.shave); st.shave = null; }
  if (st.kind === 'user' && st.cutAny && !st.done && !st.dead && cutShare(st) >= SNAP) through(st);
  game.stroke = null;
  scrape(0);
  wake();
}
