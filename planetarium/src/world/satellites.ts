// Moons shown as points: true orbits, sizes and periods, each at today's place along its orbit.
// Source: JPL Solar System Dynamics, planetary satellite mean elements and physical parameters.
// Tom, 2026-12-07: 'can these moons be placed on accurate realistic distances from their parent', then 'Go to all'.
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
  // The angle along the orbit at time 0, in radians; syncPhases() sets it from L0.
  at0: number;
  // The mean longitude at J2000, in degrees: JPL's node + periapsis + mean anomaly, Laplace plane.
  L0?: number;
};

export const SATS: Partial<Record<WorldId, Sat[]>> = {
  // Mars's two moons: Wikipedia, December 2026.
  mars: [
    { name: 'Phobos', aKm: 9375, rKm: 11.08, days: 0.31891023, inc: 1.093, albedo: 0.071, at0: 0.8, L0: 215.2 },
    { name: 'Deimos', aKm: 23458, rKm: 6.27, days: 1.26244, inc: 0.93, albedo: 0.068, at0: 2.6, L0: 259.3 },
  ],
  // Jupiter's four big moons: JPL; the periods are Wikipedia's sidereal ones.
  jupiter: [
    { name: 'Io', aKm: 421800, rKm: 1821.5, days: 1.769137786, inc: 0.036, albedo: 0.63, at0: 1.0, L0: 20.0 },
    { name: 'Europa', aKm: 671100, rKm: 1560.8, days: 3.551181, inc: 0.466, albedo: 0.67, at0: 3.4, L0: 214.4 },
    { name: 'Ganymede', aKm: 1070400, rKm: 2631.2, days: 7.15455296, inc: 0.177, albedo: 0.43, at0: 5.1, L0: 221.6 },
    { name: 'Callisto', aKm: 1882700, rKm: 2410.3, days: 16.6890184, inc: 0.192, albedo: 0.17, at0: 2.3, L0: 80.3 },
  ],
  saturn: [
    { name: 'Mimas', aKm: 185539, rKm: 198.2, days: 0.942422, inc: 1.574, albedo: 0.962, at0: 0.4, L0: 141.9 },
    { name: 'Enceladus', aKm: 237948, rKm: 252.1, days: 1.370218, inc: 0.009, albedo: 1.375, at0: 2.1, L0: 176.5 },
    { name: 'Tethys', aKm: 294619, rKm: 531.1, days: 1.887802, inc: 1.12, albedo: 1.229, at0: 4.0, L0: 248.3 },
    { name: 'Dione', aKm: 377396, rKm: 561.4, days: 2.736915, inc: 0.019, albedo: 0.998, at0: 5.5, L0: 328.0 },
    { name: 'Rhea', aKm: 527108, rKm: 763.8, days: 4.518212, inc: 0.345, albedo: 0.949, at0: 1.2, L0: 209.5 },
    { name: 'Titan', aKm: 1221870, rKm: 2574.7, days: 15.945421, inc: 0.349, albedo: 0.22, at0: 3.3, L0: 168.6 },
    // Iapetus: one face dark, one bright; the mean stands in.
    { name: 'Iapetus', aKm: 3560820, rKm: 734.5, days: 79.3215, inc: 15.47, albedo: 0.3, at0: 5.0, L0: 55.8 },
  ],
  // Pluto's Charon: Wikipedia and JPL, December 2026. It orbits in Pluto's equator, the way Pluto turns: backward in this frame, so the inclination is 180°.
  pluto: [
    { name: 'Charon', aKm: 19596, rKm: 606, days: 6.387221, inc: 180, albedo: 0.38, at0: 0.6, L0: 304.1 },
  ],
  // Neptune's Triton: Wikipedia and JPL, December 2026. Its orbit runs backward: the inclination, 156.9° to Neptune's equator, is past 90°.
  neptune: [
    { name: 'Triton', aKm: 354800, rKm: 1353.4, days: 5.876854, inc: 156.885, albedo: 0.76, at0: 3.1, L0: 240.7 },
  ],
};

const DEG = Math.PI / 180;

// Each world's orbit round the Sun at J2000, for its longitude today.
// [L, dL per century, perihelion, its drift per century, e], in degrees: JPL's Keplerian elements, 1800 to 2050 (Standish).
const ORBITS: Partial<Record<WorldId, [number, number, number, number, number]>> = {
  mars: [-4.55343205, 19140.30268499, -23.94362959, 0.44441088, 0.0933941],
  jupiter: [34.39644051, 3034.74612775, 14.72847983, 0.21252668, 0.04838624],
  saturn: [49.95424423, 1222.49362201, 92.59887831, -0.41897216, 0.05386179],
  pluto: [238.92903833, 145.20780515, 224.06891629, -0.04062942, 0.2488273],
  neptune: [-55.12002969, 218.45945325, 44.96476227, -0.32241464, 0.00859048],
};
const J2000 = Date.UTC(2000, 0, 1, 12);

// The world's heliocentric ecliptic longitude at ms, in degrees.
function sunLongitude(o: [number, number, number, number, number], d: number) {
  const T = d / 36525, L = o[0] + o[1] * T, w = o[2] + o[3] * T, e = o[4];
  const M = ((L - w) % 360) * DEG;
  let E = M;
  for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const v = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  return v / DEG + w;
}

// Sets each moon's start to today's place, seen against its world's Sun line.
// sun: the Sun's direction in the world's own frame, y its axis.
// The moon's angle from the Sun, in the ecliptic, carries over: a few degrees' error.
export function syncPhases(world: WorldId, sun: [number, number, number], ms: number) {
  const o = ORBITS[world];
  if (!o) return;
  const d = (ms - J2000) / 864e5;
  // From the world, the Sun stands opposite the world's own longitude.
  const sunFrom = sunLongitude(o, d) + 180;
  const sunA = Math.atan2(-sun[2], sun[0]);
  for (const s of SATS[world] ?? []) {
    if (s.L0 === undefined) continue;
    const lon = s.L0 + 360 * d / s.days;
    // A backward orbit (past 90°) turns the other way on the scene's angle: Triton.
    s.at0 = s.inc > 90 ? -(sunA + (lon - sunFrom) * DEG) : sunA + (lon - sunFrom) * DEG;
  }
}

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
