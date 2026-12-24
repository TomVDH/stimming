// The racks: steel columns and bare rails that hold two pallets behind the aisle, in every bay on every level.
import type { BufferGeometry } from 'three';
import { bare, box, painted, weld } from '../scene/steel.ts';
import { BAY, BAYS, bayX, FLOOR, LEVELS, levelY, ROOF, ROW } from './dims.ts';
import { hull } from './hull.ts';

// The pallets slide along z between the column lines.
const NEAR = ROW[0] + 1.33, FAR = ROW[1] - 1.33, GAP = (ROW[0] + ROW[1]) / 2, EDGE = BAY.L / 2;
const paint: BufferGeometry[] = [], rails: BufferGeometry[] = [];
for (let i = 0; i <= BAYS; i++) {
  const x = bayX(0) - EDGE + i * BAY.L;
  for (const z of [NEAR, GAP, FAR]) {
    // An H column: two flanges and a web.
    for (const s of [-1, 1]) box(paint, 0.018, ROOF - FLOOR, 0.13, x + s * 0.056, (ROOF + FLOOR) / 2, z);
    box(paint, 0.1, ROOF - FLOOR, 0.018, x, (ROOF + FLOOR) / 2, z);
  }
}
for (let l = 0; l <= LEVELS; l++) {
  const y = levelY(l);
  for (const z of [NEAR, FAR]) box(paint, BAYS * BAY.L, 0.12, 0.06, 0, y - 0.24, z);
  if (l < LEVELS) for (let b = 0; b < BAYS; b++) for (const s of [-1, 1]) {
    const x = bayX(b) + s * (EDGE - 0.24);
    box(paint, 0.07, 0.15, NEAR - FAR, x + s * 0.05, y - 0.105, (NEAR + FAR) / 2);
    box(rails, 0.12, 0.03, NEAR - FAR, x, y - 0.015, (NEAR + FAR) / 2);
  }
}
weld(paint, painted, hull);
weld(rails, bare, hull);
