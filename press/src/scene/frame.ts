// The press: painted base and crown, chrome columns, the cylinder, rod and ram.
// The bed top is y 0; the press faces +z. Every surface is PBR from finish.ts.
import {
  BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, Mesh, MeshPhysicalMaterial,
  MeshStandardMaterial, PlaneGeometry, TubeGeometry, Vector3,
} from 'three';
import type { BufferGeometry, Material } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { room } from '../env.ts';
import { bedMaps, paintBox, paintCyl, steelMaps } from './finish.ts';
import { scene } from './world.ts';

// Hard chrome on a column or rod: polish lines run along its length.
const chrome = (r: number, h: number, seed: number) => new MeshPhysicalMaterial({
  ...steelMaps(2 * Math.PI * r, h, seed, 'v', 1), color: 0xe9ebee, roughness: 1, metalness: 1,
  bumpScale: 0.2, envMap: room, envMapIntensity: 1,
});
// Ground steel: the sides of the bed plate and the ram face.
const ground = (w: number, h: number, seed: number) => new MeshPhysicalMaterial({
  ...steelMaps(w, h, seed, 'u', 0), color: 0x9a9ea2, roughness: 1, metalness: 1,
  bumpScale: 0.4, envMap: room, envMapIntensity: 0.7,
});
// Black oxide: nuts, bolts, the gland and the rod clamp.
const oxide = new MeshPhysicalMaterial({ color: 0x2a2b2d, metalness: 0.85, roughness: 0.42, envMap: room, envMapIntensity: 0.8 });
// The gauge hose: oily black rubber.
const rubber = new MeshPhysicalMaterial({ color: 0x161618, roughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.6, envMap: room, envMapIntensity: 0.4 });
const floorMat = new MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.9, metalness: 0 });

const put = (geo: BufferGeometry, mat: Material | Material[], x: number, y: number, z: number, into: Group | typeof scene = scene) => {
  const o = new Mesh(geo, mat);
  o.position.set(x, y, z);
  into.add(o);
  return o;
};
// A hex nut round a column.
const nut = (x: number, y: number) => put(new CylinderGeometry(0.23, 0.23, 0.14, 6), oxide, x, y, 0);

// The floor under the press.
const floor = new Mesh(new PlaneGeometry(30, 30), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.9;
scene.add(floor);

// The base, and the ground bed plate on it. Only the top face shows the wear map.
put(new RoundedBoxGeometry(3.4, 0.7, 1.8, 3, 0.04), paintBox(3.4, 0.7, 1.8, 11), 0, -0.55, 0);
const bed = new MeshPhysicalMaterial({ ...bedMaps(3.2, 1.5, 7), roughness: 1, metalness: 1, bumpScale: 0.6, envMap: room, envMapIntensity: 0.55 });
const bedSide = ground(3.2, 0.2, 9), bedEnd = ground(1.5, 0.2, 13);
put(new BoxGeometry(3.2, 0.2, 1.5), [bedEnd, bedEnd, bed, bedSide, bedSide, bedSide], 0, -0.1, 0);

// Hard-chromed columns, held by nuts on the bed and round the crown.
for (const x of [-1.45, 1.45]) {
  put(new CylinderGeometry(0.13, 0.13, 4.0, 32), chrome(0.13, 4.0, x > 0 ? 17 : 19), x, 1.8, 0);
  nut(x, 0.07);
  nut(x, 3.03);
  nut(x, 3.77);
}

// The crown, the cylinder flange and its bolts, the barrel and its cap.
put(new RoundedBoxGeometry(3.4, 0.6, 1.5, 3, 0.04), paintBox(3.4, 0.6, 1.5, 23), 0, 3.4, 0);
put(new CylinderGeometry(0.64, 0.64, 0.12, 48), paintCyl(0.64, 0.12, 31), 0, 3.76, 0);
for (let i = 0; i < 8; i++) {
  const a = i / 8 * Math.PI * 2 + Math.PI / 8;
  put(new CylinderGeometry(0.045, 0.045, 0.06, 6), oxide, Math.cos(a) * 0.56, 3.85, Math.sin(a) * 0.56);
}
put(new CylinderGeometry(0.5, 0.5, 1.4, 48), paintCyl(0.5, 1.4, 41), 0, 4.52, 0);
put(new CylinderGeometry(0.55, 0.55, 0.1, 48), paintCyl(0.55, 0.1, 43), 0, 5.27, 0);
// The gland, where the rod leaves the crown.
put(new CylinderGeometry(0.26, 0.26, 0.1, 32), oxide, 0, 3.05, 0);

// The ram: ground face plate, painted platen, rod clamp and chrome rod.
// ram.position.y is the face height.
export const ram = new Group();
const face = ground(2.2, 1.1, 59), faceSide = ground(2.2, 0.06, 61);
put(new BoxGeometry(2.2, 0.06, 1.1), [faceSide, faceSide, face, face, faceSide, faceSide], 0, 0.03, 0, ram);
put(new RoundedBoxGeometry(2.3, 0.34, 1.2, 3, 0.03), paintBox(2.3, 0.34, 1.2, 53), 0, 0.23, 0, ram);
put(new CylinderGeometry(0.3, 0.3, 0.1, 32), oxide, 0, 0.45, 0, ram);
put(new CylinderGeometry(0.17, 0.17, 3.2, 32), chrome(0.17, 3.2, 67), 0, 2.0, 0, ram);
scene.add(ram);

// The gauge line: a black hose from the gauge foot into the base side.
const hosePath = new CatmullRomCurve3([
  new Vector3(1.49, 1.25, 0.33), new Vector3(1.52, 0.85, 0.36), new Vector3(1.68, 0.3, 0.42),
  new Vector3(1.86, -0.12, 0.45), new Vector3(1.8, -0.45, 0.45), new Vector3(1.69, -0.5, 0.45),
]);
scene.add(new Mesh(new TubeGeometry(hosePath, 64, 0.035, 12, false), rubber));
put(new CylinderGeometry(0.05, 0.05, 0.08, 6), oxide, 1.49, 1.27, 0.33);
