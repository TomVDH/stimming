// The lift chains: a pair at each side of a bay, on the column faces.
// Each bay in each row has its own drive, so its chains run alone.
import { type BufferGeometry, Color, CylinderGeometry, InstancedMesh, Matrix4 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type N, T } from '../gpu.ts';
import { bare, box, coat, dress, open, painted, steel, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { B, BAY, LINES, R, tall, X0, zf } from './dims.ts';
import { COL } from './frame.ts';

// One floor is a whole number of pitch pairs, so a lift ends on the same links.
const PITCH = 0.2, PAIR = 2 * PITCH, LINKS = Math.ceil(tall / PITCH) + 2;
// The drive shaft's height and depth, and the chain's turn round it.
const TOP = tall - 0.14, SHAFT = zf + COL.d / 2, TURN = 0.06;

const oiled = dress(new MeshStandardNodeMaterial({ color: new Color(0x7d746a), metalness: 0.45 }), steel);
// The strands run past the guards; the mask cuts them inside.
(oiled as N).maskNode = T.positionWorld.y.greaterThan(0.15).and(T.positionWorld.y.lessThan(TOP));
const guard = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);

// An outer strand: a roller at each pitch, joined by inner and outer plates in turn.
const fine: BufferGeometry[] = [], plain: BufferGeometry[] = [];
for (let i = 0; i < LINKS; i++) {
  const y = (i - 1) * PITCH, gap = i % 2 ? 0.026 : 0.04;
  // Faces that the next link hides stay out.
  box(fine, 0.066, 0.06, 0.04, 0, y, 0);
  open(fine, 0, 1);
  for (const s of [-1, 1]) {
    box(fine, 0.013, PITCH + 0.04, 0.05, s * gap, y + PITCH / 2, 0);
    open(fine, 2, 3);
  }
  // Deep in the tower a link is one block.
  box(plain, 2 * gap + 0.013, PITCH, 0.045, 0, y + PITCH / 2, 0);
  open(plain, 2, 3);
}

// Each strand hangs at x and z and follows one drive, up or back down.
interface Strand { x: number; z: number; drive: number; way: number }
const near: Strand[] = [], deep: Strand[] = [];
const covers: BufferGeometry[] = [], boxes: BufferGeometry[] = [], shafts: BufferGeometry[] = [];
for (let r = 0; r < R; r++) for (let b = 0; b < B; b++) {
  const drive = r * B + b;
  // k is the side of the row: 1 for its front line, -1 for its back line.
  for (const k of [1, -1]) {
    const line = k > 0 ? r : r + 1, outer = line % R === 0;
    // An inner column leaves room only inside its H.
    const z = LINES[line] + (outer ? k * COL.d / 2 : -k * (COL.d / 2 - 0.035));
    for (const [i, s] of [[b, 1], [b + 1, -1]]) {
      const x = X0 + i * BAY.L;
      if (outer) near.push({ x: x + s * 0.085, z: z + k * TURN, drive, way: 1 }, { x: x + s * 0.085, z: z - k * TURN, drive, way: -1 });
      else deep.push({ x: x + s * 0.054, z, drive, way: 1 });
    }
    // An outer row has its drive outside, an inner row on its front line.
    if (outer || (k > 0 && r < R - 1)) shafts.push(new CylinderGeometry(0.035, 0.035, BAY.L - 0.3, 12).rotateZ(Math.PI / 2).translate(X0 + (b + 0.5) * BAY.L, TOP, z));
  }
}
// Guards cover the sprockets, and the ends of each strand.
for (let i = 0; i <= B; i++) {
  const x = X0 + i * BAY.L;
  for (const k of [-1, 1]) {
    box(covers, 0.36, 0.28, 0.24, x, TOP, k * (SHAFT + 0.02));
    box(covers, 0.36, 0.34, 0.2, x, 0.22, k * (SHAFT + 0.03));
  }
  for (const z of LINES.slice(1, -1)) box(boxes, 0.29, 0.28, COL.d + 0.06, x, TOP, z);
}
weld(covers, guard);
weld(boxes, painted);
weld(shafts, bare);

// All strands of one kind are one instanced mesh.
const hung = ([[near, fine], [deep, plain]] as const).map(([strands, list]) => {
  const o = new InstancedMesh(mergeGeometries(list), oiled, strands.length);
  for (const g of list) g.dispose();
  // The strands span the tower, so culling never helps.
  o.frustumCulled = false;
  scene.add(o);
  return { o, strands };
});

const at = new Matrix4();
/** Runs each lift's chains to its climb, in floors. */
export function runChains(climb: Float32Array) {
  for (const { o, strands } of hung) {
    for (const [i, s] of strands.entries()) {
      const m = climb[s.drive] * BAY.H;
      o.setMatrixAt(i, at.makeTranslation(s.x, s.way * (m - PAIR * Math.round(m / PAIR)), s.z));
    }
    o.instanceMatrix.needsUpdate = true;
  }
}
