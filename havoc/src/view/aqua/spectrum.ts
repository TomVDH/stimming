// Ocean wave spectra for the live GPU waves (spike hvc-nn2l).
// It mirrors lab/ocean/oceanbake.mjs: the same presets, seed and modes.
// A live cascade then starts from the same waves as its bake.
const G = 9.81;
const lam = (l: number) => (2 * Math.PI) / l;

// One wave system: height in metres, period in seconds, heading in radians.
export interface WaveSystem {
  name?: string;
  hs: number;
  tp: number;
  dir: number;
  gamma: number;
  spread: number;
}
// One FFT grid: size in metres, M texels, F frames, T seconds, its wave numbers.
export interface CascadeSpec {
  name: string;
  size: number;
  M: number;
  F: number;
  T: number;
  kMin: number;
  kMax: number;
}
interface SeaPreset {
  chop: number;
  foamShare: number;
  foamLife: number;
  systems: WaveSystem[];
  cascades: CascadeSpec[];
}
// Water limits that apply to every system.
interface SpectrumLimits {
  damp?: number;
  cut?: number;
  depth?: number;
}
export interface SpectrumTweak extends SpectrumLimits {
  wind?: number;
  fetch?: number;
  hs?: number;
  tp?: number;
  spread?: number;
  gamma?: number;
  dir?: number;
}
// One cascade's starting waves; calibration adds thr and hmax.
export interface Modes extends CascadeSpec {
  chop: number;
  foamShare: number;
  foamLife: number;
  spec: Float32Array;
  kw: Float32Array;
  thr?: number;
  hmax?: number;
}
// The numbers one system needs on the GPU.
export interface SystemParams {
  alpha: number;
  wp: number;
  gamma: number;
  dir: number;
  s: number;
  dnorm: number;
}

// Sea states: significant height, peak period, heading, peak sharpness, spread exponent.
export const PRESETS: Record<string, SeaPreset> = {
  groups: {
    chop: 1.3, foamShare: 0.01, foamLife: 2.5,
    systems: [
      { name: 'swell', hs: 2.6, tp: 9, dir: 0.35, gamma: 6, spread: 30 },
      { name: 'wind sea', hs: 1.0, tp: 5, dir: 1.2, gamma: 3.3, spread: 6 },
    ],
    cascades: [
      { name: 'long', size: 1200, M: 256, F: 192, T: 128, kMin: 0, kMax: lam(40) },
      { name: 'mid', size: 200, M: 128, F: 96, T: 24, kMin: lam(40), kMax: lam(6) },
      { name: 'short', size: 40, M: 128, F: 64, T: 8, kMin: lam(6), kMax: Infinity },
    ],
  },
  calm: {
    chop: 0.8, foamShare: 0.002, foamLife: 2,
    systems: [
      { name: 'swell', hs: 0.6, tp: 10, dir: 0.35, gamma: 6, spread: 40 },
      { name: 'breeze', hs: 0.2, tp: 3, dir: 0.9, gamma: 3.3, spread: 6 },
    ],
    cascades: [
      { name: 'long', size: 1200, M: 256, F: 192, T: 128, kMin: 0, kMax: lam(40) },
      { name: 'mid', size: 200, M: 128, F: 96, T: 24, kMin: lam(40), kMax: lam(6) },
      { name: 'short', size: 40, M: 128, F: 64, T: 8, kMin: lam(6), kMax: Infinity },
    ],
  },
  choppy: {
    chop: 1.4, foamShare: 0.02, foamLife: 2.5,
    systems: [
      { name: 'wind sea', hs: 1.8, tp: 5, dir: 0.35, gamma: 3.3, spread: 5 },
      { name: 'swell', hs: 1.0, tp: 9, dir: 1.0, gamma: 5, spread: 25 },
    ],
    cascades: [
      { name: 'long', size: 1000, M: 256, F: 160, T: 96, kMin: 0, kMax: lam(30) },
      { name: 'mid', size: 180, M: 256, F: 128, T: 24, kMin: lam(30), kMax: lam(5) },
      { name: 'short', size: 37, M: 128, F: 96, T: 8, kMin: lam(5), kMax: Infinity },
    ],
  },
  soup: {
    chop: 1.8, foamShare: 0.08, foamLife: 6,
    systems: [
      { name: 'gale sea', hs: 7, tp: 10, dir: 0.35, gamma: 3.3, spread: 2 },
      { name: 'cross swell', hs: 4, tp: 13, dir: 1.92, gamma: 4, spread: 10 },
      { name: 'chop', hs: 1.5, tp: 4, dir: -0.8, gamma: 2, spread: 2 },
    ],
    cascades: [
      { name: 'long', size: 1400, M: 256, F: 192, T: 128, kMin: 0, kMax: lam(50) },
      { name: 'mid', size: 240, M: 256, F: 128, T: 32, kMin: lam(50), kMax: lam(8) },
      { name: 'short', size: 47, M: 128, F: 96, T: 12, kMin: lam(8), kMax: Infinity },
    ],
  },
  rough: {
    chop: 1.6, foamShare: 0.03, foamLife: 4,
    systems: [
      { name: 'gale sea', hs: 4.5, tp: 8, dir: 0.35, gamma: 3.3, spread: 4 },
      { name: 'old swell', hs: 2.5, tp: 12, dir: 1.55, gamma: 5, spread: 20 },
      { name: 'cross chop', hs: 0.9, tp: 4, dir: -0.6, gamma: 2, spread: 3 },
    ],
    cascades: [
      { name: 'long', size: 1300, M: 256, F: 192, T: 128, kMin: 0, kMax: lam(45) },
      { name: 'mid', size: 220, M: 256, F: 128, T: 32, kMin: lam(45), kMax: lam(7) },
      { name: 'short', size: 43, M: 128, F: 96, T: 12, kMin: lam(7), kMax: Infinity },
    ],
  },
};

// JONSWAP shape in angular frequency, before scaling.
function jonswap(w: number, sys: WaveSystem) {
  const wp = (2 * Math.PI) / sys.tp, sigma = w <= wp ? 0.07 : 0.09;
  const r = Math.exp(-((w - wp) ** 2) / (2 * sigma * sigma * wp * wp));
  return (G * G / w ** 5) * Math.exp(-1.25 * (wp / w) ** 4) * sys.gamma ** r;
}

// Tweaks over a preset's systems, for the live GPU sea; every field is optional.
// wind and fetch drive the main system by the fetch-limited JONSWAP growth laws.
// hs, tp, spread and gamma scale; dir turns, in degrees.
export function tweakSystems(systems: WaveSystem[], tw: SpectrumTweak = {}): WaveSystem[] {
  return systems.map((sys, i) => {
    let { hs, tp } = sys;
    if (i === 0 && tw.wind && tw.wind > 0) {
      const U = tw.wind, Fd = (G * (tw.fetch ?? 120) * 1000) / (U * U);
      // Growth stops at a fully developed sea.
      hs = ((U * U) / G) * Math.min(0.0016 * Math.sqrt(Fd), 0.243);
      tp = (U / G) * Math.min(0.286 * Math.cbrt(Fd), 8.13);
    }
    return { ...sys, hs: hs * (tw.hs ?? 1), tp: tp * (tw.tp ?? 1), spread: Math.max(0.5, sys.spread * (tw.spread ?? 1)), gamma: Math.max(1, sys.gamma * (tw.gamma ?? 1)), dir: sys.dir + ((tw.dir ?? 0) * Math.PI) / 180 };
  });
}

// The TMA depth factor: shallow water damps the long waves.
// w is the angular frequency, depth in metres; 0 is deep water.
export function depthFactor(w: number, depth: number) {
  if (!(depth > 0)) return 1;
  const wh = w * Math.sqrt(depth / G);
  return wh <= 1 ? 0.5 * wh * wh : wh < 2 ? 1 - 0.5 * (2 - wh) ** 2 : 1;
}

// Variance density per unit kx kz area, for a list of wave systems.
// damp takes out waves against the main direction; cut is the smallest wavelength in metres.
// depth applies the TMA factor; 0 keeps deep water.
function spectrumOf(systems: WaveSystem[], { damp = 0, cut = 0.5, depth = 0 }: SpectrumLimits = {}) {
  const kc = cut / (2 * Math.PI), main = systems[0].dir;
  const S = systems.map((sys) => {
    // Each system holds (Hs / 4)^2 of variance.
    let v = 0;
    for (let w = 0.01; w < 12; w += 0.001) v += jonswap(w, sys) * 0.001;
    // This normalises cos^(2s)(theta / 2) over a full turn.
    let d = 0;
    for (let t = -Math.PI; t < Math.PI; t += 0.001) d += Math.cos(t / 2) ** (2 * sys.spread) * 0.001;
    return { ...sys, alpha: (sys.hs / 4) ** 2 / v, dnorm: 1 / d };
  });
  return (kx: number, kz: number) => {
    const k = Math.hypot(kx, kz);
    if (k < 1e-6) return 0;
    const w = Math.sqrt(G * k), dwdk = G / (2 * w), th = Math.atan2(kz, kx);
    let s = 0;
    for (const sys of S) {
      let d = th - sys.dir;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      s += sys.alpha * jonswap(w, sys) * sys.dnorm * Math.cos(d / 2) ** (2 * sys.spread) * dwdk / k;
    }
    if (damp > 0 && Math.cos(th - main) < 0) s *= 1 - damp;
    s *= depthFactor(w, depth);
    // Waves shorter than the cut fade out.
    return s * Math.exp(-((k * kc) ** 2));
  };
}

// One grid for every sea state on the GPU: same sizes, bands and seed,
// so two states differ only in amplitude and can morph.
export const GPU_LAYOUT: CascadeSpec[] = [
  { name: 'long', size: 1200, M: 256, F: 192, T: 128, kMin: 0, kMax: lam(40) },
  { name: 'mid', size: 200, M: 256, F: 96, T: 24, kMin: lam(40), kMax: lam(6) },
  { name: 'short', size: 40, M: 128, F: 64, T: 8, kMin: lam(6), kMax: Infinity },
];

// The starting waves of cascade ci of a preset, as GPU-ready arrays.
// layout replaces the preset's own cascades, for the shared GPU grid.
// spec: h0(k) and h0(-k) per texel. kw: kx, kz, w and 1 / k per texel.
// The bake draws every cascade from one seed in order, so earlier cascades burn draws.
export function modesFor(name: string, ci: number, layout: CascadeSpec[] | null = null): Modes | null {
  const P = PRESETS[name], spectrum = spectrumOf(P.systems), CS = layout ?? P.cascades;
  let seed = 20261008;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + 0.5) / 4294967296; };
  const gauss = () => { const u = rand(), v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  let out: Modes | null = null;
  for (let c = 0; c <= ci; c++) {
    const { size, M, T, kMin, kMax } = CS[c], dk = (2 * Math.PI) / size, w0 = (2 * Math.PI) / T, n = M * M;
    const h0 = new Float32Array(n * 2), kw = new Float32Array(n * 4);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const nx = x < M / 2 ? x : x - M, nz = y < M / 2 ? y : y - M, i = y * M + x;
      const kx = nx * dk, kz = nz * dk, k = Math.hypot(kx, kz);
      // Whole cycles per loop: the tile repeats every T seconds, like the bake.
      kw.set([kx, kz, Math.round(Math.sqrt(G * k) / w0) * w0, k > 0 ? 1 / k : 0], i * 4);
      const ok = k >= kMin && k < kMax && nx !== -M / 2 && nz !== -M / 2;
      const amp = ok ? Math.sqrt(spectrum(kx, kz) * dk * dk / 4) : 0;
      h0[i * 2] = gauss() * amp; h0[i * 2 + 1] = gauss() * amp;
    }
    if (c < ci) continue;
    // Each texel also carries h0 of its mirror, -k.
    const spec = new Float32Array(n * 4);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const i = y * M + x, j = ((M - y) % M) * M + ((M - x) % M);
      spec.set([h0[i * 2], h0[i * 2 + 1], h0[j * 2], h0[j * 2 + 1]], i * 4);
    }
    out = { ...CS[c], chop: P.chop, foamShare: P.foamShare, foamLife: P.foamLife, spec, kw };
  }
  return out;
}

// Every cascade of a preset on one layout, in one pass, with tweaks.
// It draws the same random waves as modesFor, so tweaks keep each wave's phase.
export function modesAll(name: string, layout: CascadeSpec[], tw: SpectrumTweak = {}): Modes[] {
  const P = PRESETS[name], spectrum = spectrumOf(tweakSystems(P.systems, tw), tw);
  let seed = 20261008;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + 0.5) / 4294967296; };
  const gauss = () => { const u = rand(), v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return layout.map((C) => {
    const { size, M, T, kMin, kMax } = C, dk = (2 * Math.PI) / size, w0 = (2 * Math.PI) / T, n = M * M;
    const h0 = new Float32Array(n * 2), kw = new Float32Array(n * 4);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const nx = x < M / 2 ? x : x - M, nz = y < M / 2 ? y : y - M, i = y * M + x;
      const kx = nx * dk, kz = nz * dk, k = Math.hypot(kx, kz);
      kw.set([kx, kz, Math.round(Math.sqrt(G * k) / w0) * w0, k > 0 ? 1 / k : 0], i * 4);
      const ok = k >= kMin && k < kMax && nx !== -M / 2 && nz !== -M / 2;
      const amp = ok ? Math.sqrt(spectrum(kx, kz) * dk * dk / 4) : 0;
      h0[i * 2] = gauss() * amp; h0[i * 2 + 1] = gauss() * amp;
    }
    const spec = new Float32Array(n * 4);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const i = y * M + x, j = ((M - y) % M) * M + ((M - x) % M);
      spec.set([h0[i * 2], h0[i * 2 + 1], h0[j * 2], h0[j * 2 + 1]], i * 4);
    }
    return { ...C, chop: P.chop, foamShare: P.foamShare, foamLife: P.foamLife, spec, kw };
  });
}

// The shared GPU layout at a grid size: long and mid at res, short at half.
export const gpuLayout = (res = 256): CascadeSpec[] => GPU_LAYOUT.map((c, k) => ({ ...c, M: k === 2 ? Math.max(64, res / 2) : res }));

// ---- Closed-form spectrum maths for the GPU pass (hvc-pndt).
// The GPU evaluates systems from these numbers; no CPU rebuild per change.

// Log-gamma by the Lanczos form, g = 7.
const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function lgamma(z: number): number {
  if (z < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * z))) - lgamma(1 - z);
  z -= 1;
  let a = LANCZOS[0];
  const t = z + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (z + i);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}

// One over the spread integral of cos^(2s)(theta / 2) over a full turn.
// Log-gamma keeps large spreads finite.
export const dirNorm = (s: number) => 1 / (2 * Math.sqrt(Math.PI) * Math.exp(lgamma(s + 0.5) - lgamma(s + 1)));

// The JONSWAP shape integral over x = w / wp, cached per 0.01 of gamma.
const SHAPE = new Map<number, number>();
export function shapeIntegral(gamma: number): number {
  const key = Math.round(gamma * 100);
  const known = SHAPE.get(key);
  if (known !== undefined) return known;
  const g = key / 100;
  let v = 0;
  for (let x = 0.05; x < 20; x += 0.0005) {
    const sigma = x <= 1 ? 0.07 : 0.09, r = Math.exp(-((x - 1) ** 2) / (2 * sigma * sigma));
    v += x ** -5 * Math.exp(-1.25 * x ** -4) * g ** r * 0.0005;
  }
  SHAPE.set(key, v);
  return v;
}

// The numbers one system needs on the GPU.
// alpha holds (hs / 4)^2 of variance; s is the spread exponent.
export function systemParams(sys: WaveSystem): SystemParams {
  const wp = (2 * Math.PI) / sys.tp;
  const alpha = ((sys.hs / 4) ** 2 * wp ** 4) / (G * G * shapeIntegral(sys.gamma));
  return { alpha, wp, gamma: sys.gamma, dir: sys.dir, s: sys.spread, dnorm: dirNorm(sys.spread) };
}

// The seeded Gaussian pairs of every cascade: k in x, y and its mirror -k in z, w.
// The draw order is modesAll's, so the same waves come out.
// A half is zero when its own texel is out of band.
export function seedPairs(layout: CascadeSpec[]): Float32Array[] {
  let seed = 20261008;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + 0.5) / 4294967296; };
  const gauss = () => { const u = rand(), v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return layout.map(({ size, M, kMin, kMax }) => {
    const dk = (2 * Math.PI) / size, n = M * M, g = new Float32Array(n * 2);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const nx = x < M / 2 ? x : x - M, nz = y < M / 2 ? y : y - M, i = y * M + x;
      const k = Math.hypot(nx * dk, nz * dk);
      const ok = k >= kMin && k < kMax && nx !== -M / 2 && nz !== -M / 2 ? 1 : 0;
      g[i * 2] = gauss() * ok; g[i * 2 + 1] = gauss() * ok;
    }
    const out = new Float32Array(n * 4);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const i = y * M + x, j = ((M - y) % M) * M + ((M - x) % M);
      out.set([g[i * 2], g[i * 2 + 1], g[j * 2], g[j * 2 + 1]], i * 4);
    }
    return out;
  });
}

// Variance density at kx, kz from closed-form system numbers, as spectrumOf.
function densityOf(P: SystemParams[], kx: number, kz: number, damp: number, kc: number) {
  const k = Math.hypot(kx, kz);
  if (k < 1e-6 || !P.length) return 0;
  const w = Math.sqrt(G * k), dwdk = G / (2 * w), th = Math.atan2(kz, kx);
  let s = 0;
  for (const p of P) {
    let d = th - p.dir;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const sigma = w <= p.wp ? 0.07 : 0.09, r = Math.exp(-((w - p.wp) ** 2) / (2 * sigma * sigma * p.wp * p.wp));
    const shape = (G * G / w ** 5) * Math.exp(-1.25 * (p.wp / w) ** 4) * p.gamma ** r;
    s += p.alpha * shape * p.dnorm * Math.cos(d / 2) ** (2 * p.s) * dwdk / k;
  }
  if (damp > 0 && Math.cos(th - P[0].dir) < 0) s *= 1 - damp;
  return s * Math.exp(-((k * kc) ** 2));
}

// The CPU reference for the GPU pass: seed pairs times the closed-form amplitudes.
export function specOf(systems: WaveSystem[], layout: CascadeSpec[], { damp = 0, cut = 0.5 }: SpectrumLimits = {}): Float32Array[] {
  const P = systems.map(systemParams), kc = cut / (2 * Math.PI), seeds = seedPairs(layout);
  return layout.map(({ size, M }, c) => {
    const dk = (2 * Math.PI) / size, out = seeds[c].slice();
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const nx = x < M / 2 ? x : x - M, nz = y < M / 2 ? y : y - M, i = y * M + x;
      const kx = nx * dk, kz = nz * dk;
      const a = Math.sqrt(densityOf(P, kx, kz, damp, kc) * dk * dk / 4), b = Math.sqrt(densityOf(P, -kx, -kz, damp, kc) * dk * dk / 4);
      out[i * 4] *= a; out[i * 4 + 1] *= a; out[i * 4 + 2] *= b; out[i * 4 + 3] *= b;
    }
    return out;
  });
}
