// The belts: dark rubber strips that roll under the tyres. In each cell two run across, one under each axle.
// The cells of the aisle, the lifts and the street also have strips along x, one under the tyres of each side.
import { type BufferGeometry, Color, InstancedBufferAttribute, InstancedMesh, Matrix4 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { T } from '../gpu.ts';
import { box, dress, steel } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { AISLE, bay, BAY, BAYS, BELT, cellX, colOf, COLS, floorOf, floorY, LANE, LIFTS } from './dims.ts';
import type { Spot } from './belts.ts';

// Every cell has a number: the bays, the aisle in front of them, the lifts, then the street belts.
const AISLES = BAYS, CABS = 2 * BAYS, LINE = CABS + LIFTS.length, CELLS = LINE + COLS;
const col = (x: number) => Math.round(x / (cellX(1) - cellX(0)) + (COLS - 1) / 2), floorAt = (y: number) => Math.round((y - floorY(0)) / (floorY(1) - floorY(0)));
/** The cell at a place. */
export function cellAt({ x, y, z }: Spot): number {
  const c = Math.min(COLS - 1, Math.max(0, col(x)));
  if (z > (AISLE + BELT) / 2) return LINE + c;
  const b = bay(Math.max(0, floorAt(y)), c);
  return z < (AISLE + BAY) / 2 ? b : LIFTS.includes(c) ? CABS + LIFTS.indexOf(c) : AISLES + b;
}

export const dark = dress(new MeshStandardNodeMaterial({ color: new Color(0x33393c), metalness: 0.3 }), steel);
// A belt shows ribs that move with its roll.
const rubber = (along: 'x' | 'z') => {
  const m = new MeshStandardNodeMaterial({ roughness: 0.85 }), u = T.positionGeometry[along].sub(T.attribute('roll', 'float')).div(0.17), f = T.fract(u);
  m.colorNode = T.mix(T.color(0x141517), T.color(0x4a4c50), T.smoothstep(0.62, 0.7, f).mul(T.smoothstep(0.98, 0.9, f)));
  return m;
};
const Y = -0.035, across: BufferGeometry[] = [], length: BufferGeometry[] = [], bed: BufferGeometry[] = [];
for (const x of [-1.38, 1.38]) box(across, 0.44, 0.07, LANE - 0.18, x, Y, 0);
for (const z of [-0.8, 0.8]) for (const [a, b] of [[-2.5, -1.64], [-1.12, 1.12], [1.64, 2.5]]) box(length, b - a, 0.062, 0.36, (a + b) / 2, Y - 0.004, z);
box(bed, 5.12, 0.05, LANE - 0.14, 0, -0.09, 0);
for (const z of [-1, 1]) box(bed, 5.12, 0.1, 0.06, 0, -0.07, z * (LANE / 2 - 0.1));
const many = (list: BufferGeometry[], m: MeshStandardNodeMaterial) => {
  const o = new InstancedMesh(mergeGeometries(list), m, CELLS);
  o.frustumCulled = false;
  scene.add(o);
  return o;
};
const rolls = { x: new InstancedBufferAttribute(new Float32Array(CELLS), 1), z: new InstancedBufferAttribute(new Float32Array(CELLS), 1) };
const strips = { x: many(length, rubber('x')), z: many(across, rubber('z')) }, beds = many(bed, dark);
for (const k of ['x', 'z'] as const) strips[k].geometry.setAttribute('roll', rolls[k]);

const at = new Matrix4(), none = new Matrix4().makeScale(0, 0, 0);
for (let n = 0; n < CELLS; n++) {
  const b = n % BAYS, up = n < CABS, lift = up && n >= AISLES && LIFTS.includes(colOf(b)), k = n - CABS;
  const x = up ? cellX(colOf(b)) : cellX(k < LIFTS.length ? LIFTS[k] : n - LINE), y = up ? floorY(floorOf(b)) : floorY(-1), z = up ? (n < BAYS ? BAY : AISLE) : k < LIFTS.length ? AISLE : BELT;
  at.makeTranslation(x, y, z);
  strips.z.setMatrixAt(n, lift ? none : at);
  strips.x.setMatrixAt(n, lift || n < BAYS ? none : at);
  beds.setMatrixAt(n, lift ? none : at);
}
/** Puts the belts of lift k at a height y. */
export function setCab(k: number, y: number) {
  at.makeTranslation(cellX(LIFTS[k]), y, AISLE);
  for (const o of [strips.x, strips.z, beds]) { o.setMatrixAt(CABS + k, at); o.instanceMatrix.needsUpdate = true; }
}
/** Rolls the belts under a car that went from one place to another one, on its run. */
export function roll(was: Spot, now: Spot, from: Spot, to: Spot) {
  const k = from.z === to.z ? 'x' : 'z', d = now[k] - was[k];
  if (!d) return;
  // Every belt of the run turns, also the one that the car has left.
  const a = cellAt(from), b = cellAt(to), own = k === 'x' && a >= LINE ? Array.from({ length: Math.abs(a - b) + 1 }, (_, i) => Math.min(a, b) + i) : [a, b];
  for (const n of own) rolls[k].setX(n, (rolls[k].getX(n) + d) % 17);
  rolls[k].needsUpdate = true;
}
