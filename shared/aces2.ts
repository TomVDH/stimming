// ACES 2.0's output transform: scene light to one display's linear light.
// The method is OpenColorIO's CPU reference (BSD 3-Clause; CREDITS.md).
// It works in JMh: lightness, colourfulness and hue, from the CAM16 model.
// Steps: tone scale on J, chroma compression on M, then gamut compression toward the axis.
// Its tables take a moment to build, so gradelut.ts loads this file only when a grade asks for it.
//
// Use:
//   const sdr = aces2(100, REC709);          // peak in nits, and the display's primaries
//   const out = sdr([r, g, b]);              // ACES2065-1 in; 1 is 100 nits out
// The output is not clipped.

import { AP0, AP1, invert3, mul3, times3, toXYZ, type M3, type Primaries } from './colourspace.js';

type V3 = [number, number, number];
const CAM16: Primaries = [0.8336, 0.1735, 2.3854, -1.4659, 0.087, -0.125, 0.333, 0.333];

/* ---------- the colour appearance model ---------- */
const NITS = 100, SURROUND = [0.9, 0.59, 0.9], OFFSET = 27.13;
const GAMMA = SURROUND[1] * (1.48 + Math.sqrt(20 / NITS));
const squash = (x: number) => { const p = Math.abs(x) ** 0.42; return Math.sign(x) * p / (OFFSET + p); };
const unsquash = (x: number) => { const a = Math.min(Math.abs(x), 0.99); return Math.sign(x) * (OFFSET * a / (1 - a)) ** (1 / 0.42); };

type Cam = { to: M3; from: M3; aab: M3; unaab: M3; light: number; white: number };
function cam(p: Primaries): Cam {
  const base = [2, 1, 1 / 20, 1, -12 / 11, 1 / 11, 1 / 9, 1 / 9, -2 / 9].map(x => x * 400);
  const rgb = toXYZ(p), w = mul3(rgb, [NITS, NITS, NITS]), lms = invert3(toXYZ(CAM16)), rw = mul3(lms, w);
  const k4 = (1 / (5 * NITS + 1)) ** 4, FL = 0.2 * k4 * 5 * NITS + 0.1 * (1 - k4) ** 2 * (5 * NITS) ** (1 / 3), light = FL / NITS;
  const D = rw.map(x => light * w[1] / x), aw = D.map((d, i) => squash(d * rw[i]));
  const Aw = base[0] * aw[0] + base[1] * aw[1] + base[2] * aw[2];
  const to = times3(lms, rgb).map((x, i) => x * NITS * D[(i - i % 3) / 3]);
  const aab = base.map((x, i) => (i < 3 ? x / Aw : x * 43 * SURROUND[2]));
  return { to, from: invert3(to), aab, unaab: invert3(aab), light, white: squash(FL) };
}
const rgbToAab = (c: readonly number[], m: Cam) => { const v = mul3(m.to, c); return mul3(m.aab, [squash(v[0]), squash(v[1]), squash(v[2])]); };
const RAD = Math.PI / 180;
function aabToJMh([A, a, b]: V3): V3 {
  if (A <= 0) return [0, 0, 0];
  const h = Math.atan2(b, a) / RAD;
  return [NITS * A ** GAMMA, Math.hypot(a, b), h < 0 ? h + 360 : h];
}
const rgbToJMh = (c: readonly number[], m: Cam) => aabToJMh(rgbToAab(c, m));
function jmhToRgb([J, M, h]: V3, m: Cam): V3 {
  const v = mul3(m.unaab, [(J / NITS) ** (1 / GAMMA), M * Math.cos(h * RAD), M * Math.sin(h * RAD)]);
  return mul3(m.from, [unsquash(v[0]), unsquash(v[1]), unsquash(v[2])]);
}
const yToJ = (Y: number, m: Cam) => Math.sign(Y) * NITS * (squash(Math.abs(Y) * m.light) / m.white) ** GAMMA;

/* ---------- the tone scale ---------- */
/** The tone scale's constants for a display's peak, in nits. */
export function aces2Tone(peak: number) {
  const g = 1.15, t1 = 0.04, hit = 128 + 768 * Math.log(peak / 100) / Math.log(100), m0 = peak / 100;
  const toe = (x: number) => (x + Math.sqrt(x * (x + 4 * t1))) / 2, m1 = toe(m0);
  const m = m1 / (hit / m1 / (hit / m1 + 1)) ** g, ct = 10.013 / 100 * (1 + Math.log2(peak / 100) * 0.14);
  const gip = (toe(ct) / m) ** (1 / g), w2 = 0.18 / (-(m1 * gip) / (gip - 1));
  return { s2: w2 * m1 * NITS, m2: m1 / (hit / m1 / (hit / m1 + w2)) ** g, g, t1, ct, hit, top: 8 * hit, log: Math.log10(peak / 100) };
}
export type Aces2Tone = ReturnType<typeof aces2Tone>;
/** Scene luminance to display luminance, both in nits. */
export function aces2Nits(Y: number, t: Aces2Tone): number {
  if (!(Y > 0)) return 0;
  const f = t.m2 * (Y / (Y + t.s2)) ** t.g;
  return Math.max(0, f * f / (f + t.t1)) * 100;
}

/* ---------- the gamut's shape ---------- */
const CUSP = 0.12, SMOOTH_M = 0.27;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Red, yellow, green, cyan, blue, magenta. */
const corner = (i: number): V3 => [+((i + 1) % 6 < 3), +((i + 5) % 6 < 3), +((i + 3) % 6 < 3)];

/** Six corners from the lowest hue up, with the last before the first and the first after the last. */
function cycle<T extends { c: V3 }>(list: T[]): T[] {
  const low = list.reduce((at, x, i) => (x.c[2] < list[at].c[2] ? i : at), 0), s = list.map((_, i) => list[(i + low) % 6]);
  const turn = (x: T, by: number): T => ({ ...x, c: [x.c[0], x.c[1], x.c[2] + by] });
  return [turn(s[5], -360), ...s, turn(s[0], 360)];
}

/** Where the line from a colour to the focus meets the lightness axis. */
function meetAxis(J: number, M: number, focus: number, top: number, gain: number): number {
  const m = M / gain, a = m / focus;
  if (J < focus) { const b = 1 - m; return 2 * J / (b + Math.sqrt(b * b + 4 * a * J)); }
  const b = -(1 + m + top * a), c = top * m + J;
  return -2 * c / (b - Math.sqrt(b * b - 4 * a * c));
}
const slopeOf = (at: number, focus: number, top: number, gain: number) => (at < focus ? at : top - at) * (at - focus) / (focus * gain);
/** Where that line meets a gamma-shaped hull, about. */
const meetHull = (at: number, slope: number, inv: number, Jm: number, Mm: number, ref: number) => ref * (at / ref) ** inv * Mm / (Jm - slope * Mm);
function boundary(cusp: readonly number[], top: number, above: number, below: number, at: number, slope: number, ref: number): number {
  const lo = meetHull(at, slope, below, cusp[0], cusp[1], ref);
  const hi = meetHull(Math.max(0, top - at), -slope, above, top - cusp[0], cusp[1], top - ref);
  const s = CUSP * cusp[1], h = Math.max(s - Math.abs(lo - hi), 0) / s;
  return Math.min(lo, hi) - h * h * h * s / 6;
}

type Gamut = { mid: number; far: number; below: number; hues: Float64Array; cusps: Float64Array; reach: Float64Array; top: number };
const focusOf = (J: number, mid: number, top: number) => mix(J, mid, Math.min(1, 1.3 - J / top));
function gainOf(J: number, edge: number, top: number, far: number): number {
  return top * far * (J > edge ? Math.log10((top - edge) / Math.max(0.0001, top - J)) ** 2 + 1 : 1);
}

/** 363 samples: 360 hues, one before and two after. */
const N = 360, SIZE = N + 3;
function wrap(t: Float64Array, by: number) { t[0] = t[N] - by; t[N + 1] = t[1] + by; t[N + 2] = t[2] + by; }

function reachTable(top: number, reach: Cam): Float64Array {
  const out = new Float64Array(SIZE);
  for (let i = 0; i < N; i++) {
    const past = (M: number) => jmhToRgb([top, M, i], reach).some(x => x < 0);
    let lo = 0, hi = 50;
    while (hi < 1300 && !past(hi)) { lo = hi; hi += 50; }
    while (hi - lo > 1e-2) { const m = (lo + hi) / 2; if (past(m)) hi = m; else lo = m; }
    out[i + 1] = hi;
  }
  wrap(out, 0);
  return out;
}

/** Hue samples one degree apart or so, with a sample on every corner of both gamuts. */
function hueTable(corners: number[]): Float64Array {
  const out = new Float64Array(SIZE), count: number[] = [];
  let last = -1, low = corners[0] === 0 ? 0 : 1;
  corners.forEach((h, i) => {
    let at = Math.min(Math.max(Math.round(h), low), N - 1);
    if (at === last) { if (i > 1 && count[i - 2] !== count[i - 1] - 1) count[i - 1]--; else at++; }
    count[i] = Math.min(at, N - 1);
    last = low = at;
  });
  let k = 0;
  const run = (n: number, a: number, b: number) => { for (let i = 0; i < n; i++) out[1 + k + i] = a + i * (b - a) / n; k += n; };
  corners.forEach((h, i) => run(i ? count[i] - count[i - 1] : count[0], i ? corners[i - 1] : 0, h));
  run(N - k, corners.at(-1)!, 360);
  wrap(out, 360);
  return out;
}

function gamut(peak: number, t: Aces2Tone, input: Cam, out: Cam, reachCam: Cam): Gamut {
  const top = yToJ(peak, input), mid = yToJ(t.ct * NITS, input), far = 1.35 + 1.35 * 1.75 * t.log, below = 1 / (1.14 + 0.07 * t.log), k = peak / 100;
  // The corners of the display's gamut, and of the reach gamut at the top lightness.
  const shown = cycle(Array.from({ length: 6 }, (_, i) => { const rgb = corner(i).map(x => x * k); return { rgb, c: rgbToJMh(rgb, out) }; }));
  const limit = (top / NITS) ** (1 / GAMMA), reached = cycle(Array.from({ length: 6 }, (_, i) => {
    let lo = 0, hi = t.top;
    while (hi - lo > 1e-3) { const m = (lo + hi) / 2; if (rgbToAab(corner(i).map(x => x * m), reachCam)[0] < limit) lo = m; else hi = m; }
    return { c: rgbToJMh(corner(i).map(x => x * hi), reachCam) };
  }));
  const hues = hueTable([...new Set([...shown, ...reached].map(x => x.c[2]).filter(h => h >= 0 && h < 360))].sort((a, b) => a - b));
  // Each hue's cusp, J then M then the upper hull's gamma.
  const cusps = new Float64Array(SIZE * 3);
  for (let i = 1; i <= N; i++) {
    const h = hues[i], up = Math.max(1, shown.findIndex((x, j) => j > 0 && x.c[2] > h)), a = shown[up - 1], b = shown[up];
    const at = (s: number) => a.rgb.map((x, j) => mix(x, b.rgb[j], s));
    let J = a.c[0], M = a.c[1];
    if (a.c[2] !== h) {
      let lo = 0, hi = 1;
      while (hi - lo > 1e-7) {
        const m = (lo + hi) / 2, g = rgbToJMh(at(m), out)[2];
        if (g < a.c[2] || g < b.c[2] && g > h) hi = m; else lo = m;
      }
      [J, M] = rgbToJMh(at((lo + hi) / 2), out);
    }
    M *= 1 + SMOOTH_M * CUSP;
    // The upper hull takes the least gamma that lies outside the display's own at five heights.
    const cusp = [J, M], focus = focusOf(J, mid, top), edge = mix(J, top, 0.3);
    const rows = [0.01, 0.1, 0.5, 0.8, 0.99].map(s => {
      const j = mix(J, top, s), gain = gainOf(j, edge, top, far), axis = meetAxis(j, M, focus, top, gain);
      return { axis, slope: slopeOf(axis, focus, top, gain), ref: meetAxis(J, M, focus, top, gain) };
    });
    const fits = (gamma: number) => rows.every(r => {
      const m = boundary(cusp, top, 1 / gamma, below, r.axis, r.slope, r.ref);
      return jmhToRgb([r.axis + r.slope * m, m, h], out).some(x => x > k);
    });
    let lo = 0, hi = 0.4;
    while (hi < 5 && !fits(hi)) { lo = hi; hi += 0.4; }
    while (hi - lo > 1e-5) { const m = (lo + hi) / 2; if (fits(m)) hi = m; else lo = m; }
    cusps.set([J, M, 1 / hi], i * 3);
  }
  for (const [to, from] of [[0, N], [N + 1, 1], [N + 2, 2]]) cusps.copyWithin(to * 3, from * 3, from * 3 + 3);
  return { mid, far, below, hues, cusps, reach: reachTable(top, reachCam), top };
}

/** Eases x toward its limit. */
function toe(x: number, limit: number, k1in: number, k2in: number): number {
  if (x > limit) return x;
  const k2 = Math.max(k2in, 0.001), k1 = Math.sqrt(k1in * k1in + k2 * k2), k3 = (limit + k1) / (limit + k2), b = k3 * x - k1;
  return (b + Math.sqrt(b * b + 4 * k2 * k3 * x)) / 2;
}

/** Colourfulness after the tone scale: shadows lose some, highlights run toward white. */
function chroma(J: number, M: number, Jt: number, cos: number, sin: number, reach: number, top: number, peak: number, log: number): number {
  if (!(M > 0)) return 0;
  const cos2 = 2 * cos * cos - 1, sin2 = 2 * cos * sin, cos3 = 4 * cos ** 3 - 3 * cos, sin3 = 3 * sin - 4 * sin ** 3;
  const norm = (11.34072 * cos + 16.46899 * cos2 + 7.8838 * cos3 + 14.66441 * sin - 6.37224 * sin2 + 9.19364 * sin3 + 77.12896) * ((0.03379 * peak) ** 0.30596 - 0.45135);
  const n = Jt / top, s = Math.max(0, 1 - n), limit = n ** (1 / GAMMA) * reach / norm;
  let m = M * (Jt / J) ** (1 / GAMMA) / norm;
  m = limit - toe(limit - m, limit - 0.001, s * Math.max(0.2, 1.3 - 1.3 * 0.69 * log), Math.sqrt(n * n + 0.5 / peak));
  return toe(m, limit, n * (2.4 + 2.4 * 3.3 * log), s) * norm;
}

/** Colourfulness and lightness inside the display's gamut. */
function fit(J: number, M: number, h: number, reach: number, g: Gamut): [number, number] {
  if (J <= 0) return [0, 0];
  if (M <= 0 || J > g.top) return [J, 0];
  // The hue's place among the samples.
  let lo = 0, hi = N + 1;
  while (lo + 1 < hi) { const m = (lo + hi) >> 1; if (h > g.hues[m]) lo = m; else hi = m; }
  const t = (h - g.hues[hi - 1]) / (g.hues[hi] - g.hues[hi - 1]), at = (c: number) => mix(g.cusps[(hi - 1) * 3 + c], g.cusps[hi * 3 + c], t);
  const cusp = [at(0), at(1)], focus = focusOf(cusp[0], g.mid, g.top), gain = gainOf(J, mix(cusp[0], g.top, 0.3), g.top, g.far);
  const axis = meetAxis(J, M, focus, g.top, gain), slope = slopeOf(axis, focus, g.top, gain);
  const edge = boundary(cusp, g.top, at(2), g.below, axis, slope, meetAxis(cusp[0], cusp[1], focus, g.top, gain));
  if (edge <= 0) return [J, 0];
  const far = meetHull(axis, slope, 1 / GAMMA, g.top, reach, g.top), share = Math.max(edge / far, 0.75), from = share * edge;
  let m = M;
  if (M > from && share < 1) {
    const a = far - from, scale = a / (a / (edge - from) - 1), x = (M - from) / scale;
    m = from + scale * x / (1 + x);
  }
  return [axis + m * slope, m];
}

/** Builds the transform for one display. peak in nits; 1 out is 100 nits. */
export function aces2(peak: number, display: Primaries): (ap0: readonly number[]) => V3 {
  const input = cam(AP0), out = cam(display), reachCam = cam(AP1), t = aces2Tone(peak), g = gamut(peak, t, input, out, reachCam);
  return c => {
    const aab = rgbToAab(c, input), [J, M, h] = aabToJMh(aab);
    const Y = aab[0] > 0 ? unsquash(input.white * aab[0]) / input.light : 0, Jt = yToJ(aces2Nits(Y, t), input);
    const i = Math.floor(h) % N, reach = mix(g.reach[i + 1], g.reach[i + 2], h - Math.floor(h));
    const [j, m] = fit(Jt, chroma(J, M, Jt, Math.cos(h * RAD), Math.sin(h * RAD), reach, g.top, peak, t.log), h, reach, g);
    return jmhToRgb([j, m, h], out);
  };
}
