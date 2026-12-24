// The four lifts: a deck with belts under a steel hoop, on four rails, with cables up to a machine room on the roof.
import { type BufferGeometry, Group, Mesh } from 'three';
import { bare, box, painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { AISLE, CELL, cellX, HIGH, HOUSE, LANE, LIFTS, STREET } from './dims.ts';
import { dark, setCab } from './strips.ts';

const X = CELL / 2 - 0.06, Z = LANE / 2 - 0.05, TOP = HOUSE.top + 0.9, HOOP = HIGH - 0.24;
const rails: BufferGeometry[] = [], cables: Mesh[] = [];
for (const c of LIFTS) for (const s of [-1, 1]) for (const z of [-Z, Z]) box(rails, 0.06, TOP - STREET, 0.06, cellX(c) + s * X, (TOP + STREET) / 2, AISLE + z);
weld(rails, bare);
const decks = LIFTS.map(c => {
  const deck = new Group(), frame: BufferGeometry[] = [], plate: BufferGeometry[] = [], rope: BufferGeometry[] = [];
  deck.position.set(cellX(c), 0, AISLE);
  scene.add(deck);
  box(plate, 2 * X - 0.1, 0.08, 2 * Z - 0.08, 0, -0.16, 0);
  for (const s of [-1, 1]) {
    // The hoop stands at both ends, clear of a car that rolls in from the front or the back.
    for (const z of [-Z + 0.06, Z - 0.06]) box(frame, 0.09, HOOP + 0.2, 0.09, s * (X - 0.09), HOOP / 2 - 0.1, z);
    box(frame, 0.09, 0.12, 2 * Z - 0.1, s * (X - 0.09), HOOP, 0);
  }
  box(frame, 2 * X - 0.2, 0.14, 0.14, 0, HOOP, 0);
  weld(frame, painted, deck);
  weld(plate, dark, deck);
  // One metre of cable. Its scale takes it up to the machine room.
  for (const x of [-0.18, 0.18]) box(rope, 0.03, 1, 0.03, x, 0.5, 0);
  const o = weld(rope, bare, deck);
  o.position.y = HOOP;
  cables.push(o);
  return deck;
});
/** Puts the deck of lift k at a height y. */
export function setLift(k: number, y: number) {
  decks[k].position.y = y;
  cables[k].scale.y = Math.max(0.01, TOP - y - HOOP);
  setCab(k, y);
}
