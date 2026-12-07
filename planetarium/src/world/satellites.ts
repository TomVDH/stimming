// Moons shown as points: true orbits, sizes and periods; the phase along the orbit is not real.
// Source: JPL Solar System Dynamics, planetary satellite mean elements and physical parameters.
import type { WorldId } from './bodies.ts';

export type Sat = {
  name: string;
  // Semi-major axis and mean radius, in km.
  aKm: number;
  rKm: number;
  // Sidereal period in days.
  days: number;
  // Inclination to the world's equator, in degrees.
  inc: number;
  // Geometric albedo.
  albedo: number;
  // The angle along the orbit at time 0, in radians: a fixed spread, not an ephemeris.
  at0: number;
};

export const SATS: Partial<Record<WorldId, Sat[]>> = {
  // Mars's two moons: Wikipedia, December 2026.
  mars: [
    { name: 'Phobos', aKm: 9375, rKm: 11.08, days: 0.31891023, inc: 1.093, albedo: 0.071, at0: 0.8 },
    { name: 'Deimos', aKm: 23458, rKm: 6.27, days: 1.26244, inc: 0.93, albedo: 0.068, at0: 2.6 },
  ],
  // Jupiter's four big moons: JPL; the periods are Wikipedia's sidereal ones.
  jupiter: [
    { name: 'Io', aKm: 421800, rKm: 1821.5, days: 1.769137786, inc: 0.036, albedo: 0.63, at0: 1.0 },
    { name: 'Europa', aKm: 671100, rKm: 1560.8, days: 3.551181, inc: 0.466, albedo: 0.67, at0: 3.4 },
    { name: 'Ganymede', aKm: 1070400, rKm: 2631.2, days: 7.15455296, inc: 0.177, albedo: 0.43, at0: 5.1 },
    { name: 'Callisto', aKm: 1882700, rKm: 2410.3, days: 16.6890184, inc: 0.192, albedo: 0.17, at0: 2.3 },
  ],
  saturn: [
    { name: 'Mimas', aKm: 185539, rKm: 198.2, days: 0.942422, inc: 1.574, albedo: 0.962, at0: 0.4 },
    { name: 'Enceladus', aKm: 237948, rKm: 252.1, days: 1.370218, inc: 0.009, albedo: 1.375, at0: 2.1 },
    { name: 'Tethys', aKm: 294619, rKm: 531.1, days: 1.887802, inc: 1.12, albedo: 1.229, at0: 4.0 },
    { name: 'Dione', aKm: 377396, rKm: 561.4, days: 2.736915, inc: 0.019, albedo: 0.998, at0: 5.5 },
    { name: 'Rhea', aKm: 527108, rKm: 763.8, days: 4.518212, inc: 0.345, albedo: 0.949, at0: 1.2 },
    { name: 'Titan', aKm: 1221870, rKm: 2574.7, days: 15.945421, inc: 0.349, albedo: 0.22, at0: 3.3 },
    // Iapetus: one face dark, one bright; the mean stands in.
    { name: 'Iapetus', aKm: 3560820, rKm: 734.5, days: 79.3215, inc: 15.47, albedo: 0.3, at0: 5.0 },
  ],
};

const DEG = Math.PI / 180;

// The moon's place in its world's own frame, in the world's radii; y is the axis.
// t is the world's true clock in seconds; the orbit runs the way the world turns.
export function satAt(s: Sat, worldKm: number, t: number): [number, number, number] {
  const th = s.at0 + 2 * Math.PI * t / (s.days * 86400), r = s.aKm / worldKm, i = s.inc * DEG;
  const x = r * Math.cos(th), w = -r * Math.sin(th);
  // The orbit tilts about the x axis by its inclination.
  return [x, w * Math.sin(i), w * Math.cos(i)];
}

// The dot's size in CSS px: larger moons show larger, 1.5 to 4.
export const dotPx = (s: Sat) => Math.min(4, Math.max(1.5, 1.5 + 2 * Math.log10(s.rKm / 200)));
