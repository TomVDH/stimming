// The IC at true size: an electric locomotive of 18.6 m, and coaches of 26.4 m, 2.86 m wide.
// x runs along a car, y is height over the rails. The locomotive has a cab at each end.
import { CylinderGeometry, Path, Shape } from 'three';
import { buffers, leaves, rubber, truck, wall } from './carriage.js';
import type { Wall, Window } from './carriage.js';
import { bellows, fans, hull, pod, steps } from './hull.js';
import { box, finish, flat, pane, part, patch, push, round, under } from './kit.js';
import { pantograph, rod } from './panto.js';
import { TRAINS } from './sizes.js';

const P = {
  grey: finish(0xb4b8b9, 0.34, 0.1), yellow: finish(0xd49c08, 0.34), red: finish(0xa31611, 0.34), blue: finish(0x1a3478, 0.34), flank: finish(0x2a2e31, 0.5, 0.2), black: finish(0x0a0c0d, 0.16), roof: finish(0x505558, 0.6), unit: finish(0x70767a, 0.65), under: finish(0x212527, 0.78, 0.25),
  frame: finish(0x34383a, 0.65, 0.4), grille: finish(0x17191a, 0.7, 0.2), rubber: finish(0x121314, 0.9), brown: finish(0x5c2f22, 0.45), copper: finish(0x6d4a34, 0.5, 0.6),
  lining: finish(0xc3c4c0, 0.6, 0, 0.4), floor: finish(0x45403c, 0.8, 0, 0.5), seat: finish(0x28406b, 0.75, 0, 0.6), rest: finish(0xa3a8ad, 0.7, 0, 0.6), pole: finish(0xb9bdbd, 0.35, 0.3, 0.6),
  strip: finish(0xfff0d2, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3), lens: finish(0x4a1512, 0.3),
};
const { cars: [LOCO, COACH], gap, floor: FLOOR, wire: WIRE } = TRAINS.ic, FOLD = gap / 2, SIDES = [-1, 1];
const W = 1.43;

// The coach. Its doors stand over the ends, past the bogies.
// The end wall covers the ends of the sides.
const HALF = COACH.long / 2, EDGE = HALF - 0.01, DOOR = 0.5, STEP = 0.82, FOOT = 0.62, CANT = 3.3, CROWN = 4.05;
const HULL = hull(W, FOOT, CANT, CROWN, 2.3, 0.1);
const SIDE: Wall = { w: W, foot: FOOT, sill: 1.85, head: 2.98, cant: CANT, floor: FLOOR, low: P.grey, band: P.grey, high: P.grey, lining: P.lining };
// A window for each bay of seats, and a small one by each door.
const BAY = 1.96, BAYS = Array.from({ length: 11 }, (_, i) => (i - 5) * BAY);
const PANES: Window[] = BAYS.map(x => [x, Math.abs(x) > 9 ? 0.4 : 0.72, 2.0, 2.86]);
/** The coach. Both ends are the same, and the tail lamps burn at the rear of the train. */
export function icCoach() {
  HULL.vault(-HALF, HALF, P.roof);
  for (const n of SIDES) {
    wall(n, -EDGE, EDGE, SIDE, COACH.doors, DOOR, PANES);
    for (const o of PANES) rubber(n, W, o);
    for (const x of COACH.doors) leaves(n, x, DOOR, W, STEP, SIDE.head, 1.85, P.red);
    // A blue band and a red line run under the windows, and a gutter over them.
    for (const [a, b] of [[-EDGE, -HALF + 0.7], [1.8 - HALF, HALF - 1.8], [HALF - 0.7, EDGE]]) {
      box(P.blue, a, b, 1.1, 1.42, n * (W - 0.02), n * (W + 0.004));
      box(P.red, a, b, 1.47, 1.54, n * (W - 0.02), n * (W + 0.004));
    }
    box(P.roof, -EDGE, EDGE, CANT - 0.02, CANT + 0.03, n * (W - 0.02), n * (W + 0.02));
    for (const [a, b, f] of [[-6.6, -3.8, P.unit], [-3.4, -1.2, P.under], [-0.8, 2.6, P.under], [3.1, 6.4, P.unit]] as const) box(f, a, b, 0.3, FOOT + 0.1, n * 0.45, n * (W - 0.12));
  }
  box(P.under, -HALF, HALF, FOOT + 0.04, STEP - 0.02, 0.06 - W, W - 0.06);
  // The floor lies a step higher than the doors.
  const inside = Math.abs(COACH.doors[0]) - DOOR;
  box(P.floor, -inside, inside, STEP, FLOOR, 0.05 - W, W - 0.05);
  box(P.lining, -HALF, HALF, 3.1, 3.14, 0.05 - W, W - 0.05);
  for (const d of SIDES) {
    box(P.floor, d * inside, d * HALF, STEP - 0.02, STEP, 0.05 - W, W - 0.05);
    for (const n of SIDES) box(P.lining, d * inside - 0.03, d * inside + 0.03, FLOOR, 3.1, n * 0.42, n * (W - 0.05));
    bellows(HULL.outline(), [0.4, FLOOR, 3.1], [0.62, FLOOR - 0.12, 3.28], d * HALF, d, FOLD, 2, P.grey, P.rubber);
    // The end door shuts the way when no car follows.
    box(P.unit, d * (HALF - 0.06), d * (HALF - 0.02), FLOOR, 3.1, -0.4, 0.4);
    buffers(d * HALF, d);
    for (const n of SIDES) part(new CylinderGeometry(0.075, 0.075, 0.03, 12).rotateZ(Math.PI / 2).translate(d * (HALF + 0.015), 1.62, n * 1.1), d > 0 ? P.tail : P.lens);
    pod(d * 8.6 - 1.7, d * 8.6 + 1.7, 0.8, CROWN - 0.05, 0.2, P.unit);
  }
  for (const n of SIDES) {
    box(P.strip, -inside + 0.3, inside - 0.3, 3.08, 3.1, n * 0.42, n * 0.54);
    box(P.pole, -inside + 0.2, inside - 0.2, 2.72, 2.75, n * 0.95, n * 1.34);
    for (const x of BAYS) for (const d of SIDES) {
      if (Math.abs(x) > 9.5) continue;
      // Two rows face each other over a table.
      const at = x + d * 0.93;
      box(P.seat, at, at - d * 0.46, FLOOR + 0.36, FLOOR + 0.48, n * 0.34, n * 1.34);
      box(P.seat, at + d * 0.03, at - d * 0.07, FLOOR + 0.46, FLOOR + 1.1, n * 0.34, n * 1.34);
      box(P.rest, at + d * 0.01, at - d * 0.09, FLOOR + 0.92, FLOOR + 1.14, n * 0.38, n * 1.3);
      if (d > 0) box(P.rest, x - 0.3, x + 0.3, FLOOR + 0.7, FLOOR + 0.73, n * 0.6, n * 1.36);
    }
  }
  under(() => { for (const x of [-9.5, 9.5]) truck(x, { axle: 1.25, r: 0.46, top: 0.9 }); });
}

// The locomotive. Its nose is square, and the windscreen leans back.
const L = LOCO.long / 2, BASE = 0.98, EAVES = 3.12, TOP = 3.82, CAB = L - 1, WALL = L - 2.75, DECK = 1.42, WAIST = 2.1, BROW = 3.0;
const BOX = hull(W, BASE, EAVES, TOP, 3, 0.05);
const face = (y: number) => L - (y > WAIST ? 0.82 * ((y - WAIST) / (TOP - WAIST)) ** 1.2 : 0.1 * ((WAIST - y) / WAIST) ** 2);
/** A cab, at the end d. */
function cab(d: number) {
  const { wrap, onFace, ahead } = BOX.nose(d * CAB, y => d * face(y), 4.2), glass = steps(WAIST, BROW, 4);
  wrap(steps(BASE, 1.92, 4), P.grey);
  wrap(steps(1.92, WAIST, 2), P.yellow);
  wrap(glass, null, 0.17, 0.83);
  for (const [a, b] of [[0.13, 0.17], [0.83, 0.87]]) wrap(glass, P.black, a, b);
  // A yellow frame runs up both corners, on to the roof.
  for (const [ys, f] of [[steps(BROW, EAVES, 1), P.black], [BOX.roof(), P.roof]] as const) wrap(ys, f, 0.13, 0.87);
  for (const ys of [glass, steps(BROW, EAVES, 1), BOX.roof()]) for (const [a, b] of [[0, 0.13], [0.87, 1]]) wrap(ys, P.yellow, a, b);
  for (const y of [1.5, 1.58, 1.66]) part(patch(-0.3, 0.3, y - 0.022, y + 0.022, 0.02, onFace(0.012), ahead), P.grille);
  part(patch(-0.16, 0.16, 3.2, 3.32, 0.05, onFace(0.015), ahead), d > 0 ? P.head : P.black);
  for (const n of SIDES) {
    const lamp = (z: number, y: number, r: number) => patch(n * z - r, n * z + r, y - r, y + r, r * 0.95, onFace(0.02), ahead);
    part(patch(n * 0.98 - 0.14, n * 0.98 + 0.14, 1.26, 1.74, 0.06, onFace(0.012), ahead), P.black);
    part(lamp(0.98, 1.6, 0.09), d > 0 ? P.head : P.black);
    part(lamp(0.98, 1.39, 0.07), P.lens);
    // The side of the cab: a window, and the door with its rails.
    const a = Math.min(d * (CAB - 0.82), d * (CAB - 0.1)), hole = [a, a + 0.72, WAIST, 2.88, 0.08] as const;
    const panel = new Shape().moveTo(Math.min(d * WALL, d * CAB), BASE).lineTo(Math.max(d * WALL, d * CAB), BASE).lineTo(Math.max(d * WALL, d * CAB), EAVES).lineTo(Math.min(d * WALL, d * CAB), EAVES).closePath() as Shape;
    panel.holes.push(round(new Path(), ...hole));
    part(push(panel, n > 0 ? W - 0.04 : -W, 0.04), P.grey);
    pane(flat(round(new Shape(), ...hole), n * (W - 0.012)));
    const door = d * (WALL + 0.36);
    for (const u of [-0.33, 0.33]) {
      box(P.grille, door + u - 0.008, door + u + 0.008, BASE + 0.05, 3, n * (W - 0.01), n * (W + 0.003));
      part(new CylinderGeometry(0.018, 0.018, 1.3, 6).translate(door + u * 1.25, 1.75, n * (W + 0.05)), P.pole);
    }
    // Two steps up to the door.
    for (const y of [0.5, 0.78]) box(P.frame, door - 0.24, door + 0.24, y, y + 0.04, n * (W - 0.25), n * (W - 0.02));
  }
  // The buffer beam, and the plough under it.
  box(P.under, d * (L - 0.5), d * (L - 0.02), 0.72, BASE + 0.04, -1.3, 1.3);
  buffers(d * (L - 0.02), d);
  box(P.frame, d * (L - 0.42), d * (L - 0.3), 0.16, 0.72, -1.15, 1.15);
  // Inside: the deck, the desk, the driver's seat and the wall to the machines.
  box(P.floor, d * WALL, d * (L - 0.35), DECK - 0.08, DECK, 0.1 - W, W - 0.1);
  box(P.under, d * (L - 0.95), d * (L - 0.4), DECK, WAIST - 0.03, -1.15, 1.15);
  box(P.seat, d * (WALL + 0.62), d * (WALL + 0.72), 1.8, 2.5, -0.26, 0.26);
  box(P.lining, d * WALL, d * (WALL + 0.05), DECK, EAVES, 0.06 - W, W - 0.06);
}
/** A pantograph that lies down on the roof. */
function folded(x: number) {
  const y = TOP + 0.2;
  for (const u of [-0.6, 0.6]) for (const n of SIDES) part(new CylinderGeometry(0.05, 0.07, 0.24, 10).translate(x + u, TOP + 0.08, n * 0.45), P.brown);
  for (const n of SIDES) { box(P.frame, x - 0.75, x + 0.75, y, y + 0.06, n * 0.42, n * 0.48); rod([x + 0.85, y + 0.12, n * 0.06], [x - 0.85, y + 0.2, n * 0.36], 0.022, P.frame); }
  rod([x - 0.62, y + 0.06, 0], [x + 0.85, y + 0.12, 0], 0.045, P.frame);
  for (const u of [-0.95, -0.7]) { box(P.copper, x + u - 0.02, x + u + 0.02, y + 0.22, y + 0.26, -0.5, 0.5); for (const n of SIDES) rod([x + u, y + 0.24, n * 0.5], [x + u, y + 0.08, n * 0.82], 0.014, P.frame); }
}
/** The locomotive. Its rear pantograph is up. wire is the wire's height over the rails. */
export function icLoco(wire = WIRE) {
  for (const d of SIDES) cab(d);
  BOX.vault(-CAB, CAB, P.roof);
  for (const n of SIDES) {
    box(P.grey, -WALL, WALL, BASE, EAVES, n * (W - 0.04), n * W);
    box(P.roof, -CAB, CAB, EAVES - 0.02, EAVES + 0.03, n * (W - 0.02), n * (W + 0.02));
    // The dark flank has level ribs, a blue line under it and a red line over it.
    box(P.grille, -WALL, WALL, 2, 2.96, n * (W - 0.02), n * (W + 0.004));
    for (let i = 0; i < 9; i++) box(P.flank, -WALL, WALL, 2.02 + i * 0.105, 2.09 + i * 0.105, n * W, n * (W + 0.022));
    box(P.blue, -WALL, WALL, 1.88, 1.98, n * (W - 0.02), n * (W + 0.004));
    box(P.red, -WALL, WALL, 2.98, 3.06, n * (W - 0.02), n * (W + 0.004));
    // Boxes with doors hang between the bogies.
    box(P.unit, -2.5, 2.5, 0.42, BASE, n * 0.6, n * (W - 0.1));
    for (const x of [-1.25, 0, 1.25]) box(P.under, x - 0.01, x + 0.01, 0.46, 0.94, n * (W - 0.11), n * (W - 0.095));
  }
  box(P.under, -CAB, CAB, BASE - 0.12, BASE, 0.08 - W, W - 0.08);
  // The roof: two hatches, the line at high voltage on its insulators, and the switch.
  pod(-2.9, -0.3, 0.85, TOP - 0.05, 0.2, P.unit);
  pod(0.3, 2.9, 0.85, TOP - 0.05, 0.2, P.unit);
  fans(-1.6, TOP + 0.156, P.under);
  fans(1.6, TOP + 0.156, P.under);
  for (const x of [-4, -2, 0, 2, 4]) part(new CylinderGeometry(0.05, 0.08, 0.34, 10).translate(x, TOP + 0.13, 1), P.brown);
  rod([-4.6, TOP + 0.32, 1], [4.6, TOP + 0.32, 1], 0.022, P.copper);
  for (const d of SIDES) rod([d * 4.6, TOP + 0.32, 1], [d * 4.9, TOP + 0.24, 0.45], 0.022, P.copper);
  pantograph(-5.4, TOP, wire);
  folded(5.4);
  under(() => { for (const x of [-4.95, 4.95]) truck(x, { axle: 1.45, r: 0.6, top: BASE - 0.1 }); });
}
