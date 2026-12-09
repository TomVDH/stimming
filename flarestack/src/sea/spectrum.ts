// The sea state: JONSWAP wave systems, split over three cascades.
// The shared ocean engine lives in shared/ocean.ts; this file holds Flare stack's sea recipe.
import { oceanSystem, oceanDensity, oceanFill, oceanDraws } from '../../../shared/ocean.js';
import type { WaveSystem, OceanCascade } from '../../../shared/ocean.js';

const G = 9.81;
const lam = (l: number) => (2 * Math.PI) / l;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** One wave system: significant height, peak period, heading, peak sharpness, spread exponent. */
export type System = WaveSystem;
// Each cascade tiles a square of sea and owns one wavelength band.
export const M = 128, BITS = 7;
// Each size divides the long tile, so the foam map tiles with all three.
export const CASCADES: OceanCascade[] = [
  { size: 1320, kMin: 0, kMax: lam(45) },
  { size: 220, kMin: lam(45), kMax: lam(7) },
  { size: 44, kMin: lam(7), kMax: Infinity },
];
export type Cascade = OceanCascade;
// The water spike adds a ripple tile, for waves from 1.2 m down to 0.15 m.
export const SPIKE_CASCADES: Cascade[] = [
  CASCADES[0], CASCADES[1],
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
export function fillH0(out: Float32Array, ci: number, systems: System[], c: Cascade = CASCADES[ci], cut = 0.08) {
  return oceanFill(out, DRAWS[ci], systems, c, cut);
}

// Kept for callers that compare spectra; the shared engine owns the maths.
export const spectrum = oceanDensity;
export { G };
