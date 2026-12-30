// The North American city buses at true size: a trolleybus of 12.5 m, a bendy one of 18.5 m, and a bendy bus with no poles.
// x runs along the bus, y is height over the road, the doors are at +z.
// The front body has x 0 between its axles. The rear body has x 0 halfway from the joint to its axle.
import { CylinderGeometry, Path, Shape, TorusGeometry, Vector3 } from 'three';
import { rubber, wall } from './carriage.js';
import type { Window } from './carriage.js';
import { bellows, clear, hull, pod, steps } from './hull.js';
import { box, finish, flat, onRoad, pane, part, patch, push, round, skin } from './kit.js';
import type { Finish } from './kit.js';
import { rod } from './panto.js';
import { COACH } from './sizes.js';

const P = {
  silver: finish(0x94999d, 0.42, 0.3), blue: finish(0x0f3da6, 0.3), yellow: finish(0xe0a100, 0.4), black: finish(0x0a0c0d, 0.16), cove: finish(0x858a8d, 0.45, 0.25), unit: finish(0x6b7073, 0.6, 0.2), under: finish(0x1a1c1d, 0.85),
  tyre: finish(0x121314, 0.92), rim: finish(0xa4a7a7, 0.35, 0.7), hub: finish(0x4a4c4d, 0.5, 0.6), rubber: finish(0x8b8a86, 0.85), bar: finish(0x8f9396, 0.35, 0.7),
  lining: finish(0xc3c6c3, 0.6, 0, 0.4), floor: finish(0x474d52, 0.75, 0, 0.5), seat: finish(0x243f74, 0.7, 0, 0.6), pole: finish(0xd8a21a, 0.35, 0.1, 0.7),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 1), tail: finish(0xd01a10, 0.4, 0, 0, 0.6), sign: finish(0x9c3b10, 0.5, 0, 0, 0.45), amber: finish(0xc0701a, 0.4, 0, 0, 0.3),
  boom: finish(0xb39a4e, 0.5), steel: finish(0x34383a, 0.65, 0.4),
};
const SIDES = [-1, 1], UP = new Vector3(0, 1, 0), W = COACH.wide / 2, FLOOR = COACH.floor;
const FOOT = 0.27, CANT = 2.66, CROWN = 2.98, BELT = 1.25, SILL = 1.3, HEAD = 2.52, WHEEL = 0.49, ARCH = 0.57, DOOR = 0.56;
const BODY = hull(W, FOOT, CANT, CROWN, 2.4, 0.1);
/** The look of one bus: its roof, and the rear end of the blue on its side at a height. */
interface Look { cove: Finish; edge: (y: number) => number }

/** Points of a line through knots, with a soft bend at each one. */
function soft(knots: readonly (readonly [number, number])[], x: number) {
  const i = Math.max(1, knots.findIndex(k => k[0] <= x)), [a, b] = [knots[i - 1], knots[i]], t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t);
}
/** The shroud on the roof. knots run from front to rear: x, then the height over the roof. */
function shroud(knots: readonly (readonly [number, number])[], f: Finish, half = 1.12) {
  const x0 = knots[0][0], x1 = knots[knots.length - 1][0], rows = Math.ceil((x0 - x1) / 0.22), cols = 16;
  part(skin(rows, cols, (r, c) => { const x = x0 + (x1 - x0) * r / rows, t = 2 * c / cols - 1; return [x, 2.76 + (0.18 + soft(knots, x)) * (1 - Math.abs(t) ** 5) ** 0.3, half * t]; }, UP), f);
}

/** The front end. front is the bumper's x. */
function nose(front: number, { cove }: Look) {
  const face = (y: number) => front - (y > SILL ? 0.36 * ((y - SILL) / (CROWN - SILL)) ** 1.5 : 0.04 * (SILL - y));
  const { wrap, between, line, onFace, ahead } = BODY.nose(front - 0.62, face, 5), glass = steps(SILL, 2.42, 7);
  // The yellow line falls from the sides to the middle, with the blue under it.
  const dip = (t: number) => BELT + 0.025 - 0.31 * Math.sqrt(1 - Math.min(1, Math.abs(Math.cos(Math.PI * t)) ** 0.4 / 0.95));
  wrap(steps(FOOT, 0.6, 3), P.blue);
  between(() => 0.6, dip, 5, P.blue);
  between(dip, () => SILL, 4, P.black);
  line(dip, 0.055, P.yellow, 0.008);
  wrap(steps(0.3, 0.62, 3), P.black, 0.05, 0.95, 0.05);
  for (const [a, b] of [[0, 0.11], [0.494, 0.506], [0.89, 1]]) wrap(glass, P.black, a, b, 0.004);
  wrap(glass, null, 0.11, 0.494);
  wrap(glass, null, 0.506, 0.89);
  wrap(steps(2.42, CANT, 3), P.black);
  wrap(BODY.roof(), cove);
  part(patch(-0.86, 0.86, 2.45, 2.65, 0.03, onFace(0.012), ahead), P.sign);
  for (const z of [-0.98, -0.2, 0, 0.2, 0.98]) part(patch(z - 0.06, z + 0.06, 2.735, 2.775, 0.015, onFace(0.03), ahead), P.amber);
  for (const n of SIDES) {
    const lamp = (z: number, y: number, r: number, f: Finish, lift = 0.012) => part(patch(n * z - r, n * z + r, y - r, y + r, r * 0.98, onFace(lift), ahead), f);
    for (const z of [0.76, 0.94]) { lamp(z, 0.82, 0.085, P.bar); lamp(z, 0.82, 0.065, P.head, 0.02); }
    lamp(1.09, 0.83, 0.05, P.amber);
    // A mirror hangs from an arm at each top corner.
    rod([front - 0.4, 2.44, n * 1.2], [front + 0.04, 2.34, n * 1.36], 0.028, P.black);
    rod([front + 0.04, 2.34, n * 1.36], [front + 0.04, 2.14, n * 1.36], 0.028, P.black);
    part(push(round(new Shape(), -0.12, 0.12, 1.66, 2.18, 0.05), -0.05, 0.1).rotateY(Math.PI / 2).translate(front + 0.04, 0, n * 1.36), P.black);
    // The wiper stands on its window.
    const [p, q] = [onFace(0.03)(n * 0.12, 1.32), onFace(0.04)(n * 0.62, 2.12)];
    rod(p, q, 0.012, P.black);
    // The rack for two bicycles is folded up.
    for (const y of [0.74, 1.12]) rod([front + 0.16, y, 0], [front + 0.16, y, n * 0.78], 0.02, P.bar);
    for (const z of [0.22, 0.74]) rod([front + 0.16, 0.5, n * z], [front + 0.16, 1.12, n * z], 0.018, P.bar);
    rod([front, 0.46, n * 0.22], [front + 0.16, 0.5, n * 0.22], 0.024, P.bar);
  }
  // The driver's place: the dash, the wheel, the seat and the wall behind it.
  box(P.under, front - 0.72, front - 0.3, FLOOR, 1.16, -1.12, 1.05);
  part(new TorusGeometry(0.24, 0.018, 6, 24).rotateY(Math.PI / 2).rotateZ(-0.8).translate(front - 0.86, 1.26, -0.66), P.black);
  box(P.seat, front - 1.72, front - 1.26, 0.84, 0.94, -0.92, -0.42);
  box(P.seat, front - 1.8, front - 1.7, 0.94, 1.62, -0.92, -0.42);
  box(P.black, front - 2.05, front - 2.01, FLOOR, 2, -1.22, -0.3);
}

/** The rear end, with the engine behind its last wall. x is the bumper. */
function tail(x: number, { cove }: Look) {
  const { wrap, onFace, ahead } = BODY.nose(x + 0.24, y => x + (y > SILL ? 0.06 * (y - SILL) : 0), 6), on = (z0: number, z1: number, y0: number, y1: number, r: number, f: Finish, lift = 0.012) => part(patch(z0, z1, y0, y1, r, onFace(lift), ahead), f);
  wrap(steps(FOOT, CANT, 6), P.silver);
  wrap(BODY.roof(), cove);
  wrap(steps(0.36, 0.62, 3), P.black, 0.03, 0.97, 0.06);
  on(-0.98, 0.98, 1.55, 2.56, 0.1, P.black);
  on(0.3, 0.76, 2.2, 2.42, 0.02, P.sign, 0.02);
  on(-0.78, 0.78, 0.7, 1.4, 0.04, P.unit);
  for (let y = 0.8; y < 1.32; y += 0.1) on(-0.7, 0.7, y, y + 0.03, 0.01, P.under, 0.02);
  for (const n of SIDES) {
    // Four round lamps stand over each other at each corner.
    ([[0.78, P.amber], [0.98, P.tail], [1.18, P.tail], [1.38, P.amber]] as const).forEach(([y, f]) => on(n * 1.02 - 0.075, n * 1.02 + 0.075, y - 0.075, y + 0.075, 0.073, f, 0.015));
    on(n * 0.85 - 0.05, n * 0.85 + 0.05, 2.73, 2.77, 0.015, P.tail, 0.03);
  }
  box(P.lining, x + 0.24, x + 1.1, FLOOR, 1.5, 0.4 - W, W - 0.4);
}

/** The lower side from a to b, clear of the wheels. from gives the front end's own line, for the blue. */
function panel(a: number, b: number, axles: number[], from?: (y: number) => number) {
  const s = new Shape(), low = Math.asin((WHEEL - FOOT) / ARCH), start = (y: number) => from ? Math.min(b, Math.max(a, from(y))) : a;
  s.moveTo(start(FOOT), FOOT);
  for (const x of [...axles].sort((p, q) => p - q)) if (x - ARCH > start(FOOT) && x < b) s.lineTo(x - ARCH * Math.cos(low), FOOT).absarc(x, WHEEL, ARCH, Math.PI + low, -low, true);
  s.lineTo(b, FOOT).lineTo(b, BELT);
  if (from) for (let i = 8; i > 0; i--) s.lineTo(start(FOOT + (BELT - FOOT) * i / 8), FOOT + (BELT - FOOT) * i / 8); else s.lineTo(a, BELT);
  s.closePath();
  return s;
}
/** Two leaves of a door at x. They swing in. */
function door(x: number, f: Finish) {
  box(P.under, x - DOOR, x + DOOR, FOOT, FLOOR + 0.01, W - 0.06, W);
  for (const d of SIDES) {
    const a = d < 0 ? x - DOOR + 0.01 : x + 0.006, b = d < 0 ? x - 0.006 : x + DOOR - 0.01, hinge: [number, number, number] = [d * 2, x + d * DOOR, W];
    const leaf = round(new Shape(), a, b, FLOOR + 0.02, HEAD - 0.01, 0.03), hole = [a + 0.07, b - 0.07, FLOOR + 0.16, HEAD - 0.12, 0.06] as const;
    leaf.holes.push(round(new Path(), ...hole));
    part(push(leaf, W - 0.035, 0.035), f, hinge);
    pane(flat(round(new Shape(), ...hole), W - 0.012), hinge);
    part(new CylinderGeometry(0.018, 0.018, 2.05, 8).translate(x + d * (DOOR + 0.08), FLOOR + 1.04, 0.62), P.pole);
  }
}
function wheel(x: number, n: number, twin: boolean) {
  const turn = (r: number, w: number, z: number, f: Finish) => part(new CylinderGeometry(r, r, w, 28).rotateX(Math.PI / 2).translate(x, WHEEL, n * z), f), mid = W - 0.2;
  onRoad(() => {
    turn(WHEEL, twin ? 0.6 : 0.29, twin ? mid - 0.155 : mid, P.tyre);
    turn(0.3, 0.3, mid + 0.002, P.rim);
    turn(0.19, 0.305, mid + 0.002, P.hub);
    turn(0.1, 0.35, mid + 0.002, P.rim);
  });
  const arch = new Shape();
  arch.absarc(0, 0, ARCH + 0.03, 0, Math.PI, false);
  arch.absarc(0, 0, ARCH, Math.PI, 0, true);
  part(push(arch, n > 0 ? 0.6 : 0.03 - W, W - 0.63, 5).translate(x, WHEEL, 0), P.under);
  box(P.under, x - ARCH, x + ARCH, FOOT, WHEEL + ARCH, n * 0.57, n * 0.6);
}

/** What a body has between its ends. rows holds the seats, and dark the side's end with no window. */
interface Plan { x0: number; x1: number; axles: number[]; twin: number[]; doors: number[]; rows: number[]; dark?: number }
function shell({ x0, x1, axles, twin, doors, rows, dark = x0 }: Plan, { cove, edge }: Look, first = false) {
  for (const n of SIDES) {
    const own = n > 0 ? doors : [];
    // Windows of about 1.4 m stand in a row between the doors.
    const windows = clear(Math.max(x0, dark), x1, own, DOOR).flatMap(([a, b]): Window[] => { const k = b - a < 0.45 ? 0 : Math.max(1, Math.round((b - a) / 1.45)), step = (b - a) / k; return Array.from({ length: k }, (_, i) => [a + (i + 0.5) * step, step / 2 - 0.06, SILL + 0.13, HEAD - 0.1]); });
    wall(n, x0, x1, { w: W, foot: BELT, sill: SILL, head: HEAD, cant: CANT, floor: WHEEL + ARCH + 0.03, low: P.yellow, band: P.black, high: cove, lining: P.lining }, own, DOOR, windows);
    for (const o of windows) {
      rubber(n, W, o);
      // A bar parts the top of the window, which opens.
      if (o[1] > 0.4) box(P.black, o[0] - o[1], o[0] + o[1], 2.1, 2.13, n * (W - 0.03), n * (W - 0.004));
    }
    for (const [a, b] of clear(x0, x1, own, DOOR)) {
      part(push(panel(a, b, axles), n > 0 ? W - 0.04 : -W, 0.04, 5), P.silver);
      box(P.blue, a, b, BELT - 0.06, BELT, n * (W - 0.02), n * (W + 0.004));
      if (b > edge(BELT) + 0.02) part(push(panel(a, b, axles, edge), n > 0 ? W : -W - 0.004, 0.004, 5), P.blue);
    }
    for (const x of own) door(x, first && x === own[0] ? P.blue : P.black);
    for (const x of axles) wheel(x, n, twin.includes(x));
    for (let y = 1.6; dark > x0 && y < 2.3; y += 0.1) box(P.unit, x0 + 0.25, dark - 0.25, y, y + 0.03, n * (W - 0.02), n * (W + 0.006));
    for (const [a, b] of clear(x0, x1, axles, ARCH)) box(P.floor, a, b, FOOT + 0.02, FLOOR, n * 0.57, n * (W - 0.06));
    box(P.strip, x0 + 0.4, x1 - 0.4, HEAD - 0.04, HEAD - 0.02, n * 0.5, n * 0.62);
    part(new CylinderGeometry(0.016, 0.016, x1 - x0 - 0.8, 6).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, 2.16, n * 0.42), P.pole);
    for (const x of rows) {
      if (own.some(d => Math.abs(d - x) < DOOR + 0.35)) continue;
      box(P.seat, x - 0.22, x + 0.22, 0.8, 0.88, n * 0.42, n * 1.18);
      box(P.seat, x - 0.28, x - 0.2, 0.88, 1.46, n * 0.42, n * 1.18);
      box(P.floor, x - 0.18, x + 0.1, FLOOR, 0.8, n * 0.6, n * 1.1);
    }
  }
  box(P.floor, x0, x1, FOOT + 0.02, FLOOR, -0.57, 0.57);
  box(P.under, x0, x1, 0.22, FOOT + 0.02, -0.57, 0.57);
  box(P.lining, x0, x1, HEAD - 0.02, HEAD, 0.05 - W, W - 0.05);
  BODY.vault(x0, x1, cove);
}
/** Half of the bellows, from the end wall at x. d is the way to the joint. */
function joint(x: number, d: number) {
  bellows(BODY.outline(), [0.8, FLOOR, 2.4], [W - 0.05, 0.32, 2.92], x, d, COACH.fold, 7, P.black, P.rubber);
  box(P.floor, x, x + d * COACH.fold, FOOT, FLOOR + 0.005, -0.8, 0.8);
}
/** The foot of the two poles on the roof at x. */
function foot(x: number) {
  pod(x - 0.55, x + 0.75, 0.62, 3.06, 0.14, P.unit);
  for (const n of SIDES) {
    box(P.steel, x - 0.5, x + 0.7, 3.2, 3.26, n * 0.5, n * 0.56);
    part(new CylinderGeometry(0.09, 0.11, COACH.pole.pivot - 3.2, 12).translate(x, (COACH.pole.pivot + 3.2) / 2, n * COACH.pole.apart), P.steel);
  }
  for (const u of [-0.5, 0.64]) box(P.steel, x + u, x + u + 0.06, 3.2, 3.26, -0.56, 0.56);
}
/** The rail over the rear that holds the poles down. */
function hooks(x: number) {
  for (const n of SIDES) box(P.steel, x - 0.03, x + 0.03, 2.92, 3.26, n * 0.8, n * 0.84);
  box(P.steel, x - 0.03, x + 0.03, 3.22, 3.28, -0.95, 0.95);
}

const { first: FIRST, solo, bendy, pole } = COACH, ROWS = [2.4, 1.55, 0.7, -0.15, -1, -1.85];
/** The front body's x of a point behind the bumper. */
const at = (second: number, d: number) => (FIRST + second) / 2 - d;
const city = (axle: number): Look => ({ cove: P.cove, edge: y => axle - 1.05 - 0.55 * (y - FOOT) });
/** The blue of the fast bus sweeps back under the windows. */
const fast = (axle: number): Look => ({ cove: P.blue, edge: y => axle - 0.75 - 4.4 * ((y - FOOT) / (BELT - FOOT)) ** 2.6 });
/** The rear body wears no blue but its line. */
const plain = (cove: Finish): Look => ({ cove, edge: () => Infinity });

/** The trolleybus. Its poles are a body of their own. */
export function coach() {
  const front = at(solo.second, 0), end = front - solo.long, axle = (solo.second - FIRST) / 2, look = city(axle);
  shell({ x0: end + 0.24, x1: front - 0.62, axles: [axle, -axle], twin: [-axle], doors: solo.doors.map(d => front - d), rows: [...ROWS, -2.7, -4.3, -5.1], dark: end + 1.5 }, look, true);
  nose(front, look);
  tail(end, look);
  const base = front - solo.pole;
  shroud([[front - 0.75, 0], [front - 2.3, 0.4], [base + 1.7, 0.4], [base + 0.85, 0.14], [base - 0.8, 0.14], [base - 1.4, 0.24], [end + 1.2, 0.24], [end + 0.5, 0]], P.cove);
  foot(base);
  hooks(end + 0.45);
}
function bendyFront(look: Look, high: number) {
  const front = at(bendy.second, 0), axle = (bendy.second - FIRST) / 2, x0 = front - bendy.joint + COACH.fold;
  shell({ x0, x1: front - 0.62, axles: [axle, -axle], twin: [], doors: bendy.doors.slice(0, 2).map(d => front - d), rows: [...ROWS, -3.6] }, look, true);
  nose(front, look);
  joint(x0, -1);
  shroud([[front - 0.75, 0], [front - 2.3, high], [x0 + 1.3, high], [x0 + 0.1, 0.02]], look.cove);
}
/** Its x 0 is halfway from the joint to its axle. */
function bendyRear(look: Look, poles: boolean) {
  const mid = (bendy.joint + bendy.last) / 2, half = (bendy.last - bendy.joint) / 2, end = mid - bendy.long, x1 = half - COACH.fold, base = mid - bendy.pole;
  shell({ x0: end + 0.24, x1, axles: [-half], twin: [-half], doors: bendy.doors.slice(2).map(d => mid - d), rows: [1.4, 0.5, -0.4, -1.3, -3.6, -4.4], dark: end + 1.4 }, look);
  joint(x1, 1);
  tail(end, look);
  if (poles) {
    shroud([[x1 - 0.05, 0.02], [x1 - 0.4, 0.14], [base - 0.8, 0.14], [base - 1.5, 0.26], [end + 1.2, 0.26], [end + 0.5, 0]], look.cove);
    foot(base);
    hooks(end + 0.45);
  } else {
    shroud([[x1 - 0.05, 0.02], [x1 - 1, 0.3], [end + 1.8, 0.3], [end + 0.5, 0.05]], look.cove);
    pod(end + 2, end + 3.4, 0.7, 3.2, 0.09, P.under);
  }
}
const FRONT_AXLE = (bendy.second - FIRST) / 2;
/** The front body of the bendy trolleybus. */
export const coachFront = () => bendyFront(city(FRONT_AXLE), 0.36);
/** The rear body of the bendy trolleybus. Its poles are a body of their own. */
export const coachRear = () => bendyRear(plain(P.cove), true);
/** The front body of the fast bendy bus, which needs no wire. */
export const rapidFront = () => bendyFront(fast(FRONT_AXLE), 0.36);
/** The rear body of the fast bendy bus. */
export const rapidRear = () => bendyRear(plain(P.blue), false);

/** The two poles, for all trolleybuses. x 0 is their foot. They lean back to a wire at this height over the road. */
export function trolleyPoles(wire = COACH.pole.wire) {
  const { long, apart, pivot } = pole, rise = wire - pivot, back = Math.sqrt(long * long - rise * rise), on = (t: number, z: number): [number, number, number] => [-back * t, pivot + rise * t, z];
  for (const n of SIDES) {
    const z = n * apart;
    rod(on(-0.05, z), on(0.3, z), 0.042, P.steel);
    rod(on(0.3, z), on(0.99, z), 0.027, P.boom);
    // The springs that push the pole up.
    for (const d of SIDES) rod([0.45, pivot - 0.12, z + d * 0.07], on(0.14, z + d * 0.05), 0.03, P.steel);
    // The shoe runs along the wire.
    box(P.steel, -back - 0.07, -back + 0.07, wire - 0.09, wire - 0.015, z - 0.03, z + 0.03);
  }
}
