// The three lifts: a deck on four guide rails. The robot rides on it with its pallet.
import { type BufferGeometry, Group } from 'three';
import { bare, box, painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { CELL, cellZ, floorY, LANE, LEG, LEVELS, LIFTS } from './dims.ts';
import { dark, yellow } from './robots.ts';

const X = CELL / 2 - 0.16, Z = LANE / 2 - 0.1, LOW = floorY(LEVELS - 1) - 0.8, TOP = -0.3;
const rails: BufferGeometry[] = [], feet: BufferGeometry[] = [];
for (const r of LIFTS) for (const x of [-X, X]) for (const z of [-Z, Z]) {
  box(rails, 0.07, TOP - LOW, 0.07, x, (TOP + LOW) / 2, cellZ(r) + z);
  box(feet, 0.2, 0.14, 0.16, x, LOW + 0.07, cellZ(r) + z);
}
weld(rails, bare);
weld(feet, painted);

const decks = LIFTS.map(r => {
  const deck = new Group(), plate: BufferGeometry[] = [], frame: BufferGeometry[] = [];
  deck.position.z = cellZ(r);
  scene.add(deck);
  box(plate, 2 * X - 0.12, 0.05, 2 * Z - 0.12, 0, -0.025, 0);
  for (const s of [-1, 1]) {
    box(frame, 2 * X - 0.1, 0.2, 0.1, 0, -0.15, s * (Z - 0.1));
    box(frame, 0.1, 0.2, 2 * Z - 0.1, s * (X - 0.1), -0.15, 0);
    // A shoe holds the deck on each rail.
    for (const z of [-Z, Z]) box(frame, 0.15, 0.36, 0.15, s * X, -0.12, z);
  }
  for (const x of [-1.6, 0, 1.6]) box(frame, 0.1, 0.16, 2 * Z - 0.3, x, -0.13, 0);
  weld(plate, dark, deck);
  weld(frame, yellow, deck);
  return deck;
});
/** Puts lift k at a pallet height y. */
export const setLift = (k: number, y: number) => { decks[k].position.y = y - LEG; };
