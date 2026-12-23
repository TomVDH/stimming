// The parked cars: shared kinds, each car with its own paint.
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PMREMGenerator } from 'three';
import type { MeshPhysicalMaterial } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CARS as KINDS, makeCar } from './carkit.js';
import { CARS } from '../park.ts';
import { renderer } from '../setup.ts';
import { scene } from './world.ts';

// Street colours; the common ones come up more often.
const PAINTS = [
  0xd9d8d2, 0xd9d8d2, 0xa9acae, 0xa9acae, 0x64696e, 0x64696e, 0x2a2d31, 0x2a2d31,
  0x274a70, 0x4d7390, 0x8f2622, 0x3c5a46, 0xb8a47e,
];
// Sedans and hatchbacks fill most bays; a van is the odd one.
const MIX = ['sedan', 'hatch', 'sedan', 'hatch', 'sedan', 'hatch', 'van'];

// Clear coat, glass and chrome need a room to mirror.
const pmrem = new PMREMGenerator(renderer);
const room = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();
/** How strongly the cars mirror the room. */
export const SHINE = { value: 0.6 };

const dressed: MeshStandardMaterial[] = [];
function dress(m: MeshStandardMaterial) {
  m.envMap = room;
  m.envMapIntensity = SHINE.value;
  dressed.push(m);
}
export function setShine(v: number) {
  SHINE.value = v;
  for (const m of dressed) m.envMapIntensity = v;
}

// One donor per kind. Its copies share every geometry and all but the paint.
const donors = new Map(Object.keys(KINDS).map((kind, i) => {
  const { group, body } = makeCar(o => o, { kind, seed: i + 3 });
  group.traverse(o => {
    if (!(o instanceof Mesh)) return;
    // The contact patch is flat paint on the deck, so it casts nothing.
    o.castShadow = !(o.material instanceof MeshBasicMaterial);
    o.receiveShadow = o.castShadow;
    if (o.material instanceof MeshStandardMaterial) dress(o.material);
  });
  return [kind, { group, body }];
}));

export const cars: Group[] = [];
// A plain box per car takes the taps, so no ray meets the fine mesh.
export const hits: Mesh[] = [];
const paints: MeshPhysicalMaterial[] = [];
const hitGeo = new BoxGeometry(4.8, 1.7, 1.9).translate(0, 0.85, 0);
const hitMat = new MeshBasicMaterial();
for (let c = 0; c < CARS; c++) {
  const g = new Group(), hit = new Mesh(hitGeo, hitMat);
  hit.visible = false;
  hit.userData.car = c;
  g.add(hit);
  // The shared car points along +x; the exit is at the left.
  g.rotation.y = Math.PI;
  scene.add(g);
  cars.push(g);
  hits.push(hit);
  const paint = donors.get('sedan')!.body.clone();
  dress(paint);
  paints.push(paint);
}

// An integer hash, 0 to 1.
const rnd = (c: number, seed: number, k: number) => {
  let h = Math.imul(Math.floor(seed) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(c + 1, 0xc2b2ae35) ^ Math.imul(k, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/** Makes car c a new car: a kind and a paint, from a seed. */
export function renew(c: number, seed: number) {
  const kind = MIX[Math.floor(rnd(c, seed, 1) * MIX.length)];
  const donor = donors.get(kind)!, g = cars[c];
  paints[c].color.setHex(PAINTS[Math.floor(rnd(c, seed, 2) * PAINTS.length)]);
  if (g.userData.kind === kind) return;
  g.userData.kind = kind;
  if (g.children.length > 1) g.remove(g.children[1]);
  const model = donor.group.clone();
  for (const o of model.children) if (o instanceof Mesh && o.material === donor.body) o.material = paints[c];
  g.add(model);
}
