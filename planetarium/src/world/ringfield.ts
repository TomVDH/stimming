// The ring's particles round the eye: ice blocks inside Saturn's A ring.
// Sizes follow a power law, q 3, after Cuzzi and others (2009).
// The field stands at the eye, scaled about it, so near blocks fit the clip planes.
import { Color, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { makeGlintMaterial } from './ringglint.ts';
import { makeRingFloor } from './ringfloor.ts';
import { makeRingWisps } from './ringwisps.ts';
import { ringAt } from './ringdata.ts';
import { R_KM } from './bands.ts';

// The layer's half thickness, in metres.
const SIGMA = 5;
// The near band: all sizes, out to 120 m. The far band: big blocks only, to 600 m.
// Each: smallest and largest radius, inner and outer reach, in metres; the most blocks; the mesh's detail.
const NEAR = { rMin: 0.3, rMax: 6, from: 3, to: 120, most: 16000, detail: 1 };
const FAR = { rMin: 1.5, rMax: 6, from: 120, to: 600, most: 32000, detail: 0 };
// The blocks' mean albedo, after Cuzzi and others (2009).
const ALBEDO = 0.5;
// The floor's light: the scene's Sun over pi, matched to the top blocks by eye.
const FLOOR_GAIN = 3 / Math.PI * 0.5;
// The scene's Sun over pi: a white surface's light, face on.
const SUN_K = 3 / Math.PI;
// Saturn's albedo and colour, linear, read from Cassini's colour mosaics.
const SAT_ALBEDO = 0.5, SAT_COLOUR = [1, 0.86, 0.62];
// The sine of Saturn's mean height over the plane, seen from the A ring.
const SAT_SIN = 0.2;
// The wisps' light, set by eye.
const WISP_GAIN = 3 / Math.PI;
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
function blockGeometry(rnd: () => number, detail: number) {
  const g = new IcosahedronGeometry(1, detail), p = g.attributes.position, n = g.attributes.normal, v = new Vector3();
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
type Band = typeof NEAR;

// One band of blocks: sizes on the power law, spread over a ring of the layer.
function makeBand(b: Band, rnd: () => number, sun: Vector3, tau: number, albedo: [number, number, number]) {
  // The mean face area of a block, pi r squared, over the size law.
  const meanArea = Math.PI * Math.log(b.rMax / b.rMin) / ((b.rMin ** -2 - b.rMax ** -2) / 2);
  const n = Math.min(b.most, Math.round(tau * Math.PI * (b.to ** 2 - b.from ** 2) / meanArea));
  // Each block's share of the Sun's light and its radius; the glints read them.
  const lit = new InstancedBufferAttribute(new Float32Array(n), 1);
  const size = new InstancedBufferAttribute(new Float32Array(n), 1);
  const shine = new InstancedBufferAttribute(new Float32Array(n), 1);
  const { material, saturn } = makeGlintMaterial(sun, lit, size, shine);
  const mesh = new InstancedMesh(blockGeometry(rnd, b.detail), material, n);
  const m = new Matrix4(), q = new Quaternion(), pos = new Vector3(), scale = new Vector3(), c = new Color(), axis = new Vector3();
  const [ar, ag, ab] = albedo, top = Math.max(ar, ag, ab) || 1;
  // Each block's own colour and height, for the light through the layer.
  const base = new Float32Array(n * 3), height = new Float32Array(n), tone = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    // The radius by inverse transform of N(r) ~ r^-3.
    const r = (b.rMin ** -2 - rnd() * (b.rMin ** -2 - b.rMax ** -2)) ** -0.5;
    let x = 0, z = 0;
    do { x = (rnd() * 2 - 1) * b.to; z = (rnd() * 2 - 1) * b.to; } while (x * x + z * z > b.to ** 2 || x * x + z * z < b.from ** 2);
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
    tone[i] = k;
    size.setX(i, r);
    mesh.setColorAt(i, c.setRGB(k * ar, k * ag, k * ab));
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  // After the floor, so the blocks stand in front of it.
  mesh.renderOrder = 2;
  return {
    mesh, n,
    // The blocks on the Sun's side of the layer shade the blocks behind them.
    // sinB: the sine of the Sun's height over the ring plane.
    shade(sinB: number) {
      const mu = Math.max(Math.abs(sinB), 0.01);
      for (let i = 0; i < n; i++) {
        // The share of the layer between the block and the Sun.
        const below = phi(height[i] / SIGMA), share = sinB < 0 ? below : 1 - below;
        const t = Math.exp(-tau * share / mu);
        mesh.setColorAt(i, c.setRGB(base[i * 3] * t, base[i * 3 + 1] * t, base[i * 3 + 2] * t));
        lit.setX(i, t);
        // Saturn's light comes in near the plane: its upper half from one side, its lower from the other.
        const p = phi(height[i] / SIGMA);
        shine.setX(i, tone[i] * (Math.exp(-tau * (1 - p) / SAT_SIN) + Math.exp(-tau * p / SAT_SIN)) / 2);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      lit.needsUpdate = shine.needsUpdate = true;
    },
    saturn,
    dispose() { mesh.geometry.dispose(); material.dispose(); },
  };
}

// sun: the Sun's direction in the scene.
export function makeRingField(sun: Vector3) {
  const rnd = rand(1979);
  const ring = ringAt(FIELD_AT * R_KM);
  const near = makeBand(NEAR, rnd, sun, ring.tau, ring.albedo);
  const far = makeBand(FAR, rnd, sun, ring.tau, ring.albedo);
  const top = Math.max(...ring.albedo) || 1;
  const floor = makeRingFloor(ring.tau, ring.albedo.map(v => v * ALBEDO / top) as [number, number, number]);
  const wisps = makeRingWisps(ring.tau, [0.9, 0.92, 1]);
  const group = new Group();
  group.add(near.mesh, far.mesh, floor.mesh, wisps.mesh);
  group.visible = false;
  // Metres to world radii, times the scale-up.
  group.scale.setScalar(FIELD_S / (R_KM * 1000));
  const local = new Vector3(), toSun = new Vector3(), toSat = new Vector3(), turn = new Quaternion();
  let litFor = NaN;

  return {
    group, count: near.n + far.n,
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
      if (!(Math.abs(sinB - litFor) < 1e-4)) { near.shade(sinB); far.shade(sinB); litFor = sinB; }
      // Saturn's light: its lit share as seen from here, its albedo, its solid angle.
      group.parent.getWorldPosition(toSat).sub(eye).normalize();
      const lit = (1 - toSat.dot(local.copy(sun).normalize())) / 2;
      const k = SUN_K * SAT_ALBEDO * lit * (1 / FIELD_AT) ** 2;
      const [sr, sg, sb] = ring.albedo.map((v, i) => v * SAT_COLOUR[i] * k);
      near.saturn(toSat, sr, sg, sb); far.saturn(toSat, sr, sg, sb);
      // The layer moves down from a lifted eye; past the blocks, the floor shows.
      const side = Math.sign(sinB) || 1, eyeY = side * lift;
      near.mesh.position.y = far.mesh.position.y = wisps.mesh.position.y = -eyeY;
      // Only a lifted eye sees the far band and the floor.
      far.mesh.visible = floor.mesh.visible = lift > 0;
      floor.mesh.position.y = side * 2 * SIGMA - eyeY;
      const h = Math.hypot(group.position.x, group.position.z) || 1;
      floor.light(toSun, FLOOR_GAIN, group.position.x / h, group.position.z / h);
      wisps.light(toSun, WISP_GAIN, group.position.x / h, group.position.z / h);
    },
    dispose() { near.dispose(); far.dispose(); floor.dispose(); wisps.dispose(); },
  };
}
