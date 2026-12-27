// The lamps: posts with two slim heads, which come on at dusk, and strips of light on the ceilings, which always burn.
import { BoxGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Vector3 } from 'three';
import { makeLamps } from '../../../../shared/diorama/lamps.js';
import { DECK } from '../dims.ts';
import { POSTS, STRIPS } from '../lamps.ts';
import { PARTS } from './grey.ts';
import { scene } from './world.ts';

/** The posts' lamps: warm on the ground, and paler on the platforms. */
export const LAMPS = makeLamps({ scene, parts: PARTS, paleOver: DECK.platform });
/** The strips' light on the screen, by day. */
const BRIGHT = 2.6, strips = new MeshBasicMaterial();
/** Adds the posts, the arms, the heads and the strips. */
export function lamps() {
  for (const { x, z, foot, high, dx, dz, reach, power, tone } of POSTS) {
    const y = foot + high;
    LAMPS.tube(tone, [x, foot, z], [x, y - 0.1, z], high > 6 ? 0.1 : 0.07, 0.05);
    for (const s of [-1, 1]) {
      LAMPS.tube(tone, [x, y - 0.12, z], [x + s * dx * (reach - 0.35), y + 0.04, z + s * dz * (reach - 0.35)], 0.035, 0.03);
      LAMPS.head(x + s * dx * reach, y, z + s * dz * reach, s * dx, s * dz, tone, power);
    }
  }
  LAMPS.build();
  const mesh = new InstancedMesh(new BoxGeometry(1, 0.05, 0.16), strips, STRIPS.length), m = new Matrix4(), size = new Vector3();
  STRIPS.forEach(({ x, y, z, long, turn }, i) => mesh.setMatrixAt(i, m.makeRotationY(-turn).scale(size.set(long, 1, 1)).setPosition(x, y, z)));
  mesh.frustumCulled = false;
  scene.add(mesh);
}
/** Lights them. k is the lamps' light, and exposure the camera's: at night it is longer. */
export function shine(k: number, exposure: number) {
  LAMPS.shine(k);
  strips.color.setRGB(BRIGHT / exposure, BRIGHT * 0.9 / exposure, BRIGHT * 0.74 / exposure);
}
