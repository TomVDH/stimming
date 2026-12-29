// The towers: a slim steel frame with two racks and a lift between them. Pale panels close the back and the right side.
// The front and the left side are cut open. A concrete portal holds each door.
import { type BufferGeometry, Color, CylinderGeometry, Group, type Mesh } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { DOORS } from '../lane.ts';
import { cast } from '../scene/cast.ts';
import { bare, box, coat, concrete, dress, matt, painted, skin, steel, weld } from '../scene/steel.ts';
import { roads, scene } from '../scene/world.ts';
import { BASE, FACE, FLOORS, levelY, RACK, roofY, STREET, towerX, WIDE } from './dims.ts';
import { TUBE } from './lampmap.ts';

const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
const dark = dress(new MeshStandardNodeMaterial({ color: new Color(0x3b3f43), metalness: 0.4 }), steel);
const frame: BufferGeometry[] = [], skins: BufferGeometry[] = [], rails: BufferGeometry[] = [], rods: BufferGeometry[] = [], roofs: BufferGeometry[] = [];
const SHAFT = 1.29, Z = FACE - 0.14, W = WIDE - 0.09;
for (const [t, n] of FLOORS.entries()) {
  const X = towerX(t), top = roofY(t), tall = top - STREET, mid = (top + STREET) / 2;
  // Columns at the corners and beside the lift.
  for (const z of [-Z, Z]) {
    for (const s of [-1, 1]) { box(frame, 0.18, tall, 0.18, X + s * W, mid, z); box(frame, 0.1, tall - BASE + 0.3, 0.12, X + s * SHAFT, mid + (BASE - 0.3) / 2, z); }
    for (let l = 0; l <= n; l++) for (const s of [-1, 1]) box(frame, W - SHAFT, 0.1, 0.1, X + s * (W + SHAFT) / 2, levelY(l) - 0.1, z);
  }
  // Two rails carry each pallet.
  for (let l = 0; l < n; l++) for (const s of [-1, 1]) for (const k of [-1, 1]) box(frame, 0.07, 0.11, 2 * Z, X + s * RACK + k * 1.12, levelY(l) - 0.06, 0);
  // Crossed rods stiffen the open side, over two floors each.
  for (let l = 0; l + 2 <= n; l += 2) {
    const rise = levelY(l + 2) - levelY(l), long = Math.hypot(rise, 2 * Z), a = Math.atan2(2 * Z, rise);
    for (const s of [-1, 1]) rods.push(new CylinderGeometry(0.02, 0.02, long - 0.2, 8).rotateX(s * a).translate(X - W - 0.05, levelY(l) - 0.1 + rise / 2, 0));
  }
  // The panels stand in ribs. They end over the doors and over the houses' gardens.
  const low = 3.02, high = top - low, y = (top + low) / 2;
  box(skins, 2 * WIDE, high, 0.05, X, y, -FACE - 0.02);
  box(skins, 0.05, high, 2 * FACE, X + WIDE + 0.02, y, 0);
  for (let i = 0; i <= 20; i++) box(skins, 0.09, high, 0.05, X - WIDE + 2 * WIDE * i / 20, y, -FACE - 0.06);
  for (let i = 0; i <= 16; i++) box(skins, 0.05, high, 0.09, X + WIDE + 0.06, y, -FACE + 2 * FACE * i / 16);
  // The wall beside the way in, up to the panels.
  for (const s of [-1, 1]) box(skins, WIDE - 1.8, low, 0.12, X + s * (WIDE + 1.8) / 2, low / 2, -FACE - 0.02);
  box(skins, 0.12, low, 2 * FACE, X + WIDE, low / 2, 0);
  // A flat roof with the winch of the lift.
  box(roofs, 2 * WIDE + 0.3, 0.2, 2 * FACE + 0.3, X, top + 0.1, 0);
  box(roofs, 2.6, 1.3, 3, X, top + 0.85, -0.6);
  for (const x of [-SHAFT + 0.03, SHAFT - 0.03]) for (const z of [-2.86, 2.86]) box(rails, 0.05, top, 0.05, X + x, top / 2, z);
}
weld([...frame, ...rods], painted);
weld(skins, skin(new MeshStandardNodeMaterial({ color: 0xaab0ac }), matt(concrete(0.7, 0.25, 0.3))));
weld(rails, bare);
weld(roofs, cast);

const line = (x: number, z: number) => new CylinderGeometry(0.018, 0.018, 1, 6, 1, true).translate(x, 0.5, z);
const lifts = FLOORS.map((_, t) => {
  const deck = new Group(), weight = new Group(), body: BufferGeometry[] = [], ends: BufferGeometry[] = [], iron: BufferGeometry[] = [];
  deck.position.x = weight.position.x = towerX(t);
  scene.add(deck, weight);
  for (const s of [-1, 1]) {
    box(body, 0.12, 0.18, 5.5, s * 1.02, -0.11, 0);
    box(ends, 2.36, 0.22, 0.1, 0, -0.11, s * 2.72);
    // Slim posts carry the lift's lamp and its ropes.
    for (const x of [-1.2, 1.2]) box(ends, 0.06, TUBE.high + 0.2, 0.06, x, TUBE.high / 2 - 0.1, s * 2.72);
    box(ends, 2.46, 0.08, 0.08, 0, TUBE.high + 0.1, s * 2.72);
  }
  for (let i = -2; i <= 2; i++) box(body, 2, 0.1, 0.12, 0, -0.1, i * 1.1);
  box(body, 0.12, 0.05, 5.5, 0, TUBE.high + 0.07, 0);
  weld(body, painted, deck);
  weld(ends, yellow, deck);
  const ropes = weld([line(-0.9, -2.72), line(0.9, -2.72), line(-0.9, 2.72), line(0.9, 2.72)], dark, deck);
  ropes.position.y = TUBE.high + 0.14;
  // The counterweight runs in front of the back panels, beside the shaft.
  for (let i = 0; i < 8; i++) box(iron, 0.9, 0.2, 0.2, 0, i * 0.22, -FACE + 0.12);
  weld(iron, dark, weight);
  const back = weld([line(-0.2, -FACE + 0.12), line(0.2, -FACE + 0.12)], dark, weight);
  back.position.y = 1.7;
  return { deck, ropes, weight, back };
});
/** Puts the lift of tower t at a pallet height y. Its counterweight goes the other way. */
export function setLift(t: number, y: number) {
  const { deck, ropes, weight, back } = lifts[t], top = roofY(t), stretch = (o: Mesh, h: number) => { o.scale.y = Math.max(0.01, h); };
  deck.position.y = y;
  stretch(ropes, top - y - TUBE.high - 0.14);
  weight.position.y = 3.3 + (levelY(FLOORS[t] - 1) - y) * (top - 5.6) / levelY(FLOORS[t] - 1);
  stretch(back, top - weight.position.y - 1.7);
}

const OPEN = 2.5, SIDE = 3.6, HAT = 3.02, HEAD = 2.4, THICK = 0.3;
for (const road of new Set(roads)) {
  const wall: BufferGeometry[] = [], x = -FACE - THICK / 2, edge = (SIDE - OPEN) / 2;
  for (const [d, { z }] of DOORS.entries()) if (roads[d] === road) {
    for (const s of [-1, 1]) box(wall, THICK, HAT, edge, x, HAT / 2, z + s * (OPEN + edge) / 2);
    box(wall, THICK, HAT - HEAD, OPEN, x, (HAT + HEAD) / 2, z);
  }
  weld(wall, cast, road);
}
// Low walls close the front beside the doors, so the lower floor shows.
const low: BufferGeometry[] = [];
for (const t of FLOORS.keys()) for (const s of [-1, 1]) box(low, WIDE - 1.8, 1, 0.2, towerX(t) + s * (WIDE + 1.8) / 2, 0.5, FACE + 0.15);
weld(low, cast);
