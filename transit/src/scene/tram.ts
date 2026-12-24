// The tram at true size: 32 m in five parts, 2.65 m wide, low floor at 0.35 over the rails.
// x runs along a part, y is height over the rails, the platform is at +z. The front has its cab at +x.
import { CylinderGeometry, Path, Quaternion, Shape, Vector3 } from 'three';
import { GAUGE, WIRE } from '../dims.ts';
import { STOCK } from '../rail.ts';
import { across, bellows, clear, fans, hull, pod, steps } from './hull.ts';
import { box, finish, flat, pane, part, patch, push, round } from './kit.ts';

const P = {
  paint: finish(0x27496b, 0.32), trim: finish(0xc9c4b4, 0.4), black: finish(0x0a0c0d, 0.15), roof: finish(0x868b8c, 0.6), unit: finish(0x747a7b, 0.65), under: finish(0x1e2122, 0.8, 0.2),
  door: finish(0xb9b5a8, 0.35), wheel: finish(0x6d6a66, 0.4, 0.8), frame: finish(0x34383a, 0.65, 0.4), rubber: finish(0x141516, 0.9), copper: finish(0x5a4a3c, 0.6, 0.5), white: finish(0xb8b2a4, 0.4),
  lining: finish(0xc3c6c3, 0.6, 0, 0.4), floor: finish(0x51575a, 0.75, 0, 0.5), seat: finish(0x7a3b2c, 0.7, 0, 0.6), pole: finish(0xc9a23a, 0.35, 0.2, 0.7),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3), sign: finish(0xd98a1e, 0.5, 0, 0, 0.5),
};
const [END, HUNG, MID] = STOCK.tram.cars, SIDES = [-1, 1], FOLD = STOCK.tram.gap / 2;
/** The floor over the rails. */
export const LOW = 0.35;
const W = 1.325, FOOT = 0.17, SILL = 1, BAND = 2.7, CANT = 2.86, CROWN = 3.14, DOOR = 0.65;
// The wheels, half the wheelbase, half the skirt's opening and its top.
const WHEEL = 0.3, AXLE = 0.9, OPEN = 1.27, ARCH = 0.45;
const BODY = hull(W, FOOT, CANT, CROWN, 2.4, 0.1);

// The cab: its corner, the nose, and the waist where the windscreen starts to lean back.
const FRONT = END.long / 2, CAB = 2.05, WAIST = 1.02;
/** The driver's place: along the front part, then the height of the feet over the rails. */
export const DRIVER = [2.42, 0.2] as const;
/** The end part's bogie, along the part from its middle. */
export const BOGIE = -1.72;
const face = (y: number) => FRONT - (y > WAIST ? 0.72 * ((y - WAIST) / (CROWN - WAIST)) ** 1.5 : 0.14 * ((WAIST - y) / (WAIST - FOOT)) ** 2);
function nose() {
  const { wrap, onFace, ahead } = BODY.nose(CAB, face, 3), glass = steps(WAIST, 2.52, 7);
  wrap(steps(FOOT, 0.36, 2), P.under);
  wrap(steps(0.36, WAIST, 5), P.paint);
  // The pillars stand between the windscreen and the side glass.
  for (const [a, b] of [[0.04, 0.2], [0.24, 0.76], [0.8, 0.96]]) wrap(glass, null, a, b);
  for (const [a, b] of [[0, 0.04], [0.2, 0.24], [0.76, 0.8], [0.96, 1]]) wrap(glass, P.black, a, b);
  wrap(steps(2.52, CANT, 3), P.black);
  wrap(BODY.roof(), P.roof);
  part(patch(-0.6, 0.6, 2.56, 2.72, 0.03, onFace(0.015), ahead), P.sign);
  for (const n of SIDES) {
    const [a, b] = n > 0 ? [0.5, 0.92] : [-0.92, -0.5];
    part(patch(a - 0.05, b + 0.05, 0.6, 0.86, 0.07, onFace(0.012), ahead), P.black);
    part(patch(a, b, 0.71, 0.81, 0.045, onFace(0.022), ahead), P.head);
    part(patch(a, b, 0.64, 0.68, 0.015, onFace(0.022), ahead), P.tail);
    // A camera on an arm takes the place of the mirror.
    box(P.black, CAB + 0.1, CAB + 0.2, 2.6, 2.68, n * W, n * (W + 0.13));
  }
  // The desk, the seat and the wall behind the driver.
  box(P.under, 2.72, 3, LOW, WAIST, -0.8, 0.8);
  box(P.seat, 2.15, 2.24, 0.9, 1.6, -0.24, 0.24);
  box(P.lining, CAB - 0.04, CAB, LOW, BAND, -1.24, 1.24);
}

const UP = new Vector3(0, 1, 0);
/** A straight bar between two points. */
function rod(a: [number, number, number], b: [number, number, number], r: number, f: typeof P.paint) {
  const p = new Vector3(...a), way = new Vector3(...b).sub(p), long = way.length();
  part(new CylinderGeometry(r, r, long, 8).applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), f);
}
/** The single-arm pantograph. Its strips touch the wire. */
function pantograph() {
  const base = CROWN + 0.2, top = WIRE.y - 0.01, knee = 4.42;
  for (const x of [-0.6, 0.6]) for (const n of SIDES) part(new CylinderGeometry(0.05, 0.07, 0.24, 10).translate(x, CROWN + 0.08, n * 0.45), P.white);
  for (const n of SIDES) box(P.frame, -0.75, 0.75, base, base + 0.06, n * 0.42, n * 0.48);
  for (const x of [-0.72, 0.6]) box(P.frame, x, x + 0.08, base, base + 0.06, -0.48, 0.48);
  // The lower arm leans back to the knee; the upper arm comes forward from it.
  rod([0.62, base + 0.06, 0], [-0.75, knee, 0], 0.045, P.frame);
  rod([0.4, base + 0.06, 0.1], [-0.68, knee - 0.1, 0.06], 0.018, P.frame);
  for (const n of SIDES) rod([-0.75, knee, n * 0.06], [0.05, top - 0.1, n * 0.36], 0.022, P.frame);
  rod([0.05, top - 0.1, -0.42], [0.05, top - 0.1, 0.42], 0.02, P.frame);
  for (const x of [-0.12, 0.22]) {
    box(P.copper, x - 0.02, x + 0.02, top - 0.04, top, -0.5, 0.5);
    for (const n of SIDES) { rod([x, top - 0.02, n * 0.5], [x, top - 0.2, n * 0.82], 0.014, P.frame); rod([0.05, top - 0.1, n * 0.38], [x, top - 0.04, n * 0.38], 0.014, P.frame); }
  }
}

/** The bogie, its middle at x: four wheels in a frame under two seat boxes. */
function bogie(x: number) {
  for (const a of SIDES) {
    const at = x + a * AXLE;
    part(new CylinderGeometry(0.06, 0.06, 1.7, 8).rotateX(Math.PI / 2).translate(at, WHEEL, 0), P.wheel);
    for (const n of SIDES) {
      const z = n * (GAUGE / 2 + 0.03);
      part(new CylinderGeometry(WHEEL, WHEEL, 0.12, 24).rotateX(Math.PI / 2).translate(at, WHEEL, z), P.wheel);
      part(new CylinderGeometry(0.2, 0.2, 0.15, 16).rotateX(Math.PI / 2).translate(at, WHEEL, z), P.under);
      box(P.frame, at - 0.13, at + 0.13, 0.2, 0.42, n * 0.88, n * 1.04);
    }
  }
  for (const n of SIDES) {
    box(P.under, x - AXLE, x + AXLE, 0.24, 0.38, n * 0.9, n * 1.02);
    // The track brake hangs between the wheels.
    box(P.frame, x - 0.42, x + 0.42, 0.05, 0.16, n * (GAUGE / 2 - 0.03), n * (GAUGE / 2 + 0.05));
    box(P.floor, x - 1.22, x + 1.22, LOW, 0.68, n * 0.42, n * (W - 0.06));
    // Two pairs of seats face each other over the wheels.
    for (const a of SIDES) {
      box(P.seat, x + a * 0.5, x + a * 1.02, 0.98, 1.06, n * 0.44, n * 1.22);
      box(P.seat, x + a * 1, x + a * 1.08, 1.06, 1.62, n * 0.44, n * 1.22);
      box(P.floor, x + a * 0.65, x + a * 0.95, 0.68, 0.98, n * 0.6, n * 1.1);
    }
  }
}

// The long side at n: the skirt with its wheel opening, the dark band with the windows, and the sliding doors.
function side(n: number, x0: number, x1: number, wheels: number | null, doors: number[]) {
  const both = (s: Shape, f: typeof P.paint) => { part(push(s, n > 0 ? W - 0.03 : -W, 0.03), f); part(push(s, n > 0 ? W - 0.06 : 0.035 - W, 0.025), P.lining); };
  for (const [a, b] of clear(x0, x1, doors, DOOR)) {
    const skirt = new Shape();
    skirt.moveTo(a, FOOT);
    if (wheels !== null && wheels > a && wheels < b) {
      const p = wheels - OPEN, q = wheels + OPEN;
      skirt.lineTo(p, FOOT).lineTo(p, ARCH - 0.1).lineTo(p + 0.1, ARCH).lineTo(q - 0.1, ARCH).lineTo(q, ARCH - 0.1).lineTo(q, FOOT);
    }
    skirt.lineTo(b, FOOT).lineTo(b, SILL - 0.09).lineTo(a, SILL - 0.09).closePath();
    both(skirt, P.paint);
    box(P.trim, a, b, SILL - 0.09, SILL, n * (W - 0.06), n * W);
    const band = new Shape();
    band.moveTo(a, SILL).lineTo(b, SILL).lineTo(b, BAND).lineTo(a, BAND).closePath();
    const count = b - a < 0.45 ? 0 : Math.max(1, Math.round((b - a) / 1.7)), step = (b - a) / count;
    for (let i = 0; i < count; i++) {
      const hole = [a + i * step + 0.05, a + (i + 1) * step - 0.05, SILL + 0.06, BAND - 0.07, 0.08] as const;
      band.holes.push(round(new Path(), ...hole));
      pane(flat(round(new Shape(), ...hole), n * (W - 0.012)));
    }
    both(band, P.black);
  }
  box(P.paint, x0, x1, BAND, CANT, n * (W - 0.05), n * W);
  for (const x of doors) {
    box(P.under, x - DOOR, x + DOOR, 0.22, LOW, n * (W - 0.06), n * (W + 0.02));
    for (const d of SIDES) {
      const a = d < 0 ? x - DOOR + 0.01 : x + 0.007, b = d < 0 ? x - 0.007 : x + DOOR - 0.01, hole = [a + 0.08, b - 0.08, LOW + 0.24, BAND - 0.13, 0.07] as const;
      const leaf = round(new Shape(), a, b, LOW + 0.02, BAND - 0.015, 0.04);
      leaf.holes.push(round(new Path(), ...hole));
      part(push(leaf, n > 0 ? W - 0.04 : -W, 0.04), P.door, [d, 0, 0]);
      pane(flat(round(new Shape(), ...hole), n * (W - 0.012)), [d, 0, 0]);
      part(new CylinderGeometry(0.018, 0.018, BAND - LOW, 8).translate(x + d * (DOOR + 0.06), (BAND + LOW) / 2, n * 0.62), P.pole);
    }
  }
}

/** What each part has between its ends. rows holds seat backs, each with the way that it faces. */
function shell(x0: number, x1: number, wheels: number | null, doors: number[], rows: [number, number][]) {
  for (const n of SIDES) {
    side(n, x0, x1, wheels, doors);
    box(P.strip, x0 + 0.25, x1 - 0.25, BAND - 0.07, BAND - 0.05, n * 0.5, n * 0.62);
    part(new CylinderGeometry(0.016, 0.016, x1 - x0 - 0.3, 6).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, 2.2, n * 0.46), P.pole);
    for (const [x, d] of rows) {
      box(P.seat, x, x + d * 0.46, 0.78, 0.86, n * 0.46, n * 1.22);
      box(P.seat, x, x - d * 0.08, 0.86, 1.42, n * 0.46, n * 1.22);
      box(P.floor, x + d * 0.08, x + d * 0.38, LOW, 0.78, n * 0.62, n * 1.1);
    }
  }
  const low = wheels === null ? [[x0, x1]] : [[x0, wheels - OPEN], [wheels + OPEN, x1]];
  for (const [a, b] of low) if (b > a) box(P.under, a, b, 0.2, 0.3, 0.06 - W, W - 0.06);
  box(P.floor, x0, x1, 0.3, LOW, 0.06 - W, W - 0.06);
  box(P.lining, x0, x1, BAND - 0.05, BAND, 0.05 - W, W - 0.05);
  BODY.vault(x0, x1, P.roof);
  if (wheels !== null) bogie(wheels);
}
/** The joint at an end, with half of the bellows. d is the way to the joint. */
function joint(x: number, d: number) {
  bellows(BODY.outline(), [0.78, LOW, 2.4], [1.24, 0.32, 3.04], x, d, FOLD, 4, P.black, P.rubber);
  box(P.floor, x, x + d * FOLD, 0.3, LOW + 0.004, -0.78, 0.78);
}
/** A ring in the middle of each joint. It closes the bellows in a bend. */
export function tramFold() {
  const open = (s: Path) => round(s, -0.78, 0.78, LOW, 2.4, 0.1), s = round(new Shape(), -1.2, 1.2, 0.36, 3, 0.16);
  s.holes.push(open(new Path()));
  across(s, 0, 0.34, P.rubber);
}
const unit = (x0: number, x1: number, half: number) => pod(x0, x1, half, CROWN - 0.05, 0.4, P.unit);

/** The part at each end: the cab, one door a side and a bogie. */
export function tramCab() {
  shell(-FRONT, CAB, BOGIE, END.doors, []);
  nose();
  joint(-FRONT, -1);
  unit(-2.9, 0.9, 0.95);
  fans(-1.9, CROWN + 0.353, P.under);
}
/** The part that hangs between two others: two doors a side, no wheels. */
export function tramHung() {
  const h = HUNG.long / 2;
  shell(-h, h, null, HUNG.doors, [[-0.62, 1], [0.62, -1], [-2.92, 1], [2.92, -1]]);
  for (const d of SIDES) joint(d * h, d);
  unit(-2.4, -0.2, 0.9);
  unit(0.2, 2.4, 0.9);
  fans(-1.3, CROWN + 0.353, P.under);
}
/** The part in the middle: a bogie, and the pantograph on its roof. */
export function tramMid() {
  const h = MID.long / 2;
  shell(-h, h, 0, MID.doors, []);
  for (const d of SIDES) joint(d * h, d);
  pantograph();
}
