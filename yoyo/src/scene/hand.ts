// The hand in a knit sleeve, and the string from its finger to the axle.
import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three';
import { distance, surfaceNets } from './skin.ts';
import type { Bone, Vec } from './skin.ts';
import { knit } from './paint.ts';
import { scene } from './world.ts';

// The group origin is the string loop on the middle finger.
export const hand = new Group();
scene.add(hand);
// The yo-yo draws larger than life, so the hand scales to match.
export const SCALE = 1.5;
hand.scale.setScalar(SCALE);
// Where the string leaves the loop, from the hand origin.
export const LOOP = new Vector3(0.0015, 0.03, -0.0145).multiplyScalar(SCALE);

// A cartoon hand: three chunky fingers and a thumb. The back faces the camera (+z).
// Each finger is a chain of points, tip first, with a radius at each.
interface Finger { at: Vec[]; r: number[] }
// The middle finger hangs straight down and carries the loop.
const middle: Finger = { at: [[0.001, 0.016, -0.013], [0.002, 0.07, -0.019], [0.002, 0.118, -0.022]], r: [0.0098, 0.0108, 0.0118] };
// The other two hang loose beside it, a little shorter and bent.
// A lone straight finger reads as a rude sign, so these stay open.
const loose = (root: number, tip: number, drop: number): Finger => ({
  at: [[tip, 0.046 + drop, -0.036], [(root + tip) / 2, 0.08 + drop / 2, -0.027], [root, 0.118, -0.022]],
  r: [0.0094, 0.0106, 0.0114],
});
const FINGERS: Finger[] = [middle, loose(-0.023, -0.031, 0.004), loose(0.027, 0.037, 0.01)];
// The thumb sticks out to the side and down, clear of the fingers.
const THUMB: Finger = { at: [[-0.062, 0.098, -0.008], [-0.046, 0.128, -0.016], [-0.018, 0.158, -0.028]], r: [0.0112, 0.0128, 0.016] };

const chain = (f: Finger): Bone[] => f.at.slice(1).map((b, i) => ({ a: f.at[i], b, ra: f.r[i], rb: f.r[i + 1] }));
const BONES: Bone[] = [
  ...FINGERS.flatMap(chain),
  ...chain(THUMB),
  // One round, flat back of the hand.
  { a: [0.003, 0.135, -0.03], b: [0.006, 0.172, -0.032], ra: 0.033, rb: 0.031, flat: 0.55 },
  // The wrist, then the forearm into the sleeve.
  { a: [0.008, 0.18, -0.032], b: [0.026, 0.25, -0.036], ra: 0.026, rb: 0.027, flat: 0.68 },
  { a: [0.026, 0.25, -0.036], b: [0.044, 0.32, -0.038], ra: 0.027, rb: 0.032, flat: 0.78 },
];
// A wide blend gives soft, puffy joins.
const field = (x: number, y: number, z: number) => distance(BONES, 0.011, x, y, z);
const TIPS: Vec[] = [...FINGERS, THUMB].map(f => f.at[0]);

function flesh() {
  const net = surfaceNets(field, [-0.085, 0.002, -0.09], [0.06, 0.3, 0.014], 0.0024);
  const normals: number[] = [], colours: number[] = [];
  const base = new Color(0xe0a07a), blush = new Color(0xe48272), c = new Color(), n = new Vector3();
  const e = 0.0008;
  for (let i = 0; i < net.positions.length; i += 3) {
    const [x, y, z] = net.positions.slice(i, i + 3) as Vec;
    n.set(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize();
    normals.push(n.x, n.y, n.z);
    // Rosy fingertips.
    const tip = Math.min(...TIPS.map(p => Math.hypot(x - p[0], y - p[1], z - p[2])));
    c.copy(base).lerp(blush, Math.max(0, 1 - tip / 0.02) * 0.45);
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
// Soft vinyl skin; a faint warm glow keeps the shadows from going grey.
part(flesh(), new MeshPhysicalMaterial({
  vertexColors: true, roughness: 0.55, sheen: 0.5, sheenColor: new Color(0xffb090), sheenRoughness: 0.5,
  emissive: 0x7a2214, emissiveIntensity: 0.1, envMapIntensity: 0.5,
}));

// The sleeve runs along the forearm and out of the frame.
const stitches = knit();
const wool = new MeshStandardMaterial({ color: 0x34415c, map: stitches, bumpMap: stitches, bumpScale: 2, roughness: 0.95 });
const cuff = new Vector3(0.026, 0.25, -0.036);
const along = new Vector3(0.018, 0.07, -0.002).normalize();
function sleeve(r0: number, r1: number, from: number, length: number) {
  const m = part(new CylinderGeometry(r1, r0, length, 48, 1, true), wool);
  m.position.copy(cuff).addScaledVector(along, from + length / 2);
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), along);
  m.scale.z = 0.86;
}
sleeve(0.036, 0.04, 0, 0.045);
sleeve(0.044, 0.064, 0.04, 0.85);
const cuffEdge = part(new TorusGeometry(0.036, 0.0045, 10, 48), wool);
cuffEdge.position.copy(cuff);
cuffEdge.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), along);
cuffEdge.scale.y = 0.86;

const cotton = new MeshStandardMaterial({ color: 0xf1e7d2, roughness: 0.85 });
const loop = part(new TorusGeometry(0.0122, 0.0026, 10, 32), cotton, 0.0015, 0.03, -0.0145);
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
