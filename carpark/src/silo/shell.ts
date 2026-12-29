// The shell: glass on thin steel posts, a concrete edge at each level, the roof, the door fronts and the ground.
import { type BufferGeometry, CylinderGeometry, DoubleSide, Vector2 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { type N, T } from '../gpu.ts';
import { cast } from '../scene/cast.ts';
import { shines } from '../scene/env.ts';
import { clear } from '../scene/haze.ts';
import { box, painted, rise, weld } from '../scene/steel.ts';
import { plant } from '../scene/trees.ts';
import { roads } from '../scene/world.ts';
import { BAY, COLS, DOOR_BAY, FIRST, GLASS, GROUND, LEVELS, levelY, OUTER, PIT, STEP, STREET, TOP } from './dims.ts';

// The bays from A to B stand; the rest is the cut.
const A = FIRST - 0.5, B = A + COLS;
// An arc in plan, from bay a to bay b. The plan's y is -z.
const arc = (r: number, a: number, b: number, n = Math.ceil(Math.abs(b - a) * 6)) =>
  Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * STEP; return new Vector2(r * Math.sin(t), -r * Math.cos(t)); });
const band = (r0: number, r1: number, a: number, b: number, low: number, high: number) => rise([...arc(r1, a, b), ...arc(r0, a, b).reverse()], low, high);

const solid: BufferGeometry[] = [];
for (let l = 0; l <= LEVELS; l++) solid.push(band(OUTER + 0.12, GLASS + 0.1, A, B, levelY(l) - 0.34, levelY(l) - 0.1));
// The roof keeps a full disc in the middle, because it holds the lift.
const DISC = 7.4, THICK = 0.4;
solid.push(rise([...arc(GLASS + 0.25, A, B), ...arc(DISC, B, 16 + A)], TOP, TOP + THICK));
solid.push(band(GLASS - 0.05, GLASS + 0.25, A, B, TOP + THICK, TOP + THICK + 0.5));

// The ground: a pit under the silo, a round plaza, and a street to each side.
const PLAZA = 21.5, ROAD = 7.2, JOIN = Math.sqrt(PLAZA ** 2 - ROAD ** 2), SLAB = 6, GAP = 0.025;
const wide = (p: Vector2) => new Vector2(Math.abs(p.y) < ROAD ? Math.sign(p.x) * Math.min(Math.abs(p.x), JOIN) : p.x, p.y);
solid.push(rise(arc(GLASS + 0.3, 0, 16, 96).slice(1), PIT - 0.4, PIT));
for (const h of [0, 8]) solid.push(rise([...arc(PLAZA, h, h + 8, 160).map(wide), ...arc(GLASS + 0.02, h, h + 8, 48).reverse()], PIT - 0.4, STREET));
const road: BufferGeometry[] = [];
for (let i = 0; i < 11; i++) for (const s of [-1, 1]) box(road, SLAB - GAP, 0.4, 2 * ROAD, s * (JOIN + (i + 0.5) * SLAB + GAP), STREET - 0.2, 0);
weld(solid, cast);
weld(road, cast);

// A flat front holds each door.
const WALL = -GLASS - 0.3, DEEP = 0.5, HIGH = GROUND - 0.34, SPAN = 2 * GLASS * Math.sin(STEP / 2) + 0.16, OPEN = 2.5;
for (const [d] of DOOR_BAY.entries()) {
  const front: BufferGeometry[] = [], x = WALL + DEEP / 2, side = (SPAN - OPEN) / 2;
  for (const s of [-1, 1]) box(front, DEEP, HIGH - STREET, side, x, (HIGH + STREET) / 2, s * (OPEN + side) / 2);
  box(front, DEEP, HIGH - BAY.H, OPEN, x, (HIGH + BAY.H) / 2, 0);
  weld(front, cast, roads[d]);
}

// The posts: one on each border, and a thin one in the middle of each bay.
const posts: BufferGeometry[] = [], isDoor = (k: number) => DOOR_BAY.some(d => Math.abs(d - k) < 0.4);
for (let c = 0; c <= 2 * COLS; c++) {
  const k = A + c / 2, thin = c % 2 === 1, low = isDoor(k) ? GROUND : STREET;
  box(posts, thin ? 0.05 : 0.09, TOP - low, thin ? 0.1 : 0.16, 0, (TOP + low) / 2, GLASS - 0.04);
  posts[posts.length - 1].rotateY(k * STEP);
}
weld(posts, painted);

// The panes. The door fronts take the place of two of them.
const pane = (a: number, b: number, low: number, high: number) =>
  new CylinderGeometry(GLASS, GLASS, high - low, Math.round((b - a) * 4), 1, true, a * STEP, (b - a) * STEP).translate(0, (low + high) / 2, 0);
const glass = new MeshStandardNodeMaterial({ color: 0x9fb4b4, roughness: 0.06, transparent: true, opacity: 0.12, side: DoubleSide, depthWrite: false });
shines(glass, 0.6);
// Glass seen from the side is less clear, and shows some of the sky.
const edge = T.dot(T.normalView, T.positionViewDirection).abs().oneMinus().pow(3).toVar();
(glass as N).opacityNode = edge.mul(0.35).add(0.08);
(glass as N).emissiveNode = T.vec3(0.035, 0.05, 0.075).mul(edge);
clear.push(weld([pane(A, B, GROUND - 0.1, TOP), pane(A, 3.5, STREET, GROUND - 0.34), pane(4.5, 11.5, STREET, GROUND - 0.34), pane(12.5, B, STREET, GROUND - 0.34)], glass));

plant(([[2.1, 17.6, 6.2], [5.9, 18, 7], [7, 17.4, 6.4], [8.6, 18.2, 7.6], [10.1, 17.6, 6.6]] as const).map(([k, r, tall]) => [r * Math.sin(k * STEP), r * Math.cos(k * STEP), tall]));
