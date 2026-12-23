// The lift chains: a pair at each side of a bay, on the column faces.
// Each bay in each row has its own drive, so its chains run alone.
import { Color, CylinderGeometry, MeshStandardMaterial, Plane, Vector3 } from 'three';
import type { BufferGeometry, Mesh } from 'three';
import { B, R } from '../park.ts';
import { BAY, rowZ, tall, X0, zf } from './dims.ts';
import { renderer } from '../setup.ts';
import { box, COL, dress, painted, weld } from './steel.ts';

// One floor is a whole number of pitch pairs, so a lift ends on the same links.
const PITCH = 0.2, PAIR = 2 * PITCH, LINKS = Math.ceil(tall / PITCH) + 2;
// The drive shaft's height and depth, and the chain's turn round it.
const TOP = tall - 0.14, SHAFT = zf + COL.d / 2, TURN = 0.06;

const oiled = dress(new MeshStandardMaterial({ color: new Color(0x7d746a), metalness: 0.45 }), 'sfTint(sfSteel(vT, normalize(vN)), diffuse)', false);
// The strands run past the guards; the planes cut them inside.
renderer.localClippingEnabled = true;
oiled.clippingPlanes = [new Plane(new Vector3(0, 1, 0), -0.15), new Plane(new Vector3(0, -1, 0), TOP)];
oiled.clipShadows = true;
const guard = dress(new MeshStandardMaterial({ color: new Color(0x8f6c1e) }), 'sfMetal(vT, normalize(vN), diffuse, uChips)', true);
const rod = dress(new MeshStandardMaterial({ metalness: 1 }), 'sfSteel(vT.yxz, normalize(vN).yxz)', false);

// One strand: a roller at each pitch, joined by inner and outer plates in turn.
function strand(list: BufferGeometry[], x: number, z: number) {
  for (let i = 0; i < LINKS; i++) {
    const y = (i - 1) * PITCH, gap = i % 2 ? 0.026 : 0.04;
    box(list, 0.066, 0.06, 0.04, x, y, z);
    for (const s of [-1, 1]) box(list, 0.013, PITCH + 0.04, 0.05, x + s * gap, y + PITCH / 2, z);
  }
}

const covers: BufferGeometry[] = [], rear: BufferGeometry[] = [], shafts: BufferGeometry[] = [];
// The strands that rise with a pallet, and those that come back down.
const rise: Mesh[] = [], back: Mesh[] = [];
for (let r = 0; r < R; r++) for (let b = 0; b < B; b++) {
  // The drive is on the outer side of its row.
  const k = Math.sign(rowZ(r));
  const up: BufferGeometry[] = [], down: BufferGeometry[] = [];
  for (const [line, s] of [[b, 1], [b + 1, -1]]) {
    const x = X0 + line * BAY.L;
    strand(up, x + s * 0.085, k * (SHAFT + TURN));
    strand(down, x + s * 0.085, k * (SHAFT - TURN));
    // The middle columns leave room only inside the H.
    strand(up, x + s * 0.054, k * (COL.d / 2 - 0.035));
  }
  rise.push(weld(up, oiled));
  back.push(weld(down, oiled));
  shafts.push(new CylinderGeometry(0.035, 0.035, BAY.L - 0.3, 12).rotateZ(Math.PI / 2).translate(X0 + (b + 0.5) * BAY.L, TOP, k * SHAFT));
}
// Guards cover the sprockets, and the ends of each strand.
for (let i = 0; i <= B; i++) {
  const x = X0 + i * BAY.L;
  for (const k of [-1, 1]) {
    box(covers, 0.36, 0.28, 0.24, x, TOP, k * (SHAFT + 0.02));
    box(covers, 0.36, 0.34, 0.2, x, 0.22, k * (SHAFT + 0.03));
  }
  box(rear, 0.29, 0.28, COL.d + 0.06, x, TOP, 0);
}
weld(covers, guard);
weld(rear, painted);
weld(shafts, rod);

/** Runs each lift's chains to its climb, in floors. */
export function runChains(climb: Float32Array) {
  for (let b = 0; b < rise.length; b++) {
    const m = climb[b] * BAY.H, y = m - PAIR * Math.round(m / PAIR);
    rise[b].position.y = y;
    back[b].position.y = -y;
  }
}
