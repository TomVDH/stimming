// The crossings: over the slanted road, over the lanes of the bus station, and over the streets. Who may go is in ../crossings.ts. Pure: no three.js here.
// Where they lie is a guess, but for the four over the streets, which are on the map.
import { BEHIND } from '../../../shared/diorama/crowd.js';
import type { Crossing } from '../../../shared/diorama/routes.js';
import { paintOf as kerbs } from '../crossings.ts';
import type { Point } from '../lines.ts';
import { BUSES, SLANT_AT, stops, STREET } from './dims.ts';

/** The floors that people walk on. hall holds the square too, and yard the ground from the slanted road round to the front of the bus station.
 * A platform is p and its number from the city side, and a stop of a bus is s and its number from the left. */
export type FloorId = 'hall' | 'yard' | 'bikes' | 'isle' | 'town' | 'west' | `p${number}` | `s${number}`;
const { x: PX, z: PZ, dx: DX, dz: DZ } = SLANT_AT, HALF = 1.3;
/** A point beside the slanted road at height z, off metres to the right of the way down. */
const beside = (z: number, off: number): Point => { const t = (z - PZ) / DZ; return [PX + t * DX - off * DZ, z + off * DX]; };
/** The point of a stop at s metres from its middle to its upper end. */
const onStop = (i: number, s: number): Point => { const [x, z] = stops()[i]; return [x + s * Math.cos(BUSES.turn), z + s * Math.sin(BUSES.turn)]; };
const [TOP, FRONT] = BUSES.lane, END = 6.7;
type Zebra = Crossing<FloorId>;
/** The stops with a crossing to the station. Before the ones between them buses turn, so people reach those along the front. */
export const NEAR = [0, 1, 2, 3, 4, 5, 6, 7, 15, 16], ROUND = [7, 8, 9, 10, 11, 12, 13, 14];
export const ZEBRAS: Zebra[] = [
  // Over the slanted road and the cycle path beside it.
  ...[-6, 34].map((z): Zebra => ({ a: beside(z, -3.5 - BEHIND), b: beside(z, 5.5 + BEHIND), half: HALF, ends: ['hall', 'yard'] })),
  ...NEAR.map((i): Zebra => { const b = onStop(i, END); return { a: [b[0], TOP - BEHIND - 0.1], b, half: 1, ends: [i > 9 ? 'hall' : 'yard', `s${i}`] }; }),
  ...ROUND.map((i): Zebra => { const a = onStop(i, -END); return { a, b: [a[0], FRONT + BEHIND], half: 1, ends: [`s${i}`, 'yard'] }; }),
  // Over the station street, and on over the street to the town. These four are on the map.
  { a: [-28, -84.1], b: [-28, -93.2], half: 1.6, ends: ['hall', 'isle'] },
  { a: [-25.9, -104.8], b: [-32.1, -110.6], half: 1.6, ends: ['isle', 'town'] },
  // Over the two streets by the monument.
  { a: [-83.4, -78.1], b: [-83.4, -86.9], half: 1.6, ends: ['hall', 'town'] },
  { a: [-84.3, -91.8], b: [-89, -99], half: 1.6, ends: ['town', 'west'] },
];
/** The height of the paint on a road. */
export const PAINT = STREET.road + 0.03;
/** The two ends of the paint on a crossing: from kerb to kerb, and not on the cycle path beside the slanted road. */
export function paintOf(i: number): [Point, Point] {
  const [p, q] = kerbs(ZEBRAS[i]), long = Math.hypot(q[0] - p[0], q[1] - p[1]), k = 6.6 / long;
  return i < 2 ? [p, [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]] : [p, q];
}
