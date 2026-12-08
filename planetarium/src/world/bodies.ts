// The worlds: true sizes, shapes, tilts and turns.
// Sources: NASA planetary fact sheets (nssdc.gsfc.nasa.gov/planetary/factsheet).
// Saturn's day is Mankovich and others (2019), from its ring waves.
// Uranus's day is Lamy and others (2025), from its aurorae.
// Jupiter's radii are Wikipedia's: 71,488 km by 66,842 km.
// Distances are the semi-major axes Wikipedia gives.

export type WorldId = 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto' | 'moon' | 'titan' | 'phobos' | 'io' | 'europa' | 'ganymede' | 'callisto' | 'rhea' | 'dione' | 'enceladus' | 'triton' | 'mimas' | 'charon' | 'kelt9b' | 'tres2b' | 'ltt9779b' | 'wasp12b';

export interface World {
  id: WorldId;
  name: string;
  // The tray group; inside a group the order runs out from the Sun.
  group: string;
  // The tray and bar colour.
  colour: string;
  // Equatorial radius in km.
  rKm: number;
  // Polar radius over equatorial radius.
  flat: number;
  // Axial tilt to the orbit, in degrees.
  tilt: number;
  // Sidereal day in hours; a negative day turns backward.
  dayH: number;
  // Mean distance from its star, in AU: the Sun, or a far world's own.
  au: number;
  // A moon names its world; it is a sub-view, never a tray entry.
  parent?: WorldId;
}

export const WORLDS: Record<WorldId, World> = {
  // Mercury turns three times in two of its years: 58.646 d.
  mercury: { id: 'mercury', name: 'Mercury', group: 'Rocky', colour: 'oklch(0.74 0.02 70)', rKm: 2439.7, flat: 1, tilt: 0.034, dayH: 1407.5, au: 0.387098 },
  // Venus turns with its cloud tops: they lap it backward in 4.45 days.
  // The ground under them turns in 243 days; the card says so.
  venus: { id: 'venus', name: 'Venus', group: 'Rocky', colour: 'oklch(0.9 0.05 90)', rKm: 6051.8, flat: 1, tilt: 2.64, dayH: -106.85, au: 0.723 },
  earth: { id: 'earth', name: 'Earth', group: 'Rocky', colour: 'oklch(0.74 0.1 240)', rKm: 6378.137, flat: 0.99665, tilt: 23.44, dayH: 23.9345, au: 1 },
  // Mars: MOLA's radii, 3,396.2 km by 3,376.2 km.
  mars: { id: 'mars', name: 'Mars', group: 'Rocky', colour: 'oklch(0.7 0.13 42)', rKm: 3396.2, flat: 0.99411, tilt: 25.19, dayH: 24.6229, au: 1.52368 },
  jupiter: { id: 'jupiter', name: 'Jupiter', group: 'Giants', colour: 'oklch(0.82 0.09 60)', rKm: 71488, flat: 0.93501, tilt: 3.13, dayH: 9.925, au: 5.204 },
  saturn: { id: 'saturn', name: 'Saturn', group: 'Giants', colour: 'oklch(0.86 0.08 85)', rKm: 60268, flat: 0.90204, tilt: 26.73, dayH: 10.5606, au: 9.583 },
  // Uranus lies on its side. The tilt is the IAU north pole's.
  // The day runs backward about it, so the spin leans 97.77 degrees.
  uranus: { id: 'uranus', name: 'Uranus', group: 'Ice giants', colour: 'oklch(0.85 0.06 205)', rKm: 25559, flat: 0.97707, tilt: 82.23, dayH: -17.247864, au: 19.191 },
  // Neptune: 24,764 km by 24,341 km; the day is 16 h 6 min 36 s.
  neptune: { id: 'neptune', name: 'Neptune', group: 'Ice giants', colour: 'oklch(0.68 0.1 250)', rKm: 24764, flat: 0.98292, tilt: 28.32, dayH: 16.11, au: 30.07 },
  // Pluto: a dwarf on its side; its IAU north pole leans 57.47 degrees.
  // The day runs backward about it: 6.387 d (153.29 h).
  pluto: { id: 'pluto', name: 'Pluto', group: 'Dwarfs', colour: 'oklch(0.8 0.05 60)', rKm: 1188.3, flat: 1, tilt: 57.47, dayH: -153.2935, au: 39.482 },
  // The Moon's day is its sidereal month; its tilt is to the ecliptic.
  moon: { id: 'moon', name: 'Moon', group: 'Rocky', colour: 'oklch(0.86 0.01 90)', rKm: 1738.1, flat: 0.99879, tilt: 1.54, dayH: 655.72, au: 1, parent: 'earth' },
  // Titan keeps one face to Saturn: its day is its orbit.
  // Its axis is Saturn's, within 0.35 degrees.
  titan: { id: 'titan', name: 'Titan', group: 'Giants', colour: 'oklch(0.8 0.1 70)', rKm: 2575.1, flat: 0.9997, tilt: 26.73, dayH: 382.69, au: 9.583, parent: 'saturn' },
  // Phobos keeps one face to Mars, its long axis toward it.
  // Its radii are 12.95, 11.30 and 9.16 km: the long one stands here.
  // The shape lives in phobos.ts; its axis is Mars's, within 1.1 degrees.
  phobos: { id: 'phobos', name: 'Phobos', group: 'Rocky', colour: 'oklch(0.62 0.02 55)', rKm: 12.95, flat: 0.70734, tilt: 25.19, dayH: 7.65385, au: 1.52368, parent: 'mars' },
  // Io keeps one face to Jupiter; its axis is Jupiter's, within 0.05 degrees.
  // Its radii are 1,829.4, 1,819.4 and 1,815.7 km: the equator's mean stands here.
  io: { id: 'io', name: 'Io', group: 'Giants', colour: 'oklch(0.86 0.1 95)', rKm: 1824.4, flat: 0.99523, tilt: 3.13, dayH: 42.45931, au: 5.204, parent: 'jupiter' },
  // Europa keeps one face to Jupiter; its axis is Jupiter's, within 0.1 degrees.
  // Its radii are 1,562.6, 1,560.3 and 1,559.5 km: the equator's mean stands here.
  europa: { id: 'europa', name: 'Europa', group: 'Giants', colour: 'oklch(0.92 0.03 80)', rKm: 1561.45, flat: 0.99875, tilt: 3.13, dayH: 85.22834, au: 5.204, parent: 'jupiter' },
  // Ganymede keeps one face to Jupiter; its axis is Jupiter's, within 0.1 degrees.
  // Its radii are 2,635.7, 2,632.4 and 2,629.3 km: the equator's mean stands here.
  ganymede: { id: 'ganymede', name: 'Ganymede', group: 'Giants', colour: 'oklch(0.76 0.025 75)', rKm: 2634.06, flat: 0.99817, tilt: 3.13, dayH: 171.709271, au: 5.204, parent: 'jupiter' },
  // Callisto keeps one face to Jupiter; its axis is Jupiter's, within 1 degree.
  // Its mean radius is Wikipedia's 2,410.3 km; no flattening is measured.
  callisto: { id: 'callisto', name: 'Callisto', group: 'Giants', colour: 'oklch(0.58 0.02 70)', rKm: 2410.3, flat: 1, tilt: 3.13, dayH: 400.5364416, au: 5.204, parent: 'jupiter' },
  // Rhea keeps one face to Saturn; its axis is Saturn's, within 0.35 degrees.
  // Its radii are 765.7, 763.6 and 762.9 km: the equator's mean stands here.
  rhea: { id: 'rhea', name: 'Rhea', group: 'Giants', colour: 'oklch(0.86 0.01 90)', rKm: 764.64, flat: 0.99767, tilt: 26.73, dayH: 108.437088, au: 9.583, parent: 'saturn' },
  // Dione keeps one face to Saturn; its axis is Saturn's, within 0.03 degrees.
  // Its radii are 563.5, 561.3 and 559.5 km: the equator's mean stands here.
  dione: { id: 'dione', name: 'Dione', group: 'Giants', colour: 'oklch(0.88 0.01 90)', rKm: 562.365, flat: 0.99487, tilt: 26.73, dayH: 65.685984, au: 9.583, parent: 'saturn' },
  // Enceladus keeps one face to Saturn; its axis is Saturn's, within 0.05 degrees.
  // Its diameters are 512.42, 502.78 and 497.26 km: the equator's mean stands here.
  enceladus: { id: 'enceladus', name: 'Enceladus', group: 'Giants', colour: 'oklch(0.97 0.01 220)', rKm: 253.8, flat: 0.97963, tilt: 26.73, dayH: 32.885232, au: 9.583, parent: 'saturn' },
  // Charon keeps one face to Pluto, and each keeps one to the other. Its orbit runs in Pluto's equator, the way Pluto turns, which is backward here.
  charon: { id: 'charon', name: 'Charon', group: 'Dwarfs', colour: 'oklch(0.74 0.02 60)', rKm: 606, flat: 1, tilt: 57.47, dayH: -153.29330, au: 39.482, parent: 'pluto' },
  // Mimas keeps one face to Saturn; its axis is Saturn's.
  // Its radii are 206.6, 195.7 and 190.5 km: the equator's mean stands here.
  mimas: { id: 'mimas', name: 'Mimas', group: 'Giants', colour: 'oklch(0.9 0.004 230)', rKm: 201.165, flat: 0.94686, tilt: 26.73, dayH: 22.618127, au: 9.583, parent: 'saturn' },
  // Triton keeps one face to Neptune and runs backward round it. Its axis is drawn as Neptune's.
  // Its radii are 1,354.6, 1,352.8 and 1,352.4 km: the equator's mean stands here.
  triton: { id: 'triton', name: 'Triton', group: 'Ice giants', colour: 'oklch(0.86 0.03 20)', rKm: 1353.7, flat: 0.99948, tilt: 28.32, dayH: -141.04450, au: 30.07, parent: 'neptune' },
  // Far worlds: the NASA Exoplanet Archive's composite table, December 2026.
  // A world locked to its star turns once a year; its tilt is taken as 0.
  kelt9b: { id: 'kelt9b', name: 'KELT-9b', group: 'Far worlds', colour: 'oklch(0.8 0.13 55)', rKm: 138409, flat: 1, tilt: 0, dayH: 35.547, au: 0.03368 },
  tres2b: { id: 'tres2b', name: 'TrES-2b', group: 'Far worlds', colour: 'oklch(0.45 0.08 35)', rKm: 97229, flat: 1, tilt: 0, dayH: 59.295, au: 0.03568 },
  ltt9779b: { id: 'ltt9779b', name: 'LTT 9779b', group: 'Far worlds', colour: 'oklch(0.93 0.02 250)', rKm: 30105, flat: 1, tilt: 0, dayH: 19.0092, au: 0.01679 },
  wasp12b: { id: 'wasp12b', name: 'WASP-12b', group: 'Far worlds', colour: 'oklch(0.62 0.14 42)', rKm: 140482, flat: 1, tilt: 0, dayH: 26.19405, au: 0.0234 },
};

// The tray order; [ and ] step through it.
export const ORDER: WorldId[] = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'kelt9b', 'tres2b', 'ltt9779b', 'wasp12b'];

export const isWorld = (v: string | null): v is WorldId => v !== null && v in WORLDS;

// Each world's moons, in order out from it.
export const MOONS: Partial<Record<WorldId, WorldId[]>> = { earth: ['moon'], mars: ['phobos'], jupiter: ['io', 'europa', 'ganymede', 'callisto'], saturn: ['mimas', 'enceladus', 'dione', 'rhea', 'titan'], neptune: ['triton'], pluto: ['charon'] };
// The tray entry a body sits under: a moon's world, or itself.
export const homeOf = (id: WorldId): WorldId => WORLDS[id].parent ?? id;

// The tilt leans this far round from the eye's side, in degrees.
// Saturn's rings then open about 20 degrees on the full view.
export const TILT_AZ = 40.5;

// The world's axis in space: tilted, then leaned round toward the eye.
export function axisOf(world: World): [number, number, number] {
  const e = world.tilt * Math.PI / 180, a = TILT_AZ * Math.PI / 180;
  return [Math.sin(e) * Math.sin(a), Math.cos(e), Math.sin(e) * Math.cos(a)];
}
