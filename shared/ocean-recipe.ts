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

/** One swell from far weather: height m, period s, heading in degrees, peak sharpness, crest length (spread). */
export interface Swell { hs: number; tp: number; dir: number; gamma: number; spread: number }
/**
 * The sea's own controls, after Buoy Business; every field is optional.
 * wind: m/s; 0 or absent lets the weather set the wind sea. windDir: degrees, where the wind blows toward.
 * fetch: km of open water the wind has crossed. gamma and spread scale the wind sea's peak and crest length.
 * swells replace the weather's swell; a swell with hs 0 is off.
 */
export interface SeaSpec { wind?: number; windDir?: number; fetch?: number; gamma?: number; spread?: number; swells?: Swell[] }
const rad = (deg: number) => deg * Math.PI / 180;
/**
 * A wind sea from wind speed and fetch (JONSWAP, Hasselmann 1973).
 * The waves stop growing once the sea is fully developed (Pierson-Moskowitz).
 */
export function windSea(wind: number, fetchKm: number) {
  const U = Math.max(0.5, wind), X = G * fetchKm * 1000 / (U * U);
  const hs = Math.min(0.0016 * Math.sqrt(X) * U * U / G, 0.21 * U * U / G);
  const wp = Math.max(22 * Math.cbrt(G * G / (U * fetchKm * 1000)), 0.877 * G / U);
  return { hs, tp: 2 * Math.PI / wp };
}
/** The sea at a weather value: 0 is a low swell, 1 is a gale sea over an old swell. spec overrides parts of it. */
export function seaAt(k: number, spec: SeaSpec = {}) {
  const gk = spec.gamma ?? 1, sk = spec.spread ?? 1, dir = spec.windDir !== undefined ? rad(spec.windDir) : 0.35;
  const ws = spec.wind ? windSea(spec.wind, spec.fetch ?? 120) : { hs: mix(0.25, 5.5, k ** 1.3), tp: mix(3.5, 9, k) };
  const systems = [
    oceanSystem(ws.hs, ws.tp, dir, 3.3 * gk, mix(8, 4, k) * sk),
    ...(spec.swells
      ? spec.swells.filter(s => s.hs > 0).map(s => oceanSystem(s.hs, s.tp, rad(s.dir), s.gamma, s.spread))
      : [oceanSystem(mix(0.6, 2.8, k), mix(10, 12, k), 1.55, 5, 22)]),
    oceanSystem(mix(0.08, 1.0, k), 4, dir - 0.95, 2, 3),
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

// Sea palettes from Buoy Business (havoc/lab/ocean): lit surface colours, sRGB hex.
// shallow and glow tint the water body, bed is the sand, absorb is the water's loss per metre.
export const SEA_PALETTES = {
  channel: { shallow: '#7A9884', deep: '#2E4850', bed: '#A39778', glow: '#88A893', absorb: [0.5, 0.2, 0.3], glowAmt: 0.45 },
  northsea: { shallow: '#869799', deep: '#33434B', bed: '#99927E', glow: '#90A3A5', absorb: [0.55, 0.26, 0.32], glowAmt: 0.35 },
  atlantic: { shallow: '#4F8B93', deep: '#1B3B57', bed: '#B5A683', glow: '#5FAFAE', absorb: [0.45, 0.12, 0.1], glowAmt: 0.7 },
  mediterranean: { shallow: '#3DA3C0', deep: '#133E78', bed: '#D6C69E', glow: '#4FC3D6', absorb: [0.42, 0.08, 0.05], glowAmt: 0.9 },
  arctic: { shallow: '#6FA9B4', deep: '#0F3550', bed: '#BDB9AB', glow: '#8FD6E2', absorb: [0.48, 0.09, 0.06], glowAmt: 0.6 },
  tropical: { shallow: '#5CC6C9', deep: '#1F5F8B', bed: '#E6D3A3', glow: '#38DCC4', absorb: [0.42, 0.085, 0.05], glowAmt: 1 },
} as const;
export type SeaPaletteName = keyof typeof SEA_PALETTES;
export const SEA_PALETTE_NAMES = Object.keys(SEA_PALETTES) as SeaPaletteName[];
const lin = (hex: string, i: number) => { const c = parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
type V3 = { set(x: number, y: number, z: number): unknown };
/**
 * Puts a palette's colours on the sea's uniforms, in linear light.
 * The palette's lit colours scale down to body colours, as Buoy Business does.
 * bright scales the deep water: the card's Water depth row.
 */
export function applySeaPalette(u: { uDeep: { value: V3 }; uScatter: { value: V3 }; uShallow: { value: V3 }; uBed: { value: V3 }; uAbsorb: { value: V3 } }, name: SeaPaletteName, bright = 1) {
  const p = SEA_PALETTES[name], c = (h: string, k: number) => [lin(h, 0) * k, lin(h, 1) * k, lin(h, 2) * k] as const;
  u.uDeep.value.set(...c(p.deep, 0.22 * bright));
  u.uShallow.value.set(...c(p.shallow, 0.3));
  u.uScatter.value.set(...c(p.glow, 0.15 * p.glowAmt));
  u.uBed.value.set(...c(p.bed, 1));
  u.uAbsorb.value.set(p.absorb[0], p.absorb[1], p.absorb[2]);
}

// Code red, 0 to 1: the top quarter of the Weather slider turns the sea brutal (Flare Stack).
export function codeRed(weather: number) {
  const k = Math.min(1, Math.max(0, (weather - 0.75) / 0.25));
  return k * k * (3 - 2 * k);
}

// The Flare Stack weather mapping for the sea surface uniforms.
// calm is wf.wind/w0.wind (1 with no fog). waves/foam/clear are TUNE gains (default 1/1/0).
export function seaState(weather: number, opts: { calm?: number; waves?: number; foam?: number; clear?: number; swellRatio?: number; chopRatio?: number; stormFft?: number; spec?: SeaSpec } = {}) {
  const calm = opts.calm ?? 1;
  const waves = opts.waves ?? 1;
  const foamGain = opts.foam ?? 1;
  const clear = opts.clear ?? 0;
  const swellRatio = opts.swellRatio ?? 1;
  const chopRatio = opts.chopRatio ?? 1;
  const s = seaAt(weather, opts.spec);
  const sm = Math.min(1, Math.max(0, (weather - 0.3) / 0.7));
  const ease = sm * sm * (3 - 2 * sm);
  const red = codeRed(weather);
  const hero = 4.5 * weather ** 1.4 * waves * (1 + 0.4 * red) * swellRatio;
  // In a storm the FFT chop gives way to the rollers by this share.
  const fft = 1 - (opts.stormFft ?? 0.5) * ease;
  const hs = s.hs * fft + hero * 1.2;
  const br = Math.min(1, Math.max(0, (weather - 0.3) / 0.5));
  const cover = (0.55 + 0.45 * weather) * (1 - clear);
  return {
    systems: s.systems,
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
  };
}
