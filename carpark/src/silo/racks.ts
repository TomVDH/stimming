// The racks: two rings of steel columns, with rails for one pallet in each cell.
import type { BufferGeometry } from 'three';
import { bare, box, painted, weld } from '../scene/steel.ts';
import { COLS, DOOR_BAY, FIRST, INNER, LEVELS, levelY, OUTER, PIT, STEP, TOP } from './dims.ts';

const paint: BufferGeometry[] = [], rails: BufferGeometry[] = [];
// Adds a box that is drawn for bay 0, then turned to bay k. Its z is the way out from the middle.
const at = (list: BufferGeometry[], k: number, w: number, h: number, d: number, x: number, y: number, z: number) => {
  box(list, w, h, d, x, y, z);
  list[list.length - 1].rotateY(k * STEP);
};
const TALL = TOP - PIT, HALF = (TOP + PIT) / 2;
// A column stands on each border between two bays.
for (let c = 0; c <= COLS; c++) {
  const k = FIRST - 0.5 + c;
  for (const r of [INNER, OUTER]) {
    // An H column: two flanges and a web.
    for (const s of [-1, 1]) at(paint, k, 0.14, TALL, 0.018, 0, HALF, r + s * 0.06);
    at(paint, k, 0.018, TALL, 0.11, 0, HALF, r);
  }
  for (let l = 0; l <= LEVELS; l++) at(paint, k, 0.07, 0.16, OUTER - INNER - 0.16, 0, levelY(l) - 0.2, (OUTER + INNER) / 2);
}
const SIDE = 1.13, FROM = INNER - 0.06, TO = OUTER + 0.1;
const cell = (k: number, y: number) => {
  // The pallet slides on two bare rails, each on its own beam.
  for (const s of [-1, 1]) {
    at(paint, k, 0.08, 0.13, TO - FROM, s * SIDE, y - 0.095, (TO + FROM) / 2);
    at(rails, k, 0.12, 0.03, TO - FROM, s * SIDE, y - 0.015, (TO + FROM) / 2);
  }
  // Flat beams from column to column carry them.
  for (const r of [INNER, OUTER]) at(paint, k, 2 * r * Math.sin(STEP / 2) - 0.14, 0.16, 0.08, 0, y - 0.24, r * Math.cos(STEP / 2));
};
for (let c = 0; c < COLS; c++) for (let l = 0; l < LEVELS; l++) cell(FIRST + c, levelY(l));
for (const k of DOOR_BAY) {
  cell(k, 0);
  for (const z of [INNER + 0.4, OUTER - 0.4]) for (const s of [-1, 1]) at(paint, k, 0.09, -PIT - 0.16, 0.09, s * SIDE, (PIT - 0.16) / 2, z);
}
weld(paint, painted);
weld(rails, bare);
