// The lost cat, in the window over the door. It turns slowly to the camera.
import { Group, Mesh, MeshStandardMaterial, Vector3, type Object3D, type Texture } from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ok } from '../color.ts';
import { OPENINGS, SASH } from './flat.ts';
import { facing, turner } from './gaze.ts';

/** tall: metres. deep: the share of its depth that stays. x: metres off the window's middle.
 *  head: the share of the head's own swing that the body takes up.
 *  glow: street light on its eyes and chest. */
const CAT = { tall: .47, deep: .46, x: -.05, head: .5, glow: .3 };
const STREET = ok(.88, .035, 75);

export interface Cat {
  /** Turns the cat to an eye. True while it still turns. */
  watch(eye: Vector3, dt: number): boolean;
}

/** Puts the cat on its sill when the model arrives. still: it does not turn. */
export async function sillCat(to: Object3D, still: boolean, late: () => void): Promise<Cat> {
  const { scene } = await new GLTFLoader().loadAsync('./cat.glb');
  scene.updateMatrixWorld(true);
  const points: Vector3[] = [], p = new Vector3();
  scene.traverse(o => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const { map, transparent } = m.material as MeshStandardMaterial;
    m.material = new MeshStandardMaterial({ map: map as Texture, roughness: .85, transparent, depthWrite: !transparent, side: 2,
      emissive: STREET, emissiveMap: map as Texture, emissiveIntensity: CAT.glow });
    m.receiveShadow = true;
    // The whiskers may touch the glass.
    if (transparent) return;
    const at = m.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) points.push(p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld).clone());
  });
  const span = (k: 'x' | 'y' | 'z') => { const all = points.map(v => v[k]); return [Math.min(...all), Math.max(...all)]; };
  const [x0, x1] = span('x'), [y0, y1] = span('y'), [z0, z1] = span('z'), k = CAT.tall / (y1 - y0);
  const open = OPENINGS.find(o => o.sill === 'cat')!, cat = new Group(), seat = new Group();
  scene.position.set(-(x0 + x1) / 2, -y0, -(z0 + z1) / 2);
  seat.add(scene);
  cat.add(seat);
  cat.scale.set(k, k, k * CAT.deep);
  cat.position.set(open.x + CAT.x, open.y[0] + .085, -SASH - .015);
  // The head is the part that reaches farthest to +x.
  const ends = points.filter(v => v.x > x1 - (x1 - x0) * .2), mean = (k: 'x' | 'z') => ends.reduce((sum, v) => sum + v[k], 0) / ends.length;
  const nose = [mean('x') - (x0 + x1) / 2, mean('z') - (z0 + z1) / 2];
  const place = (turn: number) => {
    const s = Math.sin(turn), c = Math.cos(turn);
    let front = -Infinity;
    for (const v of points) front = Math.max(front, (v.z + scene.position.z) * c - (v.x + scene.position.x) * s);
    // The nose stands behind the sash at every turn.
    // The room's plane hides the rest.
    seat.position.z = -front;
    // The head stays near the middle of the glass.
    seat.position.x = -CAT.head * (nose[0] * c + nose[1] * s);
    seat.rotation.y = turn;
  };
  const turn = turner(still);
  place(turn.at);
  late();
  to.add(cat);
  return {
    watch(eye, dt) {
      const moves = turn.step(facing(eye.x - cat.position.x, eye.z - cat.position.z), dt);
      if (moves) place(turn.at);
      return moves;
    },
  };
}
