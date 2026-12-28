// The lamps: arms on the city's posts, and slim battens under the roofs of both stations.
import { makeLamps } from '../../../../shared/diorama/lamps.js';
import { CylinderGeometry } from 'three';
import { street } from '../dims.ts';
import { BACK, INSIDE, STREET } from '../lamps.ts';
import type { StreetLamp } from '../lamps.ts';
import { WIRE } from '../wires.ts';
import { CUT, PARTS } from './grey.ts';
import { scene } from './world.ts';

/** The lamps: warm on the street and in the trench, and paler in the upper station. */
export const LAMPS = makeLamps({ scene, parts: PARTS, paleOver: 9.5, ground: CUT.ground });
/** An arm on a post, with its head. earth is true for a lamp that sinks with the earth. */
function arm({ post: [x, z], x: x1, y, z: z1, dx, dz }: StreetLamp, earth = false) {
  LAMPS.tube('black', [x, y - 0.5, z], [x + dx * 0.5, y + 0.02, z + dz * 0.5], 0.05, 0.045);
  LAMPS.tube('black', [x + dx * 0.5, y + 0.02, z + dz * 0.5], [x1 - dx * 0.3, y + 0.06, z1 - dz * 0.3], 0.045, 0.035);
  LAMPS.head(x1, y, z1, dx, dz, 'black', 1, earth);
}
/** Adds the arms, the heads and the faces. The wires' posts stand already; those behind the trench come with their lamps. */
export function lamps() {
  for (const l of STREET) arm(l);
  PARTS.into('earth', () => {
    for (const l of BACK) {
      const [x, z] = l.post, y = street(x, z);
      PARTS.add(new CylinderGeometry(0.085, 0.14, WIRE.post, 10).translate(x, y + WIRE.post / 2, z), 'black');
      PARTS.add(new CylinderGeometry(0.22, 0.24, 0.5, 10).translate(x, y + 0.25, z), 'black');
      arm(l, true);
    }
  });
  for (const { x, y, z, power } of INSIDE) LAMPS.head(x, y, z, 1, 0, 'steel', power);
  LAMPS.build();
}
