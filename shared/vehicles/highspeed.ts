// The HST at true size: eight cars, 200 m long, 2.9 m wide, with a nose of 7 m at each end.
// x runs along a car, y is height over the rails. An end car has its nose at +x.
import { BoxGeometry, CylinderGeometry, Vector3 } from 'three';
import { leaves, truck, wall } from './carriage.js';
import type { Wall, Window } from './carriage.js';
import { bellows, hull, pod, steps } from './hull.js';
import { box, finish, part, skin, under } from './kit.js';
import { pantograph } from './panto.js';
import { TRAINS } from './sizes.js';

const P = {
  white: finish(0xd0d1cd, 0.24), red: finish(0xb01c14, 0.3), black: finish(0x0a0c0d, 0.12), roof: finish(0xb9bbb9, 0.36), unit: finish(0x8d9296, 0.6), under: finish(0x212527, 0.78, 0.25), skirt: finish(0x83888a, 0.5, 0.1), seam: finish(0x33373a, 0.6),
  rubber: finish(0x121314, 0.9), lining: finish(0xc9c8c3, 0.6, 0, 0.4), floor: finish(0x3d4247, 0.8, 0, 0.5), seat: finish(0x33465c, 0.75, 0, 0.6), rest: finish(0xaab0b4, 0.7, 0, 0.6),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3),
};
const { cars: [END, , MID], gap, floor: FLOOR, wire: WIRE } = TRAINS.hst, FOLD = gap / 2, SIDES = [-1, 1];
const W = 1.45, FOOT = 0.62, LINE = 1.56, THICK = 0.12, CANT = 3.15, CROWN = 3.9, DOOR = 0.45;
const HULL = hull(W, FOOT, CANT, CROWN, 2.4, 0.16);
const SIDE: Wall = { w: W, foot: FOOT, sill: 1.86, head: 2.86, cant: CANT, floor: FLOOR, low: P.white, band: P.black, high: P.white, lining: P.lining };
const HIGH = 3.02, BOGIE = 8.4, BAY = 1.9;

/** What each car has from x0 to x1. half is half its length. The ends with a joint are in joints. */
function shell(x0: number, x1: number, doors: number[], joints: number[], half: number, bogies: number[]) {
  // The end wall covers the ends of the sides.
  const a = joints.includes(-1) ? x0 + 0.01 : x0, b = joints.includes(1) ? x1 - 0.01 : x1;
  const left = -Math.abs(doors[0]) + 0.75, right = joints.includes(1) ? -left : x1 - 1.2;
  const bays = Math.floor((right - left) / BAY), first = (left + right - bays * BAY) / 2, windows: Window[] = Array.from({ length: bays }, (_, i) => [first + (i + 0.5) * BAY, 0.74, 1.98, 2.72]);
  HULL.vault(x0, x1, P.roof);
  for (const n of SIDES) {
    // The window band ends at the driver's door.
    const band = joints.includes(1) ? b : b - 0.95;
    wall(n, a, band, SIDE, doors, DOOR, windows);
    if (band < b) box(P.white, band, b, FOOT, CANT, n * (W - 0.04), n * W);
    for (const x of doors) {
      leaves(n, x, DOOR, W, FLOOR - 0.12, SIDE.head, 1.86, P.white);
      for (const d of SIDES) part(new BoxGeometry(DOOR - 0.02, THICK, 0.02).translate(x + d * DOOR / 2, LINE, n * (W - 0.004)), P.red, [d, 0, 0]);
    }
    // The red line runs over the doors, and on round the nose.
    for (const [p, q] of doors.reduce((list, d) => list.flatMap(([p, q]) => d > p && d < q ? [[p, d - DOOR], [d + DOOR, q]] : [[p, q]]), [[a, b]])) box(P.red, p, q, LINE - THICK / 2, LINE + THICK / 2, n * (W - 0.02), n * (W + 0.004));
    // A smooth skirt hides the machines between the bogies.
    box(P.skirt, bogies[0] + 1.85, joints.includes(1) ? bogies[1] - 1.85 : x1, 0.28, FOOT, n * (W - 0.1), n * (W - 0.03));
    box(P.strip, left, right, HIGH - 0.02, HIGH, n * 0.44, n * 0.56);
    // Two seats on each side of the aisle, all the same way, two to a window.
    for (let x = left + 0.35; x < right - 0.3; x += BAY / 2) {
      box(P.seat, x - 0.05, x + 0.42, FLOOR + 0.36, FLOOR + 0.48, n * 0.34, n * 1.34);
      box(P.seat, x - 0.1, x, FLOOR + 0.46, FLOOR + 1.06, n * 0.34, n * 1.34);
      box(P.rest, x - 0.11, x + 0.02, FLOOR + 0.9, FLOOR + 1.12, n * 0.38, n * 1.3);
    }
  }
  box(P.under, x0, x1, FOOT + 0.04, FLOOR - 0.14, 0.06 - W, W - 0.06);
  box(P.floor, x0, x1, FLOOR - 0.03, FLOOR, 0.05 - W, W - 0.05);
  box(P.lining, x0, x1, HIGH, HIGH + 0.04, 0.05 - W, W - 0.05);
  // The gangway is as wide as the train, so the joint is flush.
  for (const d of joints) {
    bellows(HULL.outline(), [0.46, FLOOR, 3.05], [W - 0.1, 0.8, CROWN - 0.12], d * half, d, FOLD, 2, P.white, P.rubber);
    box(P.floor, d * half, d * (half + FOLD), FLOOR - 0.06, FLOOR, -0.46, 0.46);
    for (const n of SIDES) box(P.lining, d * (Math.abs(doors[0]) - 0.7), d * (Math.abs(doors[0]) - 0.64), FLOOR, HIGH, n * 0.42, n * (W - 0.05));
  }
  under(() => { for (const x of bogies) truck(x, { axle: 1.25, r: 0.46, top: 0.9 }); });
}

// The nose: its start and its tip's height.
const HALF = END.long / 2, CAB = HALF - 7, TIP = 1.15, DECK = 1.26, WALL = CAB + 0.9;
/** The nose's x at its middle for a height. It rises gently, then bends into the roof. */
function face(y: number) {
  if (y < TIP) return HALF - 0.55 * ((TIP - y) / TIP) ** 2;
  const t = Math.min(1, (y - TIP) / (CROWN - TIP));
  return HALF - 7 * (0.66 * t ** 1.25 + 0.34 * (1 - Math.sqrt(1 - t * t)));
}
// The windscreen is an oval that runs up into the roof: its middle, and half its height and width with its black edge.
const EYE = 2.84, TALL = 0.8, WIDE = 0.27, RIM = 0.06;
const oval = (tall: number, wide: number) => (y: number) => wide * Math.sqrt(Math.max(0, 1 - ((y - EYE) / tall) ** 2));
const rim = oval(TALL, WIDE), glass = oval(TALL - RIM, WIDE - 0.03);
/** The height of the red line: it drops from the sides to the tip. */
function drop(share: number) {
  const t = Math.min(1, Math.max(0, (Math.abs(2 * share - 1) - 0.3) / 0.62));
  return 1.02 + (LINE - 1.02) * t * t * (3 - 2 * t);
}
function nose() {
  const { wrap, line, onFace, onCheek, ahead } = HULL.nose(CAB, face, 2.3);
  const rows = Array.from({ length: 25 }, (_, i) => EYE - TALL * Math.cos(Math.PI * i / 24)), top = EYE + TALL;
  wrap(steps(0.26, FOOT, 3), P.skirt);
  wrap(steps(FOOT, rows[0], 14), P.white);
  wrap([top, ...HULL.roof(12).filter(y => y > top + 0.01)], P.white);
  wrap(rows, P.white, 0, y => 0.5 - rim(y));
  wrap(rows, P.white, y => 0.5 + rim(y));
  wrap(rows, P.black, y => 0.5 - rim(y), y => 0.5 - glass(y));
  wrap(rows, P.black, y => 0.5 + glass(y), y => 0.5 + rim(y));
  wrap(rows, null, y => 0.5 - glass(y), y => 0.5 + glass(y));
  line(drop, THICK, P.red);
  for (const n of SIDES) {
    // The lamps slant up and out over the red line.
    const slash = (z0: number, z1: number, y0: number, y1: number, half: number, lift: number, f: typeof P.head) => part(skin(2, 8, (r, c) => onFace(lift)(n * (z0 + (z1 - z0) * c / 8), y0 + (y1 - y0) * c / 8 + (r - 1) * half * Math.sin(Math.PI * (c + 1) / 10)), ahead), f);
    slash(0.56, 1.06, 1.5, 1.84, 0.13, 0.014, P.black);
    slash(0.62, 1.02, 1.57, 1.84, 0.035, 0.035, P.head);
    slash(0.64, 0.98, 1.49, 1.72, 0.022, 0.035, P.tail);
    // The window band tapers off on the nose.
    part(skin(4, 12, (r, c) => {
      const t = c / 12, low = SIDE.sill + 0.1 * t * t, high = SIDE.head - 0.62 * t ** 1.7;
      return onCheek(n)(CAB + 0.14 + 2.5 * t, low + (high - low) * r / 4);
    }, new Vector3(0, 0, n)), P.black);
    // The joint of the cover over the coupler.
    wrap(steps(0.3, 1.9, 10), P.seam, y => 0.5 + n * (0.2 + 0.03 * y) - 0.002, y => 0.5 + n * (0.2 + 0.03 * y) + 0.002, 0.008);
    // The driver's door, drawn as its two joints and a rail.
    for (const x of [CAB - 0.12, CAB - 0.82]) box(P.seam, x - 0.012, x + 0.012, FOOT + 0.2, CANT, n * (W - 0.01), n * (W + 0.006));
    part(new CylinderGeometry(0.018, 0.018, 1.1, 6).translate(CAB - 0.94, 1.7, n * (W + 0.03)), P.unit);
  }
  // Inside: the deck, the desk, the driver's seat and the wall behind it.
  box(P.floor, WALL, CAB + 5, DECK - 0.08, DECK, -1, 1);
  box(P.under, CAB + 3, CAB + 4.4, DECK, 2.06, -0.85, 0.85);
  box(P.seat, CAB + 1.86, CAB + 1.96, 1.65, 2.5, -0.26, 0.26);
  box(P.lining, WALL - 0.05, WALL, DECK, HIGH, -1.25, 1.25);
}

/** The car at each end of the train. */
export function hstCab() {
  shell(-HALF, CAB, END.doors, [-1], HALF, [-BOGIE - 0.6, CAB + 1.4]);
  nose();
  pod(-6.5, -2.5, 0.85, CROWN - 0.05, 0.14, P.unit);
}
const LONG = MID.long / 2;
function middle() {
  shell(-LONG, LONG, MID.doors, SIDES, LONG, [-BOGIE, BOGIE]);
}
/** A car in the middle. */
export function hstMid() {
  middle();
  for (const d of SIDES) pod(d * 5.5 - 2, d * 5.5 + 2, 0.85, CROWN - 0.05, 0.14, P.unit);
}
/** A car with a pantograph. wire is the wire's height over the rails. */
export function hstPower(wire = WIRE) {
  middle();
  pod(-7.5, -3.5, 0.85, CROWN - 0.05, 0.14, P.unit);
  pantograph(5.2, CROWN, wire);
  // Two fairings lead the wind round the pantograph's foot.
  for (const n of SIDES) box(P.white, 3.6, 6.8, CROWN - 0.3, CROWN + 0.22, n * 0.78, n * 0.86);
}
