// The sea recipe: the JONSWAP systems, cascades and the weather mapping for the surface uniforms.
// Flare stack is the reference. Shared so FX lab runs the same recipe (stimming-r3wj).
import { oceanSystem, oceanDensity, oceanFill, oceanDraws } from './ocean.js';
import type { WaveSystem, OceanCascade } from './ocean.js';

const G = 9.81;
const lam = (l: number) => (2 * Math.PI) / l;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** One wave system: significant height, peak period, heading, peak sharpness, spread exponent. */
export type System = WaveSystem;
// Each cascade tiles a square of sea and owns one wavelength band.
export const M = 128, BITS = 7;
// Each size divides the long tile, so the foam map tiles with all three.
export const SEA_CASCADES: OceanCascade[] = [
  { size: 1320, kMin: 0, kMax: lam(45) },
  { size: 220, kMin: lam(45), kMax: lam(7) },
  { size: 44, kMin: lam(7), kMax: Infinity },
];
export type Cascade = OceanCascade;
// The water spike adds a ripple tile, for waves from 1.2 m down to 0.15 m.
export const SPIKE_CASCADES: Cascade[] = [
  SEA_CASCADES[0], SEA_CASCADES[1],
  { size: 44, kMin: lam(7), kMax: lam(1.2) },
  { size: 8.8, kMin: lam(1.2), kMax: Infinity },
];

/** The sea at a weather value: 0 is a low swell, 1 is a gale sea over an old swell. */
export function seaAt(k: number) {
  const systems = [
    oceanSystem(mix(0.25, 5.5, k ** 1.3), mix(3.5, 9, k), 0.35, 3.3, mix(8, 4, k)),
    oceanSystem(mix(0.6, 2.8, k), mix(10, 12, k), 1.55, 5, 22),
    oceanSystem(mix(0.08, 1.0, k), 4, -0.6, 2, 3),
  ];
  // Foam stays longer on a rough sea.
  return { systems, chop: mix(0.9, 1.6, k), hs: Math.hypot(...systems.map(s => s.hs)), foamLife: mix(2, 6, k) };
}

// Fixed random draws: the sea keeps its phases when the weather changes.
export const DRAWS = oceanDraws(SPIKE_CASCADES.length);

// Fills one cascade's start amplitudes h0(k): RG per texel, texel = mode index.
// ci picks the random draws. cut is the short-wave limit in metres per radian.
// Returns the cascade's slope variance, both axes together.
export function fillH0(out: Float32Array, ci: number, systems: System[], c: Cascade = SEA_CASCADES[ci], cut = 0.08) {
  return oceanFill(out, DRAWS[ci], systems, c, cut);
}

// Kept for callers that compare spectra; the shared engine owns the maths.
export const spectrum = oceanDensity;
export { G };

// Sea palettes, from Buoy Business's sea colours: sRGB hex, as lit at the surface.
// deep is the open water; glow is the light through the wave faces, and glowAmt its strength.
export const SEA_PALETTES = {
  channel: { deep: '#2E4850', glow: '#88A893', glowAmt: 0.45 },
  northsea: { deep: '#33434B', glow: '#90A3A5', glowAmt: 0.35 },
  atlantic: { deep: '#1B3B57', glow: '#5FAFAE', glowAmt: 0.7 },
  mediterranean: { deep: '#133E78', glow: '#4FC3D6', glowAmt: 0.9 },
  arctic: { deep: '#0F3550', glow: '#8FD6E2', glowAmt: 0.6 },
  tropical: { deep: '#1F5F8B', glow: '#38DCC4', glowAmt: 1 },
} as const;
export type SeaPaletteName = keyof typeof SEA_PALETTES;
export const SEA_PALETTE_NAMES = Object.keys(SEA_PALETTES) as SeaPaletteName[];
const lin = (hex: string, i: number) => { const c = parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
type V3 = { set(x: number, y: number, z: number): unknown };
/**
 * Puts a palette on the sea's uniforms, in linear light.
 * Lit colours scale down to body colours, as Buoy Business does.
 * bright scales the deep water.
 */
export function applySeaPalette(u: { uDeep: { value: V3 }; uScatter: { value: V3 } }, name: SeaPaletteName, bright = 1) {
  const p = SEA_PALETTES[name], c = (h: string, k: number) => [lin(h, 0) * k, lin(h, 1) * k, lin(h, 2) * k] as const;
  u.uDeep.value.set(...c(p.deep, 0.22 * bright));
  u.uScatter.value.set(...c(p.glow, 0.15 * p.glowAmt));
}

// Code red, 0 to 1: the top quarter of the Weather slider turns the sea brutal (Flare Stack).
/**
 * How hard crests lean, from the wind sea's steepness 2 pi Hs / (g Tp^2); Buoy Business's law.
 * A gentle swell stays near even; a steep young or storm sea leans fully.
 */
export const leanScale = (hs: number, tp: number) => (tp > 0 ? Math.min(1.6, Math.max(0.2, (2 * Math.PI * hs) / (9.81 * tp * tp) / 0.03)) : 0.2);

// The long swell that stands in for the rollers: down the rollers' heading, long-crested.
// Its peak is 12.9 s in a gale, as the 260 m roller; one system is kept per height and weather.
let swellKey = '', swellSys: WaveSystem | null = null;
function swellSystem(hs: number, weather: number): WaveSystem | null {
  if (hs < 0.01) return null;
  const key = `${hs.toFixed(3)}:${weather.toFixed(3)}`;
  if (key !== swellKey) { swellKey = key; swellSys = oceanSystem(hs, mix(9.5, 12.9, weather), Math.atan2(0.343, 0.939), 6, 14); }
  return swellSys;
}

export function codeRed(weather: number) {
  const k = Math.min(1, Math.max(0, (weather - 0.75) / 0.25));
  return k * k * (3 - 2 * k);
}

// The Flare Stack weather mapping for the sea surface uniforms.
// calm is wf.wind/w0.wind (1 with no fog). waves/foam/clear are TUNE gains (default 1/1/0).
export function seaState(weather: number, opts: { calm?: number; waves?: number; foam?: number; clear?: number; swellRatio?: number; chopRatio?: number; stormFft?: number; swell?: boolean } = {}) {
  const calm = opts.calm ?? 1;
  const waves = opts.waves ?? 1;
  const foamGain = opts.foam ?? 1;
  const clear = opts.clear ?? 0;
  const swellRatio = opts.swellRatio ?? 1;
  const chopRatio = opts.chopRatio ?? 1;
  const s = seaAt(weather);
  const sm = Math.min(1, Math.max(0, (weather - 0.3) / 0.7));
  const ease = sm * sm * (3 - 2 * sm);
  const red = codeRed(weather);
  const roll = 4.5 * weather ** 1.4 * waves * (1 + 0.4 * red) * swellRatio;
  // Swell: the spectrum carries the long waves, so no roller stands.
  const hero = opts.swell ? 0 : roll;
  // In a storm the FFT chop gives way to the rollers by this share.
  const fft = opts.swell ? 1 : 1 - (opts.stormFft ?? 0.5) * ease;
  // The rollers' significant height is about 1.2 times their size.
  const long = opts.swell ? swellSystem(roll * 1.2, weather) : null;
  const systems = long ? [...s.systems, long] : s.systems;
  const hs = long ? Math.hypot(s.hs, long.hs) : s.hs * fft + hero * 1.2;
  const br = Math.min(1, Math.max(0, (weather - 0.3) / 0.5));
  const cover = (0.55 + 0.45 * weather) * (1 - clear);
  return {
    systems,
    chopK: s.chop,
    hs,
    foamLife: s.foamLife,
    red,
    hero,
    fft,
    break: br * br * (3 - 2 * br) * foamGain * calm,
    foam: 0.8 * fft * foamGain,
    chop: (0.03 + 0.08 * weather + 0.06 * red) * chopRatio,
    cover,
    // Buoy Business leans by half its scale, at most 1.2.
    lean: Math.min(1.2, 0.5 * leanScale(s.systems[0].hs, s.systems[0].tp)),
  };
}
