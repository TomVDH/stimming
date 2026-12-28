// The driverless light train at true size.
// A car is 19.05 m long with its couplers, 2.94 m wide, 3.9 m high.
// x runs along the car, y is height over the rails.
// Its big front window is at +x.
// Its mate couples at -x.
import { BoxGeometry, CylinderGeometry, Path, Quaternion, Shape, Vector3 } from 'three';
import { rubber, truck, wall } from './carriage.js';
import type { Window } from './carriage.js';
import { bellows, hull, pod } from './hull.js';
import { box, finish, flat, pane, part, patch, push, round, skin, under } from './kit.js';
import type { Finish, Leaf } from './kit.js';
import { pantograph, rod } from './panto.js';
import { TRAINS } from './sizes.js';

const P = {
  white: finish(0xd6d8d5, 0.3, 0.05), lime: finish(0x6aa318, 0.32), pine: finish(0x123f35, 0.34, 0.1), grey: finish(0x373b3f, 0.32, 0.15), black: finish(0x07090a, 0.1), roof: finish(0xa9aeb0, 0.42, 0.4), skirt: finish(0x2d3136, 0.5, 0.15),
  under: finish(0x212527, 0.78, 0.25), unit: finish(0x3a3e41, 0.65, 0.4), rubber: finish(0x121314, 0.9), steel: finish(0xb9bdbd, 0.35, 0.3),
  lining: finish(0xd0d2cf, 0.45, 0, 0.4), floor: finish(0x5d636a, 0.75, 0, 0.5), aisle: finish(0x7b8188, 0.75, 0, 0.5), seat: finish(0xdedfda, 0.3, 0, 0.45), green: finish(0x86b81f, 0.3, 0, 0.5), post: finish(0x123f35, 0.35, 0, 0.6), pole: finish(0xc9cc2e, 0.35, 0, 0.6), rail: finish(0x9ba1a6, 0.35, 0.3, 0.5),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3), sign: finish(0xd98a1e, 0.5, 0, 0, 0.5),
};
const { cars: [{ long, doors: DOORS, bogies }], gap, floor: FLOOR, wire: WIRE } = TRAINS.lightTrain, HALF = long / 2, SIDES = [-1, 1];
const W = 1.47, FOOT = 1.17, CANT = 3.42, CROWN = 3.9;
// White ends at the belt.
// A dark green strip runs over the windows.
const BELT = 2.04, HEAD = 3.18, LINE = [1.5, 1.57], DOOR = 0.69, LINTEL = 3.26;
// Two windows stand between each two doors.
const PANES: Window[] = [3.6, 1.6, -2.6, -4.6].map(x => [x, 0.88, BELT + 0.09, HEAD - 0.09]);
const BODY = hull(W, FOOT, CANT, CROWN, 2, 0.1);

/** Two leaves of a door at x. They hang on the outside of the wall. */
function door(n: number, x: number) {
  for (const d of SIDES) {
    const a = d < 0 ? x - DOOR + 0.01 : x + 0.006, b = d < 0 ? x - 0.006 : x + DOOR - 0.01, leaf: Leaf = [d, 0, 0], hole = [a + 0.13, b - 0.13, BELT + 0.12, HEAD - 0.12, 0.05] as const;
    /** A plain sheet of the leaf. inner and outer are its two faces, from the wall's face. */
    const sheet = (f: Finish, x0: number, x1: number, y0: number, y1: number, inner: number, outer: number) => part(new BoxGeometry(x1 - x0, y1 - y0, outer - inner).translate((x0 + x1) / 2, (y0 + y1) / 2, n * (W + (inner + outer) / 2)), f, leaf);
    const glazed = new Shape().moveTo(a, BELT).lineTo(b, BELT).lineTo(b, LINTEL).lineTo(a, LINTEL).closePath() as Shape;
    glazed.holes.push(round(new Path(), ...hole));
    part(push(glazed, n > 0 ? W - 0.035 : -0.005 - W, 0.04), P.grey, leaf);
    sheet(P.white, a, b, FOOT - 0.02, BELT, -0.035, 0.005);
    pane(flat(round(new Shape(), ...hole), n * (W - 0.01)), leaf);
    sheet(P.lime, a, b, LINE[0], LINE[1], 0.004, 0.009);
    // The inside of the leaf is dark green.
    sheet(P.post, a + 0.02, b - 0.02, FLOOR, BELT + 0.1, -0.055, -0.035);
    if (d > 0) sheet(P.black, a - 0.013, a + 0.013, FOOT, LINTEL - 0.01, -0.012, 0.008);
    box(P.black, x + d * DOOR, x + d * (DOOR + 0.03), FOOT, LINTEL, n * (W - 0.05), n * (W + 0.004));
    // A dark green post with a yellow bar stands on each side of the door.
    box(P.post, x + d * (DOOR + 0.04), x + d * (DOOR + 0.24), FLOOR, 3.1, n * (W - 0.34), n * (W - 0.06));
    part(new CylinderGeometry(0.02, 0.02, 1.25, 8).translate(x + d * (DOOR + 0.02), FLOOR + 1.15, n * (W - 0.32)), P.pole);
  }
  // The step.
  box(P.unit, x - DOOR, x + DOOR, FOOT - 0.09, FOOT - 0.03, n * (W - 0.05), n * (W + 0.05));
  // Three bent bars make the pole in the middle of the door.
  if (n > 0) {
    for (const [y0, y1] of [[FLOOR + 0.02, FLOOR + 0.42], [FLOOR + 1.7, 3.3]]) rod([x, y0, 0], [x, y1, 0], 0.02, P.pole);
    for (let i = 0; i < 3; i++) {
      const u = 0.13 * Math.cos(i * 2.094), v = 0.13 * Math.sin(i * 2.094), at = (y: number, k: number): [number, number, number] => [x + u * k, FLOOR + y, v * k];
      for (const [p, q] of [[at(0.4, 0), at(0.66, 1)], [at(0.66, 1), at(1.45, 1)], [at(1.45, 1), at(1.72, 0)]]) rod(p, q, 0.016, P.pole);
    }
  }
}
/** A bench along the side at n, from x0 to x1. Its seats by the door are green. */
function bench(n: number, x0: number, x1: number, green: number) {
  const count = Math.round((x1 - x0) / 0.5), step = (x1 - x0) / count;
  for (let i = 0; i < count; i++) {
    const a = x0 + i * step + 0.012, b = a + step - 0.024, f = (green > 0 ? count - 1 - i : i) < 2 ? P.green : P.seat;
    box(f, a, b, FLOOR + 0.4, FLOOR + 0.46, n * (W - 0.54), n * (W - 0.08));
    box(f, a, b, FLOOR + 0.46, FLOOR + 0.88, n * (W - 0.15), n * (W - 0.07));
  }
  box(P.under, x0 + 0.05, x1 - 0.05, FLOOR, FLOOR + 0.4, n * (W - 0.3), n * (W - 0.07));
  // A bent rail stands at each end.
  for (const x of [x0 - 0.03, x1 + 0.03]) { rod([x, FLOOR + 0.42, n * (W - 0.56)], [x, 3.12, n * (W - 0.56)], 0.018, P.rail); rod([x, FLOOR + 0.75, n * (W - 0.56)], [x, FLOOR + 0.75, n * (W - 0.1)], 0.016, P.rail); }
}

// The nose turns in from here.
// The front stands almost upright under the window, and leans back over it.
const CAB = 7.4, TIP = HALF - 0.35, PLAN = 2.7;
const face = (y: number) => TIP - (y > 1.75 ? 0.62 * ((y - 1.75) / (CROWN - 1.75)) ** 1.5 : 0.16 * ((1.75 - y) / 0.6) ** 1.6);
/** A curve that is low in the middle of the front and high at its sides. */
const smile = (mid: number, side: number) => (t: number) => mid + (side - mid) * (1 - Math.sin(Math.PI * t)) ** 1.15;
const CHIN = smile(1.5, BELT);
// The shares of the way round: the mask's edge, then the side window, then the middle one.
const EDGE = 0.105, SIDE = [0.168, 0.375], MID = 0.415;
/** Rounds a corner of the mask at the share t. */
const corner = (t: number) => Math.max(0, 1 - (Math.min(t, 1 - t) - EDGE) / 0.05) ** 2.4;
const LOWER = smile(1.68, 2.2), MASK = (t: number) => LOWER(t) + 0.26 * corner(t);
/** The top of the black mask. It follows the roof's arch. */
const BROW = (t: number) => 3.75 - 0.42 * Math.abs(Math.cos(Math.PI * t)) ** 2.2 - 0.14 * corner(t);

function nose() {
  const { spot, onFace, ahead } = BODY.nose(CAB, face, PLAN);
  type Curve = (t: number) => number;
  const level = (y: number): Curve => () => y;
  /** The skin from share a to share b, between two curves. A null paint is glass. */
  const sheet = (f: Finish | null, a: number, b: number, lo: Curve, hi: Curve, rows = 4, lift = 0, inside = false) => {
    const cols = Math.max(2, Math.round((b - a < 0.1 ? 110 : 56) * (b - a)));
    const g = skin(rows, cols, (r, c) => { const t = a + (b - a) * c / cols, y0 = lo(t); return spot(Math.PI * t, y0 + (Math.max(y0, hi(t)) - y0) * r / rows, lift); }, inside ? ahead.clone().negate() : ahead);
    if (f) part(g, f); else pane(g);
  };
  /** The same for both sides of the front. */
  const both = (f: Finish | null, a: number, b: number, lo: Curve, hi: Curve, rows = 4, lift = 0, inside = false) => { sheet(f, a, b, lo, hi, rows, lift, inside); sheet(f, 1 - b, 1 - a, lo, hi, rows, lift, inside); };
  // White lies under a green frame.
  sheet(P.white, 0, 1, level(FOOT), CHIN, 5);
  sheet(P.lime, EDGE, 1 - EDGE, CHIN, MASK, 2);
  both(P.lime, 0, EDGE, CHIN, level(CANT), 7);
  // The roof's front is green too.
  // It runs from the mask's top back to the arch of the body.
  part(skin(8, 56, (r, c) => {
    const t = c / 56, k = r / 8, [x, y, z] = spot(Math.PI * t, t > EDGE && t < 1 - EDGE ? Math.max(CANT, BROW(t)) : CANT, 0);
    const cos = Math.cos(Math.PI * t), side = Math.sign(cos) * Math.abs(cos) ** (2 / PLAN), high = CANT + (CROWN - CANT) * Math.sqrt(1 - side * side);
    return [x + (CAB - x) * k, y + (high - y) * Math.sin(k * Math.PI / 2), z + (W * side - z) * k];
  }, new Vector3(0.3, 1, 0)), P.lime);
  // The mask reaches past the cant rail in the middle only.
  both(P.lime, EDGE, 0.26, BROW, level(CANT), 1);
  // The black mask, with a window in the middle and one at each side.
  // A pillar's rows end on the rows of the windows beside it, so no gap shows.
  const step = (a: number, b: number): Curve => t => a + (b - a) * Math.min(1, Math.max(0, (Math.min(t, 1 - t) - SIDE[1]) / (MID - SIDE[1]))), low = step(2.36, 2.1), high = step(3.12, 3.2);
  for (const [a, b, glass] of [[EDGE, SIDE[0], false], [SIDE[0], SIDE[1], true], [SIDE[1], MID, false]] as const) {
    both(P.black, a, b, MASK, low, 3);
    both(glass ? null : P.black, a, b, low, high, 5);
    both(P.black, a, b, high, BROW, 3);
  }
  sheet(P.black, MID, 1 - MID, MASK, low, 3);
  sheet(null, MID, 1 - MID, low, high, 5);
  sheet(P.black, MID, 1 - MID, high, BROW, 3);
  // The pillars are black inside too.
  for (const [a, b] of [[EDGE + 0.04, SIDE[0]], [SIDE[1], MID]]) both(P.black, a, b, level(2), level(3.3), 3, -0.04, true);
  // The cabin's lining shows through the windows.
  both(P.lining, 0.01, EDGE + 0.04, level(FLOOR), level(3.3), 6, -0.05, true);
  part(patch(-0.52, 0.52, 3.34, 3.52, 0.02, onFace(0.012), ahead), P.skirt);
  part(patch(-0.24, 0.24, 3.4, 3.46, 0.01, onFace(0.018), ahead), P.sign);
  for (const n of SIDES) {
    // Seven bars of light lean out. They grow to the side.
    for (let i = 0; i < 7; i++) {
      const z = 0.62 + i * 0.094, foot = 1.79 + 0.034 * i + 0.0035 * i * i, high = 0.17 + 0.008 * i, wide = 0.009 + 0.0025 * i;
      const on = (a: number, y: number) => onFace(0.014)(a + n * (y - foot) * 0.3, y);
      part(patch(n * z - wide, n * z + wide, foot, foot + high, 0.008, on, ahead), P.head);
    }
    const dot = (z: number, y: number, r: number, f: Finish, lift: number) => part(patch(n * z - r, n * z + r, y - r, y + r, r * 0.98, onFace(lift), ahead), f);
    dot(0.47, 1.86, 0.062, P.head, 0.014);
    dot(0.33, 1.84, 0.035, P.tail, 0.014);
    shoulder(n);
  }
  // The wiper is parked beside the middle window.
  const [p, q] = [onFace(0.05)(-0.66, 3.25), onFace(0.05)(-0.7, 2.2)].map(v => new Vector3(...v)), way = q.clone().sub(p);
  part(new CylinderGeometry(0.012, 0.02, way.length(), 6).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize())).translate(...p.add(q).multiplyScalar(0.5).toArray()), P.rubber);
  // A white shelf stands under the windows.
  box(P.lining, 7.75, 8.35, FLOOR, 2.02, -1.12, 1.12);
  box(P.floor, CAB - 0.05, 8.4, FLOOR - 0.04, FLOOR, -1.25, 1.25);
  box(P.under, CAB - 0.2, 8.55, 1.0, FLOOR - 0.04, -1.1, 1.1);
  for (const n of SIDES) box(P.strip, CAB - 0.6, 8.0, 3.24, 3.26, n * 0.3, n * 0.45);
  // The coupler.
  box(P.under, 7.9, HALF + 0.02, 0.66, 0.84, -0.1, 0.1);
  part(new CylinderGeometry(0.19, 0.19, 0.2, 14).rotateZ(Math.PI / 2).translate(HALF + 0.06, 0.75, 0), P.unit);
  box(P.steel, HALF + 0.15, HALF + 0.19, 0.62, 0.9, -0.17, 0.17);
}
/** The white wedge under the mask at side n. It reaches out over a ribbed buffer. */
function shoulder(n: number) {
  // Each row is a cut: x, then z and y from the outer foot over the ridge to the inner foot.
  const low = 1.2, cuts = [
    [7.75, 1.455, low, 1.455, 1.62, 1.24, 1.8, 0.86, 1.62, 0.78, low],
    [8.45, 1.44, low, 1.425, 1.6, 1.2, 1.76, 0.8, 1.54, 0.72, low],
    [9.12, 1.36, low, 1.33, 1.3, 1.14, 1.42, 0.86, 1.34, 0.82, low],
    [HALF - 0.04, 1.33, low, 1.3, 1.24, 1.14, 1.33, 0.89, 1.27, 0.86, low],
  ];
  const out = [new Vector3(0, 0, n), new Vector3(0.2, 1, n * 0.4), new Vector3(0.2, 1, -n * 0.4), new Vector3(0, 0, -n)];
  for (let k = 0; k < 4; k++) part(skin(cuts.length - 1, 1, (r, c) => { const cut = cuts[r], i = 1 + 2 * (k + c); return [cut[0], cut[i + 1], n * cut[i]]; }, out[k]), P.white);
  const end = cuts[cuts.length - 1], tip = [0, 1, 2, 3, 4].map(i => [end[1 + 2 * i], end[2 + 2 * i]]);
  part(skin(1, 4, (r, c) => r ? [end[0], tip[c][1], n * tip[c][0]] : [end[0], low, n * (0.86 + 0.47 * (1 - c / 4))], new Vector3(1, 0, 0)), P.white);
  // The skirt turns the corner, and carries the ribs.
  box(P.skirt, CAB, HALF - 0.1, 0.98, low, n * 0.84, n * 1.36);
  box(P.unit, HALF - 0.12, HALF - 0.02, 0.92, low + 0.02, n * 0.86, n * 1.32);
  for (let i = 0; i < 4; i++) box(P.under, HALF - 0.1, HALF + 0.05, 0.95 + i * 0.07, 0.98 + i * 0.07, n * 0.87, n * 1.31);
}

/** The body behind the nose, with its doors, its cabin and its wheels. */
function shell() {
  BODY.vault(-HALF, CAB, P.roof);
  for (const n of SIDES) {
    wall(n, -HALF, CAB, { w: W, foot: FOOT, sill: BELT, head: HEAD, cant: CANT, floor: FLOOR, low: P.white, band: P.grey, high: P.pine, lining: P.lining }, DOORS, DOOR, PANES);
    for (const o of PANES) rubber(n, W, o);
    for (const x of DOORS) door(n, x);
    // The thin green line stops at each door.
    const ends = [CAB, ...DOORS.flatMap(x => [x + DOOR + 0.03, x - DOOR - 0.03]), -HALF];
    for (let i = 0; i < ends.length; i += 2) box(P.lime, ends[i + 1], ends[i], LINE[0], LINE[1], n * (W - 0.01), n * (W + 0.005));
    // The frame's green leans back on the side.
    part(flat(new Shape().moveTo(CAB - 0.02, BELT).lineTo(CAB + 0.01, BELT).lineTo(CAB + 0.01, CANT).lineTo(CAB - 0.55, CANT).lineTo(CAB - 0.52, HEAD).lineTo(CAB - 0.4, HEAD).closePath() as Shape, n * (W + 0.006)), P.lime);
    box(P.skirt, -HALF, CAB + 0.02, 1.04, FOOT, n * (W - 0.1), n * (W - 0.012));
    // A pale edge ends the roof.
    box(P.white, -HALF, CAB, CANT - 0.02, CANT + 0.035, n * (W - 0.03), n * (W + 0.018));
    for (const x of DOORS) if (x < 5.6) box(P.black, x + 1.0, x + 1.12, HEAD + 0.02, CANT - 0.04, n * (W - 0.01), n * (W + 0.006));
    // The lamps and the grab rail run along the cabin.
    box(P.strip, -HALF + 0.4, CAB - 0.3, 3.2, 3.22, n * 0.66, n * 0.8);
    box(P.rail, -HALF + 0.4, CAB - 0.3, 3.0, 3.03, n * 0.6, n * 0.63);
    for (let x = -8; x < 6.4; x += 0.8) box(P.green, x - 0.045, x + 0.045, 2.8, 2.98, n * 0.61, n * 0.625);
    box(P.floor, -HALF + 0.05, CAB, FLOOR - 0.04, FLOOR, n * 0.62, n * (W - 0.05));
  }
  box(P.aisle, -HALF + 0.05, CAB, FLOOR - 0.04, FLOOR + 0.002, -0.62, 0.62);
  box(P.under, -HALF + 0.05, CAB, 1.0, FLOOR - 0.04, 0.04 - W, W - 0.04);
  box(P.lining, -HALF + 0.05, CAB + 0.4, 3.3, 3.33, 0.08 - W, W - 0.08);
  // Benches stand under the windows.
  // On one side a rail to lean on takes half of the space.
  for (const n of SIDES) for (const [a, b] of [[0.65, 4.55], [-5.55, -1.65]]) {
    if (n > 0) bench(n, a, b, 1);
    else {
      bench(n, a + 1.75, b, 1);
      box(P.seat, a, a + 1.55, FLOOR + 0.62, FLOOR + 0.86, n * (W - 0.22), n * (W - 0.07));
      rod([a, FLOOR + 0.98, n * (W - 0.2)], [a + 1.55, FLOOR + 0.98, n * (W - 0.2)], 0.018, P.green);
    }
  }
  for (const n of SIDES) box(P.lining, -HALF + 0.06, -7.95, FLOOR, 3.3, n * 0.85, n * (W - 0.06));
  bellows(BODY.outline(), [0.78, FLOOR, 3.16], [1.1, 1.02, 3.42], -HALF, -1, gap / 2, 3, P.grey, P.rubber);
  box(P.floor, -HALF, -HALF - gap / 2, FLOOR - 0.06, FLOOR, -0.78, 0.78);
  // The boxes under the floor.
  for (const [a, b, n, f] of [[-3.9, -2.3, 1, P.unit], [-2.1, -0.2, 1, P.under], [0.1, 1.4, 1, P.unit], [1.6, 3.9, 1, P.under], [-3.9, -1.2, -1, P.under], [-0.9, 1.2, -1, P.unit], [1.5, 3.8, -1, P.unit]] as const) box(f, a, b, 0.36, 1.0, n * 0.35, n * 1.26);
  under(() => { for (const x of bogies!) truck(x, { axle: 1.15, r: 0.42, top: 1.0 }); });
  // Two flat coolers stand on the roof.
  for (const x of [4.3, -6.9]) {
    pod(x - 1.15, x + 1.15, 0.7, CROWN - 0.1, 0.13, P.roof);
    for (const d of SIDES) part(new CylinderGeometry(0.33, 0.33, 0.012, 20).translate(x + d * 0.52, CROWN + 0.035, 0), P.under);
  }
  for (const n of SIDES) box(P.unit, 6.95, 7.1, 3.78, 3.9, n * 0.5, n * 0.62);
}
/** The car with the pantograph. */
export function lightCab(wire = WIRE) {
  shell();
  nose();
  pantograph(-2.7, CROWN - 0.06, wire);
}
/** The other car of the pair. It has a box on its roof in place of the pantograph. */
export function lightMate() {
  shell();
  nose();
  pod(-3.6, -1.9, 0.55, CROWN - 0.06, 0.16, P.unit);
}
