// The ground: a slab of earth with asphalt on it, the painted places, the chargers, the fence, and the streets on both sides.
import { type BufferGeometry, Color, CylinderGeometry, MeshBasicMaterial } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { cast } from '../scene/cast.ts';
import { soil } from '../scene/soil.ts';
import { box, concrete, matt, painted, skin, weld } from '../scene/steel.ts';
import { plant } from '../scene/trees.ts';
import { blocks } from '../scene/world.ts';
import { dark } from './robots.ts';
import { BANKS, CELL, cellX, cellZ, colOf, CROSS, EDGE, FIRST, LANE, LAST, padOf, ROBOTS, rowOf, STREET } from './dims.ts';

const LOW = -3.6, DEEP = EDGE.front - EDGE.back, MID = (EDGE.front + EDGE.back) / 2;
const earth: BufferGeometry[] = [];
box(earth, 2 * EDGE.x, STREET - 0.35 - LOW, DEEP, 0, (STREET - 0.35 + LOW) / 2, MID);
weld(earth, soil);
const tar: BufferGeometry[] = [];
box(tar, 2 * EDGE.x, 0.35, DEEP, 0, STREET - 0.175, MID);
blocks.push(weld(tar, skin(new MeshStandardNodeMaterial({ color: 0x4b4d50 }), matt(concrete(0.8, 0.5, 0.5)))));

// The streets run out to both sides in slabs.
const deck: BufferGeometry[] = [], SLAB = 6, GAP = 0.025;
for (let i = 0; i < 9; i++) for (const s of [-1, 1]) for (const n of [0, 1, 2]) box(deck, SLAB - GAP, 0.4, DEEP / 3 - GAP, s * (EDGE.x + (i + 0.5) * SLAB + GAP), STREET - 0.2, EDGE.back + (n + 0.5) * DEEP / 3);
weld(deck, cast);

// Worn paint: a line between two rows, and a short one between two places.
const paint: BufferGeometry[] = [], Y = STREET + 0.004, X0 = cellX(FIRST) - CELL / 2, X1 = cellX(LAST) + CELL / 2;
const line = (x0: number, x1: number, z: number, w = 0.09) => box(paint, x1 - x0, 0.008, w, (x0 + x1) / 2, Y, z);
for (const r of BANKS) {
  line(X0, X1, cellZ(r) - LANE / 2);
  if (!BANKS.includes(r + 1)) line(X0, X1, cellZ(r) + LANE / 2);
  for (let c = FIRST; c <= LAST + 1; c++) for (const s of [-1, 1]) box(paint, 0.09, 0.008, 0.45, cellX(c) - CELL / 2, Y, cellZ(r) + s * (LANE / 2 - 0.22));
}
// Dashes show the free rows.
for (const r of CROSS) for (let x = X0 + 1; x < X1 - 1; x += 3.2) line(x, x + 1.4, cellZ(r), 0.12);
weld(paint, skin(new MeshStandardNodeMaterial({ color: 0xc9c4b4 }), matt(concrete(0.5, 0.4, 0.75))));

// Each pair of robots has a charger: a steel plate, a frame of paint and a post with a lamp.
const plates: BufferGeometry[] = [], frame: BufferGeometry[] = [], posts: BufferGeometry[] = [], glow: BufferGeometry[] = [];
for (let i = 0; i < ROBOTS; i++) {
  const x = cellX(colOf(padOf(i))), z = cellZ(rowOf(padOf(i)));
  box(plates, 2.7, 0.012, 1.5, x, STREET + 0.006, z);
  for (const s of [-1, 1]) { box(frame, 3.1, 0.008, 0.09, x, Y, z + s * 0.92); box(frame, 0.09, 0.008, 1.93, x + s * 1.5, Y, z); }
  box(posts, 0.42, 0.95, 0.2, x, STREET + 0.475, z + 1.35);
  box(glow, 0.3, 0.04, 0.08, x, STREET + 0.97, z + 1.35);
}
weld(plates, dark);
weld(frame, skin(new MeshStandardNodeMaterial({ color: 0xa8842c }), matt(concrete(0.5, 0.4, 0.6))));
weld(posts, painted);
weld(glow, new MeshBasicMaterial({ color: new Color(0.25, 1.5, 0.45) }));

// A wire fence at the back.
const fence: BufferGeometry[] = [], BACK = EDGE.back + 0.35, HIGH = 2.3, SPAN = 2 * EDGE.x - 1, POSTS = 22;
for (let i = 0; i <= POSTS; i++) fence.push(new CylinderGeometry(0.035, 0.035, HIGH, 8).translate(SPAN * (i / POSTS - 0.5), STREET + HIGH / 2, BACK));
for (let y = 0.15; y <= HIGH; y += 0.27) box(fence, SPAN, 0.014, 0.014, 0, STREET + y, BACK);
weld(fence.map(g => (g.index ? g.toNonIndexed() : g)), painted);

const OUT = EDGE.x + 3.2;
plant([[-OUT, 5, 5.6], [-OUT, -5, 6.2], [-OUT, 15.2, 6], [-OUT, -15, 5.4], [OUT, 5, 6.1], [OUT, -5, 5.5], [OUT, 15.4, 5.7], [OUT, -15.2, 6.3]]);
