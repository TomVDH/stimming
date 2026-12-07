// Shavings: curls lift off the gouge flute, chips spray down off the cut.
// They fly, tumble, land on the bed or the bench, and stay until Reset.
import {
  BufferGeometry, Color, DoubleSide, Euler, Float32BufferAttribute, InstancedMesh, Matrix4,
  MeshStandardMaterial, Quaternion, Vector3,
} from 'three';
import { woodU } from '../wood.ts';
import { scene } from './world.ts';

// Tuning, edited by the Dev sheet: how much flies per unit of wood removed.
export const SHAVE = { amount: 1 };
// The tool in hand sets the share of curls and chips.
export const BITS = { curl: 1, chip: 1 };

// Wood volume, in cubic scene units, for one curl and for one chip.
const PER_CURL = 0.0025, PER_CHIP = 0.0004;
const CURLS = 400, CHIPS = 900;
// Landing heights: the bed ways, then the bench top.
const BED_TOP = -0.95, BENCH_TOP = -1.7;
const BED_X = [-2.75, 2.85], BED_Z = 0.36;
const BENCH_X = 4, BENCH_Z = [-1.2, 1.4];

// One curl: a thin ribbon that rolls up into a loose spiral.
function curlGeometry() {
  const seg = 28, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const a = t * Math.PI * 2.6;
    const r = 0.045 * (1 - 0.55 * t);
    // The ribbon winds round x and drifts along x, so the turns do not overlap.
    const y = Math.sin(a) * r, z = Math.cos(a) * r, x = t * 0.05;
    pos.push(x - 0.02, y, z, x + 0.02, y, z);
    if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// One chip: a small bent flake.
function chipGeometry() {
  const p = [-0.012, 0, -0.008, 0.012, 0.002, -0.006, -0.01, 0.003, 0.008, 0.011, -0.001, 0.009, 0, 0.004, 0];
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setIndex([0, 1, 4, 1, 3, 4, 3, 2, 4, 2, 0, 4]);
  g.computeVertexNormals();
  return g;
}

// Fresh cut beech: pale, a little rough, thin enough to show both faces.
const mat = new MeshStandardMaterial({ roughness: 0.75, side: DoubleSide });

const m4 = new Matrix4(), sv = new Vector3(), dq = new Quaternion(), eu = new Euler(), tint = new Color();

interface Bit { p: Vector3; v: Vector3; q: Quaternion; w: Vector3; s: number; flying: boolean; }
function pool(mesh: InstancedMesh, n: number) {
  mesh.count = 0;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const bits: Bit[] = [];
  for (let i = 0; i < n; i++) bits.push({ p: new Vector3(), v: new Vector3(), q: new Quaternion(), w: new Vector3(), s: 1, flying: false });
  // Colours exist from the start, so the first shaving needs no new shader.
  for (let i = 0; i < n; i++) mesh.setColorAt(i, tint.set(0xffffff));
  return { mesh, bits, next: 0, used: 0 };
}
const curls = pool(new InstancedMesh(curlGeometry(), mat, CURLS), CURLS);
const chips = pool(new InstancedMesh(chipGeometry(), mat, CHIPS), CHIPS);
type Pool = typeof curls;

let airborne = 0;
let owed = { curl: 0, chip: 0 };

function place(pl: Pool, i: number) {
  const b = pl.bits[i];
  m4.compose(b.p, b.q, sv.setScalar(b.s));
  pl.mesh.setMatrixAt(i, m4);
}
// Throws one bit from the cut. Curls lift up the flute; chips spray down.
function spawn(pl: Pool, x: number, r: number, curl: boolean, side: number) {
  const i = pl.next;
  pl.next = (pl.next + 1) % pl.bits.length;
  pl.used = Math.min(pl.bits.length, pl.used + 1);
  pl.mesh.count = pl.used;
  const b = pl.bits[i];
  if (!b.flying) airborne++;
  b.flying = true;
  b.p.set(x + (Math.random() - 0.5) * 0.04, 0.02, r + 0.01);
  const k = Math.random();
  if (curl) b.v.set(side * 0.6 + (k - 0.5) * 0.8, 1.6 + k * 1.6, 0.9 + Math.random() * 0.9);
  else b.v.set((Math.random() - 0.5) * 1.2, -2.5 - k * 3, 0.6 + Math.random() * 1.6);
  b.q.setFromEuler(eu.set(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3));
  b.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(curl ? 14 : 30);
  b.s = curl ? 0.7 + Math.random() * 0.7 : 0.6 + Math.random() * 0.9;
  tint.copy(woodU.uEarly.value).lerp(woodU.uLate.value, Math.random() * 0.35).multiplyScalar(1.05 + Math.random() * 0.15);
  pl.mesh.setColorAt(i, tint);
  if (pl.mesh.instanceColor) pl.mesh.instanceColor.needsUpdate = true;
  place(pl, i);
}

// The cut removed vol at axis position x, radius r; side is the way the tool moves.
export function shave(vol: number, x: number, r: number, side: number) {
  if (vol <= 0) return;
  owed.curl += vol * SHAVE.amount * BITS.curl / PER_CURL;
  owed.chip += vol * SHAVE.amount * BITS.chip / PER_CHIP;
  // A frame throws a few at most, so a big sweep does not burst.
  for (let n = 0; owed.curl >= 1 && n < 4; n++, owed.curl--) spawn(curls, x, r, true, side);
  for (let n = 0; owed.chip >= 1 && n < 12; n++, owed.chip--) spawn(chips, x, r, false, side);
  owed.curl = Math.min(owed.curl, 2);
  owed.chip = Math.min(owed.chip, 4);
}

function floor(x: number, z: number) {
  // The banjo stands on the bed under the rest.
  if (Math.abs(x) < 0.25 && z > -0.33 && z < 0.63) return BED_TOP + 0.14;
  if (x > BED_X[0] && x < BED_X[1] && Math.abs(z) < BED_Z) return BED_TOP;
  if (Math.abs(x) < BENCH_X && z > BENCH_Z[0] && z < BENCH_Z[1]) return BENCH_TOP;
  return -Infinity;
}
function fly(pl: Pool, dt: number, g: number, drag: number) {
  let moved = false;
  for (let i = 0; i < pl.used; i++) {
    const b = pl.bits[i];
    if (!b.flying) continue;
    moved = true;
    b.v.y -= g * dt;
    b.v.multiplyScalar(Math.exp(-drag * dt));
    b.p.addScaledVector(b.v, dt);
    dq.setFromEuler(eu.set(b.w.x * dt, b.w.y * dt, b.w.z * dt));
    b.q.multiply(dq);
    const h = floor(b.p.x, b.p.z);
    if (b.p.y <= h + 0.004) {
      // A light bit hardly bounces: it settles where it lands.
      b.p.y = h + 0.004;
      if (Math.abs(b.v.y) > 1.2) { b.v.y *= -0.2; b.v.x *= 0.4; b.v.z *= 0.4; b.w.multiplyScalar(0.4); }
      else { b.flying = false; airborne--; }
    }
    // A bit that falls past the bench is gone from view.
    if (b.p.y < BENCH_TOP - 1) { b.flying = false; airborne--; b.s = 0; }
    place(pl, i);
  }
  if (moved) pl.mesh.instanceMatrix.needsUpdate = true;
}
// Curls are light and catch the air; chips fall hard.
export function stepShavings(dt: number) {
  if (!airborne) return;
  const h = Math.min(dt, 0.05) / 2;
  for (let s = 0; s < 2; s++) { fly(curls, h, 22, 1.6); fly(chips, h, 40, 0.8); }
}
export const shavingsFlying = () => airborne > 0;
export function sweep() {
  for (const pl of [curls, chips]) {
    for (const b of pl.bits) b.flying = false;
    pl.used = pl.next = pl.mesh.count = 0;
  }
  airborne = 0;
  owed = { curl: 0, chip: 0 };
}
