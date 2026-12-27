// The lamps: posts whose heads come on at dusk, and strips of light on the ceilings, which always burn.
import { BufferAttribute, Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import type { MeshStandardMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeLamps } from '../../../../shared/diorama/lamps.js';
import { POSTS, STRIPS } from '../lamps.ts';
import { OFFICES } from './buildings.ts';
import { CUT, PARTS } from './grey.ts';
import { scene } from './world.ts';

/** The posts' lamps. Those of the platforms hang higher than all others, and are paler. */
export const LAMPS = makeLamps({ scene, parts: PARTS, paleOver: 10.6 });
/** The strips' light on the screen, by day. */
const BRIGHT = 2.6, strips = new MeshBasicMaterial(), WHITE = new Color(1, 0.94, 0.84), YELLOW = new Color(1, 0.74, 0.34);
/** The lit panes of the tower. They sink with it, and are out of sight by day. */
let offices: Mesh<ReturnType<typeof mergeGeometries>, MeshStandardMaterial> | null = null;
function light() {
  const g = mergeGeometries(OFFICES), m = CUT.paint('back');
  g.setAttribute('color', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  // The bare wall and a dressed one would share a shader without a name of its own.
  m.customProgramCacheKey = () => 'offices';
  offices = new Mesh(g, m);
  offices.visible = false;
  scene.add(offices);
}
/** Adds the posts, the arms, the heads and the strips. */
export function lamps() {
  for (const { x, z, foot, high, ways, reach, power, tone } of POSTS) {
    const y = foot + high;
    LAMPS.tube(tone, [x, foot, z], [x, y + 0.1, z], high > 6 ? 0.12 : 0.07, 0.055);
    for (const [dx, dz] of ways) {
      LAMPS.tube(tone, [x, y - 0.1, z], [x + dx * (reach - 0.35), y + 0.04, z + dz * (reach - 0.35)], 0.04, 0.032);
      LAMPS.head(x + dx * reach, y, z + dz * reach, dx, dz, tone, power);
    }
  }
  LAMPS.build();
  light();
  // A strip shows its light side only, so the cutaway leaves no strips in the air for an eye over them.
  const mesh = new InstancedMesh(new PlaneGeometry(1, 0.16).rotateX(Math.PI / 2), strips, STRIPS.length), m = new Matrix4(), size = new Vector3();
  STRIPS.forEach(({ x, y, z, long, across, warm }, i) => {
    mesh.setMatrixAt(i, m.makeRotationY(across ? Math.PI / 2 : 0).scale(size.set(long, 1, warm ? 2 : 1)).setPosition(x, y, z));
    mesh.setColorAt(i, warm ? YELLOW : WHITE);
  });
  mesh.frustumCulled = false;
  scene.add(mesh);
}
/** Lights them. k is the lamps' light, and exposure the camera's: at night it is longer. */
export function shine(k: number, exposure: number) {
  LAMPS.shine(k);
  strips.color.setScalar(BRIGHT / exposure);
  if (offices) { offices.visible = k > 0.02; offices.material.emissive.setRGB(0.18 * k, 0.143 * k, 0.09 * k); }
}
