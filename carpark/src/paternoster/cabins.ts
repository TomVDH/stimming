// The cabins: a light steel cage on each pallet. Two pins carry it, one at each end.
// An arm holds each pin on its chain, and a roller runs in the guide rail.
import { type BufferGeometry, Color, CylinderGeometry, ExtrudeGeometry, InstancedMesh, Matrix4, Path, Shape, Vector2 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { goes, L, many, setTray } from '../scene/pallets.ts';
import { bare, box, coat, dress } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { AHEAD, ARM, CABIN, CHAIN, PALLETS, PIN } from './dims.ts';
import { TUBE } from './lampmap.ts';

const cage = goes(dress(new MeshStandardNodeMaterial({ color: new Color(0x5f6b68) }), coat));
const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
// A round bar along x.
const bar = (r: number, long: number, x: number, y: number, z: number) => new CylinderGeometry(r, r, long, 16).rotateZ(Math.PI / 2).translate(x, y, z);

// Each end is a portal, so a car can drive through. Its beam carries the pin.
const parts: BufferGeometry[] = [], END = L / 2 - 0.045, POST = CABIN.wide / 2 - 0.035, ROOF = PIN - 0.06;
for (const s of [-1, 1]) {
  for (const k of [-1, 1]) {
    box(parts, 0.08, ROOF - 0.08, 0.07, s * END, (ROOF + 0.08) / 2, k * POST);
    // A knee stiffens each corner, and a foot plate holds the tray.
    box(parts, 0.04, 0.05, 0.42, s * END, ROOF - 0.17, k * (POST - 0.16));
    box(parts, 0.26, 0.16, 0.05, s * (END - 0.08), 0.13, k * (POST - 0.01));
    // The roof beams run from end to end over the sides.
    if (s > 0) box(parts, 2 * END, 0.07, 0.05, 0, ROOF, k * POST);
  }
  box(parts, 0.09, 0.1, 2 * POST + 0.07, s * END, ROOF, 0);
  box(parts, 0.07, 0.2, 0.3, s * END, PIN - 0.04, 0);
  parts.push(bar(0.045, 0.36, s * (END + 0.16), PIN, 0));
}
for (const x of [-1.3, 0, 1.3]) box(parts, 0.05, 0.05, 2 * POST, x, ROOF, 0);
// The lamp's housing hangs from the cross beams.
box(parts, 2 * TUBE.half + 0.12, 0.05, 0.12, 0, TUBE.high + 0.043, 0);
const cages = many(parts, cage);

// An arm is a plate with a wide foot on the chain. Its length lies along x.
const plate = () => {
  const s = new Shape([[-0.05, -0.34], [0.08, -0.36], [ARM - 0.02, -0.11], [ARM + 0.1, -0.05], [ARM + 0.1, 0.05], [ARM - 0.02, 0.11], [0.08, 0.36], [-0.05, 0.34]].map(([x, y]) => new Vector2(x, y)));
  const hole = new Path([[0.13, -0.2], [0.6, -0.08], [0.6, 0.08], [0.13, 0.2]].map(([x, y]) => new Vector2(x, y)));
  s.holes.push(hole);
  return new ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false });
};
const arm: BufferGeometry[] = [], rolls: BufferGeometry[] = [];
for (const s of [-1, 1]) {
  arm.push(plate().translate(0, 0, s * (CHAIN - 0.085) - 0.0175));
  arm.push(new CylinderGeometry(0.085, 0.085, 0.12, 20).rotateX(Math.PI / 2).translate(ARM, 0, s * (CHAIN - 0.09)));
  rolls.push(new CylinderGeometry(0.115, 0.115, 0.07, 24).rotateX(Math.PI / 2).translate(ARM, 0, s * (CHAIN + 0.01)));
}
// Extruded plates have no index, so every part goes without one.
const flat = (list: BufferGeometry[]) => {
  const g = mergeGeometries(list.map(o => (o.index ? o.toNonIndexed() : o)));
  // The surface shader reads uv as a shift, and an even one hides it.
  g.attributes.uv.array.fill(0.4);
  return g;
};
const arms = [new InstancedMesh(flat(arm), yellow, PALLETS), new InstancedMesh(flat(rolls), bare, PALLETS)];
for (const o of arms) { o.frustumCulled = false; scene.add(o); }

const at = new Matrix4();
/** Puts cabin p at x and y. The arm starts at the chain, and leans by a from straight down. */
export function setCabin(p: number, x: number, y: number, chainX: number, chainY: number, a: number) {
  setTray(p, x, y, 0, AHEAD);
  cages.setMatrixAt(p, at.makeRotationY(AHEAD).setPosition(x, y, 0));
  at.makeRotationZ(a - Math.PI / 2).setPosition(chainX, chainY, 0);
  for (const o of arms) o.setMatrixAt(p, at);
}
export const sendCabins = () => { for (const o of arms) o.instanceMatrix.needsUpdate = true; };
