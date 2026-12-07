// Thin air on the worlds as numbers: one shell each, Rayleigh and Mie.
// Earth keeps its own full air (air.ts); this is for the others.
// Heights are in world radii; optical depths are straight down from the top.
// The shell's ground is the drawn globe: Venus's cloud tops, a giant's clouds.
import type { WorldId } from './bodies.ts';

type RGB = [number, number, number];

export type AirLook = {
  // The shell's top over the globe.
  top: number;
  // Rayleigh: the optical depth per channel, and its scale height.
  ray: RGB; hRay: number;
  // Mie: the optical depth, the particles' colour, their forward lean, and the scale height.
  mie: number; mieColour: RGB; g: number; hMie: number;
};

// Earth's Rayleigh depth at sea level, per channel (Hillaire, 2020).
export const EARTH_RAY: RGB = [0.0464, 0.108, 0.265];

// Venus over its cloud tops, 70 km up, near 40 mbar of CO2.
// CO2 scatters 2.45 times as much as air, per molecule.
// The upper haze: sulfuric acid droplets near 0.25 um, white with a blue lean.
const R_VENUS = 6051.8;
// Jupiter over its ammonia cloud tops, near 0.6 bar of hydrogen and helium.
// H2 scatters a fifth as much as air, per molecule.
// A bar of H2 holds 5 times the molecules of a bar of air.
// The scale height near 120 K is about 22 km.
// The haze: small, faintly yellow particles over the clouds.
const R_JUPITER = 71488;
// Mars at its mean ground, near 6.1 mbar of CO2.
// Its column holds about 1% of Earth's molecules: CO2 scatters 2.45 times as much.
// The scale height is about 11 km.
// The dust: butterscotch grains near 1.5 um.
// Its depth is under a clear season's 0.4: more greys the disc.
const R_MARS = 3389.5;
// Pluto's N2 near 1 Pa: about 0.02% of Earth's column.
// The haze: tholin grains, blue in scattered light (New Horizons, 2015).
// Its depth straight down is near 0.02; its scale height is about 50 km.
// Only the long path at the limb shows it.
const R_PLUTO = 1188.3;
export const AIR_LOOKS: Partial<Record<WorldId, AirLook>> = {
  venus: {
    top: 40 / R_VENUS,
    ray: EARTH_RAY.map(v => v * 0.0625) as RGB, hRay: 5.5 / R_VENUS,
    mie: 0.15, mieColour: [0.86, 0.92, 1], g: 0.65, hMie: 4.5 / R_VENUS,
  },
  jupiter: {
    top: 110 / R_JUPITER,
    ray: EARTH_RAY.map(v => v * 0.6) as RGB, hRay: 22 / R_JUPITER,
    mie: 0.12, mieColour: [1, 0.94, 0.84], g: 0.65, hMie: 25 / R_JUPITER,
  },
  mars: {
    top: 80 / R_MARS,
    ray: EARTH_RAY.map(v => v * 0.026) as RGB, hRay: 11.1 / R_MARS,
    mie: 0.15, mieColour: [1, 0.66, 0.42], g: 0.7, hMie: 11 / R_MARS,
  },
  pluto: {
    top: 250 / R_PLUTO,
    ray: EARTH_RAY.map(v => v * 0.0002) as RGB, hRay: 55 / R_PLUTO,
    mie: 0.02, mieColour: [0.55, 0.75, 1], g: 0.65, hMie: 50 / R_PLUTO,
  },
};

// The Sun's path out through the air from a point, in vertical columns there.
// mu: the Sun's zenith cosine at the point. Below the horizon it grows to twice level.
export function airmass(mu: number, h: number): number {
  const x0 = Math.sqrt(Math.PI / (2 * h));
  return mu >= 0 ? 1 / (mu + 1 / x0) : x0 * (2 - Math.exp(mu * x0));
}

// Phase functions, 1 when they scatter evenly.
export const phaseRay = (c: number) => 0.75 * (1 + c * c);
export const phaseHG = (g: number, c: number) => (1 - g * g) / Math.pow(1 + g * g - 2 * g * c, 1.5);
