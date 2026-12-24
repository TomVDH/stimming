// The plaza: a deck with three roads over the hall, light wells between them, the door portals, the rails and the trees.
import type { BufferGeometry } from 'three';
import { DOORS } from '../lane.ts';
import { cast } from '../scene/cast.ts';
import { box, painted, weld } from '../scene/steel.ts';
import { plant } from '../scene/trees.ts';
import { roads } from '../scene/world.ts';
import { CELL, cellZ, EDGE, FACE, LANE, LIFTS, SIDE, SOIL, STREET } from './dims.ts';
import { block, CAP } from './hall.ts';

// The front edge of the deck, and the light wells between the two front roads.
const FRONT = 3.1, WELL = { z0: cellZ(LIFTS[1]) + 1.95, z1: -1.95 }, WELLS = [[4.75, 12.3], [14, SIDE - 1]], HOLE = CELL / 2 + 0.02, HALF = LANE / 2;
const h = SOIL.half, deck: BufferGeometry[] = [], slab = (x0: number, x1: number, z0: number, z1: number) => block(deck, x0, x1, CAP, STREET, z0, z1);
// A strip along x with a hole for the lift.
const road = (z: number, z0: number, z1: number) => {
  slab(-h, h, z0, z - HALF);
  slab(-h, h, z + HALF, z1);
  for (const s of [-1, 1]) slab(s < 0 ? -h : HOLE, s < 0 ? -HOLE : h, z - HALF, z + HALF);
};
const [z0, z1, z2] = LIFTS.map(cellZ), MID = (z1 + z2) / 2;
road(z2, SOIL.back, MID);
road(z1, MID, WELL.z0);
road(z0, WELL.z1, FRONT);
const cuts = [-h, ...[...WELLS].reverse().flatMap(([a, b]) => [-b, -a]), ...WELLS.flat(), h];
for (let i = 0; i < cuts.length; i += 2) slab(cuts[i], cuts[i + 1], WELL.z0, WELL.z1);
for (const s of [-1, 1]) slab(s < 0 ? -h : SIDE, s < 0 ? -SIDE : h, FRONT, EDGE[0]);
// The deck runs out to both sides in slabs.
const SLAB = 6, GAP = 0.025, DEEP = EDGE[0] - SOIL.back;
for (let i = 0; i < 9; i++) for (const s of [-1, 1]) for (const n of [0, 1, 2]) box(deck, SLAB - GAP, 0.4, DEEP / 3 - GAP, s * (h + (i + 0.5) * SLAB + GAP), STREET - 0.2, SOIL.back + (n + 0.5) * DEEP / 3);
weld(deck, cast);

// A concrete portal holds each door.
const OPEN = 2.5, WIDE = 3.6, HIGH = 3.02, HEAD = 2.4, THICK = 0.3;
for (const way of new Set(roads)) {
  const wall: BufferGeometry[] = [], x = -FACE - THICK / 2, side = (WIDE - OPEN) / 2;
  for (const [d, { z }] of DOORS.entries()) if (roads[d] === way) {
    for (const s of [-1, 1]) box(wall, THICK, HIGH - STREET, side, x, (HIGH + STREET) / 2, z + s * (OPEN + side) / 2);
    box(wall, THICK, HIGH - HEAD, OPEN, x, (HIGH + HEAD) / 2, z);
  }
  weld(wall, cast, way);
}

// Steel beams carry the deck between the roads.
const steel: BufferGeometry[] = [];
for (const z of [WELL.z0 - 0.12, WELL.z1 + 0.12, FRONT - 0.12]) box(steel, 2 * SIDE, 0.3, 0.16, 0, CAP - 0.15, z);

// The rails: round the wells, along the front, and beside each lift.
const TOP = 1.05;
function rail(x0: number, zA: number, x1: number, zB: number) {
  const long = Math.max(Math.abs(x1 - x0), Math.abs(zB - zA)), n = Math.max(1, Math.round(long / 1.6)), along = x1 !== x0;
  for (const y of [0.36, 0.7, TOP]) box(steel, along ? long : 0.035, y === TOP ? 0.05 : 0.025, along ? 0.035 : long, (x0 + x1) / 2, STREET + y, (zA + zB) / 2);
  for (let i = 0; i <= n; i++) box(steel, 0.05, TOP, 0.05, x0 + (x1 - x0) * i / n, STREET + TOP / 2, zA + (zB - zA) * i / n);
}
for (const s of [-1, 1]) for (const [a, b] of WELLS) {
  const x0 = s * a - s * 0.1, x1 = s * b + s * 0.1, za = WELL.z0 - 0.1, zb = WELL.z1 + 0.1;
  rail(x0, za, x1, za); rail(x0, zb, x1, zb); rail(x0, za, x0, zb); rail(x1, za, x1, zb);
}
rail(-SIDE, FRONT - 0.1, SIDE, FRONT - 0.1);
for (const s of [-1, 1]) rail(s * (SIDE + 0.1), FRONT, s * (SIDE + 0.1), EDGE[0] - 0.1);
for (const z of [z0, z1, z2]) for (const s of [-1, 1]) rail(-FACE + 0.1, z + s * (HALF + 0.12), FACE - 0.1, z + s * (HALF + 0.12));
weld(steel, painted);

plant([[-29.4, -3.4, 6.8], [29.2, -3.6, 7.2], [-29.6, -12.6, 7.4], [29.4, -12.9, 6.6], [-23.6, -13.2, 6.2], [23.4, -13, 6.9], [-24.2, -22.6, 7.6], [24.4, -22.4, 7.1], [-29, -24.4, 6.5], [29.3, -24, 7.3]]);
