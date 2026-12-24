// Gentle sea swell: three long waves that roll in from the south.
// The GPU draws them; the CPU solver stays asleep in calm water.
// Scatter (0 to 1) breaks the regular bands: wave sets, bent and short crests.
const G = 9.81;

function wave(len: number, amp: number, angDeg: number, phase: number) {
  const k = (2 * Math.PI) / len;
  const a = (angDeg * Math.PI) / 180;
  // Deep-water dispersion sets each wave's speed from its length.
  return { len, amp, k, omega: Math.sqrt(G * k), dx: Math.sin(a), dz: -Math.cos(a), phase };
}

export const SWELL = [
  wave(46, 0.14, -8, 0),
  wave(31, 0.08, 14, 1.7),
  wave(22, 0.04, -24, 4.1),
];

// Slow wave groups scale the swell, so no two crests repeat.
// Wavelengths of 250 to 420 m, at angles the swell does not share.
export const ENVELOPE = [
  { kx: 0.0151, kz: 0.0087, w: 0.05, ph: 0.6, amp: 0.3 },
  { kx: -0.0112, kz: 0.0198, w: 0.035, ph: 2.3, amp: 0.25 },
  { kx: 0.0047, kz: -0.0143, w: 0.02, ph: 4.9, amp: 0.15 },
];

// Wave sets for scatter: weights sum to 1, so the sum stays in -1 to 1.
// Below the low edge the sea lies calm between sets.
export const SETS = [
  { kx: 0.0123, kz: 0.0171, w: 0.06, ph: 1.1, amp: 0.5 },
  { kx: -0.0189, kz: 0.0067, w: 0.045, ph: 3.7, amp: 0.3 },
  { kx: 0.0071, kz: -0.0229, w: 0.03, ph: 5.2, amp: 0.2 },
];
export const SET_EDGE = [-0.15, 0.6], SET_FLOOR = 0.06, SET_PEAK = 1.6;

// A slow warp of the wave phase bends long straight crests, in radians.
export const WARP = [
  { kx: 0.009, kz: 0.006, ph: 1.3, amp: 2.2 },
  { kx: -0.007, kz: 0.011, ph: 4.2, amp: 1.6 },
];

// Each wave's height swings along its crest, so crests are short.
export const SHORT = { k: 0.021, depth: 0.6 };

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function swellEnvelope(x: number, z: number, t: number, scatter = 0) {
  let e = 1;
  for (const g of ENVELOPE) e += g.amp * Math.sin(g.kx * x + g.kz * z - g.w * t + g.ph);
  if (!scatter) return e;
  let s = 0;
  for (const g of SETS) s += g.amp * Math.sin(g.kx * x + g.kz * z - g.w * t + g.ph);
  const sets = SET_FLOOR + (SET_PEAK - SET_FLOOR) * smooth(SET_EDGE[0], SET_EDGE[1], s);
  return e + (sets - e) * scatter;
}

export function swellWarp(x: number, z: number) {
  let p = 0;
  for (const g of WARP) p += g.amp * Math.sin(g.kx * x + g.kz * z + g.ph);
  return p;
}

// Mirrors the shader sum for tests and for boats on the CPU.
export function swellHeight(x: number, z: number, t: number, scatter = 0) {
  const warp = scatter ? scatter * swellWarp(x, z) : 0;
  let h = 0;
  for (const w of SWELL) {
    // Along-crest position: the coordinate across the wave's travel.
    const along = w.dz * x - w.dx * z;
    const crest = scatter ? 1 - scatter * SHORT.depth * (0.5 + 0.5 * Math.sin(along * SHORT.k + w.phase * 3)) : 1;
    h += w.amp * crest * Math.sin(w.k * (w.dx * x + w.dz * z) - w.omega * t + w.phase + warp);
  }
  return h * swellEnvelope(x, z, t, scatter);
}
