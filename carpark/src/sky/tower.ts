// The tower: pale slabs, glass on the front, a wall at the back, the two glass shafts for the cars, and the core for the people.
import { type BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, type Mesh, MeshBasicMaterial } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { DOORS } from '../lane.ts';
import { cast } from '../scene/cast.ts';
import { shines } from '../scene/env.ts';
import { clear } from '../scene/haze.ts';
import { bare, box, coat, concrete, dress, matt, painted, skin, steel, weld } from '../scene/steel.ts';
import { roads, scene } from '../scene/world.ts';
import { AHEAD, BASE, CORE, FACE, FLOORS, levelY, LIFT, ROOF, signOf, STREET, WALL } from './dims.ts';
import { CAB } from './lampmap.ts';
import { headOf } from './run.ts';

/** Adds a block between two corners. */
export const block = (list: BufferGeometry[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => box(list, Math.abs(x1 - x0), y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
export const plaster = (hex: number, wear = 0.3) => skin(new MeshStandardNodeMaterial({ color: hex }), matt(concrete(0.75, 0.3, wear)));
const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
const dark = dress(new MeshStandardNodeMaterial({ color: new Color(0x3b3f43), metalness: 0.4 }), steel);
const pane = (hex: number, opacity: number) => { const m = new MeshStandardNodeMaterial({ color: hex, roughness: 0.06, transparent: true, opacity, side: DoubleSide, depthWrite: false }); shines(m, 0.3); return m; };
const glass = pane(0xa6bcc0, 0.05), thin = pane(0xa6bcc0, 0.03);

const { core: C, living: L, room: R, side: E } = WALL, PLATE = 0.28, Z = FACE - 0.06;
const slabs: BufferGeometry[] = [], back: BufferGeometry[] = [], frame: BufferGeometry[] = [], front: BufferGeometry[] = [], inner: BufferGeometry[] = [], wood: BufferGeometry[] = [], rails: BufferGeometry[] = [];
for (let l = 0; l <= FLOORS; l++) {
  const y = levelY(l) - 0.02;
  for (const s of [-1, 1]) {
    // The slab reaches past the glass, as a shade for the floor under it.
    block(slabs, s * C, s * R, y - PLATE, y, -FACE, FACE + 0.4);
    // A ring beam ties the shaft to each floor.
    for (const z of [-Z, Z]) block(frame, s * R, s * E, y - 0.2, y - 0.02, z - 0.07, z + 0.07);
    block(frame, s * (E - 0.14), s * E, y - 0.2, y - 0.02, -Z, Z);
    if (l < FLOORS) block(wood, s * (C + 0.05), s * (L - 0.06), y, y + 0.025, -FACE + 0.15, FACE - 0.12);
  }
  block(slabs, -C, C, y - PLATE, y, FACE - 1.7, FACE + 0.4);
}
for (const s of [-1, 1]) {
  // The back wall closes the rooms. The front glass has slim bars.
  block(back, s * C, s * R, BASE - 0.3, ROOF + 0.9, -FACE - 0.15, -FACE);
  block(front, s * C, s * R, BASE, ROOF - 0.2, Z - 0.01, Z + 0.01);
  for (const x of [C, 3.95, 6.05, L, L + 2.9, R]) block(frame, s * (x - 0.03), s * (x + 0.03), BASE, ROOF, Z - 0.05, Z + 0.05);
  // Glass parts the living room from the car.
  block(inner, s * L - 0.01, s * L + 0.01, BASE, ROOF - 0.2, -FACE, Z);
  for (const z of [-1.2, 1.1]) block(frame, s * L - 0.03, s * L + 0.03, BASE, ROOF, z - 0.03, z + 0.03);
  // The shaft: four corner posts, glass on three sides, and rails for the deck.
  for (const x of [R + 0.08, E - 0.08]) for (const z of [-Z, Z]) block(frame, s * (x - 0.08), s * (x + 0.08), STREET, ROOF + 1.6, z - 0.08, z + 0.08);
  for (const z of [-Z, Z]) block(front, s * R, s * E, 3.1, ROOF + 1.4, z - 0.01, z + 0.01);
  block(front, s * E - 0.01, s * E + 0.01, 3.1, ROOF + 1.4, -Z, Z);
  for (const z of [-Z + 0.13, Z - 0.13]) block(rails, s * (E - 0.24), s * (E - 0.18), STREET, ROOF + 1.4, z - 0.03, z + 0.03);
  for (const z of [-Z + 0.13, Z - 0.13]) block(rails, s * (R + 0.18), s * (R + 0.24), STREET, ROOF + 1.4, z - 0.03, z + 0.03);
  block(slabs, s * (R - 0.1), s * (E + 0.1), ROOF + 1.5, ROOF + 1.75, -FACE - 0.1, FACE + 0.1);
  box(slabs, 2.6, 1, 2.6, s * LIFT, ROOF + 2.25, 0);
}
// The core: a wall behind the two cabins and one between them.
block(back, -C, C, STREET, ROOF + 2.2, -FACE - 0.15, FACE - 3.9);
block(back, -0.07, 0.07, STREET, ROOF + 2.2, FACE - 3.9, FACE - 1.7);
block(slabs, -C - 0.2, C + 0.2, ROOF + 2.2, ROOF + 2.45, -FACE - 0.2, FACE - 1.5);
block(inner, -C, C, BASE, ROOF + 2.2, FACE - 1.72, FACE - 1.7);
// The roof has a parapet, and a wooden pergola on each side.
for (const s of [-1, 1]) {
  block(slabs, s * C, s * R, ROOF, ROOF + 0.55, FACE + 0.2, FACE + 0.4);
  for (const x of [4, 7.2, 10.4]) for (const z of [-2.2, 1.8]) block(wood, s * x - 0.06, s * x + 0.06, ROOF - 0.1, ROOF + 2.3, z - 0.06, z + 0.06);
  for (let i = 0; i <= 14; i++) block(wood, s * (3.8 + i * 0.49) - 0.03, s * (3.8 + i * 0.49) + 0.03, ROOF + 2.3, ROOF + 2.46, -2.6, 2.2);
}
// The lobby: slim columns, tall glass and a stone floor.
const stone: BufferGeometry[] = [];
block(stone, -R, R, 0, 0.02, -FACE, FACE);
for (const s of [-1, 1]) {
  for (const x of [C, L, R - 0.25]) for (const z of [-2.6, 2.6]) block(slabs, s * x - 0.16, s * x + 0.16, 0, BASE - 0.2, z - 0.16, z + 0.16);
  for (const z of [-Z, Z]) { block(front, s * C, s * R, 0.05, BASE - 0.3, z - 0.01, z + 0.01); for (let x = C; x <= R; x += 2) block(frame, s * x - 0.025, s * x + 0.025, 0, BASE - 0.3, z - 0.04, z + 0.04); }
}
block(front, -C, C, 0.05, BASE - 0.3, Z - 0.01, Z + 0.01);
weld(slabs, cast);
weld(back, plaster(0xa9a69c));
weld(stone, plaster(0x8d8578, 0.1));
weld(wood, plaster(0x8a6440, 0.2));
weld(frame, painted);
weld(rails, bare);
clear.push(weld(front, glass), weld(inner, thin));

const rope = (x: number, z: number) => new CylinderGeometry(0.018, 0.018, 1, 6, 1, true).translate(x, 0.5, z);
const lifts = [0, 1].map(side => {
  const deck = new Group(), disc = new Group(), body: BufferGeometry[] = [], posts: BufferGeometry[] = [], rim: BufferGeometry[] = [], W = 2.86, D = Z - 0.13;
  deck.position.x = signOf(side) * LIFT;
  scene.add(deck);
  deck.add(disc);
  // A square frame climbs the rails, and a round deck turns on it.
  for (const s of [-1, 1]) {
    box(body, 2 * W, 0.16, 0.14, 0, -0.32, s * D);
    box(body, 0.14, 0.16, 2 * D, s * W, -0.32, 0);
    for (const z of [-D, D]) box(posts, 0.09, CAB + 0.5, 0.09, s * W, CAB / 2 - 0.15, z);
    box(posts, 2 * W, 0.1, 0.09, 0, CAB + 0.1, s * D);
    box(posts, 0.09, 0.1, 2 * D, s * W, CAB + 0.1, 0);
  }
  box(posts, 0.12, 0.08, 2 * D, 0, CAB + 0.08, 0);
  for (const s of [-1, 1]) box(body, 2 * W, 0.12, 0.2, 0, -0.3, s * 1.2);
  weld(body, painted, deck);
  weld(posts, painted, deck);
  rim.push(new CylinderGeometry(2.92, 2.92, 0.08, 72, 1, true).translate(0, -0.08, 0));
  weld(rim, yellow, disc);
  weld([new CylinderGeometry(2.9, 2.9, 0.1, 72).translate(0, -0.08, 0)], dark, disc);
  const ropes = weld([rope(-W, -D), rope(W, -D), rope(-W, D), rope(W, D)], dark, deck);
  ropes.position.y = CAB + 0.15;
  return { deck, disc, ropes };
});
const stretch = (o: Mesh, h: number) => { o.scale.y = Math.max(0.01, h); };
/** Puts the car lift of a side at a height y, with its deck turned to the rooms by a share. */
export function setLift(side: number, y: number, turn: number) {
  const { deck, disc, ropes } = lifts[side];
  deck.position.y = y;
  disc.rotation.y = headOf(side, turn) - AHEAD;
  stretch(ropes, ROOF + 1.5 - y - CAB - 0.15);
}

// The cabins for people: glass, with a lit ceiling.
const lit = new MeshBasicMaterial({ color: new Color(1.5, 1.3, 1) });
const cabins = [0, 1].map(side => {
  const g = new Group(), body: BufferGeometry[] = [], walls: BufferGeometry[] = [], top: BufferGeometry[] = [], W = 0.82, z = 0.5, H = 2.35;
  g.position.x = signOf(side) * CORE;
  scene.add(g);
  box(body, 2 * W, 0.12, 2 * W, 0, -0.06, z);
  box(body, 2 * W, 0.12, 2 * W, 0, H + 0.06, z);
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(body, 0.05, H, 0.05, a * (W - 0.03), H / 2, z + b * (W - 0.03));
  box(walls, 2 * W, H, 0.02, 0, H / 2, z + W - 0.02);
  box(top, 1.2, 0.03, 1.2, 0, H - 0.02, z);
  weld(body, painted, g);
  clear.push(weld(walls, thin, g));
  weld(top, lit, g);
  const ropes = weld([rope(0, z)], dark, g);
  ropes.position.y = H + 0.12;
  return { g, ropes, H };
});
/** Puts the people's lift of a side at a height y. */
export function setCabin(side: number, y: number) {
  const { g, ropes, H } = cabins[side];
  g.position.y = y;
  stretch(ropes, ROOF + 2.2 - y - H - 0.12);
}

const OPEN = 2.5, WIDE = 3.6, HAT = 3.02, HEAD = 2.4, THICK = 0.3;
for (const road of new Set(roads)) {
  const wall: BufferGeometry[] = [], x = -FACE - THICK / 2, edge = (WIDE - OPEN) / 2;
  for (const [d, { z }] of DOORS.entries()) if (roads[d] === road) {
    for (const s of [-1, 1]) box(wall, THICK, HAT, edge, x, HAT / 2, z + s * (OPEN + edge) / 2);
    box(wall, THICK, HAT - HEAD, OPEN, x, (HAT + HEAD) / 2, z);
    // A low wall closes the shaft beside the door.
    for (const s of [-1, 1]) box(wall, 0.2, 1, (E - R - WIDE) / 2, -FACE - 0.1, 0.5, z + s * (E - R + WIDE) / 4);
  }
  weld(wall, cast, road);
}
