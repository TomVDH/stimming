// Comet tail: the sky model. One sun at the origin, comets on Kepler orbits, and their dust and gas.
// Units: one unit is half the short side of the stage; time is in seconds.
// No DOM and no GL here, so tests/comet.test.mjs can run it in Node.

// The sun's pull. A circle of radius 0.6 takes about 10 s.
export const GM = 0.085;
// The sun's disc radius.
export const SUN_R = 0.065;
// A comet that comes nearer than this breaks up.
export const BREAK_R = 0.115;
// The longest orbit a throw can make: its semi-major axis.
export const MAX_A = 1.1;
// The integrator's step: small enough for a fast pass near the sun.
const H = 1 / 240;
// The most particles at once.
export const CAP = 24000;

export const DUST = 0, ION = 1, STREAM = 2;

export interface Comet {
  x: number; y: number; vx: number; vy: number;
  // 1 for a whole comet; a fragment is smaller and fades.
  scale: number;
  // Seconds left for a fragment; Infinity for a whole comet.
  left: number;
  // The emission carry: the part of a particle the last step did not emit.
  dustAcc: number; ionAcc: number;
}

export interface Pool {
  n: number;
  // The pool's own clock in seconds; gas phases come from it.
  t: number;
  x: Float32Array; y: Float32Array; vx: Float32Array; vy: Float32Array;
  age: Float32Array; life: Float32Array; beta: Float32Array; lum: Float32Array;
  kind: Uint8Array;
}

export const pool = (cap = CAP): Pool => ({
  n: 0, t: 0,
  x: new Float32Array(cap), y: new Float32Array(cap), vx: new Float32Array(cap), vy: new Float32Array(cap),
  age: new Float32Array(cap), life: new Float32Array(cap), beta: new Float32Array(cap), lum: new Float32Array(cap),
  kind: new Uint8Array(cap),
});

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// How hard the sun drives the comet: 0 far out, up to 3.5 at the sun's edge.
// The light falls as 1 / r²; ice starts to boil near r = 1.
export const activity = (r: number) => clamp((0.5 / r) ** 2 - 0.22, 0, 3.5);

// The orbit's semi-major axis; Infinity for an open orbit.
export function semiMajor(x: number, y: number, vx: number, vy: number): number {
  const e = (vx * vx + vy * vy) / 2 - GM / Math.hypot(x, y);
  return e >= 0 ? Infinity : -GM / (2 * e);
}

// Slows a thrown comet so its orbit stays closed and inside MAX_A.
export function capThrow(c: Comet): void {
  const r = Math.hypot(c.x, c.y);
  if (semiMajor(c.x, c.y, c.vx, c.vy) <= MAX_A) return;
  const v = Math.hypot(c.vx, c.vy);
  const vMax = Math.sqrt(Math.max(0, GM * (2 / r - 1 / MAX_A)));
  const k = v > 0 ? vMax / v : 0;
  c.vx *= k; c.vy *= k;
}

// A new comet at radius r and angle th, falling in on an ellipse with semi-major axis a and perihelion q.
// dir 1 turns anticlockwise, -1 clockwise.
export function arrive(r: number, th: number, a = 0.9, q = 0.3, dir = 1): Comet {
  const e = 1 - q / a;
  const h = Math.sqrt(GM * a * (1 - e * e));
  const v = Math.sqrt(GM * (2 / r - 1 / a));
  const vt = Math.min(v, h / r), vr = -Math.sqrt(Math.max(0, v * v - vt * vt));
  const cx = Math.cos(th), cy = Math.sin(th);
  return { x: r * cx, y: r * cy, vx: vr * cx - dir * vt * cy, vy: vr * cy + dir * vt * cx, scale: 1, left: Infinity, dustAcc: 0, ionAcc: 0 };
}

// Moves a comet dt seconds under the sun's pull: semi-implicit Euler in small steps.
export function fall(c: Comet, dt: number): void {
  const n = Math.max(1, Math.ceil(dt / H)), h = dt / n;
  for (let i = 0; i < n; i++) {
    const r2 = c.x * c.x + c.y * c.y, r = Math.sqrt(r2), g = GM / (r2 * r);
    c.vx -= g * c.x * h; c.vy -= g * c.y * h;
    c.x += c.vx * h; c.y += c.vy * h;
  }
}

function add(p: Pool, k: number, x: number, y: number, vx: number, vy: number, life: number, beta: number, lum: number): void {
  if (p.n >= p.x.length) return;
  const i = p.n++;
  p.x[i] = x; p.y[i] = y; p.vx[i] = vx; p.vy[i] = vy;
  p.age[i] = 0; p.life[i] = life; p.beta[i] = beta; p.lum[i] = lum; p.kind[i] = k;
}

// Dust and gas a comet sheds in dt seconds.
// Dust leaves at the comet's own speed; light pressure (beta) then pushes it out, so the tail curves.
// Gas ions ride the solar wind straight out from the sun.
export function shed(c: Comet, p: Pool, dt: number, rnd = Math.random): void {
  const r = Math.hypot(c.x, c.y), act = activity(r) * c.scale;
  if (act <= 0) return;
  const ox = c.x / r, oy = c.y / r;
  c.dustAcc += 2400 * act * dt;
  c.ionAcc += 1800 * act * dt;
  // Knots: the gas comes in pulses, so bright clumps run down the tail.
  const knot = 0.6 + 1.8 * Math.max(0, Math.sin(p.t * 1.7 + 0.8 * Math.sin(p.t * 0.31))) ** 6;
  for (; c.dustAcc >= 1; c.dustAcc--) {
    const a = rnd() * Math.PI * 2, s = 0.02 * Math.sqrt(rnd());
    // Grains leave the sunward face first, then turn back.
    const sv = 0.018 * rnd();
    if (rnd() < 0.06) {
      // Big grains: they barely feel the light and hang on the orbit for a long time.
      add(p, STREAM, c.x, c.y, c.vx + Math.cos(a) * s * 0.4, c.vy + Math.sin(a) * s * 0.4, 30 + 20 * rnd(), 0.01, 0.7);
    } else {
      const u = rnd();
      add(p, DUST, c.x, c.y, c.vx + Math.cos(a) * s - ox * sv, c.vy + Math.sin(a) * s - oy * sv, 4 + 5 * rnd(), 0.04 + 0.5 * u * u, 1);
    }
  }
  for (; c.ionAcc >= 1; c.ionAcc--) {
    // The gas leaves in five rays that fan out a little.
    const ray = Math.floor(rnd() * 5) - 2, side = ray * 0.011 + (rnd() - 0.5) * 0.004;
    const w = 1.1 + 0.8 * rnd(), fan = side * 5;
    const jx = (rnd() - 0.5) * 0.006, jy = (rnd() - 0.5) * 0.006;
    // An ion keeps its birth time in beta: it sets the wave it rides.
    add(p, ION, c.x + jx - oy * side * 0.4, c.y + jy + ox * side * 0.4, ox * w - oy * fan + c.vx * 0.12, oy * w + ox * fan + c.vy * 0.12, 0.45 + 0.4 * rnd(), p.t, knot);
  }
}

// Ages and moves every particle; the dead ones leave the pool.
export function drift(p: Pool, dt: number): void {
  p.t += dt;
  let i = 0;
  while (i < p.n) {
    p.age[i] += dt;
    const x = p.x[i], y = p.y[i], r2 = x * x + y * y;
    if (p.age[i] >= p.life[i] || r2 < SUN_R * SUN_R || r2 > 36) {
      // Swap the last particle into this slot.
      const j = --p.n;
      p.x[i] = p.x[j]; p.y[i] = p.y[j]; p.vx[i] = p.vx[j]; p.vy[i] = p.vy[j];
      p.age[i] = p.age[j]; p.life[i] = p.life[j]; p.beta[i] = p.beta[j]; p.lum[i] = p.lum[j]; p.kind[i] = p.kind[j];
      continue;
    }
    const r = Math.sqrt(r2);
    if (p.kind[i] !== ION) {
      const g = (1 - p.beta[i]) * GM / (r2 * r);
      p.vx[i] -= g * x * dt; p.vy[i] -= g * y * dt;
    } else {
      // Gusts in the solar wind kink the gas tail; neighbours share a phase.
      const ph = p.beta[i], k = 0.9 * Math.sin(ph * 2.1 + p.age[i] * 5) * (0.6 + 0.4 * Math.sin(ph * 0.43));
      p.vx[i] -= (y / r) * k * dt; p.vy[i] += (x / r) * k * dt;
    }
    p.x[i] += p.vx[i] * dt; p.y[i] += p.vy[i] * dt;
    i++;
  }
}

// A comet that passes too near the sun breaks into fragments, and a cloud of dust.
// The fragments keep the orbit with small kicks and fade within seconds.
export function breakUp(c: Comet, p: Pool, rnd = Math.random): Comet[] {
  for (let k = 0; k < 1400; k++) {
    const a = rnd() * Math.PI * 2, s = 0.06 * Math.sqrt(rnd()), u = rnd();
    add(p, DUST, c.x, c.y, c.vx * 0.8 + Math.cos(a) * s, c.vy * 0.8 + Math.sin(a) * s, 2 + 4 * rnd(), 0.1 + 0.6 * u * u, 1.6);
  }
  const out: Comet[] = [];
  const n = 3 + Math.floor(rnd() * 3);
  const r = Math.hypot(c.x, c.y);
  for (let k = 0; k < n; k++) {
    const a = rnd() * Math.PI * 2, s = 0.05 + 0.06 * rnd();
    // Each fragment starts just outside the break radius, so it does not break again at once.
    const f = (BREAK_R * 1.15) / r;
    const frag: Comet = { x: c.x * f, y: c.y * f, vx: c.vx + Math.cos(a) * s, vy: c.vy + Math.sin(a) * s, scale: 0.25 + 0.2 * rnd(), left: 5 + 4 * rnd(), dustAcc: 0, ionAcc: 0 };
    capThrow(frag);
    out.push(frag);
  }
  return out;
}
