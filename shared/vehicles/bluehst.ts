// The blue HST at true size: sixteen cars, 398.92 m long, 2.92 m wide, with a nose of 5.8 m at each end.
// x runs along a car, y is height over the rails. An end car has its nose at +x. The others have their first door at +x.
import { Path, Shape, Vector3 } from 'three';
import { truck, wall } from './carriage.js';
import type { Wall, Window } from './carriage.js';
import { bellows, clear, hull, pod, steps } from './hull.js';
import { box, finish, flat, pane, part, patch, push, round, skin, under } from './kit.js';
import type { Finish, Leaf } from './kit.js';
import { pantograph } from './panto.js';
import { TRAINS } from './sizes.js';

const P = {
  blue: finish(0x0e1d55, 0.28), grey: finish(0x9da1a4, 0.3, 0.25), yellow: finish(0xd09a00, 0.78), orange: finish(0x8a2c0c, 0.4), black: finish(0x0a0c0d, 0.12), under: finish(0x212527, 0.78, 0.25), skirt: finish(0x5f6467, 0.5, 0.1), seam: finish(0x33373a, 0.6),
  rubber: finish(0x121314, 0.9), lining: finish(0xc9c8c3, 0.6, 0, 0.4), floor: finish(0x3d4247, 0.8, 0, 0.5), seat: finish(0x3a3f4a, 0.75, 0, 0.6), rest: finish(0x6a7076, 0.7, 0, 0.5),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3),
};
const { cars: [END, POWER, MID], gap, floor: FLOOR, wire: WIRE } = TRAINS.hstBlue, TWIN = TRAINS.hstBlue.cars[7], FOLD = gap / 2, SIDES = [-1, 1];
// The section: half the width, the foot, the cant rail and the crown. The roof's covers reach COVER.
const W = 1.462, FOOT = 0.62, CANT = 3.24, CROWN = 3.98, COVER = 4.34, DOOR = 0.45;
// The livery: blue from SILL to HEAD, over a yellow line. Grey lies over it, then an orange line and a blue roof.
const SILL = 1.9, HEAD = 3.02, STRIPE = 0.09, EDGE = 0.035, PROUD = 0.01;
const HULL = hull(W, FOOT, CANT, CROWN, 2.4, 0.16);
const SIDE: Wall = { w: W, foot: FOOT, sill: SILL, head: HEAD, cant: CANT, floor: FLOOR, low: P.grey, band: P.blue, high: P.grey, lining: P.lining };
const HIGH = 3.1, BAY = 1.95;
// A door's one leaf slides away from the car's end, by its own width. The kit moves a leaf 0.66 m for a way of 1.
const slide = (x: number): Leaf => [-Math.sign(x) * (2 * DOOR - 0.02) / 0.66, 0, 0];
const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** A plug door with one leaf at side n: grey, with a narrow window. */
function leaf(n: number, x: number) {
  const y0 = FLOOR - 0.12, hole = [x - 0.16, x + 0.16, 2.08, 2.8, 0.07] as const, way = slide(x);
  box(P.under, x - DOOR, x + DOOR, y0 - 0.16, y0, n * (W - 0.06), n * (W + 0.05));
  const door = round(new Shape(), x - DOOR + 0.01, x + DOOR - 0.01, y0 + 0.02, HEAD - 0.01, 0.05);
  door.holes.push(round(new Path(), ...hole));
  part(push(door, n > 0 ? W - 0.045 : 0.005 - W, 0.04), P.grey, way);
  pane(flat(round(new Shape(), ...hole), n * (W - 0.02)), way);
}
/** What each car has from x0 to x1. half is half its length. The ends with a joint are in joints.
 * The first door is the one at +x. blank is the wall without windows behind it. more adds windows.
 * dip gives how far the yellow line lies under the blue band at x. */
function shell(x0: number, x1: number, doors: number[], joints: number[], half: number, [front, rear]: readonly [number, number], blank: number, more: Window[] = [], dip?: (x: number) => number) {
  const left = doors.length > 1 ? doors[1] + DOOR + 0.9 : x0 + 2, right = doors[0] - DOOR - blank, bays = Math.floor((right - left) / BAY), first = (left + right - bays * BAY) / 2;
  const windows: Window[] = [...Array.from({ length: bays }, (_, i): Window => [first + (i + 0.5) * BAY, 0.68, 2.08, 2.8]), ...more];
  HULL.vault(x0, x1, P.blue);
  for (const n of SIDES) {
    const out = new Vector3(0, 0, n), z = n * (W + PROUD);
    wall(n, x0, x1, SIDE, doors, DOOR, windows);
    for (const x of doors) leaf(n, x);
    // The yellow line stands proud, so it holds at a distance. It stops at each door.
    for (const [p, q] of clear(x0, x1, doors, DOOR)) {
      const cols = Math.ceil((q - p) / 0.5), at = (c: number) => p + (q - p) * c / cols, foot = (x: number) => SILL - STRIPE - (dip?.(x) ?? 0);
      part(skin(1, cols, (r, c) => [at(c), foot(at(c)) + r * STRIPE, z], out), P.yellow);
      // Where the line dips, blue fills the space under the band.
      if (dip) part(skin(1, cols, (r, c) => [at(c), r ? SILL : foot(at(c)) + STRIPE, z], out), P.blue);
    }
    box(P.orange, x0, x1, CANT - EDGE, CANT, n * (W - 0.02), n * (W + 0.01));
    // A smooth skirt hides the machines between the bogies.
    box(P.skirt, rear + 1.85, front - 1.85, 0.28, FOOT, n * (W - 0.1), n * (W - 0.03));
    box(P.strip, left, right, HIGH - 0.02, HIGH, n * 0.44, n * 0.56);
    // Two seats on each side of the aisle, all the same way, two to a window.
    for (let x = left + 0.35; x < right - 0.3; x += BAY / 2) {
      box(P.seat, x - 0.05, x + 0.42, FLOOR + 0.36, FLOOR + 0.48, n * 0.34, n * 1.34);
      box(P.seat, x - 0.1, x, FLOOR + 0.46, FLOOR + 1.06, n * 0.34, n * 1.34);
      box(P.rest, x - 0.11, x + 0.02, FLOOR + 0.9, FLOOR + 1.12, n * 0.38, n * 1.3);
    }
    // A wall stands between the seats and each door.
    for (const x of doors) box(P.lining, x - Math.sign(x) * 0.7, x - Math.sign(x) * 0.64, FLOOR, HIGH, n * 0.42, n * (W - 0.05));
  }
  box(P.under, x0, x1, FOOT + 0.04, FLOOR - 0.14, 0.06 - W, W - 0.06);
  box(P.floor, x0, x1, FLOOR - 0.03, FLOOR, 0.05 - W, W - 0.05);
  box(P.lining, x0, x1, HIGH, HIGH + 0.04, 0.05 - W, W - 0.05);
  // The gangway is as wide as the train, so the joint is flush.
  for (const d of joints) {
    bellows(HULL.outline(), [0.46, FLOOR, 3.05], [W - 0.1, 0.8, CROWN - 0.12], d * half, d, FOLD, 2, P.grey, P.rubber);
    box(P.floor, d * half, d * (half + FOLD), FLOOR - 0.06, FLOOR, -0.46, 0.46);
  }
  under(() => { for (const x of [front, rear]) truck(x, { axle: 1.25, r: 0.46, top: 0.9 }); });
}
/** The high roof over the machines, from x0 to x1. */
const cover = (x0: number, x1: number) => pod(x0, x1, 1.05, CROWN - 0.14, COVER - CROWN + 0.14, P.blue);

// The nose: its start, the chin under the yellow face, and the windscreen's foot and head.
const HALF = END.long / 2, NOSE = 5.8, CAB = HALF - NOSE, CHIN = 1.4, FROM = 2.15, TO = 3.4, BROW = TO + 0.05, DECK = 1.3, WALL = END.doors[0] + DOOR + 0.2, BOXY = 2.3;
// From the nose the yellow line lies at DIP. It climbs to the band over RUN, near the end car's rear.
const DIP = 1.38, RUN = 2.5, CLIMB = HALF - 22.5;
const dip = (x: number) => (SILL - STRIPE - DIP) * smooth((x - CLIMB) / RUN);
// The nose's profile: heights, and how far the skin lies behind the tip at each.
const PROFILE = [[0.26, 0.6], [0.6, 0.2], [1, 0], [CHIN, 0.12], [1.8, 0.75], [FROM, 1.6], [TO, 3.7]], LAST = PROFILE.length - 1;
/** The nose's x at its middle for a height: a smooth curve through the profile, then a bend into the roof. */
function face(y: number) {
  if (y >= TO) {
    const t = Math.min(1, (y - TO) / (CROWN - TO)), back = PROFILE[LAST][1];
    return HALF - back - (NOSE - back) * (0.28 * t + 0.72 * (1 - Math.sqrt(1 - t * t)));
  }
  const i = Math.min(LAST - 1, Math.max(0, PROFILE.findIndex(([h]) => h > y) - 1)), at = (k: number) => PROFILE[Math.min(LAST, Math.max(0, k))][1];
  const t = Math.min(1, Math.max(0, (y - PROFILE[i][0]) / (PROFILE[i + 1][0] - PROFILE[i][0]))), a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
  return HALF - Math.max(0, 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3));
}
/** Half the windscreen's width at a height, with round corners. grow makes it larger all round. */
const screen = (grow: number) => (y: number) => {
  const u = (y - FROM + grow) / (TO - FROM + 2 * grow);
  return u <= 0 || u >= 1 ? 0 : (1.18 - 0.3 * u + grow) * (1 - Math.abs(2 * u - 1) ** 4) ** (1 / 4);
};
const glass = screen(0), rim = screen(0.07);
/** The share of the way round where the skin is d ahead of the nose's start, at a height. */
const along = (d: number, y: number) => Math.asin(Math.min(1, d / (face(y) - CAB)) ** (BOXY / 2)) / Math.PI;
// The side's blue ends in a point low on the nose.
// Its front edge lies PEAK ahead of the nose's start at the top, TIP at the line.
// The yellow face starts GAP ahead of that edge.
const PEAK = 1, TIP = 3.6, GAP = 0.35, RISE = 0.2;
const slant = (y: number) => PEAK + (TIP - PEAK) * (HEAD - y) / (HEAD - DIP);
const lean = (y: number) => along(slant(y), y);
/** The height of the roof's edge round the nose: it climbs from the sides to the windscreen's head. */
const eave = (share: number) => CANT + (BROW - CANT) * smooth(Math.min(share, 1 - share) / RISE);
type Edge = number | ((y: number) => number);
const far = (e: Edge): Edge => typeof e === 'number' ? 1 - e : y => 1 - e(y);
function nose() {
  const { wrap, between, line, share, onFace, ahead } = HULL.nose(CAB, face, BOXY);
  const frame = (y: number) => share(rim(y), y), glazed = (y: number) => share(glass(y), y);
  // The yellow face keeps clear of the windscreen's edge.
  const sun = (y: number) => Math.max(RISE, Math.min(along(slant(y) + GAP, y), frame(y) - 0.012));
  /** The same band on each side of the nose. */
  const both = (ys: number[], f: Finish, a0: Edge, a1: Edge) => { wrap(ys, f, a0, a1); wrap(ys, f, far(a1), far(a0)); };
  wrap(steps(0.26, FOOT, 3), P.skirt);
  wrap(steps(FOOT, DIP, 8), P.grey);
  wrap([BROW, ...HULL.roof(12).filter(y => y > BROW + 0.01)], P.blue);
  // Three bands of height: the line, the side's blue, and the grey over it.
  const stripe = [DIP, DIP + STRIPE], panel = steps(DIP + STRIPE, HEAD, 30), top = steps(HEAD, BROW, 10);
  both(stripe, P.yellow, 0, lean(DIP));
  both(stripe, P.grey, lean(DIP), sun);
  both(panel, P.blue, 0, lean);
  both(panel, P.grey, lean, sun);
  both(top, P.grey, RISE, sun);
  for (const [a0, a1] of [[0, RISE], [1 - RISE, 1]]) {
    between(() => HEAD, eave, 2, P.grey, a0, a1);
    between(eave, () => BROW, 2, P.blue, a0, a1);
  }
  // The yellow face holds the windscreen: its black edge, then its glass.
  wrap(stripe, P.yellow, sun, far(sun));
  for (const ys of [panel, top]) {
    both(ys, P.yellow, sun, frame);
    both(ys, P.black, frame, glazed);
    wrap(ys, null, glazed, far(glazed));
  }
  line(s => eave(s) - EDGE / 2, EDGE, P.orange);
  for (const n of SIDES) {
    // A lamp leans out under each corner of the windscreen.
    // It is white at the train's front and red at its rear.
    const slash = (z0: number, z1: number, y0: number, y1: number, half: number, lift: number, f: Finish) => part(skin(2, 8, (r, c) => onFace(lift)(n * (z0 + (z1 - z0) * c / 8), y0 + (y1 - y0) * c / 8 + (r - 1) * half * Math.sin(Math.PI * (c + 1) / 10)), ahead), f);
    slash(0.74, 1.14, 1.6, 2, 0.2, 0.014, P.black);
    slash(0.82, 1.08, 1.72, 1.95, 0.08, 0.035, P.head);
    slash(0.94, 1.12, 1.66, 1.8, 0.04, 0.04, P.tail);
    // Three slits over each lamp.
    for (const y of [2.02, 2.08, 2.14]) part(patch(n > 0 ? 0.74 : -1.04, n > 0 ? 1.04 : -0.74, y, y + 0.03, 0.014, onFace(0.012), ahead), P.seam);
    // The joint of the cover over the coupler.
    wrap(steps(0.3, DIP, 8), P.seam, y => 0.5 + n * (0.2 + 0.03 * y) - 0.002, y => 0.5 + n * (0.2 + 0.03 * y) + 0.002, 0.008);
  }
  // One more lamp over the windscreen.
  part(patch(-0.16, 0.16, BROW + 0.08, BROW + 0.16, 0.03, onFace(0.02), ahead), P.head);
  // Inside: the deck, the desk, the driver's seat and the wall behind it.
  box(P.floor, WALL, CAB + 3.9, DECK - 0.08, DECK, -1, 1);
  box(P.under, CAB + 2.7, CAB + 3.8, DECK, 1.95, -0.85, 0.85);
  box(P.under, CAB + 1.45, CAB + 1.55, 1.7, 2.3, -0.26, 0.26);
  box(P.under, WALL - 0.05, WALL, DECK, HIGH, -1.25, 1.25);
}

/** The car at each end of the train. Its cab has a window in each side. */
export function blueCab() {
  shell(-HALF, CAB, END.doors, [-1], HALF, END.bogies!, 0.75, [[CAB - 0.75, 0.4, 2.2, 2.82]], dip);
  nose();
  cover(0.3 - HALF, 6.2 - HALF);
}
const LONG = MID.long / 2, BLANK = 2.75;
/** A car in the middle, with one door. */
export function blueMid() {
  shell(-LONG, LONG, MID.doors, SIDES, LONG, MID.bogies!, BLANK);
  cover(0.3 - LONG, LONG - 0.3);
}
/** A car in the middle, with a door at each end. */
export function blueTwin() {
  shell(-LONG, LONG, TWIN.doors, SIDES, LONG, TWIN.bogies!, BLANK);
  cover(0.3 - LONG, LONG - 0.3);
}
// The pantograph stands in a gap of the high roof, near the car's rear.
const ARM = 4.65 - LONG, WELL = 1.9;
/** A car with a pantograph and a door at each end. wire is the wire's height over the rails. */
export function bluePower(wire = WIRE) {
  shell(-LONG, LONG, POWER.doors, SIDES, LONG, POWER.bogies!, BLANK);
  cover(0.3 - LONG, ARM - WELL);
  cover(ARM + WELL, LONG - 0.3);
  pantograph(ARM, CROWN, wire);
}
