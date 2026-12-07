// The hand in a knit sleeve, and the string from its finger to the axle.
import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three';
import { distance, surfaceNets } from './skin.ts';
import type { Bone, Vec } from './skin.ts';
import { knit } from './paint.ts';
import { scene } from './world.ts';

// The group origin is the string loop on the middle finger.
export const hand = new Group();
scene.add(hand);

// Fingers point down: a is the tip, b the root.
const FINGERS: Bone[] = [
  // The middle finger carries the loop.
  { a: [0.001, 0.012, -0.012], b: [0.008, 0.108, -0.016], ra: 0.0165, rb: 0.022 },
  { a: [0.038, 0.064, -0.019], b: [0.049, 0.122, -0.026], ra: 0.0165, rb: 0.021 },
  { a: [-0.035, 0.07, -0.02], b: [-0.027, 0.122, -0.026], ra: 0.016, rb: 0.021 },
  { a: [0.064, 0.108, -0.027], b: [0.062, 0.146, -0.032], ra: 0.014, rb: 0.018 },
  // The thumb, in two joints.
  { a: [-0.08, 0.108, 0.006], b: [-0.061, 0.138, 0], ra: 0.017, rb: 0.021 },
  { a: [-0.061, 0.138, 0], b: [-0.018, 0.172, -0.028], ra: 0.021, rb: 0.03 },
];
const BONES: Bone[] = [
  ...FINGERS,
  // The palm, then the wrist and forearm.
  { a: [-0.005, 0.128, -0.03], b: [0.016, 0.178, -0.033], ra: 0.043, rb: 0.048, flat: 0.62 },
  { a: [0.036, 0.128, -0.031], b: [0.016, 0.178, -0.033], ra: 0.03, rb: 0.045, flat: 0.62 },
  { a: [0.022, 0.19, -0.035], b: [0.046, 0.26, -0.037], ra: 0.041, rb: 0.039, flat: 0.8 },
  { a: [0.046, 0.26, -0.037], b: [0.082, 0.4, -0.04], ra: 0.039, rb: 0.047, flat: 0.85 },
];
const field = (x: number, y: number, z: number) => distance(BONES, 0.014, x, y, z);

function flesh() {
  const net = surfaceNets(field, [-0.11, -0.012, -0.095], [0.14, 0.4, 0.034], 0.0035);
  const normals: number[] = [], colours: number[] = [];
  const base = new Color(0xc08466), blush = new Color(0xc5685a), c = new Color(), n = new Vector3();
  const e = 0.001;
  for (let i = 0; i < net.positions.length; i += 3) {
    const [x, y, z] = net.positions.slice(i, i + 3) as Vec;
    n.set(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize();
    normals.push(n.x, n.y, n.z);
    // Fingertips run warmer in colour.
    const tip = Math.min(...FINGERS.slice(0, 5).map(f => Math.hypot(x - f.a[0], y - f.a[1], z - f.a[2])));
    c.copy(base).lerp(blush, Math.max(0, 1 - tip / 0.045) * 0.7);
    colours.push(c.r, c.g, c.b);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(net.positions, 3));
  g.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  g.setAttribute('color', new Float32BufferAttribute(colours, 3));
  g.setIndex(net.indices);
  return g;
}

function part(geo: BufferGeometry, mat: MeshStandardMaterial, x = 0, y = 0, z = 0) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  hand.add(m);
  return m;
}
part(flesh(), new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, sheen: 0.35, sheenColor: new Color(0xff9a7a), sheenRoughness: 0.5, envMapIntensity: 0.5 }));

// The sleeve runs along the forearm and out of the frame.
const stitches = knit();
const wool = new MeshStandardMaterial({ color: 0x34415c, map: stitches, bumpMap: stitches, bumpScale: 2, roughness: 0.95 });
const along = new Vector3(0.036, 0.14, -0.003).normalize();
function sleeve(r0: number, r1: number, from: number, length: number) {
  const m = part(new CylinderGeometry(r1, r0, length, 48, 1, true), wool);
  m.position.set(0.046, 0.26, -0.037).addScaledVector(along, from + length / 2);
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), along);
  m.scale.z = 0.86;
}
sleeve(0.047, 0.051, 0.012, 0.045);
sleeve(0.055, 0.074, 0.05, 0.85);
const cuffEdge = part(new TorusGeometry(0.047, 0.005, 10, 48), wool);
cuffEdge.position.set(0.046, 0.26, -0.037).addScaledVector(along, 0.012);
cuffEdge.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), along);
cuffEdge.scale.y = 0.86;

const cotton = new MeshStandardMaterial({ color: 0xf1e7d2, roughness: 0.85 });
const loop = part(new TorusGeometry(0.0192, 0.003, 10, 32), cotton, 0.0025, 0.03, -0.012);
loop.rotation.set(Math.PI / 2, 0.08, 0);

const string = new Mesh(new CylinderGeometry(0.0022, 0.0022, 1, 8), cotton);
string.castShadow = true;
scene.add(string);
const up = new Vector3(0, 1, 0);
const run = new Vector3();
// Lays the string from one point to the other.
export function stretch(from: Vector3, to: Vector3) {
  run.subVectors(from, to);
  const len = run.length();
  string.position.addVectors(from, to).multiplyScalar(0.5);
  string.scale.y = Math.max(0.001, len);
  string.quaternion.setFromUnitVectors(up, run.normalize());
}
