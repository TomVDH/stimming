// The lost cat, in the window over the door.
import { Box3, Group, Mesh, MeshStandardMaterial, Vector3, type Object3D, type Texture } from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ok } from '../color.ts';
import { OPENINGS, SASH } from './flat.ts';

/** tall: metres. deep: the share of its depth that stays.
 *  turn: radians toward the street. x: metres off the window's middle.
 *  glow: street light on its eyes and chest. */
const CAT = { tall: .47, deep: .46, turn: -.68, x: -.09, glow: .3 };

const STREET = ok(.88, .035, 75);

/** Puts the cat on its sill when the model arrives. */
export async function sillCat(to: Object3D, wake: () => void): Promise<Group> {
  const { scene } = await new GLTFLoader().loadAsync('./cat.glb');
  scene.traverse(o => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const { map, transparent } = m.material as MeshStandardMaterial;
    m.material = new MeshStandardMaterial({ map: map as Texture, roughness: .85, transparent, depthWrite: !transparent, side: 2,
      emissive: STREET, emissiveMap: map as Texture, emissiveIntensity: CAT.glow });
    m.receiveShadow = true;
  });
  const open = OPENINGS.find(o => o.sill === 'cat')!, cat = new Group();
  scene.rotation.y = CAT.turn;
  const size = new Box3().setFromObject(scene), mid = size.getCenter(new Vector3()), k = CAT.tall / (size.max.y - size.min.y);
  // The nose stands behind the sash.
  // The room's plane hides the rest.
  scene.position.set(-mid.x, -size.min.y, -size.max.z);
  cat.add(scene);
  cat.scale.set(k, k, k * CAT.deep);
  cat.position.set(open.x + CAT.x, open.y[0] + .085, -SASH - .015);
  to.add(cat);
  wake();
  return cat;
}
