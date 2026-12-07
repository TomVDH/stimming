// The throwing hand and the stone, blocked in with simple shapes.
import { CapsuleGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three';
import { scene } from './world.ts';

// Where the stone rests, and where each throw starts.
export const REST = new Vector3(0.26, 0.64, -1.15);

const skin = new MeshStandardMaterial({ color: 0xa5714f, roughness: 0.65 });
const sleeve = new MeshStandardMaterial({ color: 0x26343a, roughness: 0.95 });
export const stone = new Mesh(new SphereGeometry(0.06, 24, 16), new MeshStandardMaterial({ color: 0x5b6068, roughness: 0.5 }));
stone.scale.set(1, 0.3, 0.84);

export const hand = new Group();
hand.position.copy(REST);
// A limb is a capsule from one point to another.
function limb(a: [number, number, number], b: [number, number, number], radius: number, material = skin) {
  const from = new Vector3(...a), to = new Vector3(...b);
  const along = to.clone().sub(from);
  const m = new Mesh(new CapsuleGeometry(radius, along.length(), 6, 12), material);
  m.position.copy(from).addScaledVector(along, 0.5);
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), along.normalize());
  hand.add(m);
}
const palm = new Mesh(new SphereGeometry(0.055, 20, 14), skin);
palm.scale.set(1, 0.45, 1.15);
palm.position.set(0.035, -0.042, 0.045);
hand.add(palm);
// Thumb on top, first finger round the front edge, two fingers under.
limb([0.07, -0.025, 0.05], [0.03, 0.022, 0.012], 0.017);
limb([0.045, -0.032, 0.005], [0.01, -0.022, -0.052], 0.015);
limb([0.01, -0.022, -0.052], [-0.038, -0.012, -0.05], 0.014);
limb([0.02, -0.046, 0.03], [-0.04, -0.042, -0.005], 0.015);
limb([0.035, -0.058, 0.06], [-0.018, -0.062, 0.035], 0.014);
limb([0.055, -0.052, 0.09], [0.15, -0.14, 0.26], 0.032);
limb([0.15, -0.14, 0.26], [0.34, -0.32, 0.55], 0.055, sleeve);
scene.add(hand);

// The stone sits in the hand until a throw.
export function holdStone() {
  stone.position.set(0, 0, 0);
  stone.rotation.set(0.06, 0, -0.08);
  stone.visible = true;
  hand.add(stone);
}
export function freeStone() { scene.add(stone); }
holdStone();
