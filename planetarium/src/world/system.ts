// Earth and the Moon as one system: where the Moon stands, and its phase.
// Angles run round the ecliptic, east, from the scene's x axis: d = (cos a, 0, -sin a).
import { WORLDS } from './bodies.ts';

type V3 = [number, number, number];

// The Moon's mean distance in km, and its orbit's tilt to the ecliptic.
export const MOON_KM = 384400, INCL = 5.145 * Math.PI / 180;
// The sidereal and the synodic month, in days.
export const SIDEREAL = 27.321661, SYNODIC = 29.530589;
// A new moon: 2000-01-06 18:14 UTC.
const NEW0 = Date.UTC(2000, 0, 6, 18, 14);

// The Moon's age in days since the last new moon.
export const ageOf = (ms: number) => (((ms - NEW0) / 864e5) % SYNODIC + SYNODIC) % SYNODIC;
export const angleOf = (d: readonly number[]) => Math.atan2(-d[2], d[0]);

// The Sun stands still in the scene, so today's phase sets the start.
// sec is Earth's clock since then; the Moon moves on its sidereal month.
export const moonAngle = (sunAngle: number, ms: number, sec: number) =>
  sunAngle + 2 * Math.PI * ageOf(ms) / SYNODIC + 2 * Math.PI * sec / (SIDEREAL * 86400);

// The direction from Earth to the Moon on its tilted orbit.
export function moonDir(a: number): V3 {
  const x = Math.cos(a), z = -Math.sin(a);
  return [x, -z * Math.sin(INCL), z * Math.cos(INCL)];
}

// Each body's place and size with the focus at the origin, in the focus's radii.
export function placeSystem(focus: 'earth' | 'moon', d: readonly number[]) {
  const rE = WORLDS.earth.rKm, rM = WORLDS.moon.rKm, unit = focus === 'earth' ? rE : rM;
  const m = d.map(v => v * MOON_KM) as V3, o = focus === 'earth' ? [0, 0, 0] : m;
  const at = (p: readonly number[]) => p.map((v, i) => (v - o[i]) / unit) as V3;
  return { earth: { at: at([0, 0, 0]), scale: rE / unit }, moon: { at: at(m), scale: rM / unit } };
}
