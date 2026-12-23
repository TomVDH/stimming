// The pallets: galvanised trays with two wheel tracks, and their lift arms.
// Each part is one instanced mesh, one instance for each pallet.
import { BufferGeometry, Color, InstancedMesh, Matrix4 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { T } from '../gpu.ts';
import { PALLETS } from '../park.ts';
import { BAY, DECK, rowZ } from './dims.ts';
import { fades, levels } from './cut.ts';
import { box, coat, dress, open, steel } from './steel.ts';
import { scene } from './world.ts';

const L = BAY.L - 0.3, W = BAY.D - 0.36;
// Ribs stand this high; tyres rest on their tops.
const RIB = 0.02, FLOOR = DECK - RIB;
// The end beams hold the arms. Their tops are a low bump for the wheels.
const END = { w: 0.17, h: DECK + 0.02 };
// How far an arm reaches to the outer chains, and to the chains in an inner column.
const REACH = 0.38, REAR = 0.09;

const gone = levels(PALLETS);
const zinc = dress(new MeshStandardNodeMaterial({ color: new Color(0x9ba1a4), metalness: 0.5 }), steel);
const arm = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);

function many(list: BufferGeometry[], m: MeshStandardNodeMaterial) {
  const o = new InstancedMesh(mergeGeometries(list), m, PALLETS);
  o.geometry.setAttribute('gone', gone);
  for (const g of list) g.dispose();
  // The instances move, so one fixed sphere cannot cull them.
  o.frustumCulled = false;
  scene.add(o);
  return o;
}

const tray: BufferGeometry[] = [];
box(tray, L - 2 * END.w, FLOOR - 0.03, W, 0, (FLOOR + 0.03) / 2, 0);
for (const s of [-1, 1]) {
  box(tray, END.w, END.h, W, s * (L - END.w) / 2, END.h / 2, 0);
  // A side lip keeps the wheels in; its foot is the tray's side beam.
  box(tray, L, 0.26, 0.05, 0, 0.13, s * (W / 2 - 0.025));
  box(tray, L, 0.03, 0.1, 0, 0.245, s * (W / 2 - 0.05));
}
// The hump between the tracks clears every car's floor.
box(tray, L - 2 * END.w, 0.05, 0.9, 0, FLOOR + 0.025, 0);
const RIBS = 30, STEP = (L - 2 * END.w) / RIBS;
for (let i = 0; i < RIBS; i++) for (const s of [-1, 1]) {
  box(tray, 0.05, RIB, 0.68, (i + 0.5 - RIBS / 2) * STEP, FLOOR + RIB / 2, s * 0.8);
  // The foot and the ends of a rib never show.
  open(tray, 3, 4, 5);
}
const trays = many(tray, zinc);

// The arms lie inside the end beams until a lift.
const front: BufferGeometry[] = [], rear: BufferGeometry[] = [];
for (const s of [-1, 1]) {
  box(front, 0.13, 0.065, 0.5, s * (L / 2 - 0.07), 0.115, W / 2 - 0.26);
  box(rear, 0.13, 0.065, 0.3, s * (L / 2 - 0.07), 0.115, 0.16 - W / 2);
}
const fronts = many(front, arm), rears = many(rear, arm);

for (const m of [zinc, arm]) fades(m, T.attribute('gone', 'float'));

const at = new Matrix4(), none = new Matrix4().makeScale(0, 0, 0);
/** Puts pallet p at x, y and z, with its arms out by reach, and hidden by cut. Both run from 0 to 1. */
export function setPallet(p: number, x: number, y: number, z: number, reach: number, cut: number) {
  gone.setX(p, cut);
  if (cut >= 1) { for (const o of [trays, fronts, rears]) o.setMatrixAt(p, none); return; }
  trays.setMatrixAt(p, at.makeTranslation(x, y, z));
  // The long arms point out of the tower; in an inner row they stop short.
  const k = z < 0 ? -1 : 1, far = Math.abs(z) > rowZ(0) - 0.01 ? REACH : REAR;
  at.makeRotationY(k < 0 ? Math.PI : 0);
  fronts.setMatrixAt(p, at.setPosition(x, y, z + k * far * reach));
  rears.setMatrixAt(p, at.setPosition(x, y, z - k * REAR * reach));
}
export function sendPallets() {
  for (const o of [trays, fronts, rears]) o.instanceMatrix.needsUpdate = true;
  gone.needsUpdate = true;
}
