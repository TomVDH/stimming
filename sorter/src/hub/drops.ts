// The line-haul drops: a trench under a row of chutes, with a takeaway belt.
import { MeshBasicMaterial, MeshStandardMaterial, type Scene } from 'three';
import { BOX, copies, type Copy } from '../hall/parts.ts';
import { mats } from '../hall/surfaces.ts';
import { CHUTE, CHUTES, DROPS, LOOPS, SLOT, TAKE } from './flow.ts';

const pit = new MeshStandardMaterial({ color: 0x5f6368, roughness: 0.92 });
const rubber = new MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.82 });
const mouth = new MeshStandardMaterial({ color: 0x08090a, roughness: 1 });
const lamp = new MeshBasicMaterial({ color: 0xe9dfc6 });

export function buildDrops(scene: Scene) {
  const walls: Copy[] = [], belts: Copy[] = [], beds: Copy[] = [], yellow: Copy[] = [], plates: Copy[] = [], covers: Copy[] = [], lamps: Copy[] = [], dark: Copy[] = [];
  LOOPS.forEach((_, l) => {
    const x = SLOT.x(l), low = SLOT.end - TAKE.cover, len = SLOT.top - low, mid = (SLOT.top + low) / 2;
    const open = SLOT.top - SLOT.end, openMid = (SLOT.top + SLOT.end) / 2, out = TAKE.half + 0.05;
    walls.push({ x, y: -TAKE.deep - 0.05, z: mid, sx: 2 * TAKE.half + 0.2, sy: 0.1, sz: len });
    for (const e of [-1, 1]) walls.push({ x: x + e * out, y: -TAKE.deep / 2, z: mid, sx: 0.1, sy: TAKE.deep, sz: len });
    walls.push({ x, y: -TAKE.deep / 2, z: SLOT.top + 0.05, sx: 2 * TAKE.half, sy: TAKE.deep, sz: 0.1 });
    // The belt goes on under the floor.
    dark.push({ x, y: -TAKE.deep / 2, z: low - 0.05, sx: 2 * TAKE.half, sy: TAKE.deep, sz: 0.1 });
    belts.push({ x, y: TAKE.y - 0.05, z: mid, sx: 1, sy: 0.1, sz: len });
    beds.push({ x, y: TAKE.y - 0.2, z: mid, sx: 1.1, sy: 0.2, sz: len });
    for (const e of [-1, 1]) beds.push({ x: x + e * 0.54, y: TAKE.y + 0.06, z: mid, sx: 0.04, sy: 0.14, sz: len });
    for (let z = SLOT.top - 1; z > low; z -= 3) beds.push({ x, y: (TAKE.y - 0.3 - TAKE.deep) / 2, z, sx: 1, sy: TAKE.deep + TAKE.y - 0.3, sz: 0.08 });
    lamps.push({ x: x + TAKE.half - 0.03, y: -0.3, z: openMid, sx: 0.04, sy: 0.07, sz: open - 1 });
    // A kerb on the loop side; posts and two rails on the aisle side and the near end.
    yellow.push({ x: x - out, y: 0.07, z: openMid, sx: 0.1, sy: 0.14, sz: open });
    for (const y of [0.55, 1.1]) {
      yellow.push({ x: x + out, y, z: openMid, sx: 0.045, sy: 0.045, sz: open });
      yellow.push({ x, y, z: SLOT.top + 0.05, sx: 2 * out, sy: 0.045, sz: 0.045 });
    }
    for (let z = SLOT.top + 0.05; z > SLOT.end - 0.01; z -= CHUTE.gap) yellow.push({ x: x + out, y: 0.55, z, sx: 0.05, sy: 1.1, sz: 0.05 });
    covers.push({ x, y: 0.015, z: SLOT.end - TAKE.cover / 2, sx: 2 * TAKE.half + 0.2, sy: 0.03, sz: TAKE.cover });
    // A back plate stops each box over the trench.
    for (const k of DROPS) plates.push({ x: x + out - 0.04, y: 1.3, z: CHUTES[l][k].z - 0.25, sx: 0.03, sy: 0.8, sz: 1.3 });
  });
  copies(scene, BOX, pit, walls);
  copies(scene, BOX, rubber, belts);
  copies(scene, BOX, mats.frame, beds);
  copies(scene, BOX, mats.paintLine, yellow);
  copies(scene, BOX, mats.steel, plates);
  copies(scene, BOX, mats.deck, covers);
  copies(scene, BOX, lamp, lamps);
  copies(scene, BOX, mouth, dark);
}
