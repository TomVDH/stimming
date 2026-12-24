// The part that turns: two ramps on one core of steel columns, with rails for a pallet in each cell.
import { type BufferGeometry, Color, CylinderGeometry, Group } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { bare, box, coat, dress, painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { CELL, CELLS, CORE, DOOR_BAY, EDGE, FOOT, HEAD, RING, RISE, SINK, STEP, THICK } from './dims.ts';
import { spiral } from './spiral.ts';
import { place } from './lampmap.ts';

/** The tower. Its points count from the lowest cells, with the tower at cell 0. */
export const tower = new Group();
scene.add(tower);
/** The dull yellow of the machine parts. */
export const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);

const paint: BufferGeometry[] = [], rails: BufferGeometry[] = [], edge: BufferGeometry[] = [], A = -0.5, B = CELLS - 0.5;
/** Adds a box that is drawn for bay 0, then turned to bay k. Its z is the way out from the middle. */
export const at = (list: BufferGeometry[], k: number, w: number, h: number, d: number, x: number, y: number, z: number) => {
  box(list, w, h, d, x, y, z);
  list[list.length - 1].rotateY(k * STEP);
};
const TOP = -SINK, SIDE = 1.13, FROM = CELL - 2.7, TO = EDGE - 0.03;
for (const k of DOOR_BAY) {
  paint.push(spiral(k, A, B, CORE, EDGE - 0.12, TOP - THICK, TOP));
  // A yellow flange runs along the ramp's edge. The rollers of the nut carry it.
  edge.push(spiral(k, A, B, EDGE - 0.12, EDGE, TOP - 0.2, TOP + 0.07));
  // The last half turn has no ramp over it, so a beam holds its lamps.
  paint.push(spiral(k, B - RING / 2, B, CORE - 0.08, CORE + 0.08, 2.05, 2.2));
  for (let n = 0; n < CELLS; n++) {
    const y = n * RISE;
    // The pallet lies level on two rails. The ramp climbs under it, so one rail stands higher.
    for (const s of [-1, 1]) {
      const under = SINK - s * SIDE / CELL / STEP * RISE + 0.05;
      at(paint, k + n, 0.08, under - 0.03, TO - FROM - 0.1, s * SIDE, y - 0.03 - (under - 0.03) / 2, (TO + FROM) / 2);
      at(rails, k + n, 0.12, 0.03, TO - FROM, s * SIDE, y - 0.015, (TO + FROM) / 2);
    }
  }
  // Brackets carry the ramp from the columns.
  for (let n = 0; n <= CELLS; n++) {
    const y = (n - 0.5) * RISE + TOP - THICK;
    at(paint, k + n - 0.5, 0.09, 0.12, EDGE - CORE - 0.2, 0, y - 0.05, (EDGE + CORE) / 2);
    at(paint, k + n - 0.5, 0.07, 0.34, 1.5, 0, y - 0.2, CORE + 0.8);
  }
}
// The core: a ring of columns, tied at the foot and at the top.
for (let k = 0; k < RING; k++) {
  at(paint, k + 0.5, 0.17, HEAD - FOOT, 0.17, 0, (HEAD + FOOT) / 2, CORE - 0.05);
  const tie = 2 * (CORE - 0.05) * Math.sin(STEP / 2), out = (CORE - 0.05) * Math.cos(STEP / 2);
  for (const y of [FOOT + 0.12, HEAD - 0.12]) at(paint, k, tie, 0.24, 0.16, 0, y, out);
}
// Spokes at the foot carry the core on the hub, and light ones hold the top.
const HUB = 2.45;
for (let k = 0; k < RING; k += 2) {
  at(paint, k + 0.5, 0.2, 0.5, CORE - HUB, 0, FOOT + 0.05, (CORE + HUB) / 2 - 0.05);
  at(paint, k + 0.5, 0.1, 0.16, CORE - 0.5, 0, HEAD - 0.12, (CORE + 0.4) / 2);
}
weld(paint, painted, tower);
weld(rails, bare, tower);
weld(edge, yellow, tower);
// The hub holds the fixed thread, and a cap closes the top.
weld([new CylinderGeometry(HUB, HUB, 2, 56, 1, true).translate(0, FOOT, 0), new CylinderGeometry(HUB, HUB, 0.12, 56).translate(0, FOOT + 1, 0), new CylinderGeometry(0.5, 0.5, 0.3, 32).translate(0, HEAD - 0.12, 0)], yellow, tower);

/** Puts the tower at place pos: it turns back by that many cells, and sinks with them. */
export function setTower(pos: number) {
  tower.rotation.y = -pos * STEP;
  tower.position.y = -pos * RISE;
  place.value = pos;
}
