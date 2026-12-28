// The ground: the plot with its pavement, the streets on both sides, the petrol pumps in front, and the trees behind.
import { type BufferGeometry, CylinderGeometry } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { cast } from '../scene/cast.ts';
import { soil } from '../scene/soil.ts';
import { box, concrete, matt, painted, skin, weld } from '../scene/steel.ts';
import { plant } from '../scene/trees.ts';
import { blocks } from '../scene/world.ts';
import { BELT, LANE, PLOT, STREET } from './dims.ts';
import { block } from './house.ts';

const { x: X, back: BACK, front: FRONT, low: LOW } = PLOT, PIT = 0.13;
const earth: BufferGeometry[] = [], deck: BufferGeometry[] = [], tar: BufferGeometry[] = [];
block(earth, -X, X, LOW, STREET - 0.4, BACK, FRONT);
weld(earth, soil);
// The belts lie in a trench, level with the street.
const near = -LANE / 2 - 0.05, far = BELT + LANE / 2 + 0.05;
block(deck, -X, X, STREET - 0.4, STREET, BACK, near);
block(deck, -X, X, STREET - 0.4, STREET - PIT, near, far);
block(deck, -X, X, STREET - 0.4, STREET, far, far + 1.2);
blocks.push(weld(deck, cast));
block(tar, -X, X, STREET - 0.4, STREET - 0.05, far + 1.2, FRONT);
weld(tar, skin(new MeshStandardNodeMaterial({ color: 0x4b4d50 }), matt(concrete(0.8, 0.5, 0.5))));
const slabs: BufferGeometry[] = [], SLAB = 6, GAP = 0.025, DEEP = FRONT - BACK;
for (let i = 0; i < 9; i++) for (const s of [-1, 1]) for (const n of [0, 1, 2]) box(slabs, SLAB - GAP, 0.4, DEEP / 3 - GAP, s * (X + (i + 0.5) * SLAB + GAP), STREET - 0.2, BACK + (n + 0.5) * DEEP / 3);
weld(slabs, cast);

// Two petrol pumps stand on an island, under a thin canopy.
const island: BufferGeometry[] = [], cream: BufferGeometry[] = [], red: BufferGeometry[] = [], steel: BufferGeometry[] = [], PX = 15, PZ = 9.4;
block(island, PX - 3.4, PX + 3.4, STREET - 0.05, STREET + 0.1, PZ - 0.6, PZ + 0.6);
for (const s of [-1, 1]) {
  const x = PX + s * 1.5;
  box(cream, 0.62, 1.3, 0.42, x, STREET + 0.75, PZ);
  cream.push(new CylinderGeometry(0.31, 0.31, 0.42, 24, 1).rotateX(Math.PI / 2).translate(x, STREET + 1.4, PZ));
  box(red, 0.64, 0.4, 0.44, x, STREET + 0.42, PZ);
  red.push(new CylinderGeometry(0.17, 0.17, 0.45, 20, 1).rotateX(Math.PI / 2).translate(x, STREET + 1.38, PZ));
  box(steel, 0.05, 0.7, 0.05, x + 0.36, STREET + 1, PZ);
}
weld(island, cast);
const flat = (l: BufferGeometry[]) => l.map(g => (g.index ? g.toNonIndexed() : g));
weld(flat(cream), skin(new MeshStandardNodeMaterial({ color: 0xc9c0a4 }), matt(concrete(0.8, 0.2, 0.15))));
weld(flat(red), skin(new MeshStandardNodeMaterial({ color: 0x8f2f24 }), matt(concrete(0.8, 0.2, 0.15))));
weld(steel, painted);

plant([[-X - 4, BACK + 1.5, 6.4], [X + 4.4, BACK + 1.2, 6.8], [-X - 5, 9.5, 5.8], [X + 5, 10, 6.1], [-X - 13, BACK + 2, 6.9], [X + 14, BACK + 1.8, 6.2]]);
