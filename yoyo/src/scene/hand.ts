// The hand in a knit sleeve, and the string from its finger to the axle.
import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { distance, surfaceNets } from './skin.ts';
import type { Bone, Vec } from './skin.ts';
import { knit, paint } from './paint.ts';
import { scene } from './world.ts';

// The group origin is the string loop on the middle finger.
export const hand = new Group();
scene.add(hand);

// A finger in three bones; the joints bow toward the viewer as it curls.
// The back of the hand faces the camera, so the nails face +z.
interface Finger { tip: Vec; root: Vec; rt: number; rr: number; curl: number }
const FINGERS: Finger[] = [
  // The middle finger carries the loop, nearly straight.
  { tip: [0.001, 0.012, -0.012], root: [0.008, 0.108, -0.016], rt: 0.0165, rr: 0.022, curl: 0.004 },
  { tip: [0.038, 0.064, -0.019], root: [0.049, 0.122, -0.026], rt: 0.0165, rr: 0.021, curl: 0.009 },
  { tip: [-0.035, 0.07, -0.02], root: [-0.027, 0.122, -0.026], rt: 0.016, rr: 0.021, curl: 0.009 },
  { tip: [0.064, 0.108, -0.027], root: [0.062, 0.146, -0.032], rt: 0.014, rr: 0.018, curl: 0.006 },
];
const mix = (p: Vec, q: Vec, t: number): Vec => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
// Joint places along each finger, from the tip: end of the nail bone, then the middle bone.
const JOINT = [0.27, 0.58];
const joints = FINGERS.map(f => JOINT.map((t, i) => {
  const p = mix(f.tip, f.root, t);
  p[2] += f.curl * (i ? 1 : 0.7);
  return p;
}));
const radius = (f: Finger, t: number) => (f.rt + (f.rr - f.rt) * t) * 1.05;
const fingerBones = FINGERS.flatMap((f, i): Bone[] => {
  const [j1, j2] = joints[i];
  return [
    { a: f.tip, b: j1, ra: f.rt, rb: radius(f, JOINT[0]) },
    { a: j1, b: j2, ra: radius(f, JOINT[0]), rb: radius(f, JOINT[1]) },
    { a: j2, b: f.root, ra: radius(f, JOINT[1]), rb: f.rr },
  ];
});
// The thumb, in two bones.
const THUMB: Bone[] = [
  { a: [-0.08, 0.108, 0.006], b: [-0.061, 0.138, 0], ra: 0.017, rb: 0.021 },
  { a: [-0.061, 0.138, 0], b: [-0.018, 0.172, -0.028], ra: 0.021, rb: 0.03 },
];
const BONES: Bone[] = [
  ...fingerBones,
  ...THUMB,
  // The palm, then the wrist and forearm.
  { a: [-0.005, 0.128, -0.03], b: [0.016, 0.178, -0.033], ra: 0.043, rb: 0.048, flat: 0.62 },
  { a: [0.036, 0.128, -0.031], b: [0.016, 0.178, -0.033], ra: 0.03, rb: 0.045, flat: 0.62 },
  { a: [0.022, 0.19, -0.035], b: [0.046, 0.26, -0.037], ra: 0.041, rb: 0.039, flat: 0.8 },
  { a: [0.046, 0.26, -0.037], b: [0.082, 0.4, -0.04], ra: 0.039, rb: 0.047, flat: 0.85 },
];
const TIPS: Vec[] = [...FINGERS.map(f => f.tip), THUMB[0].a];
const field = (x: number, y: number, z: number) => distance(BONES, 0.012, x, y, z);

// Each crease: a joint, the finger direction there, and its reach from the axis.
const CREASES = FINGERS.flatMap((f, i) => joints[i].map((j, k) => {
  const d = new Vector3(...f.root).sub(new Vector3(...f.tip)).normalize();
  return { at: new Vector3(...j), d, r: radius(f, JOINT[k]) + 0.004 };
}));

function flesh() {
  const net = surfaceNets(field, [-0.11, -0.012, -0.095], [0.14, 0.4, 0.034], 0.003);
  const normals: number[] = [], colours: number[] = [];
  const base = new Color(0xc08466), blush = new Color(0xc86a58), fold = new Color(0x8a4a3a), c = new Color();
  const n = new Vector3(), p = new Vector3(), q = new Vector3();
  const e = 0.001;
  for (let i = 0; i < net.positions.length; i += 3) {
    const [x, y, z] = net.positions.slice(i, i + 3) as Vec;
    p.set(x, y, z);
    n.set(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize();
    normals.push(n.x, n.y, n.z);
    // Fingertips and knuckles run warmer in colour.
    const tip = Math.min(...TIPS.map(t => Math.hypot(x - t[0], y - t[1], z - t[2])));
    c.copy(base).lerp(blush, Math.max(0, 1 - tip / 0.04) * 0.75);
    // The back of each joint folds into fine creases.
    for (const k of CREASES) {
      q.subVectors(p, k.at);
      const s = q.dot(k.d);
      if (Math.abs(s) > 0.008 || q.addScaledVector(k.d, -s).length() > k.r) continue;
      const facing = Math.max(0, n.z);
      c.lerp(fold, Math.exp(-((s / 0.0022) ** 2)) * facing * 0.14);
      c.lerp(blush, Math.exp(-((s / 0.006) ** 2)) * facing * 0.22);
    }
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
// A faint warm glow stands in for light that scatters under the skin.
part(flesh(), new MeshPhysicalMaterial({
  vertexColors: true, roughness: 0.5, sheen: 0.4, sheenColor: new Color(0xff9a7a), sheenRoughness: 0.45,
  emissive: 0x7a2214, emissiveIntensity: 0.12, envMapIntensity: 0.5,
}));

// A nail: pale at the free edge, a moon at the root.
const nailTex = paint(64, 128, c => {
  const g = c.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#e7b3a4');
  g.addColorStop(0.22, '#d99a8c');
  g.addColorStop(0.78, '#d28d80');
  g.addColorStop(0.86, '#f2ddd0');
  g.addColorStop(1, '#f6e8dc');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 128);
  c.fillStyle = 'rgba(250, 226, 214, 0.55)';
  c.beginPath();
  c.ellipse(32, 0, 22, 20, 0, 0, Math.PI);
  c.fill();
});
const nailMat = new MeshPhysicalMaterial({ map: nailTex, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.6 });
const nailGeo = new SphereGeometry(1, 24, 16);
const front = new Vector3(0, 0, 1), side = new Vector3(), dir = new Vector3(), toward = new Vector3();
// Lays a nail on the front of the tip bone, from near the tip toward the joint.
function nail(tip: Vec, joint: Vec, r: number) {
  dir.set(...joint).sub(new Vector3(...tip));
  const len = dir.length();
  dir.normalize();
  toward.copy(front).addScaledVector(dir, -front.dot(dir)).normalize();
  side.crossVectors(dir, toward);
  const m = new Mesh(nailGeo, nailMat);
  m.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(side, dir, toward));
  m.scale.set(r * 0.66, len * 0.5, r * 0.3);
  m.position.set(...tip).addScaledVector(dir, len * 0.32).addScaledVector(toward, r * 0.78);
  hand.add(m);
}
FINGERS.forEach((f, i) => nail(f.tip, joints[i][0], f.rt));
nail(THUMB[0].a, THUMB[0].b, THUMB[0].ra);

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
