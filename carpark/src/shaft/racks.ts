// The racks: steel columns and beams that hold two pallets on each side of the lift, on every level.
import type { BufferGeometry } from 'three';
import { bare, box, painted, weld } from '../scene/steel.ts';
import { CELL, DEEP, LEVELS, levelY, MID } from './dims.ts';

// The pallets pass between two frames, one in front and one behind.
const FRAME = 2.84, NEAR = 1.36, FAR = 6.42, TOP = -0.3;
const paint: BufferGeometry[] = [], rails: BufferGeometry[] = [];
for (const m of MID) for (const side of [-1, 1]) {
  for (const z of [-FRAME, FRAME]) {
    for (const x of [NEAR, CELL * 1.5]) {
      // An H column: two flanges and a web.
      for (const e of [-1, 1]) box(paint, 0.13, TOP - DEEP, 0.018, m + side * x, (TOP + DEEP) / 2, z + e * 0.056);
      box(paint, 0.018, TOP - DEEP, 0.1, m + side * x, (TOP + DEEP) / 2, z);
    }
    for (let l = 0; l < LEVELS; l++) {
      const y = levelY(l), x = m + side * (NEAR + FAR) / 2;
      box(paint, FAR - NEAR, 0.17, 0.07, x, y - 0.115, z - Math.sign(z) * 0.03);
      // The pallets slide on a bare rail.
      box(rails, FAR - NEAR, 0.03, 0.12, x, y - 0.015, z - Math.sign(z) * 0.14);
    }
  }
}
weld(paint, painted);
weld(rails, bare);
