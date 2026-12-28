// The junctions of Brussels: their outlines. ../junctions.ts says who may drive through. Pure: no three.js here.
import { passesIn } from '../junctions.ts';
import type { Way } from '../sight.ts';

export { foul, grant, lineOf, passer } from '../junctions.ts';
export type { Pass, Passer } from '../junctions.ts';
/** The outline of each junction. A way waits where it comes in, and is through where it goes out. */
const AREAS = {
  /** Where the trams and the buses bend from avenue Fonsny to the covered street, over the cars, with the side street on the front. */
  bend: [[-61, 56], [-61, 68.4], [-43, 68.6], [-43, 76], [-22, 76], [-21, 58], [2, 53], [2, 40], [-7, 15.5], [-16.4, 15.5], [-16.4, 24], [-21, 24], [-28.5, 34], [-28.5, 45.5], [-34, 45.5], [-37, 55]],
  /** Where a bus comes out of its stop on the avenue, back into the lane of the cars. */
  stop: [[-19.5, 54], [-19.5, 64.5], [-0.6, 64.5], [-0.6, 54]],
  /** The side street in the middle of the avenue, where buses go over to the trams' tracks. */
  town: [[36, 45], [36, 53], [40, 60], [40, 75.4], [48, 76.2], [48, 81.6], [57.4, 81.6], [57.4, 76.2], [66, 75.4], [66, 60], [74, 53], [74, 45]],
  /** The end of the avenue, where the street through the viaduct begins. */
  argonne: [[148, 59.6], [148, 75.6], [152, 76.4], [156, 76.4], [174, 75.4], [174, 58], [168, 46], [161, 46], [160, 57.4], [153, 57.6]],
  /** Behind the viaduct: the second street with the trams, and the corner next to it. */
  corner: [[133.5, -87], [133.5, -76], [142, -74], [142, -44], [150, -44], [150, -58], [169, -58], [167.8, -66], [167.8, -74], [162, -84], [150, -84], [150, -97], [142, -97], [142, -87]],
  /** The end of the bus station's street. */
  hotel: [[-14, -183], [-14, -166], [2, -160], [6, -168], [3, -178], [-4, -183]],
  /** Behind the bus station: where the buses cross their own way, and the way of the cars. */
  city: [[100, -244], [100, -205], [112, -205], [122, -197], [150, -207], [150, -223], [128, -227], [122, -244]],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;
/** The junctions on a way, in turn. */
export const passesOf = (way: Way, wide: number) => passesIn(AREAS, way, wide);
