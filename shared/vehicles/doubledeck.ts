// The two-floor IR at true size: three cars of 25 m, 2.8 m wide, 4.5 m high.
// x runs along a car, y is height over the rails. An end car has its cab at +x.
import { CylinderGeometry, Path, Shape, ShapeGeometry } from 'three';
import { leaves, truck, wall } from './carriage.js';
import type { Wall, Window } from './carriage.js';
import { bellows, clear, hull, pod, steps } from './hull.js';
import { box, finish, part, patch, round, turnOver, under } from './kit.js';
import { pantograph } from './panto.js';
import { TRAINS } from './sizes.js';

const P = {
  red: finish(0xa31611, 0.32), white: finish(0xd2d3cf, 0.34), apron: finish(0x878c8e, 0.5, 0.1), black: finish(0x0a0c0d, 0.14), roof: finish(0x55595b, 0.55), unit: finish(0x646a6e, 0.65), under: finish(0x212527, 0.78, 0.25), frame: finish(0x34383a, 0.65, 0.4), rubber: finish(0x121314, 0.9),
  lining: finish(0xc6c4bb, 0.6, 0, 0.4), floor: finish(0x46494b, 0.75, 0, 0.5), seat: finish(0x26385c, 0.75, 0, 0.6), rest: finish(0x9aa3ad, 0.7, 0, 0.6), pole: finish(0xb9bdbd, 0.35, 0.3, 0.6),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3), sign: finish(0xd98a1e, 0.5, 0, 0, 0.5),
};
const { cars: [{ long, doors: DOORS }], gap, floor: ENTRY, wire: WIRE } = TRAINS.double, HALF = long / 2, FOLD = gap / 2, SIDES = [-1, 1];
const W = 1.4, FOOT = 0.62, CANT = 3.8, CROWN = 4.5, DOOR = 0.65, LINTEL = 2.86;
// The two floors lie between the doors. Over the bogies there is one floor, in the middle.
const LOWER = 0.42, UPPER = 2.5, MIDDLE = 1.2, DEEP = 0.34, IN = Math.abs(DOORS[0]) - DOOR, OUT = IN + 2 * DOOR;
const HULL = hull(W, FOOT, CANT, CROWN, 2.6, 0.1);
const BOGIE = 9.6, BAY = 1.78;
const paint = { w: W, low: P.red, band: P.red, high: P.red, lining: P.lining };
const DOWN: Wall = { ...paint, foot: DEEP, sill: 1.02, head: 2.0, cant: LINTEL, floor: LOWER }, UP: Wall = { ...paint, band: P.roof, high: P.roof, foot: LINTEL, sill: 2.93, head: 3.72, cant: CANT, floor: LINTEL }, ENDS: Wall = { ...paint, foot: FOOT, sill: 1.86, head: 2.74, cant: LINTEL, floor: MIDDLE };
const row = (count: number, half: number, y0: number, y1: number): Window[] => Array.from({ length: count }, (_, i) => [(i - (count - 1) / 2) * BAY, half, y0, y1]);
const LOW_PANES = row(7, 0.72, 1.12, 1.9), HIGH_PANES = row(7, 0.76, 3.02, 3.63);

/** The black rubber round a window at side n. */
function rubber(n: number, [x, h, y0, y1]: Window) {
  const ring = round(new Shape(), x - h - 0.045, x + h + 0.045, y0 - 0.045, y1 + 0.045, 0.12);
  ring.holes.push(round(new Path(), x - h, x + h, y0, y1, 0.09));
  const g = new ShapeGeometry(ring, 2);
  if (n < 0) turnOver(g);
  part(g.translate(0, 0, n * (W + 0.004)), P.rubber);
}
/** A pair of seat rows that face each other at x, on a floor at y. */
function seats(n: number, x: number, y: number, wide = 1.3) {
  for (const d of SIDES) {
    const at = x + d * 0.84;
    box(P.seat, at, at - d * 0.45, y + 0.36, y + 0.47, n * 0.36, n * wide);
    box(P.seat, at + d * 0.03, at - d * 0.06, y + 0.45, y + 1.05, n * 0.36, n * wide);
    box(P.rest, at + d * 0.01, at - d * 0.08, y + 0.88, y + 1.08, n * 0.4, n * (wide - 0.04));
  }
}
/** The two-floor IR's body from x0 to x1. The ends with a joint are in joints. */
function shell(x0: number, x1: number, joints: number[]) {
  // The end wall covers the ends of the sides.
  const a = joints.includes(-1) ? x0 + 0.01 : x0, b = joints.includes(1) ? x1 - 0.01 : x1;
  HULL.vault(x0, x1, P.roof);
  for (const n of SIDES) {
    for (const [p, q] of clear(a, b, DOORS, DOOR)) {
      const middle = (p + q) / 2, inner = Math.abs(middle) < 1;
      // The end with no cab has room for two windows.
      const ends: number[] = q - p > 4 ? [middle - 0.95, middle + 0.95] : [middle], panes: Window[] = inner ? LOW_PANES : ends.map(x => [x, 0.7, 1.96, 2.64]);
      wall(n, p, q, inner ? DOWN : ENDS, [], 0, panes);
      for (const o of panes) rubber(n, o);
      box(P.lining, p, q, inner ? DOWN.head : ENDS.head, LINTEL, n * (W - 0.06), n * (W - 0.05));
      // A white line runs along the foot.
      box(P.white, p, q, inner ? DEEP : FOOT, (inner ? DEEP : FOOT) + 0.17, n * (W - 0.02), n * (W + 0.004));
    }
    wall(n, a, b, UP, [], 0, HIGH_PANES);
    box(P.lining, -IN, IN, UP.head, CANT, n * (W - 0.06), n * (W - 0.05));
    box(P.frame, a, b, CANT - 0.02, CANT + 0.03, n * (W - 0.02), n * (W + 0.02));
    for (const x of DOORS) {
      leaves(n, x, DOOR, W, ENTRY, LINTEL, 1.5, P.white);
      box(P.under, x - DOOR, x + DOOR, DEEP, ENTRY - 0.16, n * (W - 0.05), n * W);
      for (const d of SIDES) part(new CylinderGeometry(0.02, 0.02, 1.95, 6).translate(x + d * (DOOR + 0.08), ENTRY + 0.98, n * 0.6), P.pole);
    }
    for (let i = -3; i <= 3; i++) seats(n, i * BAY, LOWER);
    for (let i = -3; i <= 3; i++) seats(n, i * BAY, UPPER, 1.26);
    for (const x of [-10.1, ...(b > HALF - 1 ? [10.1] : [])]) seats(n, x, MIDDLE);
    // The lamps of each floor.
    box(P.strip, -IN + 0.4, IN - 0.4, UPPER - 0.12, UPPER - 0.1, n * 0.5, n * 0.64);
    box(P.strip, 0.2 - IN, IN - 0.2, 4.24, 4.26, n * 0.4, n * 0.54);
    for (const d of SIDES) box(P.strip, d * IN, d * Math.min(HALF - 0.3, d > 0 ? b : HALF), LINTEL + 0.06, LINTEL + 0.08, n * 0.5, n * 0.64);
  }
  box(P.under, -IN, IN, DEEP - 0.06, LOWER - 0.02, 0.06 - W, W - 0.06);
  box(P.floor, -IN, IN, LOWER - 0.02, LOWER, 0.05 - W, W - 0.05);
  box(P.floor, -IN, IN, UPPER - 0.02, UPPER, 0.05 - W, W - 0.05);
  box(P.lining, -IN, IN, UPPER - 0.1, UPPER - 0.02, 0.05 - W, W - 0.05);
  box(P.lining, -IN, IN, 4.26, 4.3, -1.12, 1.12);
  for (const d of SIDES) {
    const end = d > 0 ? x1 : -x0, far = Math.min(end, HALF - 0.02);
    box(P.floor, d * IN, d * OUT, ENTRY - 0.02, ENTRY, 0.05 - W, W - 0.05);
    box(P.under, d * IN, d * OUT, DEEP, ENTRY - 0.02, 0.1 - W, W - 0.1);
    box(P.floor, d * OUT, d * far, MIDDLE - 0.02, MIDDLE, 0.05 - W, W - 0.05);
    box(P.under, d * OUT, d * far, 0.92, MIDDLE - 0.02, 0.06 - W, W - 0.06);
    box(P.lining, d * IN, d * far, LINTEL + 0.08, LINTEL + 0.12, 0.05 - W, W - 0.05);
    // The doors have full height, so the upper floor ends before them.
    box(P.lining, d * (IN - 0.05), d * IN, UPPER - 0.1, 4.28, -1.1, 1.1);
    pod(d * 9.2 - 1.9, d * 9.2 + (x1 < HALF && d > 0 ? 0.6 : 1.9), 0.85, CROWN - 0.06, 0.2, P.unit);
  }
  for (const d of joints) {
    bellows(HULL.outline(), [0.5, MIDDLE, 3], [1.05, 0.95, 3.45], d * HALF, d, FOLD, 3, P.apron, P.rubber);
    box(P.floor, d * HALF, d * (HALF + FOLD), MIDDLE - 0.08, MIDDLE, -0.5, 0.5);
  }
  under(() => { for (const x of [-BOGIE, BOGIE]) truck(x, { axle: 1.2, r: 0.44, top: 0.92 }); });
}

// The cab: its corner, and the windscreen between the waist and the brow.
const CAB = HALF - 2.1, WAIST = 1.92, BROW = 3.06, WALL = CAB - 1.1;
const face = (y: number) => HALF - (y > WAIST ? 1.75 * ((y - WAIST) / (CROWN - WAIST)) ** 1.35 : 0.16 * ((WAIST - y) / WAIST) ** 2);
function nose() {
  const { wrap, onFace, ahead } = HULL.nose(CAB, face, 3.4), glass = steps(WAIST, BROW, 5);
  wrap(steps(0.28, FOOT + 0.17, 3), P.apron);
  wrap(steps(FOOT + 0.17, 1.5, 3), P.red);
  // A black mask holds the windscreen, the lamps and the sign. The sides stay red.
  const low = steps(1.5, WAIST, 2), over = steps(BROW, 3.4, 2);
  for (const ys of [low, over]) {
    wrap(ys, P.red, 0, 0.2);
    wrap(ys, P.black, 0.2, 0.8);
    wrap(ys, P.red, 0.8, 1);
  }
  for (const [a, b] of [[0.05, 0.14], [0.24, 0.76], [0.86, 0.95]]) wrap(glass, null, a, b);
  for (const [a, b] of [[0, 0.05], [0.14, 0.2], [0.8, 0.86], [0.95, 1]]) wrap(glass, P.red, a, b);
  for (const [a, b] of [[0.2, 0.24], [0.76, 0.8]]) wrap(glass, P.black, a, b);
  wrap(steps(3.4, CANT, 2), P.roof);
  wrap(HULL.roof(), P.roof);
  part(patch(-0.62, 0.62, 3.13, 3.31, 0.04, onFace(0.02), ahead), P.sign);
  for (const n of SIDES) {
    const lamp = (z: number, half: number, y: number, high: number) => patch(n * z - half, n * z + half, y - high, y + high, high * 0.95, onFace(0.02), ahead);
    part(lamp(0.8, 0.16, 1.68, 0.07), P.head);
    part(lamp(0.48, 0.1, 1.68, 0.045), P.tail);
  }
  // The coupler.
  box(P.under, HALF - 0.5, HALF + 0.12, 0.84, 1.08, -0.14, 0.14);
  box(P.frame, HALF + 0.12, HALF + 0.22, 0.76, 1.16, -0.22, 0.22);
  // The driver's floor, the desk, the seat and the wall behind it.
  box(P.floor, WALL, HALF - 0.5, MIDDLE - 0.1, MIDDLE, -1.1, 1.1);
  box(P.under, HALF - 1.4, HALF - 0.95, MIDDLE, WAIST - 0.06, -0.95, 0.95);
  box(P.seat, HALF - 2.5, HALF - 2.4, 1.6, 2.35, -0.25, 0.25);
  box(P.lining, WALL - 0.05, WALL, MIDDLE, LINTEL, 0.06 - W, W - 0.06);
}
/** The car at each end of the train. */
export function doubleCab() {
  shell(-HALF, CAB, [-1]);
  nose();
}
/** The car in the middle, with the pantograph. wire is the wire's height over the rails. */
export function doubleMid(wire = WIRE) {
  shell(-HALF, HALF, SIDES);
  pantograph(-3.4, CROWN, wire);
}
