// The library: two storeys on columns over the back rows, with shelves, books and reading tables behind glass.
import { BoxGeometry, type BufferGeometry, Color, DoubleSide, InstancedMesh, Matrix4 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { cast } from '../scene/cast.ts';
import { shines } from '../scene/env.ts';
import { clear } from '../scene/haze.ts';
import { concrete, matt, painted, skin, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { HOUSE, STREET } from './dims.ts';
import { block } from './hall.ts';

const { x: X, back: Z0, front: Z1, y: Y, storey: H } = HOUSE, TOP = Y + 2 * H, PLATE = 0.35;
const walls: BufferGeometry[] = [], frame: BufferGeometry[] = [], panes: BufferGeometry[] = [], wood: BufferGeometry[] = [], floors: BufferGeometry[] = [];
// The floors, a flat roof with a wide edge, and the back wall.
for (const y of [Y, Y + H]) { block(walls, -X, X, y - PLATE, y - 0.02, Z0, Z1); block(floors, -X, X, y - 0.02, y, Z0 + 0.25, Z1 - 0.1); }
block(walls, -X - 0.7, X + 0.7, TOP, TOP + 0.4, Z0 - 0.2, Z1 + 0.9);
block(walls, -X, X, Y, TOP, Z0, Z0 + 0.25);
// Square columns between the roads carry the building.
for (const x of [-17, -11, 11, 17]) for (const z of [Z0 + 0.6, -14.2, Z1 - 0.6]) block(walls, x - 0.22, x + 0.22, STREET, Y - PLATE, z - 0.22, z + 0.22);
for (const x of [-5.4, 5.4]) for (const z of [Z0 + 0.6, -14.2, Z1 - 0.6]) block(walls, x - 0.22, x + 0.22, STREET, Y - PLATE, z - 0.22, z + 0.22);
weld(walls, cast);

// The glass: tall panes with slim posts on three sides.
const N = 16;
for (const s of [0, 1]) {
  const y0 = Y + s * H, y1 = y0 + H - (s ? 0 : PLATE);
  block(panes, -X, X, y0, y1, Z1 - 0.06, Z1 - 0.04);
  for (const e of [-1, 1]) block(panes, e * X - 0.01, e * X + 0.01, y0, y1, Z0 + 0.25, Z1 - 0.05);
  for (let i = 0; i <= N; i++) { const x = -X + 2 * X * i / N; block(frame, x - 0.03, x + 0.03, y0, y1, Z1 - 0.12, Z1); }
  for (const e of [-1, 1]) for (let i = 1; i < 4; i++) { const z = Z0 + (Z1 - Z0) * i / 4; block(frame, e * X - 0.06, e * X + 0.06, y0, y1, z - 0.03, z + 0.03); }
  for (const y of [y0 + 0.04, y1 - 0.04]) block(frame, -X, X, y - 0.04, y + 0.04, Z1 - 0.13, Z1 + 0.01);
}
weld(frame, painted);
const glass = new MeshStandardNodeMaterial({ color: 0x9fb4b4, roughness: 0.08, transparent: true, opacity: 0.05, side: DoubleSide, depthWrite: false });
shines(glass, 0.25);
clear.push(weld(panes, glass));

// The shelves: a full wall of them at the back, and shorter ones that stand in the room.
let seed = 7;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const books: { x: number; y: number; z: number; w: number; h: number }[] = [], DEEP = 0.34, TIER = 0.36;
function shelf(x0: number, x1: number, y: number, z: number, tiers: number) {
  const top = y + 0.12 + tiers * TIER;
  block(wood, x0, x1, y, top + 0.04, z, z + 0.03);
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.round((x1 - x0) / 1.2)) block(wood, x - 0.02, x + 0.02, y, top + 0.04, z, z + DEEP);
  for (let t = 0; t <= tiers; t++) block(wood, x0, x1, y + 0.08 + t * TIER, y + 0.12 + t * TIER, z, z + DEEP);
  for (let t = 0; t < tiers; t++) for (let x = x0 + 0.06; x < x1 - 0.2;) {
    const w = 0.05 + 0.11 * rnd(), tall = 0.2 + 0.1 * rnd();
    // A gap here and there, where a book is out.
    if (rnd() > 0.09) books.push({ x: x + w / 2, y: y + 0.12 + t * TIER + tall / 2, z: z + 0.17, w: w - 0.008, h: tall });
    x += w;
  }
}
for (const s of [0, 1]) {
  const y = Y + s * H;
  shelf(-X + 0.5, X - 0.5, y, Z0 + 0.27, 8);
  for (const [a, b] of s ? [[-16, -10], [-7, -2], [5, 9]] : [[-17, -13], [-3, 3], [8, 16]]) shelf(a, b, y, Z0 + 4, 4);
}
const hues = [0x7d2f27, 0x2f4a63, 0xb79a5b, 0x3f5a42, 0xd0c4a8, 0x5a3b2a, 0x8a8f94, 0xa8622f, 0x2c2f35, 0x6d5a78].map(c => new Color(c)), at = new Matrix4(), tone = new Color();
const spines = new InstancedMesh(new BoxGeometry(1, 1, 0.24), new MeshStandardNodeMaterial({ roughness: 0.8 }), books.length);
for (const [i, b] of books.entries()) {
  spines.setMatrixAt(i, at.makeScale(b.w, b.h, 1).setPosition(b.x, b.y, b.z));
  spines.setColorAt(i, tone.copy(hues[Math.floor(rnd() * hues.length)]).multiplyScalar(0.7 + 0.5 * rnd()));
}
scene.add(spines);

// Long reading tables near the glass, with benches.
for (const s of [0, 1]) for (const x of s ? [-13, -4.5, 12] : [-9, 5, 13]) {
  const y = Y + s * H, z = Z1 - 2.6, half = 1.7;
  block(wood, x - half, x + half, y + 0.7, y + 0.75, z - 0.45, z + 0.45);
  for (const e of [-1, 1]) {
    block(wood, x + e * (half - 0.2) - 0.03, x + e * (half - 0.2) + 0.03, y, y + 0.7, z - 0.38, z + 0.38);
    block(wood, x - half + 0.2, x + half - 0.2, y + 0.4, y + 0.44, z + e * 0.8 - 0.16, z + e * 0.8 + 0.16);
    for (const f of [-1, 1]) block(wood, x + f * (half - 0.5) - 0.03, x + f * (half - 0.5) + 0.03, y, y + 0.4, z + e * 0.8 - 0.14, z + e * 0.8 + 0.14);
  }
}
weld(wood, skin(new MeshStandardNodeMaterial({ color: 0xa8713f }), matt(concrete(0.75, 0.3, 0.25))));
weld(floors, skin(new MeshStandardNodeMaterial({ color: 0xa3835c }), matt(concrete(0.8, 0.2, 0.3))));
