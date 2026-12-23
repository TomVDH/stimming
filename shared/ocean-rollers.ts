// The sea's big rollers on the CPU: their heights, their push and their breaking crests.
// It loads no renderer, so the FX lab's figures read it too.
// ocean-surface.ts holds the same maths as GLSL and exports these again.

// Hero rollers: a few long-crested waves in one direction carry the sea's weight.
// The FFT stays as surface detail on top.
// Each roller: direction x and z, length in metres, relative height.
export const ROLLERS = [[0.939, 0.343, 260, 1], [0.892, 0.453, 190, 0.6], [0.982, 0.189, 140, 0.4], [0.825, 0.565, 95, 0.25]] as const;
/** Where each foam detail is gone, then where it is whole, in metres from the eye at Foam detail 1. */
export const FOAM_FADE = { lace: [220, 25], fine: [900, 300], heads: [3500, 1500] } as const;

export interface Vec4Like { x: number; y: number; z: number; w: number; set(x: number, y: number, z: number, w: number): unknown }
const SWAY: Vec4Like = { x: 0, y: 0, z: 0, w: 0, set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; } };
/**
 * Where the rollers carry the water that stands at a leg, and how fast; it matches roller() in the shader.
 * The foam lives where the water rests, so the leg sways in the foam's frame.
 * out takes x, z, and the speed in z, w. Returns the water's height at the leg.
 * rogue gives the rogue wave's height and fills its sideways shift and speed; the lab has none.
 * lean is the crest lean, as uLean in the shader.
 * lulls false stands every roller full height along its crest.
 */
export function legSway(
  x: number, z: number, t: number, hero: number, red: number,
  out: { set(x: number, y: number, z: number, w: number): unknown },
  rogue?: (x: number, z: number, sv: Vec4Like) => number,
  lean = 0,
  lulls = true,
): number {
  let sx = 0, sz = 0, vx = 0, vz = 0, h = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z, ph = k * run - om * t;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * t + len);
    const along = lulls ? rollerAlong(k, dx * z - dz * x, len, red, run, t) : 1;
    const a = hero * rel * grp * along;
    const side = -1.6 * a * Math.sin(ph) + lean * a * Math.cos(ph), sv = 1.6 * a * om * Math.cos(ph) + lean * a * om * Math.sin(ph);
    sx += dx * side; sz += dz * side; vx += dx * sv; vz += dz * sv; h += a * Math.cos(ph);
  }
  SWAY.set(0, 0, 0, 0);
  if (rogue) h += rogue(x, z, SWAY);
  out.set(x - sx - SWAY.x, z - sz - SWAY.y, -vx - SWAY.z, -vz - SWAY.w);
  return h;
}

// The sea state the host's roller maths read: sea time, code red, the rollers' size and how hard they break.
export interface SeaField { t: number; red: number; hero: number; brk: number }
const fr = (v: number) => v - Math.floor(v);
function hash(x: number, y: number) {
  let qx = fr(x * 0.1031), qy = fr(y * 0.1031), qz = fr(x * 0.1031);
  const d = qx * (qy + 33.33) + qy * (qz + 33.33) + qz * (qx + 33.33);
  qx += d; qy += d; qz += d;
  return fr((qx + qy) * qz);
}
function valueNoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
const ss = (e0: number, e1: number, x: number) => { const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
// How tall a roller stands along its crest; it matches rollerAlong() in the shader. red is code red, 0 to 1.
// run is the distance down the roller's direction; t is sea time.
export function rollerAlong(k: number, across: number, len: number, red: number, run = 0, t = 0): number {
  const s = k * across / (2 * Math.PI) * (0.33 + 0.47 * red);
  const q = (k * run - Math.sqrt(9.81 * k) * 0.5 * t) / (2 * Math.PI) * 0.25;
  return mix(0.12 - 0.04 * red, 1, ss(0.25, 0.7, valueNoise(s + len, q + len)));
}
/** How white the breaking crests stand at a point; r is its distance from the camera. It matches spill() in the shader. */
export function crestCap(x: number, z: number, r: number, f: SeaField): number {
  let c = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z, ph = k * run - om * f.t;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * f.t + len);
    const along = rollerAlong(k, dx * z - dz * x, len, f.red, run, f.t), m = mix(0.015, 0.035, f.red);
    let big = ss(mix(0.45, 0.3, f.red), mix(0.85, 0.7, f.red), grp * along) * ss(14 * len, 7 * len, r) * Math.sqrt(rel);
    big *= ss(mix(0.3, 0.25, f.red), mix(0.6, 0.5, f.red), valueNoise(x * m + len, z * m + len));
    c += big * ss(mix(0.93, 0.6, f.red), 1, Math.cos(ph + 0.2 - 0.55 * f.red));
  }
  return c * f.brk;
}
/** The rollers' height at a point; the rogue adds its own. It matches roller() in the shader. */
export function rollerHeightAt(x: number, z: number, f: SeaField): number {
  let h = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * f.t + len);
    h += f.hero * rel * grp * rollerAlong(k, dx * z - dz * x, len, f.red, run, f.t) * Math.cos(k * run - om * f.t);
  }
  return h;
}
