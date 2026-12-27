// The crossings of the place, most of them where the map has them. Pure: no three.js here.
// One is left out: before the station the map crosses the avenue and the trams in 19 m with no place to wait, and people never found a gap there.
// On the map lines cross the road from kerb to kerb. Here people stand a step behind each kerb.
import type { Crossing } from '../../../shared/diorama/routes.js';
import type { Times } from '../crossings.ts';

/** The floors that people walk on.
 * station: the hall at street level with the pavement round it. isle: the strip between the two bus lanes. south: the platform of the trams to the south, with the strip on to the crossing.
 * front: the platform of the trams to the north, the covered street beside it and the square on avenue Fonsny. mid and thin: the strips in the avenue. near, far and corner: the pavements on the front.
 * north: the square behind the station. back: the other side of the street there. under: the ticket hall. The two levels below it have a high half and a low one.
 * A platform of the trains is p and its number in PLATFORMS. */
export type FloorId = 'station' | 'isle' | 'south' | 'front' | 'mid' | 'thin' | 'near' | 'far' | 'corner' | 'north' | 'back' | 'under' | 'upperMetro' | 'upperTram' | 'lowerMetro' | 'lowerTram' | `p${number}`;
export type Zebra = Crossing<FloorId>;
const HALF = 1.6;
export const ZEBRAS: Zebra[] = [
  // Through the covered street at its open end: over the bus lane, over the other one, then over the trams.
  { a: [-34.1, 23.2], b: [-27.0, 23.3], half: HALF, ends: ['station', 'isle'] },
  { a: [-21.6, 23.4], b: [-16.15, 23.4], half: 1.2, ends: ['isle', 'south'] },
  { a: [-16.15, 23.4], b: [-7.3, 23.6], half: 1.2, ends: ['south', 'front'] },
  // And at the other end of the platforms.
  { a: [-32.9, -42.6], b: [-24.0, -42.5], half: 1.2, ends: ['station', 'isle'] },
  { a: [-20.6, -42.4], b: [-14.4, -42.4], half: 1, ends: ['isle', 'south'] },
  { a: [-13.9, -42.4], b: [-6.7, -42.3], half: 1, ends: ['south', 'front'] },
  // Over the trams beside the square, in two places.
  { a: [-3.6, 52.9], b: [4.5, 42.1], half: HALF, ends: ['mid', 'front'] },
  { a: [44.1, 44.7], b: [44, 53.2], half: HALF, ends: ['front', 'mid'] },
  // Over avenue Fonsny: in one go in the middle, and by the thin strip near the bend.
  { a: [44.5, 57.3], b: [44.4, 75.3], half: HALF, ends: ['mid', 'near'] },
  { a: [-5.8, 53.4], b: [-5.9, 66.9], half: HALF, ends: ['mid', 'thin'] },
  { a: [-13.2, 66.9], b: [-13.2, 74.3], half: HALF, ends: ['thin', 'near'] },
  // Over the side streets on the front.
  { a: [47.8, 78.9], b: [57.2, 79], half: 1, ends: ['near', 'far'] },
  { a: [-36.8, 77.4], b: [-29.6, 77.8], half: 1, ends: ['corner', 'near'] },
  // Behind the station.
  { a: [24.2, -113.2], b: [28.9, -121.4], half: HALF, ends: ['north', 'back'] },
  { a: [-2.2, -142.2], b: [6, -146.8], half: HALF, ends: ['north', 'back'] },
  { a: [135, -75.6], b: [137.8, -85.3], half: HALF, ends: ['north', 'back'] },
];
/** Those who drive must let people go here, so nobody waits long. */
export const WAITS: Times = { gap: 3, patience: 4, kept: 14, rest: 18 };
