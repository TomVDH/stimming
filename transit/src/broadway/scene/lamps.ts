// The lamps: arms on the city's posts, and slim battens under the roofs of both stations.
import { makeLamps } from '../../../../shared/diorama/lamps.js';
import { INSIDE, STREET } from '../lamps.ts';
import { PARTS } from './grey.ts';
import { scene } from './world.ts';

/** The lamps: warm on the street and in the trench, and paler in the upper station. */
export const LAMPS = makeLamps({ scene, parts: PARTS, paleOver: 9.5 });
/** Adds the arms, the heads and the faces. */
export function lamps() {
  for (const { post: [x, z], x: x1, y, z: z1, dx, dz } of STREET) {
    LAMPS.tube('black', [x, y - 0.5, z], [x + dx * 0.5, y + 0.02, z + dz * 0.5], 0.05, 0.045);
    LAMPS.tube('black', [x + dx * 0.5, y + 0.02, z + dz * 0.5], [x1 - dx * 0.3, y + 0.06, z1 - dz * 0.3], 0.045, 0.035);
    LAMPS.head(x1, y, z1, dx, dz, 'black');
  }
  for (const { x, y, z, power } of INSIDE) LAMPS.head(x, y, z, 1, 0, 'steel', power);
  LAMPS.build();
}
