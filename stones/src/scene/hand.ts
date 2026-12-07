// The throwing hand, its sleeve and the stone.
// The stone's centre is the hand's origin; +z points back at the player.
import {
  BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, Mesh,
  MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { skin } from './blob.ts';
import type { Bone, Point } from './blob.ts';
import { scene } from './world.ts';

// Where the stone rests, and where each throw starts.
export const REST = new Vector3(0.26, 0.64, -1.15);

export const hand = new Group();
hand.position.copy(REST);

// A chain of joints, each with its radius, gives one bone per link.
type Joint = [Point, number];
const chain = (...joints: Joint[]): Bone[] =>
  joints.slice(1).map(([b, rb], i) => ({ a: joints[i][0], b, ra: joints[i][1], rb }));

const WRIST: Point = [0.088, -0.058, 0.122];
// The thumb lies on top, the first finger hooks the front rim.
const thumb: Joint[] = [[[0.08, -0.044, 0.1], 0.022], [[0.074, -0.004, 0.055], 0.0165], [[0.047, 0.027, 0.024], 0.0135], [[0.017, 0.029, 0.006], 0.0108]];
const first: Joint[] = [[[0.078, -0.03, 0.028], 0.0155], [[0.064, -0.017, -0.04], 0.012], [[0.024, -0.012, -0.063], 0.0103], [[-0.016, -0.01, -0.058], 0.0088]];
// The second finger holds from under; the last two curl away.
const second: Joint[] = [[[0.078, -0.05, 0.042], 0.016], [[0.032, -0.039, -0.022], 0.012], [[-0.004, -0.034, -0.033], 0.0103], [[-0.034, -0.027, -0.031], 0.009]];
const third: Joint[] = [[[0.08, -0.07, 0.06], 0.0152], [[0.044, -0.073, 0.022], 0.0115], [[0.028, -0.064, 0.034], 0.01], [[0.04, -0.054, 0.052], 0.0088]];
const little: Joint[] = [[[0.086, -0.085, 0.078], 0.0135], [[0.059, -0.094, 0.052], 0.0102], [[0.046, -0.086, 0.064], 0.009], [[0.056, -0.076, 0.078], 0.008]];
const bones: Bone[] = [
  ...chain(...thumb), ...chain(...first), ...chain(...second), ...chain(...third), ...chain(...little),
  // The palm fans from the wrist to the knuckles.
  ...[first, second, third, little].flatMap(f => chain([WRIST, 0.025], f[0])),
  ...chain([WRIST, 0.027], thumb[0], thumb[1]),
  ...chain(thumb[1], first[0]),
  ...chain([WRIST, 0.03], [[0.14, -0.125, 0.215], 0.034], [[0.2, -0.19, 0.31], 0.042]),
];

const shape = skin(bones, 0.0036);
const geo = new BufferGeometry();
geo.setAttribute('position', new Float32BufferAttribute(shape.positions, 3));
geo.setAttribute('normal', new Float32BufferAttribute(shape.normals, 3));
geo.setIndex(shape.indices);

// Blood shows warm at the tips and knuckles, with a little mottle.
const base = new Color(0xb67f5f), flush = new Color(0xa85a4a), pale = new Color(0xc59474);
const warm: Point[] = [...[thumb, first, second, third, little].flatMap(f => [f[0][0], f[2][0], f[3][0]])];
const tint = new Color();
const colours: number[] = [];
const mottle = (x: number, y: number, z: number) => Math.sin(x * 310 + Math.sin(z * 190)) * Math.sin(y * 270 + Math.sin(x * 150)) * Math.sin(z * 230 + Math.sin(y * 170));
for (let i = 0; i < shape.positions.length; i += 3) {
  const x = shape.positions[i], y = shape.positions[i + 1], z = shape.positions[i + 2];
  let red = 0;
  for (const p of warm) red = Math.max(red, 1 - Math.hypot(x - p[0], y - p[1], z - p[2]) / 0.026);
  const m = mottle(x, y, z);
  tint.copy(base).lerp(flush, red * 0.7).lerp(m > 0 ? pale : flush, Math.abs(m) * 0.3);
  colours.push(tint.r, tint.g, tint.b);
}
geo.setAttribute('color', new Float32BufferAttribute(colours, 3));
hand.add(new Mesh(geo, new MeshStandardMaterial({ vertexColors: true, roughness: 0.58 })));

// The thumbnail faces up.
const nail = new Mesh(new SphereGeometry(1, 20, 12), new MeshStandardMaterial({ color: 0xbe8076, roughness: 0.25 }));
const tipEnd = new Vector3(...thumb[3][0]), tipRoot = new Vector3(...thumb[2][0]);
nail.scale.set(0.0072, 0.0028, 0.0105);
nail.position.copy(tipEnd).lerp(tipRoot, 0.18);
nail.lookAt(tipRoot.clone().sub(tipEnd).add(nail.position));
nail.position.y += 0.0092;
hand.add(nail);

// A wool sleeve with a ribbed cuff covers the forearm.
const wool = new MeshStandardMaterial({ color: 0x2c3d3a, roughness: 1 });
const from = new Vector3(0.138, -0.123, 0.212), to = new Vector3(0.38, -0.37, 0.6);
const along = to.clone().sub(from);
const tube = new CylinderGeometry(0.064, 0.04, along.length(), 40, 24, true);
const p = tube.attributes.position;
for (let i = 0; i < p.count; i++) {
  const a = Math.atan2(p.getZ(i), p.getX(i)), h = p.getY(i);
  // Folds bunch up along the arm.
  const k = 1 + 0.07 * Math.sin(h * 85 + Math.sin(a * 2) * 2.2) * Math.sin(a * 3 + h * 20);
  p.setXYZ(i, p.getX(i) * k, h, p.getZ(i) * k);
}
tube.computeVertexNormals();
const sleeve = new Mesh(tube, wool);
sleeve.position.copy(from).addScaledVector(along, 0.5);
sleeve.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize());
hand.add(sleeve);
for (let i = 0; i < 4; i++) {
  const rib = new Mesh(new TorusGeometry(0.0378 + i * 0.001, 0.0042, 8, 40), wool);
  rib.position.copy(from).addScaledVector(along.clone().normalize(), i * 0.0075);
  rib.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), along.clone().normalize());
  hand.add(rib);
}
scene.add(hand);

export const stone = new Mesh(new SphereGeometry(0.06, 32, 20), new MeshStandardMaterial({ color: 0x5b6068, roughness: 0.5 }));
stone.scale.set(1, 0.3, 0.84);

// The stone sits in the hand until a throw.
export function holdStone() {
  stone.position.set(0, 0, 0);
  stone.rotation.set(0.06, 0, -0.08);
  stone.visible = true;
  hand.add(stone);
}
export function freeStone() { scene.add(stone); }
holdStone();
