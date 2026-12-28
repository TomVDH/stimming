// The parked cars, on the shelf beside the old station and beside the pier. The rows are a guess: they follow each car park's longest side. Pure: no three.js here.
import type { CarKind } from '../../../shared/vehicles/sizes.js';
import { within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { ROAD, street, YARD } from './dims.ts';
import { LOTS } from './map.ts';

const chance = (i: number, k: number) => { const s = Math.sin(i * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); };
/** The kinds that park here. The first ones are the most common. */
export const PARKS = ['suv', 'sedan', 'pickup', 'hatch'] as const satisfies readonly CarKind[];
/** Where a car stands: its middle, the height of the road, the unit vector of its way, and its paint from 0 to 1. */
export interface Parked { x: number; y: number; z: number; dx: number; dz: number; kind: (typeof PARKS)[number]; paint: number }
/** A bay is this wide, and two rows with the way between them are this deep. */
const BAY = 2.75, ROWS = 16.6, FULL = 0.72;
/** All bays of a car park: rows along its longest side, with a way between each two. */
export const BAYS: Parked[] = LOTS.flatMap((lot, k) => {
  const [a, b] = lot.map((p, i) => [p, lot[(i + 1) % lot.length]] as const).sort((p, q) => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]))[0];
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Point = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], out: Parked[] = [];
  for (let r = -12; r < 12; r++) for (let c = -30; c < 30; c++) {
    const near = ((r % 2) + 2) % 2, off = Math.floor(r / 2) * ROWS + (near ? 6.8 : 1.5), x = a[0] + u[0] * c * BAY - u[1] * off, z = a[1] + u[1] * c * BAY + u[0] * off;
    const corners = [[-2.7, -1.3], [2.7, -1.3], [2.7, 1.3], [-2.7, 1.3]].map(([p, q]): Point => [x - u[1] * p + u[0] * q, z + u[0] * p + u[1] * q]);
    if (!corners.every(p => within(p, lot))) continue;
    // Most drive in with their front to the end of the bay.
    const i = r + 40 * k, d = chance(i, c + 90) < 0.75 === !!near ? 1 : -1;
    out.push({ x, z, y: (k ? YARD : street(x, z)) + ROAD, dx: -u[1] * d, dz: u[0] * d, kind: PARKS[Math.floor(chance(i, c + 20) ** 1.3 * PARKS.length)], paint: chance(i, c + 50) });
  }
  return out;
});
/** The cars in them. */
export const PARKED = BAYS.filter((_, i) => chance(i, 7) < FULL);
