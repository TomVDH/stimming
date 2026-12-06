// The worlds: true sizes, shapes, tilts and turns.
// Sources: NASA planetary fact sheets (nssdc.gsfc.nasa.gov/planetary/factsheet).
// Saturn's day is Mankovich and others (2019), from its ring waves.
// Distances are the semi-major axes Wikipedia gives.

export type WorldId = 'earth' | 'saturn';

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
  // Mean distance from the Sun, in AU.
  au: number;
}

export const WORLDS: Record<WorldId, World> = {
  earth: { id: 'earth', name: 'Earth', group: 'Rocky', colour: 'oklch(0.74 0.1 240)', rKm: 6378.137, flat: 0.99665, tilt: 23.44, dayH: 23.9345, au: 1 },
  saturn: { id: 'saturn', name: 'Saturn', group: 'Giants', colour: 'oklch(0.86 0.08 85)', rKm: 60268, flat: 0.90204, tilt: 26.73, dayH: 10.5606, au: 9.583 },
};

// The tray order; [ and ] step through it.
export const ORDER: WorldId[] = ['earth', 'saturn'];

export const isWorld = (v: string | null): v is WorldId => v !== null && v in WORLDS;
