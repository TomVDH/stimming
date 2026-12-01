// Vessel profiles, volumes and levels. Lengths are in cm.
// Ported from beer/vessel.js at c1e9e727.
import { clamp } from '../util.ts';

/** An outline: [height, radius] pairs at a fixed height step. */
export type Outline = [number, number][];
export type Profile = { prof: Float32Array; h: number; ybot: number };

/* ---------- profiles ---------- */
// A profile is NP samples of outer radius, inner radius and both slopes.
// Glass and bottle outlines come from product photos (beer/data).
export const NP = 512, GMAX = 26, BMAX = 32;
export function slopes(a: Float32Array, max: number): Float32Array {
  const dy = max / NP;
  for (let i = 0; i < NP; i++) {
    const i0 = Math.max(i - 1, 0), i1 = Math.min(i + 1, NP - 1);
    a[i * 4 + 2] = (a[i1 * 4] - a[i0 * 4]) / ((i1 - i0) * dy);
    a[i * 4 + 3] = (a[i1 * 4 + 1] - a[i0 * 4 + 1]) / ((i1 - i0) * dy);
  }
  return a;
}
// A Catmull-Rom spline through an outline.
export function outlineR(pts: Outline, y: number): number {
  const step = pts[1][0] - pts[0][0], n = pts.length;
  if (y < 0 || y > pts[n - 1][0]) return 0;
  const f = y / step, i = Math.floor(f), t = f - i;
  const P = (k: number) => pts[clamp(k, 0, n - 1)][1];
  const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
  return Math.max(0, 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t));
}
export function vesselProfile(pts: Outline, max: number, ybot: number, wall: (ro: number) => number): Profile {
  const a = new Float32Array(NP * 4), dy = max / NP, H = pts[pts.length - 1][0];
  for (let i = 0; i < NP; i++) {
    const y = (i + 0.5) * dy, ro = outlineR(pts, y);
    a[i * 4] = ro;
    if (y > ybot && y <= H) a[i * 4 + 1] = Math.max(ro - wall(ro), 0) * Math.pow(Math.sin(Math.min((y - ybot) / 0.7, 1) * Math.PI / 2), 0.5);
  }
  return { prof: slopes(a, max), h: H, ybot };
}
// sRGB hex to linear RGB.
export function hexLin(h: string): number[] {
  const n = parseInt(h.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => v / 255);
  return c.map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
}
// SRM is 12.7 times the absorbance at 430 nm through 1 cm.
// Absorbance falls near exponentially with wavelength.
export function sigmaFor(b: { tint?: string; ebc: number }): number[] {
  if (b.tint) return hexLin(b.tint).map(x => -Math.log(Math.max(x, 0.003)) / 3);
  const a430 = b.ebc / 1.97 / 12.7;
  return [610, 550, 465].map(l => Math.LN10 * a430 * Math.exp(-(l - 430) / 55));
}

/* ---------- the glass as a vessel ---------- */
// The glass stands upright at the origin; levels are heights above the table.
export class Vessel {
  max: number;
  prof: Float32Array = new Float32Array(NP * 4);
  h = 1;
  ybot = 0;
  constructor(max: number) { this.max = max; }
  load(v: Profile): void { this.prof = v.prof; this.h = v.h; this.ybot = v.ybot; }
  ri(y: number): number { return this.prof[clamp(Math.floor(y / this.max * NP), 0, NP - 1) * 4 + 1]; }
  ro(y: number): number { return this.prof[clamp(Math.floor(y / this.max * NP), 0, NP - 1) * 4]; }
  volBelow(L: number): number {
    let v = 0;
    const dy = this.max / NP;
    // The last slice counts in part, so the level moves smoothly.
    for (let i = Math.floor(this.ybot / dy); i < NP; i++) {
      const y0 = i * dy, r = this.prof[i * 4 + 1];
      if (y0 >= L) break;
      v += Math.PI * r * r * Math.min(L - y0, dy);
    }
    return v;
  }
  levelFor(V: number): number {
    let lo = this.ybot, hi = this.h;
    for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (this.volBelow(m) < V) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
}

// Volume below height L (measured along gravity) in vessel V tipped by th.
// Each slice is a disc; the part below the plane is a circular segment.
export function tiltVolBelow(V: Vessel, L: number, th: number): number {
  const dy = V.max / NP, c = Math.cos(th), sn = Math.abs(Math.sin(th));
  let v = 0;
  for (let i = Math.floor(V.ybot / dy); i < NP; i++) {
    const y = (i + 0.5) * dy;
    if (y > V.h) break;
    const r = V.prof[i * 4 + 1];
    if (r <= 0) continue;
    const cy = y * c, e = r * sn;
    let f: number;
    if (e < 1e-4) f = cy < L ? 1 : 0;
    else { const d = clamp((L - cy) / e, -1, 1); f = (Math.PI - Math.acos(d) + d * Math.sqrt(1 - d * d)) / Math.PI; }
    v += Math.PI * r * r * f * dy;
  }
  return v;
}
export function tiltLevel(V: Vessel, vol: number, th: number): number {
  let lo = -V.h - 6, hi = V.h + 6;
  for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (tiltVolBelow(V, m, th) < vol) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
