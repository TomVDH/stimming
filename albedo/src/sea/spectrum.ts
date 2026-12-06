// A copy of flarestack/src/sea/spectrum.ts. Keep the two copies the same.
// The sea state: JONSWAP wave systems, split over three cascades.
// After Buoy Business's bake (havoc lab/ocean/oceanbake.mjs), run live.
const G = 9.81;
const lam = (l: number) => (2 * Math.PI) / l;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// One wave system: significant height, peak period, heading, peak sharpness, spread exponent.
export interface System { hs: number; tp: number; dir: number; gamma: number; spread: number; alpha: number; dnorm: number }
// Each cascade tiles one square of sea and owns one wavelength band.
export const M = 128, BITS = 7;
// Each size divides the long tile, so the foam map tiles with all three.
export const CASCADES = [
  { size: 1320, kMin: 0, kMax: lam(45) },
  { size: 220, kMin: lam(45), kMax: lam(7) },
  { size: 44, kMin: lam(7), kMax: Infinity },
];
export type Cascade = typeof CASCADES[number];
// The water spike adds a ripple tile, for waves from 1.2 m down to 0.15 m.
export const SPIKE_CASCADES: Cascade[] = [
  CASCADES[0], CASCADES[1],
  { size: 44, kMin: lam(7), kMax: lam(1.2) },
  { size: 8.8, kMin: lam(1.2), kMax: Infinity },
];

// JONSWAP shape in angular frequency, before scaling.
function jonswap(w: number, s: System) {
  const wp = (2 * Math.PI) / s.tp, sigma = w <= wp ? 0.07 : 0.09;
  const r = Math.exp(-((w - wp) ** 2) / (2 * sigma * sigma * wp * wp));
  return (G * G / w ** 5) * Math.exp(-1.25 * (wp / w) ** 4) * s.gamma ** r;
}
function system(hs: number, tp: number, dir: number, gamma: number, spread: number): System {
  const s = { hs, tp, dir, gamma, spread, alpha: 0, dnorm: 0 };
  // The spectrum holds (Hs / 4)^2 of variance.
  let v = 0;
  for (let w = 0.02; w < 12; w += 0.004) v += jonswap(w, s) * 0.004;
  s.alpha = (hs / 4) ** 2 / v;
  // Normalises cos^(2s)(theta / 2) over a full turn.
  let d = 0;
  for (let t = -Math.PI; t < Math.PI; t += 0.004) d += Math.cos(t / 2) ** (2 * spread) * 0.004;
  s.dnorm = 1 / d;
  return s;
}
// The sea at a weather value: 0 is a low swell, 1 is a gale sea over an old swell.
export function seaAt(k: number) {
  const systems = [
    system(mix(0.25, 5.5, k ** 1.3), mix(3.5, 9, k), 0.35, 3.3, mix(8, 4, k)),
    system(mix(0.6, 2.8, k), mix(10, 12, k), 1.55, 5, 22),
    system(mix(0.08, 1.0, k), 4, -0.6, 2, 3),
  ];
  // Foam stays longer on a rough sea.
  return { systems, chop: mix(0.9, 1.6, k), hs: Math.hypot(...systems.map(s => s.hs)), foamLife: mix(2, 6, k) };
}
// Variance density per unit kx kz area.
function spectrum(kx: number, kz: number, systems: System[], cut: number) {
  const k = Math.hypot(kx, kz);
  if (k < 1e-6) return 0;
  const w = Math.sqrt(G * k), dwdk = G / (2 * w), th = Math.atan2(kz, kx);
  let sum = 0;
  for (const s of systems) {
    let d = th - s.dir;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    sum += s.alpha * jonswap(w, s) * s.dnorm * Math.cos(d / 2) ** (2 * s.spread) * dwdk / k;
  }
  // Waves shorter than about 6 cut fade out; the shader adds that detail.
  return sum * Math.exp(-((k * cut) ** 2));
}

// Fixed random draws: the sea keeps its phases when the weather changes.
let seed = 20261129;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + 0.5) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());
export const DRAWS = SPIKE_CASCADES.map(() => Float32Array.from({ length: 2 * M * M }, gauss));

// Fills one cascade's start amplitudes h0(k): RG per texel, texel = mode index.
// ci picks the random draws. cut is the short-wave limit in metres per radian.
// Returns the cascade's slope variance, both axes together.
export function fillH0(out: Float32Array, ci: number, systems: System[], c: Cascade = CASCADES[ci], cut = 0.08) {
  let slope = 0;
  const { size, kMin, kMax } = c, dk = (2 * Math.PI) / size, g = DRAWS[ci];
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    const nx = x < M / 2 ? x : x - M, nz = y < M / 2 ? y : y - M, i = y * M + x;
    const kx = nx * dk, kz = nz * dk, k = Math.hypot(kx, kz);
    const ok = k >= kMin && k < kMax && nx !== -M / 2 && nz !== -M / 2;
    // Two conjugate terms each carry half of the cell's variance.
    const amp = ok ? Math.sqrt(spectrum(kx, kz, systems, cut) * dk * dk / 4) : 0;
    out[i * 4] = g[i * 2] * amp;
    out[i * 4 + 1] = g[i * 2 + 1] * amp;
    // The four draws of a conjugate pair carry 4 amp^2 of height variance.
    slope += k * k * 4 * amp * amp;
  }
  return slope;
}
