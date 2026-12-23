// The steel frame: H columns, I beams, bracing, joint plates and rails.
import type { BufferGeometry } from 'three';
import { bare, box, painted, weld } from '../scene/steel.ts';
import { B, BAY, F, floorY, LINES, R, rowZ, tall, X0, zf } from './dims.ts';

const paint: BufferGeometry[] = [], rails: BufferGeometry[] = [];
// Column and beam sizes, in metres.
export const COL = { w: 0.3, d: 0.2, t: 0.045 }, BEAM = { h: 0.26, d: 0.16, t: 0.04 };
// The beam top is the floor line.
const beamY = (y: number) => floorY(y) - BEAM.h / 2;

for (let i = 0; i <= B; i++) {
  const x = X0 + i * BAY.L;
  for (const [k, z] of LINES.entries()) {
    // The open side of the H faces out.
    // The inner columns are thinner, so a pallet can cross between two.
    const outer = k % R === 0, w = outer ? COL.w : COL.w - 0.03, t = outer ? COL.t : COL.t - 0.015;
    for (const s of [-1, 1]) box(paint, t, tall, COL.d, x + s * (w - t) / 2, tall / 2, z);
    box(paint, w - 2 * t, tall, 0.03, x, tall / 2, z);
    box(paint, COL.w + 0.2, 0.05, COL.d + 0.16, x, 0.025, z);
    // Stiffeners close the H at each beam flange.
    for (let y = 1; y <= F; y++) for (const s of [-1, 1]) box(paint, COL.w - 2 * COL.t, BEAM.t, COL.d - 0.02, x, beamY(y) + s * (BEAM.h - BEAM.t) / 2, z);
  }
  // Cross beams tie each column line to the next at each floor.
  for (let y = 1; y <= F; y++) for (let k = 0; k < R; k++) {
    const len = LINES[k] - LINES[k + 1] - COL.d, z = (LINES[k] + LINES[k + 1]) / 2;
    for (const s of [-1, 1]) box(paint, 0.14, BEAM.t, len, x, beamY(y) + s * (BEAM.h - BEAM.t) / 2, z);
    box(paint, 0.03, BEAM.h - 2 * BEAM.t, len, x, beamY(y), z);
  }
}
for (let b = 0; b < B; b++) {
  const x = X0 + (b + 0.5) * BAY.L, len = BAY.L - COL.w;
  for (let y = 1; y <= F; y++) for (const z of LINES) {
    for (const s of [-1, 1]) box(paint, len, BEAM.t, BEAM.d, x, beamY(y) + s * (BEAM.h - BEAM.t) / 2, z);
    box(paint, len, BEAM.h - 2 * BEAM.t, 0.03, x, beamY(y), z);
    // An end plate and a haunch at each column.
    for (const s of [-1, 1]) {
      box(paint, 0.04, BEAM.h + 0.14, BEAM.d + 0.02, x + s * (len / 2 - 0.02), beamY(y) - 0.07, z);
      box(paint, 0.26, 0.1, 0.03, x + s * (len / 2 - 0.17), beamY(y) - BEAM.h / 2 - 0.05, z);
    }
  }
}
// The outer rails lie between the pallets and the columns, on brackets off the beams.
// The inner rails and the cross rails lie flush, so a pallet can cross over them.
const RAIL = 1.265;
for (let y = 0; y < F; y++) for (let r = 0; r < R; r++) for (const s of [-1, 1]) {
  const z = rowZ(r) + s * RAIL, outer = r === (s > 0 ? 0 : R - 1);
  box(rails, -2 * X0, 0.07, 0.05, 0, floorY(y) + (outer ? 0.035 : -0.03), z);
  if (y && outer) for (let i = 0; i < B * 4; i++) box(paint, 0.08, 0.05, 0.14, X0 + (i + 0.5) * BAY.L / 4, floorY(y) - 0.026, z + s * 0.05);
}
for (let y = 0; y < F; y++) for (let b = 0; b < B; b++) for (const s of [-1, 1]) {
  box(rails, 0.05, 0.07, 2 * (zf - 0.16), X0 + (b + 0.5) * BAY.L + s * 2.3, floorY(y) - 0.036, 0);
}
weld(paint, painted);
weld(rails, bare);
