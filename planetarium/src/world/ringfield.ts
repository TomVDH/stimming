// The ring's particles round the eye: ice blocks inside Saturn's A ring.
// Sizes follow a power law, q 3, after Cuzzi and others (2009).
// The field stands at the eye, scaled about it, so near blocks fit the clip planes.
import { Color, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { makeGlintMaterial } from './ringglint.ts';
import { makeRingFloor } from './ringfloor.ts';
import { ringAt } from './ringdata.ts';
import { R_KM } from './bands.ts';

// The field's radius and the layer's half thickness, in metres.
const REACH = 120, SIGMA = 5;
// The smallest and largest blocks, radius in metres.
const R_MIN = 0.3, R_MAX = 6;
// No block comes nearer the eye than this, in metres.
const CLEAR = 3;
const MAX_N = 16000;
// The blocks' mean albedo, after Cuzzi and others (2009).
const ALBEDO = 0.5;
// The floor's light: the scene's Sun over pi, matched to the top blocks by eye.
const FLOOR_GAIN = 3 / Math.PI * 0.5;
// The scale-up about the eye: a 1 m block at 10 m looks the same 10 km wide at 10,000 km.
export const FIELD_S = 1e4;
// The field's distance from Saturn's centre, in Saturn radii: the A ring's middle.
export const FIELD_AT = 2.15;

// The normal distribution's share below x (Abramowitz and Stegun 7.1.26).
function phi(x: number) {
  const z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * z);
  const e = 1 - t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-z * z);
  return x < 0 ? (1 - e) / 2 : (1 + e) / 2;
}

// A fixed seed, so the field is the same each time.
function rand(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// A lumpy block: an icosahedron pushed in and out a little.
function blockGeometry(rnd: () => number) {
  const g = new IcosahedronGeometry(1, 1), p = g.attributes.position, n = g.attributes.normal, v = new Vector3();
  const bumps = Array.from({ length: 5 }, () => new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize());
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let k = 1;
    for (const b of bumps) k += 0.12 * v.dot(b);
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
    // The sphere's normal keeps the block smooth.
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

export type RingField = ReturnType<typeof makeRingField>;

// sun: the Sun's direction in the scene.
export function makeRingField(sun: Vector3) {
  const rnd = rand(1979);
  const ring = ringAt(FIELD_AT * R_KM);
  const A = Math.PI * REACH * REACH;
  // The mean face area of a block, pi r squared, over the size law.
  const meanArea = Math.PI * Math.log(R_MAX / R_MIN) / ((R_MIN ** -2 - R_MAX ** -2) / 2);
  const n = Math.min(MAX_N, Math.round(ring.tau * A / meanArea));
  // Each block's share of the Sun's light; the glints read it.
  const lit = new InstancedBufferAttribute(new Float32Array(n), 1);
  const size = new InstancedBufferAttribute(new Float32Array(n), 1);
  const material = makeGlintMaterial(sun, lit, size);
  const mesh = new InstancedMesh(blockGeometry(rnd), material, n);
  const m = new Matrix4(), q = new Quaternion(), pos = new Vector3(), scale = new Vector3(), c = new Color(), axis = new Vector3();
  const [ar, ag, ab] = ring.albedo, top = Math.max(ar, ag, ab) || 1;
  // Each block's own colour and height, for the light through the layer.
  const base = new Float32Array(n * 3), height = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    // The radius by inverse transform of N(r) ~ r^-3.
    const r = (R_MIN ** -2 - rnd() * (R_MIN ** -2 - R_MAX ** -2)) ** -0.5;
    let x = 0, z = 0;
    do { x = (rnd() * 2 - 1) * REACH; z = (rnd() * 2 - 1) * REACH; } while (x * x + z * z > REACH * REACH || x * x + z * z < CLEAR * CLEAR);
    // A normal height by Box-Muller.
    const y = SIGMA * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    pos.set(x, y, z);
    q.setFromAxisAngle(axis.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), rnd() * Math.PI * 2);
    scale.set(r * (0.75 + 0.25 * rnd()), r * (0.75 + 0.25 * rnd()), r);
    mesh.setMatrixAt(i, m.compose(pos, q, scale));
    // Dirty water ice: the A ring's albedo is near 0.5, tinted by the ring's colour.
    const k = ALBEDO * (0.8 + 0.4 * rnd()) / top;
    base.set([k * ar, k * ag, k * ab], i * 3);
    height[i] = y;
    size.setX(i, r);
    mesh.setColorAt(i, c.setRGB(k * ar, k * ag, k * ab));
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  // After the ring disc, so the blocks stand in front of it.
  mesh.renderOrder = 2;

  const floor = makeRingFloor(ring.tau, ring.albedo.map(v => v * ALBEDO / top) as [number, number, number]);
  const group = new Group();
  group.add(mesh, floor.mesh);
  group.visible = false;
  // Metres to world radii, times the scale-up.
  group.scale.setScalar(FIELD_S / (R_KM * 1000));
  const local = new Vector3(), toSun = new Vector3(), turn = new Quaternion();
  let litFor = NaN;
  // The blocks on the Sun's side of the layer shade the blocks behind them.
  // sinB: the sine of the Sun's height over the ring plane.
  const shade = (sinB: number) => {
    const mu = Math.max(Math.abs(sinB), 0.01);
    for (let i = 0; i < n; i++) {
      // The share of the layer between the block and the Sun.
      const below = phi(height[i] / SIGMA), share = sinB < 0 ? below : 1 - below;
      const t = Math.exp(-ring.tau * share / mu);
      mesh.setColorAt(i, c.setRGB(base[i * 3] * t, base[i * 3 + 1] * t, base[i * 3 + 2] * t));
      lit.setX(i, t);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    lit.needsUpdate = true;
    litFor = sinB;
  };

  return {
    group, count: n,
    // Puts the field at the eye, in the parent's frame; null hides it.
    // lift: the eye's height over the layer on the Sun's side, in metres.
    at(eye: Vector3 | null, lift = 0) {
      group.visible = eye !== null;
      if (!eye || !group.parent) return;
      group.parent.updateMatrixWorld();
      group.position.copy(group.parent.worldToLocal(local.copy(eye)));
      group.updateMatrixWorld();
      // The Sun's height over the ring plane, in the parent's frame.
      group.parent.getWorldQuaternion(turn);
      const sinB = toSun.copy(sun).normalize().applyQuaternion(turn.invert()).y;
      if (!(Math.abs(sinB - litFor) < 1e-4)) shade(sinB);
      // The layer moves down from a lifted eye; past the blocks, the floor shows.
      const side = Math.sign(sinB) || 1, eyeY = side * lift;
      mesh.position.y = -eyeY;
      floor.mesh.visible = lift > 0;
      floor.mesh.position.y = side * 2 * SIGMA - eyeY;
      const h = Math.hypot(group.position.x, group.position.z) || 1;
      floor.light(toSun, FLOOR_GAIN, group.position.x / h, group.position.z / h);
    },
    dispose() { mesh.geometry.dispose(); material.dispose(); floor.dispose(); },
  };
}
