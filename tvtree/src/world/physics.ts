import { clamp, lerp, type Vec3 } from '../util.ts';
import { HREF, KX } from '../models/tree.ts';
import { reduce } from '../setup.ts';
import { state } from '../state.ts';
import { bonk, thunk } from '../sound/voices.ts';
import { sets, type TvSet } from './sets.ts';
import { treeSegs } from './layout.ts';

/* ---------- the world: sway, branch wobble, swinging sets ---------- */
export const G = 9.8, H = 1 / 120;
// A held set reaches this far past its cord; let go, the cord reels in.
const REACH = 1.2, REEL = 1.5;
type Pair = [number, number];
export const sway: { p: Pair; v: Pair; a: Pair; tgt: Pair | null } = { p: [0, 0], v: [0, 0], a: [0, 0], tgt: null };
// Each branch slot springs on its own.
export const wob = Array.from({ length: 8 }, (): { p: Vec3; v: Vec3; pull: Vec3 } => ({ p: [0, 0, 0], v: [0, 0, 0], pull: [0, 0, 0] }));
let breezeT = 0;
const bOut: Vec3 = [0, 0, 0];
// The trunk bends from its base.
// Each branch adds its own wobble.
export function bend(p: Vec3, along: number, slot: number, o: Vec3 = bOut) {
  const h = Math.max(p[1], 0) / HREF, k = h * h, a2 = along * along, W = wob[slot].p;
  o[0] = p[0] + sway.p[0] * k + W[0] * a2;
  o[1] = p[1] + W[1] * a2;
  o[2] = p[2] + sway.p[1] * k + W[2] * a2;
  return o;
}
export const panOf = (s: TvSet) => clamp(s.c[0] / (1.9 * KX), -1, 1);

function stepSway(dt: number) {
  const k = 30, c = reduce ? 9 : 3.5;
  for (let a = 0; a < 2; a++) {
    let f = -k * sway.p[a] - c * sway.v[a];
    // A held trunk leans slowly toward the hand and does not overshoot.
    if (sway.tgt) f += (sway.tgt[a] - sway.p[a]) * 38 - sway.v[a] * 11;
    sway.a[a] = f;
    sway.v[a] += f * dt;
    sway.p[a] += sway.v[a] * dt;
  }
  // Branches lag behind the trunk and spring back on their own.
  for (let i = 1; i < wob.length; i++) {
    const W = wob[i], kb = 110, cb = reduce ? 14 : 7;
    for (let a = 0; a < 3; a++) {
      const acc = a === 0 ? sway.a[0] : a === 2 ? sway.a[1] : 0;
      const f = -kb * W.p[a] - cb * W.v[a] - 0.4 * acc + W.pull[a] * 90;
      W.v[a] += f * dt;
      W.p[a] += W.v[a] * dt;
    }
  }
}
// This finds the closest points between two segments.
function segSeg(p1: Vec3, d1: Vec3, p2: Vec3, d2: Vec3): Pair {
  const rx = p1[0] - p2[0], ry = p1[1] - p2[1], rz = p1[2] - p2[2];
  const a = d1[0] * d1[0] + d1[1] * d1[1] + d1[2] * d1[2], e = d2[0] * d2[0] + d2[1] * d2[1] + d2[2] * d2[2];
  const f = d2[0] * rx + d2[1] * ry + d2[2] * rz;
  let s = 0, t = 0;
  if (a < 1e-9 && e < 1e-9) return [0, 0];
  if (a < 1e-9) return [0, clamp(f / e)];
  const c = d1[0] * rx + d1[1] * ry + d1[2] * rz;
  if (e < 1e-9) return [clamp(-c / a), 0];
  const b = d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2], den = a * e - b * b;
  s = den > 1e-9 ? clamp((b * f - c * e) / den) : 0;
  t = (b * s + f) / e;
  if (t < 0) { t = 0; s = clamp(-c / a); } else if (t > 1) { t = 1; s = clamp((b - c) / a); }
  return [s, t];
}
const contacts: [TvSet, TvSet, number, number, number, number, number][] = [];
// Sets bump as capsules along their width.
function collide() {
  contacts.length = 0;
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) {
    const A = sets[i], B = sets[j], wa = A.hang ? 1 : 0.15, wb = B.hang ? 1 : 0.15;
    const ax = A.ax, bx = B.ax;
    const pa: Vec3 = [A.n[0] - ax[0] * A.hx, A.n[1] - ax[1] * A.hx, A.n[2] - ax[2] * A.hx], da: Vec3 = [ax[0] * 2 * A.hx, ax[1] * 2 * A.hx, ax[2] * 2 * A.hx];
    const pb: Vec3 = [B.n[0] - bx[0] * B.hx, B.n[1] - bx[1] * B.hx, B.n[2] - bx[2] * B.hx], db: Vec3 = [bx[0] * 2 * B.hx, bx[1] * 2 * B.hx, bx[2] * 2 * B.hx];
    const [s, t] = segSeg(pa, da, pb, db);
    const qa = [pa[0] + da[0] * s, pa[1] + da[1] * s, pa[2] + da[2] * s], qb = [pb[0] + db[0] * t, pb[1] + db[1] * t, pb[2] + db[2] * t];
    let nx = qb[0] - qa[0], ny = qb[1] - qa[1], nz = qb[2] - qa[2];
    const d = Math.hypot(nx, ny, nz), R = A.rc + B.rc;
    if (d >= R) continue;
    if (d < 1e-6) { nx = 1; ny = 0; nz = 0; } else { nx /= d; ny /= d; nz /= d; }
    const pen = R - d, w = wa + wb;
    for (let k = 0; k < 3; k++) {
      const nk = k === 0 ? nx : k === 1 ? ny : nz;
      A.n[k] -= nk * pen * (wa / w);
      B.n[k] += nk * pen * (wb / w);
    }
    contacts.push([A, B, nx, ny, nz, wa, wb]);
  }
}
// Branches push hanging sets out of the wood.
function pushOut(s: TvSet) {
  for (const seg of treeSegs) {
    const a = bend(seg.a, seg.ua, seg.slot, [0, 0, 0]), b = bend(seg.b, seg.ub, seg.slot, [0, 0, 0]);
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    const u = clamp(((s.n[0] - a[0]) * d[0] + (s.n[1] - a[1]) * d[1] + (s.n[2] - a[2]) * d[2]) / l2);
    const qx = s.n[0] - a[0] - d[0] * u, qy = s.n[1] - a[1] - d[1] * u, qz = s.n[2] - a[2] - d[2] * u;
    const l = Math.hypot(qx, qy, qz), R = s.rb + lerp(seg.ra, seg.rb, u);
    if (l < R && l > 1e-6) {
      const f = (R - l) / l;
      s.n[0] += qx * f; s.n[1] += qy * f; s.n[2] += qz * f;
    }
  }
}
export function physics(dt: number) {
  stepSway(dt);
  breezeT += dt;
  const on = sets.some(s => s.power), base = reduce ? 2.2 : 0.9;
  for (const W of wob) W.pull.fill(0);
  for (const s of sets) {
    if (s.hang) {
      const a = bend(s.rest, s.along, s.slot, s.anchor);
      s.v[1] -= G * dt;
      // A faint breeze keeps lit sets drifting.
      if (on && !reduce) {
        s.v[0] += Math.sin(breezeT * 0.5 + s.i * 1.7) * Math.sin(breezeT * 0.23 + s.i) * 0.5 * dt;
        s.v[2] += Math.sin(breezeT * 0.37 + s.i * 2.3) * 0.25 * dt;
      }
      // Air drag grows with speed, so wild swings calm quickly.
      // With every screen dark, pivot friction stills the last sway.
      const sp = Math.hypot(s.v[0], s.v[1], s.v[2]), fr = on && !reduce ? 0 : 1.8 * clamp(1 - sp / 0.2);
      const damp = Math.exp(-(base + fr + 0.22 * sp) * dt);
      for (let k = 0; k < 3; k++) { s.v[k] *= damp; s.n[k] = s.c[k] + s.v[k] * dt; }
      if (s.drag) {
        for (let k = 0; k < 3; k++) s.n[k] += (s.drag[k] - s.n[k]) * 0.3;
        // Pulling past the cord bends the branch toward the hand.
        const dx = s.drag[0] - a[0], dy = s.drag[1] - a[1], dz = s.drag[2] - a[2], L = Math.hypot(dx, dy, dz);
        const ex = Math.min(0.3, Math.max(0, L - s.R));
        if (ex > 0) { const P = wob[s.slot].pull; P[0] += (dx / L) * ex; P[1] += (dy / L) * ex; P[2] += (dz / L) * ex; }
      }
    } else {
      const seat = bend(s.rest, s.along, s.slot, s.anchor);
      for (let k = 0; k < 3; k++) {
        const sv = (seat[k] - s.seatP[k]) / dt;
        s.seatA[k] = (sv - s.seatV[k]) / dt;
        s.seatV[k] = sv;
        s.seatP[k] = seat[k];
      }
      // The set rides its fork on a soft spring.
      // A lift lets it hop out.
      s.ov[1] -= G * dt;
      for (const k of [0, 2]) s.ov[k] += (-140 * s.o[k] - (reduce ? 20 : 9) * s.ov[k]) * dt;
      if (s.drag) {
        const tx = clamp(s.drag[0] - seat[0], -0.25, 0.25), ty = clamp(s.drag[1] - seat[1] + s.low, 0, 0.45), tz = clamp(s.drag[2] - seat[2], -0.2, 0.2);
        s.ov[0] += (tx - s.o[0]) * 600 * dt - s.ov[0] * 20 * dt;
        s.ov[1] += (ty - s.o[1]) * 600 * dt - s.ov[1] * 20 * dt + G * dt;
        s.ov[2] += (tz - s.o[2]) * 600 * dt - s.ov[2] * 20 * dt;
      }
      for (let k = 0; k < 3; k++) s.o[k] += s.ov[k] * dt;
      if (s.o[1] < 0) {
        if (s.ov[1] < -0.7) { thunk(panOf(s), -s.ov[1]); s.jolt = Math.max(s.jolt, 0.6); }
        s.o[1] = 0;
        s.ov[1] = s.ov[1] < -0.7 ? -s.ov[1] * 0.28 : 0;
      }
      // Rocking answers the fork's shove and the set's own slide.
      for (const k of [0, 1]) {
        const f = -90 * s.tilt[k] - (reduce ? 14 : 6) * s.tiltV[k] + (k === 0 ? -s.seatA[0] - s.ov[0] * 6 : s.seatA[2] + s.ov[2] * 6) * 0.05;
        s.tiltV[k] += f * dt;
        s.tilt[k] = clamp(s.tilt[k] + s.tiltV[k] * dt, -0.5, 0.5);
      }
      s.n[0] = seat[0] + s.o[0];
      s.n[1] = seat[1] - s.low + s.o[1];
      s.n[2] = seat[2] + s.o[2];
    }
    // Twist springs back toward the set's resting turn.
    s.twv += (-18 * s.tw - (reduce ? 6 : 3) * s.twv) * dt;
    s.tw = clamp(s.tw + s.twv * dt, -1.3, 1.3);
  }
  collide();
  for (const s of sets) {
    if (!s.hang) continue;
    pushOut(s);
    const a = s.anchor;
    // The cord is a rope that can go slack.
    // While held it pays out, so the set stays in the hand.
    // Let go, it reels in only as fast as REEL.
    const dx = s.n[0] - a[0], dy = s.n[1] - a[1], dz = s.n[2] - a[2], L = Math.hypot(dx, dy, dz);
    s.slack = clamp(s.drag ? L - s.R : Math.min(s.slack - REEL * dt, L - s.R), 0, REACH);
    const Rm = s.R + s.slack;
    if (L > Rm) { const f = Rm / L; s.n[0] = a[0] + dx * f; s.n[1] = a[1] + dy * f; s.n[2] = a[2] + dz * f; }
    s.grip += ((s.drag ? 1 : 0) - s.grip) * (1 - Math.exp(-8 * dt));
    // Sets never swing up past the branch or into the camera.
    s.n[1] = Math.min(s.n[1], a[1] - 0.45 * s.R);
    s.n[2] = clamp(s.n[2], a[2] - 0.9, a[2] + 0.9);
    for (let k = 0; k < 3; k++) { s.v[k] = (s.n[k] - s.c[k]) / dt; s.c[k] = s.n[k]; }
  }
  for (const s of sets) if (!s.hang) for (let k = 0; k < 3; k++) { s.v[k] = (s.n[k] - s.c[k]) / dt; s.c[k] = s.n[k]; }
  // Rabbit ears lag behind the set's jolts, then wobble back.
  for (const s of sets) {
    if (!s.ea.length) { s.pv[0] = s.v[0]; s.pv[1] = s.v[1]; s.pv[2] = s.v[2]; continue; }
    const e = s.group.matrixWorld.elements, ax = (s.v[0] - s.pv[0]) / dt, ay = (s.v[1] - s.pv[1]) / dt, az = (s.v[2] - s.pv[2]) / dt;
    const lx = ax * e[0] + ay * e[1] + az * e[2], lz = ax * e[8] + ay * e[9] + az * e[10];
    s.pv[0] = s.v[0]; s.pv[1] = s.v[1]; s.pv[2] = s.v[2];
    s.ea.forEach((E, k) => {
      const kk = k ? 380 : 450, cc = reduce ? 30 : 5;
      E[2] += (-kk * E[0] - cc * E[2] + clamp(lx, -60, 60) * 0.12 - s.twv * 0.4) * dt;
      E[3] += (-kk * E[1] - cc * E[3] - clamp(lz, -60, 60) * 0.12) * dt;
      E[0] = clamp(E[0] + E[2] * dt, -0.7, 0.7);
      E[1] = clamp(E[1] + E[3] * dt, -0.6, 0.6);
    });
  }
  // Bumps bounce a little, kick a twist and jolt the picture.
  for (const [A, B, nx, ny, nz, wa, wb] of contacts) {
    const vn = (B.v[0] - A.v[0]) * nx + (B.v[1] - A.v[1]) * ny + (B.v[2] - A.v[2]) * nz;
    if (vn >= 0) continue;
    const j = (-1.1 * vn) / (wa + wb);
    if (A.hang) { A.v[0] -= nx * j * wa; A.v[1] -= ny * j * wa; A.v[2] -= nz * j * wa; }
    if (B.hang) { B.v[0] += nx * j * wb; B.v[1] += ny * j * wb; B.v[2] += nz * j * wb; }
    const sp = -vn;
    A.twv += (Math.random() - 0.5) * sp * 1.6;
    B.twv += (Math.random() - 0.5) * sp * 1.6;
    if (sp > 0.22 && !state.quiet) {
      bonk((panOf(A) + panOf(B)) / 2, sp);
      A.jolt = Math.max(A.jolt, Math.min(1, sp * 0.8));
      B.jolt = Math.max(B.jolt, Math.min(1, sp * 0.8));
    }
  }
}
