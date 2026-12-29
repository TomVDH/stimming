// The building of 1961, cut open along its length: pale floors, mint end walls, columns, and the machine rooms on the roof.
import type { BufferGeometry } from 'three';
import { DoubleSide } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { DOORS } from '../lane.ts';
import { cast } from '../scene/cast.ts';
import { shines } from '../scene/env.ts';
import { clear } from '../scene/haze.ts';
import { box, concrete, matt, painted, skin, weld } from '../scene/steel.ts';
import { roads } from '../scene/world.ts';
import { AISLE, BASE, CELL, cellX, COLS, FLOORS, floorY, HOUSE, LANE, LIFTS, STREET } from './dims.ts';
import { ROOM } from './lampmap.ts';

const block = (list: BufferGeometry[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => box(list, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const { x: X, back: BACK, cut: CUT, top: TOP } = HOUSE, W = 0.3, SLAB = 0.2, HOLE = CELL / 2 - 0.02;
const slabs: BufferGeometry[] = [], mint: BufferGeometry[] = [], frame: BufferGeometry[] = [], brick: BufferGeometry[] = [], panes: BufferGeometry[] = [], bars: BufferGeometry[] = [];

// The floors, with a hole for each lift in the aisle. The top one is the roof.
for (let f = 0; f <= FLOORS; f++) {
  const y1 = floorY(f) - 0.115, y0 = y1 - SLAB;
  block(slabs, -X, X, y0, y1, BACK, AISLE - LANE / 2);
  let x = -X;
  for (const c of LIFTS) { block(slabs, x, cellX(c) - HOLE, y0, y1, AISLE - LANE / 2, CUT); x = cellX(c) + HOLE; }
  block(slabs, x, X, y0, y1, AISLE - LANE / 2, CUT);
  // A beam carries the front edge past the shafts.
  block(frame, -X, X, y0 - 0.12, y0 + 0.02, CUT - 0.02, CUT + 0.1);
  if (f < FLOORS) block(bars, -X, X, floorY(f) + 0.92, floorY(f) + 0.96, CUT + 0.02, CUT + 0.06);
}
weld(slabs, cast);

// The back wall and the end walls, in painted concrete. A brick base stands on the street.
block(mint, -X, X, BASE - 0.4, TOP + 0.75, BACK - W, BACK);
for (const s of [-1, 1]) {
  block(mint, s < 0 ? -X - W : X, s < 0 ? -X : X + W, BASE - 0.4, TOP + 0.75, BACK - W, CUT);
  block(brick, s < 0 ? -X - W : X, s < 0 ? -X : X + W, STREET, BASE - 0.4, BACK - W, CUT);
}
block(brick, -X, X, STREET, BASE - 0.4, BACK - W, BACK);
// Ribs part the end walls into panels.
for (const s of [-1, 1]) for (let f = 0; f <= FLOORS; f++) block(mint, s < 0 ? -X - W - 0.06 : X, s < 0 ? -X : X + W + 0.06, floorY(f) - 0.32, floorY(f) - 0.1, BACK - W, CUT);
for (const s of [-1, 1]) for (const z of [BACK - 0.1, (BACK + CUT) / 2, CUT - 0.14]) block(mint, s < 0 ? -X - W - 0.06 : X, s < 0 ? -X : X + W + 0.06, BASE - 0.4, TOP + 0.75, z - 0.12, z + 0.12);
weld(mint, skin(new MeshStandardNodeMaterial({ color: 0x9db8a9 }), matt(concrete(0.7, 0.6, 0.45))));
weld(brick, skin(new MeshStandardNodeMaterial({ color: 0x7a4a38 }), matt(concrete(0.75, 1.4, 0.4))));

// Slim columns stand where four cells meet. The thick ones part the four lifts.
for (let c = -1; c < COLS; c++) {
  const x = Math.min(X - 0.1, Math.max(-X + 0.1, cellX(c) + CELL / 2)), thick = c % 3 === 2;
  block(frame, x - 0.06, x + 0.06, STREET, TOP, AISLE - LANE / 2 - 0.06, AISLE - LANE / 2 + 0.06);
  if (thick) block(frame, x - 0.1, x + 0.1, STREET, TOP, CUT - 0.2, CUT);
}
weld([...frame, ...bars], painted);

// The machine rooms on the roof, and the parapet.
const rooms: BufferGeometry[] = [];
for (const c of LIFTS) { block(rooms, cellX(c) - 1.7, cellX(c) + 1.7, TOP + 0.75, TOP + 2.7, BACK + 0.6, CUT - 0.3); block(rooms, cellX(c) - 1.95, cellX(c) + 1.95, TOP + 2.7, TOP + 2.86, BACK + 0.4, CUT - 0.1); }
for (const c of LIFTS) for (const s of [-1, 1]) block(rooms, cellX(c) + s * 1.6 - 0.1, cellX(c) + s * 1.6 + 0.1, TOP - 0.1, TOP + 0.75, CUT - 0.6, CUT - 0.4);
weld(rooms, cast);

// Tall panes close the rooms of the street floor.
block(panes, -X, X, STREET + 0.1, BASE - 0.4, ROOM.front - 0.01, ROOM.front + 0.01);
const glass = new MeshStandardNodeMaterial({ color: 0x9fb4b4, roughness: 0.08, transparent: true, opacity: 0.05, side: DoubleSide, depthWrite: false });
shines(glass, 0.25);
clear.push(weld(panes, glass));
const sash: BufferGeometry[] = [];
for (let i = 0; i <= 2 * COLS; i++) { const x = -X + 2 * X * i / (2 * COLS); block(sash, x - 0.025, x + 0.025, STREET, BASE - 0.4, ROOM.front - 0.04, ROOM.front + 0.04); }
for (const y of [STREET + 0.05, STREET + 2.5]) block(sash, -X, X, y - 0.04, y + 0.04, ROOM.front - 0.05, ROOM.front + 0.05);
weld(sash, painted);

// A portal at each end of the line of belts.
const OPEN = 2.5, WIDE = 3.4, HEAD = 2.4, THICK = 0.3, HAT = 3.02;
for (const way of new Set(roads)) {
  const wall: BufferGeometry[] = [], side = (WIDE - OPEN) / 2;
  for (const [d, { wall: face, z }] of DOORS.entries()) if (roads[d] === way) {
    const x = face - THICK / 2;
    for (const s of [-1, 1]) box(wall, THICK, HEAD - STREET, side, x, (HEAD + STREET) / 2, z + s * (OPEN + side) / 2);
    box(wall, THICK, HAT - HEAD, WIDE, x, (HAT + HEAD) / 2, z);
  }
  weld(wall, cast, way);
}
export { block };
