// The lamps: arms on the street poles, posts with one or two heads, and slim battens under the roofs.
import { CylinderGeometry } from 'three';
import { makeLamps } from '../../../../shared/diorama/lamps.js';
import { INSIDE, MASTS, PARKS, ROADSIDE, SQUARE, STREET } from '../lamps.ts';
import type { Post } from '../lamps.ts';
import { PARTS } from './grey.ts';
import { scene } from './world.ts';

/** The lamps, all with the warm light of the street. */
export const LAMPS = makeLamps({ scene, parts: PARTS });
type Ink = 'black' | 'steel';
/** The arm of a street lamp, on a post that stands already. It rises a little, then reaches over the road. */
function arm({ x, z, foot, high, dx, dz, reach, power }: Post, tone: Ink) {
  const y = foot + high;
  LAMPS.tube(tone, [x, y - 0.5, z], [x + dx * 0.5, y + 0.02, z + dz * 0.5], 0.05, 0.045);
  LAMPS.tube(tone, [x + dx * 0.5, y + 0.02, z + dz * 0.5], [x + dx * (reach - 0.3), y + 0.06, z + dz * (reach - 0.3)], 0.045, 0.035);
  LAMPS.head(x + dx * reach, y, z + dz * reach, dx, dz, tone, power);
}
/** A post of its own, r metres thick at its foot. */
function pole({ x, z, foot, high }: Post, tone: Ink, r: number) {
  LAMPS.tube(tone, [x, foot, z], [x, foot + high, z], r, r * 0.6);
  PARTS.add(new CylinderGeometry(r * 1.7, r * 1.8, 0.4, 10).translate(x, foot + 0.2, z), tone);
}
/** Two heads on a cross arm. */
function pair({ x, z, foot, high, dx, dz, reach, power }: Post, tone: Ink) {
  const y = foot + high;
  for (const s of [-1, 1]) {
    LAMPS.tube(tone, [x, y - 0.05, z], [x + s * dx * (reach - 0.3), y + 0.05, z + s * dz * (reach - 0.3)], 0.045, 0.035);
    LAMPS.head(x + s * dx * reach, y, z + s * dz * reach, s * dx, s * dz, tone, power);
  }
}
/** A round flat head on a low post. */
function round({ x, z, foot, high, power }: Post, tone: Ink) {
  const y = foot + high;
  PARTS.add(new CylinderGeometry(0.34, 0.38, 0.07, 20).translate(x, y + 0.035, z), tone);
  PARTS.add(new CylinderGeometry(0.05, 0.34, 0.06, 20).translate(x, y + 0.1, z), tone);
  LAMPS.light(x, y - 0.02, z, 0, power);
}
/** Adds the posts, the arms, the heads and the faces. The street poles stand already: scene/wires.ts builds them. */
export function lamps() {
  for (const l of STREET) arm(l, 'black');
  for (const l of ROADSIDE) { pole(l, 'steel', 0.11); arm(l, 'steel'); }
  for (const l of MASTS) { pole(l, 'steel', 0.17); pair(l, 'steel'); }
  for (const l of PARKS) { pole(l, 'steel', 0.09); pair(l, 'steel'); }
  for (const l of SQUARE) { pole(l, 'black', 0.07); round(l, 'black'); }
  for (const { x, y, z, power, hang } of INSIDE) {
    LAMPS.head(x, y, z, 1, 0, 'steel', power);
    if (hang) LAMPS.tube('steel', [x, y + 0.05, z], [x, y + hang, z], 0.02, 0.02);
  }
  LAMPS.build();
}
