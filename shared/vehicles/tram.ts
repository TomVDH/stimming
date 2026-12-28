// The tram at true size: 32 m in five parts, 2.65 m wide, low floor at 0.35 over the rails.
// x runs along a part, y is height over the rails, the platform is at +z. The front has its cab at +x.
import { CylinderGeometry, Path, Shape, Vector3 } from 'three';
import { across, bellows, clear, fans, hull, pod, steps } from './hull.js';
import { box, finish, flat, pane, part, patch, push, round, skin, under } from './kit.js';
import { pantograph } from './panto.js';
import { GAUGE, TRAINS } from './sizes.js';
import type { Finish } from './kit.js';
import type { Livery } from './sizes.js';

const FLEMISH = {
  paint: finish(0xdadbd8, 0.32), yellow: finish(0xcf8e00, 0.34), trim: finish(0xdadbd8, 0.32), black: finish(0x0a0c0d, 0.15), roof: finish(0xb2b5b4, 0.58), unit: finish(0x747a7b, 0.65), under: finish(0x1e2122, 0.8, 0.2),
  door: finish(0x14171a, 0.25), wheel: finish(0x6d6a66, 0.4, 0.8), frame: finish(0x34383a, 0.65, 0.4), rubber: finish(0x141516, 0.9),
  lining: finish(0xc3c6c3, 0.6, 0, 0.4), floor: finish(0x51575a, 0.75, 0, 0.5), seat: finish(0x3a4650, 0.7, 0, 0.6), pole: finish(0xc9a23a, 0.35, 0.2, 0.7),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3), sign: finish(0xd98a1e, 0.5, 0, 0, 0.5),
};
const SILVER = finish(0x74787c, 0.36, 0.3), GOLD = finish(0x97702c, 0.38, 0.25);
const PALE = finish(0x8f9397, 0.36, 0.35), GREY = finish(0x4a4b49, 0.42, 0.2), RED = finish(0xb01f1a, 0.36), GREEN = finish(0x0f3f3d, 0.36), AMBER = finish(0xc65a12, 0.35);
// The builders read their paints here. brussels has a gold band over the windows and across the front, and no yellow blocks.
// rotterdam is silver over grey, with a red and green block.
// It has a front of its own.
let P = FLEMISH, brussels = false, rotterdam = false;
function wear(livery: Livery = 'flemish') {
  brussels = livery === 'brussels';
  rotterdam = livery === 'rotterdam';
  P = rotterdam ? { ...FLEMISH, paint: PALE, trim: PALE, roof: PALE, door: FLEMISH.black, seat: finish(0x1c6458, 0.7, 0, 0.6), pole: finish(0xb9bdbd, 0.35, 0.3, 0.6) } : brussels ? { ...FLEMISH, paint: SILVER, trim: SILVER, yellow: GOLD, roof: finish(0x868a8c, 0.5, 0.2), door: finish(0x34383b, 0.3, 0.2), seat: finish(0x6b4a30, 0.7, 0, 0.6) } : FLEMISH;
}
const { cars: [END, HUNG, MID], gap, floor: LOW, wire: WIRE, bogie: BOGIE = 0 } = TRAINS.tram, SIDES = [-1, 1], FOLD = gap / 2;
const W = 1.325, FOOT = 0.17, SILL = 1, BAND = 2.7, CANT = 2.86, CROWN = 3.14, DOOR = 0.65;
// Rotterdam's silver starts here, over the grey.
const TONE = 0.56;
// The wheels, half the wheelbase, half the skirt's opening and its top.
const WHEEL = 0.3, AXLE = 0.9, OPEN = 1.27, ARCH = 0.45;
const BODY = hull(W, FOOT, CANT, CROWN, 2.4, 0.1);

// The cab: its corner, the nose, and the waist where the windscreen starts to lean back.
const FRONT = END.long / 2, CAB = 2.05, WAIST = 1.02;
const face = (y: number) => FRONT - (y > WAIST ? 0.72 * ((y - WAIST) / (CROWN - WAIST)) ** 1.5 : 0.14 * ((WAIST - y) / (WAIST - FOOT)) ** 2);
type Nose = ReturnType<typeof BODY.nose>;
// Rotterdam's front: a deep, round-footed windscreen between two silver pillars.
const BOWL = 0.86, FULL = 1.65, HALF = 0.88, SIDE = 0.2;
function bowl({ wrap, onFace, ahead, share }: Nose) {
  // The windscreen's half width at a height.
  const half = (y: number) => HALF * Math.max(0, 1 - (Math.max(0, FULL - y) / (FULL - BOWL)) ** 2.4) ** (1 / 2.4);
  const left = (y: number) => share(half(Math.min(y, CANT)), Math.min(y, CANT)), right = (y: number) => 1 - left(y);
  const pillars = (ys: number[], a: number) => { wrap(ys, P.paint, a, left); wrap(ys, P.paint, right, 1 - a); };
  const sides = (ys: number[], f: Finish | null, a: number, b: number) => { wrap(ys, f, a, b); wrap(ys, f, 1 - b, 1 - a); };
  wrap(steps(FOOT, 0.24, 1), P.under);
  wrap(steps(0.24, TONE, 3), P.paint, 0.14, 0.86);
  sides(steps(0.24, TONE, 3), GREY, 0, 0.14);
  wrap(steps(TONE, BOWL, 3), P.paint);
  // The grey bumper strip.
  wrap(steps(TONE - 0.05, TONE + 0.05, 1), GREY, 0.14, 0.86, 0.02);
  // The rows stand close at the foot, where the edge is almost level.
  const foot = [BOWL, 0.864, 0.876, 0.9, 0.935, 0.975, WAIST], dash = steps(WAIST, 1.28, 4), low = steps(1.28, FULL, 4), high = steps(FULL, 2.52, 4), top = [2.52, BAND], cant = [BAND, CANT];
  pillars(foot, 0);
  for (const ys of [foot, dash, top, cant]) wrap(ys, P.black, left, right);
  for (const ys of [low, high]) wrap(ys, null, left, right);
  for (const ys of [dash, low, high, top]) {
    pillars(ys, SIDE);
    sides(ys, P.black, 0, 0.03);
    sides(ys, P.black, SIDE - 0.015, SIDE);
    sides(ys, ys === top ? P.black : null, 0.03, SIDE - 0.015);
  }
  pillars(cant, 0);
  const roof = BODY.roof(), edge = roof.findIndex(y => y > 3.05);
  wrap(roof.slice(0, edge + 1), P.black, left, right);
  pillars(roof.slice(0, edge + 1), 0);
  wrap(roof.slice(edge), P.roof);
  part(patch(-0.68, 0.68, 2.56, 2.78, 0.03, onFace(0.015), ahead), P.sign);
  // The wiper leans across the glass.
  part(patch(-0.012, 0.012, 0.98, 1.85, 0.01, (z, y) => onFace(0.02)(z + 0.05 + (y - 0.98) * 0.42, y), ahead), P.rubber);
  const lamp = (z: number, y: number, r: number, f: Finish, lift: number) => part(patch(z - r, z + r, y - r, y + r, r * 0.98, onFace(lift), ahead), f);
  for (const n of SIDES) {
    lamp(n * 0.8, 0.94, 0.092, P.black, 0.01);
    lamp(n * 0.8, 0.94, 0.076, P.head, 0.02);
    lamp(n * 0.85, 1.14, 0.058, AMBER, 0.016);
    lamp(n * 0.6, 0.74, 0.05, P.tail, 0.016);
  }
}
function nose() {
  const front = BODY.nose(CAB, face, 3);
  if (rotterdam) bowl(front); else mask(front);
  // A camera on an arm takes the place of the mirror.
  for (const n of SIDES) box(P.black, CAB + 0.1, CAB + 0.2, 2.6, 2.68, n * W, n * (W + 0.13));
  // The desk, the seat and the wall behind the driver.
  box(P.under, 2.72, 3, LOW, WAIST, -0.8, 0.8);
  box(P.seat, 2.15, 2.24, 0.9, 1.6, -0.24, 0.24);
  box(P.lining, CAB - 0.04, CAB, LOW, BAND, -1.24, 1.24);
}
// The other liveries' front: a level windscreen in a black band.
function mask({ wrap, onFace, ahead }: Nose) {
  const glass = steps(WAIST, 2.52, 7);
  wrap(steps(FOOT, 0.36, 2), P.under);
  wrap(steps(0.36, WAIST, 5), P.paint);
  // The pillars stand between the windscreen and the side glass.
  for (const [a, b] of [[0.04, 0.2], [0.24, 0.76], [0.8, 0.96]]) wrap(glass, null, a, b);
  for (const [a, b] of [[0, 0.04], [0.2, 0.24], [0.76, 0.8], [0.96, 1]]) wrap(glass, P.black, a, b);
  wrap(steps(2.52, CANT, 3), P.black);
  wrap(BODY.roof(), P.roof);
  // A gold band under the windscreen, or a yellow block beside the middle.
  if (brussels) wrap(steps(0.56, WAIST - 0.02, 4), P.yellow, 0.17, 0.83, 0.006);
  else part(patch(-0.42, 0.02, 0.4, WAIST - 0.06, 0.02, onFace(0.012), ahead), P.yellow);
  part(patch(-0.6, 0.6, 2.56, 2.72, 0.03, onFace(0.015), ahead), P.sign);
  for (const n of SIDES) {
    const [a, b] = n > 0 ? [0.5, 0.92] : [-0.92, -0.5];
    part(patch(a - 0.05, b + 0.05, 0.6, 0.86, 0.07, onFace(0.012), ahead), P.black);
    part(patch(a, b, 0.71, 0.81, 0.045, onFace(0.022), ahead), P.head);
    part(patch(a, b, 0.64, 0.68, 0.015, onFace(0.022), ahead), P.tail);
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
  // A yellow block leans on the longest panel, clear of the wheels.
  const free = clear(x0, x1, doors, DOOR).flatMap(([a, b]) => wheels === null || wheels < a || wheels > b ? [[a, b]] : clear(a, b, [wheels], OPEN)), [a0, b0] = free.reduce((m, q) => q[1] - q[0] > m[1] - m[0] ? q : m), mid = (a0 + b0) / 2;
  if (!brussels && !rotterdam && b0 - a0 > 0.75) part(flat(new Shape().moveTo(mid - 0.34, FOOT + 0.04).lineTo(mid + 0.16, FOOT + 0.04).lineTo(mid + 0.34, SILL).lineTo(mid - 0.16, SILL).closePath() as Shape, n * (W + 0.005)), P.yellow);
  // Rotterdam's block stands on the parts with wheels.
  // It shows again on the roof's edge.
  if (rotterdam && wheels !== null) for (const [p, q, f] of [[-0.42, 0.2, GREEN], [0.25, 0.43, RED]] as const) {
    const at = (wheels === 0 ? 0 : -2.5), lean = (y: number) => at + 0.14 * (y - FOOT), ys = BODY.roof().filter(y => y < 3.07);
    part(flat(new Shape().moveTo(p + lean(FOOT), FOOT).lineTo(q + lean(FOOT), FOOT).lineTo(q + lean(SILL), SILL).lineTo(p + lean(SILL), SILL).closePath() as Shape, n * (W + 0.009)), f);
    part(skin(ys.length, 1, (r, c) => { const y = r ? ys[r - 1] : BAND + 0.01; return [(c ? q : p) + lean(y), y + 0.004, n * (BODY.wide(y) + 0.008)]; }, new Vector3(0, 0, n)), f);
  }
  for (const [a, b] of clear(x0, x1, doors, DOOR)) {
    const skirt = new Shape();
    skirt.moveTo(a, FOOT);
    // Rotterdam's skirt hides the wheels.
    if (!rotterdam && wheels !== null && wheels > a && wheels < b) {
      const p = wheels - OPEN, q = wheels + OPEN;
      skirt.lineTo(p, FOOT).lineTo(p, ARCH - 0.1).lineTo(p + 0.1, ARCH).lineTo(q - 0.1, ARCH).lineTo(q, ARCH - 0.1).lineTo(q, FOOT);
    }
    skirt.lineTo(b, FOOT).lineTo(b, SILL - 0.09).lineTo(a, SILL - 0.09).closePath();
    both(skirt, rotterdam ? GREY : P.paint);
    if (rotterdam) box(P.paint, a, b, TONE, SILL - 0.09, n * (W - 0.02), n * (W + 0.004));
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
  box(brussels ? P.yellow : P.paint, x0, x1, BAND, CANT, n * (W - 0.05), n * W);
  for (const x of doors) {
    box(P.under, x - DOOR, x + DOOR, 0.22, LOW, n * (W - 0.06), n * (W + 0.02));
    for (const d of SIDES) {
      const a = d < 0 ? x - DOOR + 0.01 : x + 0.007, b = d < 0 ? x - 0.007 : x + DOOR - 0.01, hole = [a + 0.08, b - 0.08, rotterdam ? SILL + 0.06 : LOW + 0.24, BAND - 0.13, 0.07] as const;
      const leaf = round(new Shape(), a, b, LOW + 0.02, BAND - 0.015, 0.04);
      leaf.holes.push(round(new Path(), ...hole));
      part(push(leaf, n > 0 ? W - 0.04 : -W, 0.04), P.door, [d, 0, 0]);
      // The foot of a Rotterdam door carries the skirt's two colours.
      if (rotterdam) for (const [y0, y1, f] of [[LOW + 0.03, TONE, GREY], [TONE, SILL, P.paint]] as const) part(flat(new Shape().moveTo(a + 0.01, y0).lineTo(b - 0.01, y0).lineTo(b - 0.01, y1).lineTo(a + 0.01, y1).closePath() as Shape, n * (W + 0.004)), f, [d, 0, 0]);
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
  if (wheels !== null) under(() => bogie(wheels));
}
/** The joint at an end, with half of the bellows. d is the way to the joint. */
function joint(x: number, d: number) {
  bellows(BODY.outline(), [0.78, LOW, 2.4], [1.24, 0.32, 3.04], x, d, FOLD, 4, P.black, P.rubber);
  box(P.floor, x, x + d * FOLD, 0.3, LOW + 0.004, -0.78, 0.78);
}
/** A ring in the middle of each joint. It closes the bellows in a bend. */
export function tramFold(_wire?: number, livery?: Livery) {
  wear(livery);
  const open = (s: Path) => round(s, -0.78, 0.78, LOW, 2.4, 0.1), s = round(new Shape(), -1.2, 1.2, 0.36, 3, 0.16);
  s.holes.push(open(new Path()));
  across(s, 0, 0.34, P.rubber);
}
const unit = (x0: number, x1: number, half: number) => pod(x0, x1, half, CROWN - 0.05, 0.4, P.unit);

/** The part at each end: the cab, one door a side and a bogie. */
export function tramCab(_wire?: number, livery?: Livery) {
  wear(livery);
  shell(-FRONT, CAB, BOGIE, END.doors, []);
  nose();
  joint(-FRONT, -1);
  unit(-2.9, 0.9, 0.95);
  fans(-1.9, CROWN + 0.353, P.under);
}
/** The part that hangs between two others: two doors a side, no wheels. */
export function tramHung(_wire?: number, livery?: Livery) {
  wear(livery);
  const h = HUNG.long / 2;
  shell(-h, h, null, HUNG.doors, [[-0.62, 1], [0.62, -1], [-2.92, 1], [2.92, -1]]);
  for (const d of SIDES) joint(d * h, d);
  unit(-2.4, -0.2, 0.9);
  unit(0.2, 2.4, 0.9);
  fans(-1.3, CROWN + 0.353, P.under);
}
/** The part in the middle: a bogie, and the pantograph on its roof. wire is the wire's height over the rails. */
export function tramMid(wire = WIRE, livery?: Livery) {
  wear(livery);
  const h = MID.long / 2;
  shell(-h, h, 0, MID.doors, []);
  for (const d of SIDES) joint(d * h, d);
  pantograph(0, CROWN, wire);
}
