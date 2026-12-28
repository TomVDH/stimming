// The one-floor IR at true size, after the Belgian ones: three cars of 25 m, 2.82 m wide, 4.25 m high, its low floor 0.78 m over the rails.
// x runs along a car, y is height over the rails. An end car has its cab at +x.
import { CylinderGeometry, Path, Shape, ShapeGeometry, Vector3 } from 'three';
import { bellows, clear, fans, hull, pod, steps } from './hull.js';
import { box, finish, flat, pane, part, patch, push, round, turnOver, under } from './kit.js';
import { pantograph } from './panto.js';
import type { Finish } from './kit.js';
import { GAUGE, TRAINS } from './sizes.js';
import type { Livery } from './sizes.js';

const PLAIN = {
  paint: finish(0xc3c6c6, 0.32), yellow: finish(0xd49c08, 0.34), blue: finish(0x1a3478, 0.34), apron: finish(0x6c7174, 0.5, 0.1), black: finish(0x0a0c0d, 0.14), door: finish(0xa31611, 0.34), roof: finish(0x5d6265, 0.6), unit: finish(0x70767a, 0.65), under: finish(0x212527, 0.78, 0.25),
  wheel: finish(0x6d6a66, 0.4, 0.8), frame: finish(0x34383a, 0.65, 0.4), rubber: finish(0x121314, 0.9),
  lining: finish(0xc6c4bb, 0.6, 0, 0.4), floor: finish(0x4d5254, 0.75, 0, 0.5), seat: finish(0x2d4a5e, 0.7, 0, 0.6), pole: finish(0xb9bdbd, 0.35, 0.3, 0.6),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3), sign: finish(0xd98a1e, 0.5, 0, 0, 0.5),
};
// The builders read their paints here.
// dutch has white sides, a blue window band and yellow doors.
let P = PLAIN, dutch = false;
function wear(livery?: Livery) {
  dutch = livery === 'dutch';
  P = dutch ? { ...PLAIN, paint: finish(0xe4e6e5, 0.32), door: PLAIN.yellow } : PLAIN;
}
const { cars: [{ long, doors: DOORS }], gap, floor: LOW, wire: WIRE } = TRAINS.train, HALF = long / 2, FOLD = gap / 2, SIDES = [-1, 1];
// The floor lies higher over the bogies than by the doors.
const HIGH = 1.2, STEP = 7.95;
const W = 1.41, FOOT = 0.6, SILL = 1.52, BAND = 2.86, CANT = 3.3, CROWN = 3.92, DOOR = 0.65;
// The bogies: their place along the car, half the wheelbase, and the wheels.
const BOGIE = 9.6, AXLE = 1.15, WHEEL = 0.43;
const BODY = hull(W, FOOT, CANT, CROWN, 2.5, 0.12);

// The cab: its corner, the wall behind the driver, and the waist where the windscreen starts to lean back.
const CAB = 10.5, WALL = 9.35, WAIST = 1.78, BROW = 3.02;
const face = (y: number) => HALF - (y > WAIST ? 1.5 * ((y - WAIST) / (CROWN - WAIST)) ** 1.25 : 0.16 * ((WAIST - y) / WAIST) ** 2);
function nose() {
  const { wrap, onFace, ahead } = BODY.nose(CAB, face, 3.2), glass = steps(WAIST, BROW, 5);
  // Each half of the front, as shares of the way round: the cheek, the yellow corner, and the black mask.
  const both = (ys: number[], f: Finish | null, a: number, b: number) => { wrap(ys, f, a, b); wrap(ys, f, 1 - b, 1 - a); };
  const chin = steps(1, WAIST, 4), brow = steps(BROW, CANT, 2), roof = BODY.roof(8);
  wrap(steps(0.3, 1, 3), P.apron);
  both(chin, P.paint, 0, 0.13);
  wrap(chin, P.yellow, 0.13, 0.87);
  // A small window lights the cab from each side.
  both(glass, null, 0.03, 0.11);
  both(glass, P.paint, 0, 0.03);
  both(glass, P.paint, 0.11, 0.13);
  for (const ys of [glass, brow, roof]) both(ys, P.yellow, 0.13, 0.23);
  both(glass, P.black, 0.23, 0.26);
  wrap(glass, null, 0.26, 0.74);
  wrap(brow, P.black, 0.23, 0.77);
  both(brow, P.paint, 0, 0.13);
  both(roof, P.roof, 0, 0.13);
  wrap(roof, P.roof, 0.23, 0.77);
  // Three lamps: two low ones, and one over the windscreen.
  part(patch(-0.62, 0.62, 2.84, 3, 0.03, onFace(0.015), ahead), P.sign);
  part(patch(-0.2, 0.2, 3.12, 3.2, 0.035, onFace(0.015), ahead), P.head);
  for (const n of SIDES) {
    const [a, b] = n > 0 ? [0.58, 1.02] : [-1.02, -0.58];
    part(patch(a - 0.05, b + 0.05, 1.07, 1.36, 0.07, onFace(0.012), ahead), P.black);
    part(patch(a, b, 1.21, 1.32, 0.05, onFace(0.035), ahead), P.head);
    part(patch(a, b, 1.12, 1.16, 0.018, onFace(0.035), ahead), P.tail);
  }
  // The coupler.
  box(P.under, HALF - 0.5, HALF + 0.14, 0.86, 1.1, -0.14, 0.14);
  box(P.frame, HALF + 0.14, HALF + 0.24, 0.78, 1.18, -0.22, 0.22);
  // The driver's floor, the desk, the seat and the wall behind it.
  box(P.floor, WALL, 12, HIGH - 0.1, HIGH, -1.1, 1.1);
  box(P.under, 11.1, 11.5, HIGH, WAIST, -0.95, 0.95);
  box(P.seat, 10.02, 10.12, 1.6, 2.3, -0.25, 0.25);
  box(P.lining, WALL - 0.05, WALL, HIGH, CANT, 0.06 - W, W - 0.06);
}

/** The bogie, its middle at x. */
function bogie(x: number) {
  for (const a of SIDES) {
    const at = x + a * AXLE;
    part(new CylinderGeometry(0.08, 0.08, 1.7, 8).rotateX(Math.PI / 2).translate(at, WHEEL, 0), P.wheel);
    for (const n of SIDES) {
      const z = n * (GAUGE / 2 + 0.03);
      part(new CylinderGeometry(WHEEL, WHEEL, 0.13, 24).rotateX(Math.PI / 2).translate(at, WHEEL, z), P.wheel);
      part(new CylinderGeometry(0.29, 0.29, 0.15, 16).rotateX(Math.PI / 2).translate(at, WHEEL, z), P.under);
      box(P.frame, at - 0.17, at + 0.17, 0.28, 0.6, n * 0.9, n * 1.12);
      part(new CylinderGeometry(0.1, 0.1, 0.2, 10).translate(at, 0.7, n * 1.01), P.rubber);
    }
    box(P.frame, at - 0.5, at - a * 0.3, 0.32, 0.64, -0.45, 0.45);
  }
  for (const n of SIDES) {
    box(P.under, x - AXLE - 0.3, x + AXLE + 0.3, 0.6, 0.76, n * 0.92, n * 1.08);
    box(P.under, x - 0.5, x + 0.5, 0.42, 0.6, n * 0.92, n * 1.08);
    // The air spring carries the car.
    part(new CylinderGeometry(0.27, 0.27, 0.22, 16).translate(x, 0.87, n * 0.95), P.rubber);
  }
  box(P.under, x - 0.28, x + 0.28, 0.44, 0.76, -1, 1);
}

// The long side at n: the pale wall with its blue foot, the dark windows, and the sliding doors.
function side(n: number, x0: number, x1: number) {
  const inner = (s: Shape) => {
    const g = new ShapeGeometry(s, 2);
    if (n > 0) turnOver(g);
    part(g.translate(0, 0, n * (W - 0.05)), P.lining);
  };
  const plain = (a: number, b: number, y0: number, y1: number) => new Shape().moveTo(a, y0).lineTo(b, y0).lineTo(b, y1).lineTo(a, y1).closePath() as Shape;
  for (const [a, b] of clear(x0, x1, DOORS, DOOR)) {
    box(P.paint, a, b, FOOT, SILL, n * (W - 0.04), n * W);
    inner(plain(a, b, LOW, SILL));
    box(P.blue, a, b, FOOT, 0.92, n * (W - 0.02), n * (W + 0.004));
    // The pale wall frames each group of windows.
    const c = a + 0.35, e = b - 0.35, band = plain(c, e, SILL, BAND), count = Math.max(1, Math.round((e - c) / 1.75)), step = (e - c) / count;
    for (const [p, q] of [[a, c], [e, b]]) box(P.paint, p, q, SILL, BAND, n * (W - 0.04), n * W);
    for (let i = 0; i < count; i++) {
      const hole = [c + i * step + 0.07, c + (i + 1) * step - 0.07, SILL + 0.09, BAND - 0.1, 0.1] as const;
      band.holes.push(round(new Path(), ...hole));
      pane(flat(round(new Shape(), ...hole), n * (W - 0.012)));
    }
    part(push(band, n > 0 ? W - 0.04 : -W, 0.04), dutch ? P.blue : P.black);
    inner(band);
  }
  // The wall over the doors, its yellow line, and the gutter.
  box(P.paint, x0, x1, BAND, CANT, n * (W - 0.05), n * W);
  if (!dutch) box(P.yellow, x0, x1, 3.12, 3.18, n * (W - 0.02), n * (W + 0.004));
  box(P.roof, x0, x1, CANT - 0.02, CANT + 0.03, n * (W - 0.02), n * (W + 0.02));
  for (const x of DOORS) {
    // The step that comes out to the platform.
    box(P.under, x - DOOR, x + DOOR, FOOT, LOW, n * (W - 0.06), n * (W + 0.05));
    for (const d of SIDES) {
      const a = d < 0 ? x - DOOR + 0.01 : x + 0.007, b = d < 0 ? x - 0.007 : x + DOOR - 0.01, hole = [a + 0.12, b - 0.12, 1.5, BAND - 0.16, 0.08] as const;
      const leaf = round(new Shape(), a, b, LOW + 0.02, BAND - 0.01, 0.05);
      leaf.holes.push(round(new Path(), ...hole));
      part(push(leaf, n > 0 ? W - 0.045 : 0.005 - W, 0.04), P.door, [d, 0, 0]);
      pane(flat(round(new Shape(), ...hole), n * (W - 0.02)), [d, 0, 0]);
      // A glass screen and a pole stand on each side of a door.
      part(new CylinderGeometry(0.02, 0.02, 2.2, 6).translate(x + d * (DOOR + 0.1), LOW + 1.1, n * 0.62), P.pole);
      box(P.lining, x + d * (DOOR + 0.08), x + d * (DOOR + 0.12), LOW, 1.6, n * 0.64, n * (W - 0.06));
    }
  }
}

// Seat rows: the back's place along the car, and the way that it faces.
const ROWS: [number, number][] = [[-10.6, 1], [-8.4, -1], [-5.9, 1], [-3.9, -1], [-3.75, 1], [-1.75, -1], [1.75, 1], [3.75, -1], [3.9, 1], [5.9, -1], [8.4, 1], [10.6, -1]];
/** What each car has between its ends. */
function shell(x0: number, x1: number) {
  BODY.vault(x0, x1, P.roof);
  for (const n of SIDES) side(n, x0, x1);
  box(P.under, x0, x1, 0.66, LOW - 0.02, 0.06 - W, W - 0.06);
  // The boxes under the floor stand between the bogies.
  for (const n of SIDES) for (const [a, b, f] of [[-7.5, -4.6, P.unit], [-4.4, -0.6, P.under], [-0.4, 2.8, P.unit], [3, 7.5, P.under]] as const) box(f, a, b, 0.3, 0.66, n * 0.5, n * (W - 0.1));
  const end = Math.min(x1, WALL + (x1 > CAB ? 4 : 0));
  box(P.floor, -STEP, STEP, LOW - 0.02, LOW, 0.05 - W, W - 0.05);
  box(P.floor, x0, -STEP, LOW, HIGH, 0.05 - W, W - 0.05);
  box(P.floor, STEP, end, LOW, HIGH, 0.05 - W, W - 0.05);
  box(P.lining, x0, x1, 3.02, 3.06, 0.05 - W, W - 0.05);
  for (const n of SIDES) {
    box(P.strip, x0 + 0.3, end - 0.3, 3, 3.02, n * 0.5, n * 0.64);
    box(P.pole, x0 + 0.3, end - 0.3, 2.5, 2.54, n * 0.9, n * 1.34);
    for (const [x, d] of ROWS) {
      if (x > end - 0.1) continue;
      const y = Math.abs(x) > STEP ? HIGH : LOW;
      box(P.seat, x, x + d * 0.48, y + 0.42, y + 0.52, n * 0.42, n * 1.33);
      box(P.seat, x, x - d * 0.08, y + 0.5, y + 1.18, n * 0.42, n * 1.33);
      box(P.under, x + d * 0.1, x + d * 0.36, y, y + 0.42, n * 0.6, n * 1.2);
    }
  }
  under(() => { for (const x of [-BOGIE, BOGIE]) bogie(x); });
}
/** The open gangway at an end. d is the way to the next car. */
function joint(d: number) {
  bellows(BODY.outline(), [0.62, HIGH, 3], [1.05, 0.95, 3.4], d * HALF, d, FOLD, 3, P.black, P.rubber);
  box(P.floor, d * HALF, d * (HALF + FOLD), HIGH - 0.1, HIGH, -0.62, 0.62);
}
const unit = (x0: number, x1: number, half: number) => { pod(x0, x1, half, CROWN - 0.06, 0.36, P.unit); fans((x0 + x1) / 2, CROWN + 0.306, P.under); };

/** The car at each end of the train. */
export function trainCab(_wire?: number, livery?: Livery) {
  wear(livery);
  shell(-HALF, CAB);
  nose();
  joint(-1);
  unit(-10.4, -7.4, 0.95);
  unit(-3.6, 0.2, 0.95);
  unit(5.4, 8.4, 0.95);
}
/** The car in the middle, with the pantograph. wire is the wire's height over the rails. */
export function trainMid(wire = WIRE, livery?: Livery) {
  wear(livery);
  shell(-HALF, HALF);
  for (const d of SIDES) joint(d);
  unit(-10.4, -7.4, 0.95);
  unit(0.6, 5.4, 0.95);
  unit(7.4, 10.4, 0.95);
  pantograph(-3.4, CROWN, wire);
}
