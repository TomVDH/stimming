// The hull: plates, frames, the double bottom with its ballast tanks, the pump room and the roof.
// The front is cut away at the aisle.
import { BoxGeometry, type BufferGeometry, Color, CylinderGeometry, Mesh } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { bare, box, coat, dress, painted, weld } from '../scene/steel.ts';
import { shareOf } from './balance.ts';
import { BACK, BAY, BAYS, bayX, BOTTOM, CUT, FLOOR, HALF, ROOF, WATER } from './dims.ts';
import { hull } from './hull.ts';

const paint = (hex: number) => dress(new MeshStandardNodeMaterial({ color: new Color(hex) }), coat);
const red = paint(0x5c261c), blue = paint(0x2b3f4d), pale = paint(0x7f8a86), yellow = paint(0x8f6c1e);
const PLATE = 0.3, LINE = WATER + 0.35, DEEP = CUT - BACK, MID = (CUT + BACK) / 2;
/** The opening in each end, for the cars. */
const DOOR = { low: -0.32, high: 2.55, half: 1.42 };

// The skin under the water line is red, and blue over it.
const under: BufferGeometry[] = [], over: BufferGeometry[] = [];
box(under, 2 * HALF, 0.22, DEEP, 0, BOTTOM + 0.11, MID);
box(under, 2 * HALF, LINE - BOTTOM, 0.12, 0, (LINE + BOTTOM) / 2, BACK - 0.06);
box(over, 2 * HALF, ROOF - LINE, 0.12, 0, (ROOF + LINE) / 2, BACK - 0.06);
for (const s of [-1, 1]) {
  const x = s * (HALF - PLATE / 2), side = (z0: number, z1: number, y0: number, y1: number, list = over) => box(list, PLATE, y1 - y0, z1 - z0, x, (y0 + y1) / 2, (z0 + z1) / 2);
  side(BACK, CUT, BOTTOM + 0.22, LINE, under);
  side(BACK, CUT, LINE, DOOR.low);
  side(BACK, -DOOR.half, DOOR.low, DOOR.high);
  side(DOOR.half, CUT, DOOR.low, DOOR.high);
  side(BACK, CUT, DOOR.high, ROOF);
}
weld(under, red, hull);
weld(over, blue, hull);

// Inside: a pale lining with frames, stringers, and the floor of the hold.
const lining: BufferGeometry[] = [], IN = HALF - PLATE;
box(lining, 2 * IN, ROOF - FLOOR, 0.04, 0, (ROOF + FLOOR) / 2, BACK + 0.02);
box(lining, 2 * IN, 0.2, DEEP, 0, FLOOR - 0.1, MID);
for (let i = 0; i <= 2 * BAYS; i++) {
  const x = bayX(0) - BAY.L / 2 + i * BAY.L / 2;
  box(lining, 0.05, ROOF - FLOOR, 0.24, Math.max(-IN, Math.min(IN, x)), (ROOF + FLOOR) / 2, BACK + 0.14);
}
for (const y of [FLOOR + 2.4, FLOOR + 4.8, FLOOR + 7.2, 0]) box(lining, 2 * IN, 0.16, 0.12, 0, y - 0.1, BACK + 0.1);
// The lining of the ends goes round the openings.
for (const s of [-1, 1]) {
  const x = s * (IN - 0.02), side = (z0: number, z1: number, y0: number, y1: number) => box(lining, 0.04, y1 - y0, z1 - z0, x, (y0 + y1) / 2, (z0 + z1) / 2);
  side(BACK, CUT - 0.02, BOTTOM + 0.22, DOOR.low);
  side(BACK, -DOOR.half, DOOR.low, DOOR.high);
  side(DOOR.half, CUT - 0.02, DOOR.low, DOOR.high);
  side(BACK, CUT - 0.02, DOOR.high, ROOF);
}
box(lining, 2 * IN, 0.03, DEEP - 0.02, 0, BOTTOM + 0.23, MID - 0.01);
// The double bottom: two bulkheads round the pump room, and frames with open middles.
const PUMPS = 5.4, LOW = BOTTOM + 0.22, HIGH = FLOOR - 0.2;
for (const s of [-1, 1]) {
  box(lining, 0.14, HIGH - LOW, DEEP, s * PUMPS, (HIGH + LOW) / 2, MID);
  for (let x = PUMPS + 2.8; x < IN - 1; x += 2.8) for (const [y0, y1] of [[LOW, LOW + 0.24], [HIGH - 0.2, HIGH]]) box(lining, 0.06, y1 - y0, DEEP, s * x, (y0 + y1) / 2, MID);
}
box(lining, 2 * IN, HIGH - LOW, 0.05, 0, (HIGH + LOW) / 2, BACK + 0.03);
weld(lining, pale, hull);

// The ballast water: one tank on each side. Its level follows the pumps.
const wet = new MeshStandardNodeMaterial({ color: new Color(0x1d4f55), roughness: 0.55 }), LONG = IN - PUMPS - 0.07, TALL = HIGH - LOW;
const tanks = [-1, 1].map(s => {
  const o = new Mesh(new BoxGeometry(LONG, 1, DEEP - 0.12).translate(0, 0.5, 0), wet);
  o.position.set(s * (PUMPS + 0.07 + LONG / 2), LOW, MID - 0.04);
  hull.add(o);
  return o;
});
/** Shows the tanks' moment, in tonne-metres. A plus is more water on the right. */
export function setTanks(water: number) {
  for (const [i, o] of tanks.entries()) o.scale.y = TALL * (0.5 + (i ? 0.44 : -0.44) * shareOf(water));
}
setTanks(0);

// The pump room: two pumps, and one pipe into each tank.
const casts: BufferGeometry[] = [], pipes: BufferGeometry[] = [], tube = (r: number, l: number, x: number, y: number, z: number) => new CylinderGeometry(r, r, l, 20).rotateZ(Math.PI / 2).translate(x, y, z);
for (const s of [-1, 1]) {
  const x = s * 2.3, y = LOW + 0.5;
  casts.push(tube(0.4, 0.5, x, y, 0.5), tube(0.27, 0.95, x - s * 0.75, y, 0.5));
  box(casts, 1.7, 0.12, 0.8, x - s * 0.35, LOW + 0.06, 0.5);
  pipes.push(tube(0.13, PUMPS + 1.6 - 2.5, s * (PUMPS + 1.6 + 2.5) / 2, y, 0.5));
  for (const at of [3.3, PUMPS - 0.12, PUMPS + 0.12]) pipes.push(tube(0.21, 0.07, s * at, y, 0.5));
}
pipes.push(tube(0.13, 9.4, 0, HIGH - 0.24, 0.1));
weld(casts, yellow, hull);
weld(pipes, painted, hull);

// The roof: a plate on trusses, with ribs, two hatches and a rail.
const roof: BufferGeometry[] = [], frame: BufferGeometry[] = [];
box(roof, 2 * HALF, 0.1, DEEP + 0.12, 0, ROOF + 0.05, MID - 0.06);
for (let x = -HALF + 1.1; x < HALF; x += 1.4) box(roof, 0.1, 0.07, DEEP, x, ROOF + 0.13, MID);
for (const x of [-11.2, 11.2]) { box(roof, 3, 0.55, 2, x, ROOF + 0.35, -4.4); box(roof, 3.3, 0.1, 2.3, x, ROOF + 0.67, -4.4); }
weld(roof, blue, hull);
for (const y of [0.55, 1.05]) for (const s of [-1, 1]) { box(frame, 0.05, 0.05, DEEP - 0.3, s * (HALF - 0.15), ROOF + 0.1 + y, MID); if (s < 0) box(frame, 2 * HALF - 0.3, 0.05, 0.05, 0, ROOF + 0.1 + y, BACK + 0.15); }
for (let i = 0; i <= 16; i++) box(frame, 0.05, 1.05, 0.05, -HALF + 0.15 + i * (2 * HALF - 0.3) / 16, ROOF + 0.62, BACK + 0.15);
for (const s of [-1, 1]) for (const z of [CUT - 0.18, -2.9]) box(frame, 0.05, 1.05, 0.05, s * (HALF - 0.15), ROOF + 0.62, z);
weld(frame, painted, hull);

// A bright steel edge frames each opening.
const edges: BufferGeometry[] = [];
for (const s of [-1, 1]) {
  for (const z of [-1, 1]) box(edges, PLATE + 0.08, DOOR.high - DOOR.low, 0.07, s * (HALF - PLATE / 2), (DOOR.high + DOOR.low) / 2, z * (DOOR.half - 0.03));
  box(edges, PLATE + 0.08, 0.07, 2 * DOOR.half, s * (HALF - PLATE / 2), DOOR.high - 0.03, 0);
}
weld(edges, bare, hull);
