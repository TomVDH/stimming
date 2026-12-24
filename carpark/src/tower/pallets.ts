// The tower's pallets: the shared trays, with arms that slide out to the lift chains.
import { BufferGeometry, Color, Matrix4 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { goes, L, many, setTray, W } from '../scene/pallets.ts';
import { box, coat, dress } from '../scene/steel.ts';
import { rowZ } from './dims.ts';

// How far an arm reaches to the outer chains, and to the chains in an inner column.
const REACH = 0.38, REAR = 0.09;
const arm = goes(dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat));

// The arms lie inside the end beams until a lift.
const front: BufferGeometry[] = [], rear: BufferGeometry[] = [];
for (const s of [-1, 1]) {
  box(front, 0.13, 0.065, 0.5, s * (L / 2 - 0.07), 0.115, W / 2 - 0.26);
  box(rear, 0.13, 0.065, 0.3, s * (L / 2 - 0.07), 0.115, 0.16 - W / 2);
}
const fronts = many(front, arm), rears = many(rear, arm);

const at = new Matrix4();
/** Puts pallet p at x, y and z, with its arms out by reach, and hidden by cut. Both run from 0 to 1. */
export function setPallet(p: number, x: number, y: number, z: number, reach: number, cut: number) {
  if (!setTray(p, x, y, z, 0, cut)) return;
  // The long arms point out of the tower; in an inner row they stop short.
  const k = z < 0 ? -1 : 1, far = Math.abs(z) > rowZ(0) - 0.01 ? REACH : REAR;
  at.makeRotationY(k < 0 ? Math.PI : 0);
  fronts.setMatrixAt(p, at.setPosition(x, y, z + k * far * reach));
  rears.setMatrixAt(p, at.setPosition(x, y, z - k * REAR * reach));
}
