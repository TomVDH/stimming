// The crossings of the place: where people walk over a road, a cycle path or a tram track. Pure: no three.js here.
// The zebras are the map's. People cross the tram tracks at the ends of the platforms, as the map has it.
import type { Crossing } from '../../../shared/diorama/routes.js';
import type { Times } from '../crossings.ts';

/** The floors that people walk on.
 * square: the square, the tram platform beside it, and all pavements that join it. hall: the hall, the passage under the tracks, and the ground at the north entrance.
 * standB, standC: the two platforms between the tram tracks. east: the last tram platform, with the strip of trees. bus: the island of the bus station.
 * middle: the strip between the roads, west of the cycle path. centre: the paved part between the roads. southWest, south: the pavements on the front.
 * metro: the hall of the metro station. walkway: the bridge over the tracks. A platform of the trains is p and its number in PLATFORMS. */
export type FloorId = 'square' | 'hall' | 'standB' | 'standC' | 'east' | 'bus' | 'middle' | 'centre' | 'southWest' | 'south' | 'metro' | 'walkway' | `p${number}`;
export type Zebra = Crossing<FloorId>;
/** A wide zebra is several crossings side by side, so that people spread over it. */
export const ZEBRAS: Zebra[] = [
  { a: [123.8, 193.2], b: [123.8, 198.9], half: 3, ends: ['square', 'middle'] },
  { a: [123.5, 223.9], b: [123.5, 230.2], half: 3, ends: ['middle', 'southWest'] },
  ...([[160, 196.7, 204.9], [169, 197.4, 205.1], [178, 197.5, 205.1]] as const).map(([x, u, v]): Zebra => ({ a: [x, u], b: [x, v], half: 3, ends: ['square', 'centre'] })),
  ...([[164, 219.6, 229], [170, 219.5, 228.7], [176, 219.3, 228.6]] as const).map(([x, u, v]): Zebra => ({ a: [x, u], b: [x, v], half: 2.6, ends: ['centre', 'south'] })),
  { a: [140, 235.8], b: [147.1, 235.6], half: 1.5, ends: ['southWest', 'south'] },
  { a: [100.7, 71.7], b: [91.8, 71.6], half: 1.9, ends: ['square', 'bus'] },
  // Over the tram tracks: at the south ends of the platforms, then at the north ends.
  { a: [208, 171.2], b: [213.9, 170.2], half: 1, ends: ['square', 'standB'] }, { a: [215, 169.8], b: [222.6, 171.8], half: 1, ends: ['standB', 'standC'] }, { a: [223.4, 171.8], b: [229.2, 173], half: 1, ends: ['standC', 'east'] },
  { a: [220.7, 101.9], b: [226.2, 105.3], half: 1, ends: ['square', 'standB'] }, { a: [227, 105.4], b: [234.5, 107], half: 1, ends: ['standB', 'standC'] }, { a: [235.5, 107.2], b: [241.3, 108.4], half: 1, ends: ['standC', 'east'] },
];
/** Drivers must let people go here, so nobody waits long. */
export const WAITS: Times = { gap: 3, patience: 4, kept: 12, rest: 14 };
