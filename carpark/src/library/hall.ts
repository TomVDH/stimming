// The hall: the ground round it, the floors, the walls, the columns, the bays' stands and the floor paint.
// The ground is cut in steps, so each lower level shows two more rows.
import type { BufferGeometry } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { cast } from '../scene/cast.ts';
import { soil } from '../scene/soil.ts';
import { box, concrete, matt, painted, skin, weld } from '../scene/steel.ts';
import { blocks } from '../scene/world.ts';
import { BACK, baysOf, CELL, cellX, cellZ, colOf, COLS, EDGE, floorY, kindOf, LANE, LEG, LEVELS, LIFTS, PLATE, ROWS, rowOf, SIDE, SOIL, WALL } from './dims.ts';

/** Adds a block between two corners. */
export const block = (list: BufferGeometry[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => box(list, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

/** The plaza's lower face. */
export const CAP = -0.3;
// The pits under the lifts, the base plate, and the kerb of a wall that is cut.
const BASE = floorY(LEVELS - 1) - 0.8, SLAB = 0.4, KERB = 0.35, OUT = SIDE + WALL;
// The top of the side walls and of the soil beside each step.
const tops = [CAP, ...EDGE.slice(1).map((_, i) => floorY(i + 1) + KERB)], from = [BACK - WALL, ...EDGE.slice(0, -1)];

const earth: BufferGeometry[] = [], walls: BufferGeometry[] = [];
block(earth, -SOIL.half, SOIL.half, SOIL.low, BASE - SLAB, SOIL.back, EDGE[LEVELS - 1]);
block(earth, -SOIL.half, SOIL.half, BASE - SLAB, CAP, SOIL.back, BACK - WALL);
block(walls, -OUT, OUT, BASE - SLAB, BASE, BACK - WALL, EDGE[LEVELS - 1]);
block(walls, -OUT, OUT, BASE, CAP, BACK - WALL, BACK);
for (const [i, top] of tops.entries()) for (const s of [-1, 1]) {
  const side = (list: BufferGeometry[], a: number, b: number) => block(list, Math.min(s * a, s * b), Math.max(s * a, s * b), BASE - SLAB + (list === walls ? SLAB : 0), top, i ? from[i] : BACK - (list === walls ? 0 : WALL), EDGE[i]);
  side(earth, OUT, SOIL.half);
  side(walls, SIDE, OUT);
}
blocks.push(weld(earth, soil));

// The floors, with a hole for each lift. The lowest floor has a pit under each one.
const holes = [...LIFTS].reverse().map(r => [cellZ(r) - LANE / 2, cellZ(r) + LANE / 2]);
for (let l = 0; l < LEVELS; l++) {
  const y1 = floorY(l), y0 = l === LEVELS - 1 ? BASE : y1 - PLATE;
  let z = BACK;
  for (const [a, b] of holes) {
    block(walls, -SIDE, SIDE, y0, y1, z, a);
    for (const s of [-1, 1]) block(walls, s < 0 ? -SIDE : CELL / 2, s < 0 ? -CELL / 2 : SIDE, y0, y1, a, b);
    z = b;
  }
  block(walls, -SIDE, SIDE, y0, y1, z, EDGE[l]);
}
weld(walls, cast);

// The columns stand where four cells meet, so no robot touches one.
const frame: BufferGeometry[] = [], posts: BufferGeometry[] = [], AT = [1.5, 3.5, 4.5, 6.5].map(cellX), BEAM = 0.14;
for (const x of AT) {
  for (const [r, top] of [[2.5, CAP], [5.5, CAP], [8.5, floorY(0) - PLATE], [10.5, floorY(1) - PLATE]]) block(posts, x - 0.15, x + 0.15, BASE, top, cellZ(r) - 0.15, cellZ(r) + 0.15);
  // The beams carry the lamp rails, also over the steps that are open.
  for (let l = 0; l < LEVELS; l++) block(frame, x - 0.07, x + 0.07, floorY(l) + 3.1 - BEAM, floorY(l) + 3.1, BACK, EDGE[l] - 0.1);
}
// Light posts hold the ends of the beams at the front of each step.
for (const x of AT) for (let l = 0; l < LEVELS; l++) block(frame, x - 0.05, x + 0.05, floorY(l), floorY(l) + 3.1 - BEAM, EDGE[l] - 0.2, EDGE[l] - 0.1);
weld(posts, cast);

// Four stands hold the pallet of each bay, so a robot fits under it.
const stands: BufferGeometry[] = [];
for (let l = 0; l < LEVELS; l++) for (const i of baysOf(l)) for (const x of [-2.52, 2.52]) for (const z of [-1.08, 1.08])
  block(stands, cellX(colOf(i)) + x - 0.05, cellX(colOf(i)) + x + 0.05, floorY(l), floorY(l) + LEG, cellZ(rowOf(i)) + z - 0.05, cellZ(rowOf(i)) + z + 0.05);
weld([...frame, ...stands], painted);

// Worn paint parts the lanes from the bays.
const lines: BufferGeometry[] = [], PAINT = 0.09;
for (let l = 0; l < LEVELS; l++) for (let i = 0; i < ROWS[l] * COLS; i++) {
  if (kindOf(l, i) !== 'lane') continue;
  const x = cellX(colOf(i)), z = cellZ(rowOf(i)), y = floorY(l) + 0.003;
  const edge = (j: number, ok: boolean) => ok && kindOf(l, j) !== 'lane' && kindOf(l, j) !== 'lift';
  for (const s of [-1, 1]) {
    if (edge(i + s * COLS, rowOf(i) + s >= 0 && rowOf(i) + s < ROWS[l])) box(lines, CELL, 0.006, PAINT, x, y, z + s * LANE / 2);
    if (edge(i + s, colOf(i) + s >= 0 && colOf(i) + s < COLS)) box(lines, PAINT, 0.006, LANE, x + s * CELL / 2, y, z);
  }
}
weld(lines, skin(new MeshStandardNodeMaterial({ color: 0xb9b09a }), matt(concrete(0.6, 0.4, 0.7))));
