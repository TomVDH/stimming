// The red HST at true size: a power car at each end and eight short trailers between them, 200.19 m long.
// The trailers share their bogies. Each trailer carries the near axle of the shared bogie at its end.
// x runs along a body, y is height over the rails. A power car has its nose at +x. A trailer has its door at +x.
import { CylinderGeometry, Path, Shape, Vector3 } from 'three';
import { leaves, truck, wall } from './carriage.js';
import type { Wall, Window } from './carriage.js';
import { across, hull, pod, steps } from './hull.js';
import { box, finish, part, patch, push, round, skin, under } from './kit.js';
import type { Finish } from './kit.js';
import { pantograph, rod } from './panto.js';
import { GAUGE, TRAINS } from './sizes.js';

const P = {
  red: finish(0x66101d, 0.28), silver: finish(0x7f7e7b, 0.3, 0.45), foot: finish(0x55585b, 0.45, 0.15), shade: finish(0x4a4847, 0.4, 0.2), pale: finish(0xd6d6d2, 0.3), roof: finish(0x6c6f72, 0.5), black: finish(0x0a0c0d, 0.12), grille: finish(0x2b0a10, 0.5), seam: finish(0x33070d, 0.6), cab: finish(0x1b1d20, 0.85), unit: finish(0x8d9296, 0.6),
  under: finish(0x212527, 0.78, 0.25), wheel: finish(0x6d6a66, 0.4, 0.8), frame: finish(0x34383a, 0.65, 0.4), rubber: finish(0x121314, 0.9),
  lining: finish(0xc9c8c3, 0.6, 0, 0.4), floor: finish(0x3d4247, 0.8, 0, 0.5), seat: finish(0x5a2030, 0.75, 0, 0.6), rest: finish(0xaab0b4, 0.7, 0, 0.6),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3),
};
const { cars: [POWER, END, MID], gap, floor: FLOOR, wire: WIRE } = TRAINS.hstRed, FOLD = gap / 2, SIDES = [-1, 1];
// A trailer: half its width, its foot, its cant rail, its crown, and its ceiling.
const W = 1.452, FOOT = 0.6, CANT = 2.78, CROWN = 3.48, HIGH = 2.74, DOOR = 0.45, BAY = 1.9;
// The livery: red starts at LINE, over a pale stripe. A dark band lies under BAND.
const LINE = 2.6, STRIPE = 0.07, BAND = 0.98, UP = new Vector3(0, 1, 0);
type Spot = readonly [number, number];
const CAR = hull(W, FOOT, CANT, CROWN, 2.3, 0.18);
/** A hull's roof from x0 to x1: f on its shoulders, grey over the height top. */
function lid(h: ReturnType<typeof hull>, x0: number, x1: number, top: number, f: Finish) {
  const ys = h.roof(12), k = ys.findIndex(y => y >= top), mid = [...ys.slice(k).map((y): Spot => [y, 1]), ...ys.slice(k, -1).reverse().map((y): Spot => [y, -1])];
  for (const n of SIDES) part(skin(1, k, (r, c) => [r ? x1 : x0, ys[c], n * h.wide(ys[c])], new Vector3(0, 1, n)), f);
  part(skin(1, mid.length - 1, (r, c) => [r ? x1 : x0, mid[c][0], mid[c][1] * h.wide(mid[c][0])], UP), P.roof);
}
const SIDE: Wall = { w: W, foot: FOOT, sill: 1.8, head: LINE, cant: CANT, floor: FLOOR, low: P.silver, band: P.silver, high: P.red, lining: P.lining };
// A bogie: half its wheelbase, its wheel's radius, and the top of its axle boxes.
const AXLE = 1.5, WHEEL = 0.46, BEAM = WHEEL + 0.17;

/** The near axle of a shared bogie. The bogie's middle lies at x, in the joint. d is the way to it. */
function halfTruck(x: number, d: number) {
  const at = x - d * AXLE, end = x - d * 0.004;
  part(new CylinderGeometry(0.08, 0.08, 1.7, 8).rotateX(Math.PI / 2).translate(at, WHEEL, 0), P.wheel);
  for (const n of SIDES) {
    const z = n * (GAUGE / 2 + 0.03);
    part(new CylinderGeometry(WHEEL, WHEEL, 0.13, 24).rotateX(Math.PI / 2).translate(at, WHEEL, z), P.wheel);
    part(new CylinderGeometry(WHEEL * 0.67, WHEEL * 0.67, 0.15, 16).rotateX(Math.PI / 2).translate(at, WHEEL, z), P.under);
    box(P.frame, at - 0.18, at + 0.18, WHEEL - 0.16, BEAM, n * 0.9, n * 1.13);
    // The frame stops at the joint's middle. The next body carries the other half.
    box(P.under, at - d * 0.42, end, BEAM, BEAM + 0.15, n * 0.92, n * 1.1);
    box(P.under, x - d * 0.45, end, WHEEL - 0.05, BEAM, n * 0.92, n * 1.1);
    part(new CylinderGeometry(0.2, 0.2, 0.2, 14).translate(x - d * 0.26, BEAM + 0.25, n * 0.95), P.rubber);
  }
  box(P.under, x - d * 0.28, end, WHEEL, BEAM + 0.15, -0.95, 0.95);
}

/** A trailer of half this length. Its seats and wide windows stand from a to b. small holds its small windows. */
function trailer(half: number, doors: number[], a: number, b: number, small: number[] = []) {
  const bays = Math.floor((b - a) / BAY), first = (a + b - bays * BAY) / 2;
  const windows: Window[] = [...Array.from({ length: bays }, (_, i): Window => [first + (i + 0.5) * BAY, 0.72, 1.86, 2.48]), ...small.map((x): Window => [x, 0.2, 2, 2.44])];
  lid(CAR, -half, half, CROWN - 0.12, P.red);
  for (const n of SIDES) {
    wall(n, -half, half, SIDE, doors, DOOR, windows);
    for (const x of doors) leaves(n, x, DOOR, W, FLOOR - 0.12, SIDE.head, 1.88, P.silver);
    // The dark band and the stripe stand proud, so they hold at a distance.
    box(P.foot, -half, half, FOOT, BAND, n * (W - 0.02), n * (W + 0.01));
    box(P.pale, -half, half, LINE - STRIPE, LINE, n * (W - 0.02), n * (W + 0.01));
    box(P.strip, a, b, HIGH - 0.02, HIGH, n * 0.44, n * 0.56);
    // Two seats on each side of the aisle, two rows to a window.
    for (let x = a + 0.35; x < b - 0.3; x += BAY / 2) {
      box(P.seat, x - 0.05, x + 0.42, FLOOR + 0.36, FLOOR + 0.48, n * 0.34, n * 1.34);
      box(P.seat, x - 0.1, x, FLOOR + 0.46, FLOOR + 1.06, n * 0.34, n * 1.34);
      box(P.rest, x - 0.11, x + 0.02, FLOOR + 0.9, FLOOR + 1.12, n * 0.38, n * 1.3);
    }
  }
  box(P.under, -half, half, FOOT + 0.04, FLOOR - 0.14, 0.06 - W, W - 0.06);
  box(P.floor, -half, half, FLOOR - 0.03, FLOOR, 0.05 - W, W - 0.05);
  box(P.lining, -half, half, HIGH, HIGH + 0.04, 0.05 - W, W - 0.05);
}
// The rubber between two bodies has the body's own outline, a little smaller, so the joint is flush.
const SEAL = hull(W - 0.05, FOOT + 0.1, CANT - 0.02, CROWN - 0.05, 2.3, 0.18);
/** The end of a body at x: a wall, then rubber to the joint's middle. d is the way out. way cuts a gangway. */
function seal(wall: Shape, x: number, d: number, way: boolean, f: Finish) {
  const rubber = SEAL.outline();
  if (way) for (const s of [wall, rubber]) s.holes.push(round(new Path(), -0.46, 0.46, FLOOR, 2.7, 0.1));
  across(wall, x + d * 0.02, 0.04, f);
  across(rubber, x + d * (FOLD + 0.04) / 2, FOLD - 0.04, P.rubber);
  if (way) box(P.floor, x, x + d * FOLD, FLOOR - 0.06, FLOOR, -0.46, 0.46);
}

const LONG = MID.long / 2;
/** A trailer in the middle of the train. It shares a bogie at each end. */
export function redMid() {
  trailer(LONG, MID.doors, 0.9 - LONG, MID.doors[0] - 0.9);
  for (const d of SIDES) seal(CAR.outline(), d * LONG, d, true, P.silver);
  under(() => { for (const x of MID.bogies!) halfTruck(x, Math.sign(x)); });
}
const REAR = END.long / 2;
/** The trailer next to a power car. Its own bogie stands under its door; it shares the other one. */
export function redEnd() {
  const [door] = END.doors, [own, shared] = END.bogies!;
  trailer(REAR, END.doors, 0.9 - REAR, door - 0.9, [door + 1.2, door + 1.9]);
  seal(CAR.outline(), -REAR, -1, true, P.silver);
  seal(CAR.outline(), REAR, 1, false, P.silver);
  under(() => { truck(own, { axle: AXLE, r: WHEEL, top: 0.9 }); halfTruck(shared, -1); });
}

// The power car: half its length and width, its cant rail and crown.
const HALF = POWER.long / 2, WP = 1.407, PCANT = 3.2, PCROWN = 4;
// The nose starts at CAB. The body ends at NECK. The driver's doors stand between them.
const NOSE = 5.2, CAB = HALF - NOSE, NECK = CAB - 1.5;
const BODY = hull(WP, FOOT, PCANT, PCROWN, 2.4, 0.16), LOW = hull(WP, FOOT, CANT, CROWN, 2.3, 0.16);
// The cab leans in from its shoulder to its crown.
const SHOULDER = 1.98, DOME = hull(WP, FOOT, SHOULDER, PCROWN, 2.1, 0.16);
// Behind DROP the roof comes down to the trailers' height, over RAMP. The pantographs stand there.
const DROP = 5.4 - HALF, RAMP = 1.1;
// The stripe starts low behind the doors at DIP, rises over SWEEP, then runs level to the trailers.
const DIP: Spot = [NECK - 1.7, 1.3], SWEEP = 5.2, BELT = 1.6, CURVE = 2.2;
const rise = (x: number) => DIP[1] + (LINE - DIP[1]) * (1 - (1 - Math.min(1, (DIP[0] - x) / SWEEP)) ** CURVE);
// Where the stripe's foot passes the height BELT.
const CROSS = DIP[0] - SWEEP * (1 - (1 - (BELT + STRIPE - DIP[1]) / (LINE - DIP[1])) ** (1 / CURVE));
const outline = (spots: Spot[]) => spots.reduce((s, [x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y), new Shape()).closePath() as Shape;
/** Half the width between NECK and CAB: the body's section turns into the cab's. */
function lean(x: number, y: number) {
  const t = Math.min(1, Math.max(0, (x - NECK) / (CAB - NECK))), u = t * t * (3 - 2 * t);
  return BODY.wide(y) * (1 - u) + DOME.wide(y) * u;
}

/** The power car's long side at n. It has no windows. */
function flank(n: number, front: number, rear: number) {
  const z = n > 0 ? WP - 0.04 : -WP, out = n > 0 ? WP : -WP - 0.01, plate = (spots: Spot[], f: Finish) => part(push(outline(spots), z, 0.04), f);
  const top = steps(DIP[0], -HALF, 40).map((x): Spot => [x, rise(x)]), foot = top.map(([x, y]): Spot => [x, y - STRIPE]), tip = DIP[0] - 0.3, skirt = front - 1.95;
  plate([...top, ...[...foot].reverse()], P.pale);
  // Silver lies under the stripe, over a dark band.
  plate([[CROSS, BELT], ...foot.filter(([x]) => x < CROSS), [-HALF, BELT]], P.silver);
  plate([...foot.filter(([x]) => x > CROSS), [CROSS, BELT], [-HALF, BELT], [-HALF, BAND], [tip, BAND]], P.shade);
  plate([[NECK, FOOT], [NECK, PCANT], [DROP, PCANT], [DROP - RAMP, CANT], [-HALF, CANT], ...[...top].reverse(), foot[0], [tip, BAND], [skirt, BAND], [skirt, FOOT]], P.red);
  box(P.silver, -HALF, skirt, FOOT, BAND, n * (WP - 0.04), n * WP);
  // A second stripe comes down from the door to DIP.
  part(push(outline([[NECK - 0.1, 1.99], DIP, foot[0], [NECK - 0.1, 1.95]]), out, 0.01), P.pale);
  // The fans breathe through a row of tall grilles under the roof.
  for (let i = 0, x = NECK - 0.45; i < 11; i++, x -= 0.42) box(P.black, x - 0.36, x, 2.7, 3.16, n * (WP - 0.02), n * (WP + 0.01));
  // A skirt hides the machines between the bogies.
  box(P.silver, rear + 1.95, skirt, 0.28, FOOT, n * (WP - 0.1), n * (WP - 0.03));
  // The driver's door, drawn as its two joints and a rail.
  for (const x of [NECK + 0.4, NECK + 1.15]) part(skin(8, 1, (r, c) => { const at = x + (c - 0.5) * 0.024, y = 0.85 + 2.2 * r / 8; return [at, y, n * (lean(at, y) + 0.008)]; }, new Vector3(0, 0, n)), P.seam);
  part(new CylinderGeometry(0.018, 0.018, 0.9, 6).translate(NECK + 0.28, 1.5, n * (WP + 0.03)), P.unit);
}
/** The skin from NECK to CAB, over the driver's doors. */
function neck() {
  const ys = [...steps(FOOT, SHOULDER, 2), ...steps(SHOULDER, PCANT, 6).slice(1), ...BODY.roof(10).slice(1)];
  const ring = [...ys.map((y): Spot => [y, 1]), ...ys.slice(0, -1).reverse().map((y): Spot => [y, -1])];
  part(skin(8, ring.length - 1, (r, c) => { const x = NECK + (CAB - NECK) * r / 8, [y, n] = ring[c]; return [x, y, n * lean(x, y)]; }, UP), P.red);
}

// The nose's profile: heights, and how far the skin lies behind the tip at each. The windscreen stands from BASE to BROW.
const BASE = 2.46, BROW = 3.46, GLASS = 3.35, DECK = 1.62, WALL = CAB + 0.25;
// The cover of the coupling swells out between the apron and the lamps.
const PROFILE: Spot[] = [[0.26, 0.42], [0.36, 0.2], [0.52, 0.16], [0.66, 0.36], [0.8, 0.14], [1, 0.03], [1.2, 0], [1.42, 0.05], [1.6, 0.2], [1.68, 0.4], [1.96, 0.52], [BASE, 1.9], [BROW, GLASS]];
/** The nose's x at its middle for a height. Over the windscreen it bends into the roof. */
function face(y: number) {
  if (y >= BROW) {
    const t = Math.min(1, (y - BROW) / (PCROWN - BROW));
    return HALF - GLASS - (NOSE - GLASS) * (0.55 * t ** 1.2 + 0.45 * (1 - Math.sqrt(1 - t * t)));
  }
  const i = Math.max(1, PROFILE.findIndex(([h]) => h >= y)), [y0, x0] = PROFILE[i - 1], [y1, x1] = PROFILE[i];
  return HALF - (x0 + (x1 - x0) * Math.max(0, (y - y0) / (y1 - y0)));
}
function nose() {
  const { wrap, between, line, share, onFace, onCheek, ahead } = DOME.nose(CAB, face, 2.8), rows = steps(BASE, BROW, 6);
  // The windscreen narrows to its top: half its width, then with its black edge.
  const half = (y: number) => 1.02 - 0.24 * (y - BASE) / (BROW - BASE), glass = (y: number) => share(half(y), y), rim = (y: number) => share(half(y) + 0.07, y);
  // The last part of the profile is the windscreen's own.
  wrap(PROFILE.slice(0, -1).flatMap(([y], i) => i ? steps(PROFILE[i - 1][0], y, 3).slice(1) : [y]), P.red);
  wrap([BROW, ...DOME.roof(12).filter(y => y > BROW + 0.01)], P.red);
  wrap(rows, P.red, 0, rim);
  wrap(rows, P.red, y => 1 - rim(y));
  wrap(rows, P.black, rim, glass);
  wrap(rows, P.black, y => 1 - glass(y), y => 1 - rim(y));
  wrap(rows, null, glass, y => 1 - glass(y));
  wrap([BASE - 0.05, BASE], P.black, rim(BASE), 1 - rim(BASE), 0.006);
  wrap([BROW, BROW + 0.04], P.black, rim(BROW), 1 - rim(BROW), 0.006);
  // The cab's inner walls, so no eye sees through the nose.
  for (const [a0, a1] of [[0, 0.28], [0.72, 1]]) between(() => DECK, () => BROW, 6, P.cab, a0, a1, { inside: true, lift: -0.04 });
  // The cover's joint, drawn as a dark edge round a red patch.
  part(patch(-0.86, 0.86, 0.74, 1.6, 0.3, onFace(0.01), ahead), P.seam);
  part(patch(-0.84, 0.84, 0.76, 1.58, 0.28, onFace(0.02), ahead), P.red);
  for (const n of SIDES) {
    const z = (a: number, b: number): [number, number] => n > 0 ? [a, b] : [-b, -a];
    // A wide lamp on each side of the grille: white at the front of the train, red at its rear.
    part(patch(...z(0.44, 1.1), 1.69, 1.92, 0.08, onFace(0.012), ahead), P.black);
    part(patch(...z(0.76, 1.06), 1.73, 1.88, 0.06, onFace(0.03), ahead), P.head);
    part(patch(...z(0.5, 0.7), 1.74, 1.87, 0.05, onFace(0.03), ahead), P.tail);
    // Air comes in through slots under the windscreen.
    part(patch(...z(0.25, 0.66), 2.27, 2.4, 0.03, onFace(0.012), ahead), P.rubber);
    // The cab's side window.
    part(patch(CAB + 0.35, CAB + 1.15, 2.42, 2.98, 0.14, onCheek(n), new Vector3(0, 0, n)), P.black);
  }
  part(patch(-0.2, 0.2, 2.27, 2.4, 0.03, onFace(0.012), ahead), P.rubber);
  part(patch(-0.4, 0.4, 1.71, 1.9, 0.05, onFace(0.012), ahead), P.grille);
  // Two joints run round the nose: over the lamps, and over the apron.
  for (const y of [1.975, 0.68]) line(() => y, 0.022, P.seam);
  // One more lamp over the windscreen.
  part(patch(-0.14, 0.14, 3.51, 3.61, 0.04, onFace(0.02), ahead), P.head);
  // Inside: the deck, the desk, the driver's seat and the wall behind it.
  box(P.floor, WALL, CAB + 3.4, DECK - 0.08, DECK, -0.95, 0.95);
  box(P.under, CAB + 2.5, CAB + 3.2, DECK, BASE - 0.14, -0.7, 0.7);
  box(P.under, CAB + 1.3, CAB + 1.4, DECK + 0.4, DECK + 1.25, -0.26, 0.26);
  across(hull(WP - 0.06, FOOT, SHOULDER, PCROWN - 0.06, 2.1, 0.16).outline(), WALL, 0.05, P.cab);
}
/** A second pantograph, folded down on the roof at x. */
function folded(x: number) {
  const base = CROWN + 0.2;
  for (const u of [-0.6, 0.6]) for (const n of SIDES) part(new CylinderGeometry(0.05, 0.07, 0.24, 10).translate(x + u, CROWN + 0.08, n * 0.45), P.pale);
  for (const n of SIDES) box(P.frame, x - 0.75, x + 0.75, base, base + 0.06, n * 0.42, n * 0.48);
  rod([x + 0.62, base + 0.09, 0], [x - 0.75, base + 0.2, 0], 0.045, P.frame);
  rod([x - 0.75, base + 0.2, 0], [x + 0.3, base + 0.3, 0], 0.03, P.frame);
  box(P.frame, x + 0.28, x + 0.36, base + 0.27, base + 0.33, -0.5, 0.5);
}

/** The power car at each end of the train. wire is the wire's height over the rails. */
export function redPower(wire = WIRE) {
  const [front, rear] = POWER.bogies!, high = BODY.roof(), low = LOW.roof();
  for (const n of SIDES) flank(n, front, rear);
  BODY.vault(DROP, NECK, P.red);
  neck();
  LOW.vault(-HALF, DROP - RAMP, P.red);
  // The ramp between the two roofs: each point of the high roof goes to its point of the low one.
  const ring = [...high.map((_, i): Spot => [i, 1]), ...high.slice(0, -1).map((_, i): Spot => [high.length - 2 - i, -1])];
  part(skin(1, ring.length - 1, (r, c) => {
    const [i, n] = ring[c];
    return r ? [DROP, high[i], n * BODY.wide(high[i])] : [DROP - RAMP, low[i], n * LOW.wide(low[i])];
  }, new Vector3(-1, 1, 0)), P.red);
  box(P.under, -HALF, CAB, FOOT + 0.04, 1, 0.06 - WP, WP - 0.06);
  seal(LOW.outline(), -HALF, -1, false, P.shade);
  nose();
  pod(-4.9, -1.3, 0.8, PCROWN - 0.05, 0.15, P.red);
  pantograph(3.3 - HALF, CROWN, wire);
  folded(1.3 - HALF);
  under(() => { for (const x of [front, rear]) truck(x, { axle: AXLE, r: WHEEL, top: 0.9 }); });
}
