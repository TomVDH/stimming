// Star Chart: gas that swirls into a black hole as the view nears it (stimming-840x).
// Paczynski-Wiita orbits from tde.js; the TDE pass draws them, so they lens and beam.
// Units: one Schwarzschild radius (GM = 0.5, ISCO at r = 3).

import { pull, vCirc, TDE_STRIDE } from './tde.ts';

// One sim unit per second keeps the swirl on the disc clouds' clock.
const SIM = 1;
export const MAX_INFALL = 6000;
// Particles are born in this ring and spiral inward.
const R_IN = 2.6, R_OUT = 30;
// The tangential drag, per sim unit: about four minutes from the rim to the hole.
const DRAG = 0.01;
export interface InfallPool {
  x: Float32Array; y: Float32Array; z: Float32Array;
  vx: Float32Array; vy: Float32Array; vz: Float32Array;
  age: Float32Array; k: Float32Array; seed: Float32Array; size: Float32Array;
  buf: Float32Array;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Creates the swirl pool; its first frame already holds a full swirl. */
export function makeInfall(): InfallPool {
  const N = MAX_INFALL;
  const S: InfallPool = {
    x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N),
    vx: new Float32Array(N), vy: new Float32Array(N), vz: new Float32Array(N),
    age: new Float32Array(N), k: new Float32Array(N), seed: new Float32Array(N), size: new Float32Array(N),
    buf: new Float32Array(N * TDE_STRIDE),
  };
  for (let i = 0; i < N; i++) born(S, i, R_IN + (R_OUT - R_IN) * Math.pow(Math.random(), 0.8), 99);
  return S;
}

// Sets particle i on a bent, slightly sub-circular orbit at radius r.
function born(S: InfallPool, i: number, r: number, age = 0) {
  const a = Math.random() * Math.PI * 2;
  const c = Math.cos(a), s = Math.sin(a);
  // The layer flares with the radius, so the outer gas is thicker.
  const y = (Math.random() - 0.5) * (0.15 + 0.03 * r);
  const vc = vCirc(Math.max(r, 3.05)) * (0.9 + 0.1 * Math.random());
  const vr = -0.012 * Math.random();
  S.x[i] = r * c; S.y[i] = y; S.z[i] = r * s;
  S.vx[i] = vr * c - vc * s; S.vy[i] = 0; S.vz[i] = vr * s + vc * c;
  S.age[i] = age;
  // Each particle loses spin at its own rate, so every radius stays filled.
  S.k[i] = DRAG * (0.6 + Math.random());
  S.seed[i] = 0.55 + 0.9 * Math.random();
  S.size[i] = 0.45 + 0.55 * Math.random();
}

/**
 * Advances the swirl.
 * @param {object} S The pool.
 * @param {number} dt Frame time in seconds, already slowed by Calm or sleep.
 * @param {number} n How many particles live.
 */
export function stepInfall(S: InfallPool, dt: number, n: number) {
  const d = Math.min(dt, 1 / 20) * SIM;
  if (d <= 0) return;
  const sub = Math.max(1, Math.ceil(d / 0.14));
  const h = d / sub;
  for (let i = 0; i < n; i++) {
    let x = S.x[i], y = S.y[i], z = S.z[i];
    let vx = S.vx[i], vy = S.vy[i], vz = S.vz[i];
    for (let j = 0; j < sub; j++) {
      const rr = Math.max(Math.hypot(x, y, z), 1.05);
      const a = pull(rr) / rr;
      vx -= x * a * h; vy -= y * a * h; vz -= z * a * h;
      x += vx * h; y += vy * h; z += vz * h;
    }
    const r = Math.hypot(x, z) || 1;
    // Viscosity drains spin, so the orbit winds inward.
    const tx = -z / r, tz = x / r;
    const dv = (vx * tx + vz * tz) * S.k[i] * d;
    vx -= tx * dv; vz -= tz * dv;
    S.age[i] += d;
    if (r < 1.15 || r > 38) { born(S, i, R_OUT - 6 * Math.random()); continue; }
    S.x[i] = x; S.y[i] = y; S.z[i] = z;
    S.vx[i] = vx; S.vy[i] = vy; S.vz[i] = vz;
  }
}

/**
 * Packs the swirl for the TDE pass: stride 8, [x, y, z, size, vx, vy, vz, light].
 * @param {number} gain The light: half at the full view, full at the long lens.
 * @param {number} inner The hot inner ring's light: 0 at the full view, 1 at the long lens.
 * @returns {number} Instance count.
 */
export function packInfall(S: InfallPool, n: number, gain: number, inner = 1) {
  const b = S.buf;
  let m = 0;
  for (let i = 0; i < n; i++) {
    const r = Math.hypot(S.x[i], S.z[i]);
    // Gas heats as it falls; a new particle fades in; the horizon swallows it.
    const heat = 0.22 + 1.1 * smooth(12, 2.8, r) * inner;
    const fade = smooth(0, 60, S.age[i]) * smooth(1.1, 2.4, r) * smooth(R_OUT + 4, R_OUT - 4, r);
    const I = heat * fade * S.seed[i] * gain;
    if (I < 0.01) continue;
    const o = m * TDE_STRIDE;
    b[o] = S.x[i]; b[o + 1] = S.y[i]; b[o + 2] = S.z[i]; b[o + 3] = S.size[i];
    b[o + 4] = S.vx[i]; b[o + 5] = S.vy[i]; b[o + 6] = S.vz[i]; b[o + 7] = I;
    m++;
  }
  return m;
}
