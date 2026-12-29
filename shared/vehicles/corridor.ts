// A North American intercity train at true size.
// A diesel locomotive is 21.79 m long, a coach 25.91 m, with their couplers.
// x runs along a car, y is height over the rails.
// The locomotive and the coach with a cab have one front, at +x.
import { BoxGeometry, CylinderGeometry, Path, Shape, Vector3 } from 'three';
import { rubber, truck, wall } from './carriage.js';
import type { Wall, Window } from './carriage.js';
import { across, bellows, hull, pod, steps } from './hull.js';
import { box, finish, flat, pane, part, patch, push, round, skin, under } from './kit.js';
import type { Finish, Leaf } from './kit.js';
import { rod } from './panto.js';
import { TRAINS } from './sizes.js';

const P = {
  silver: finish(0x9b9fa4, 0.34, 0.25), slate: finish(0x34383f, 0.32, 0.15), dark: finish(0x1f2224, 0.28, 0.1), yellow: finish(0xdca010, 0.34), black: finish(0x0b0d0f, 0.12), hood: finish(0x15171a, 0.4), roof: finish(0x8c9196, 0.42, 0.4), rib: finish(0x6f7479, 0.45, 0.4),
  under: finish(0x212527, 0.78, 0.25), frame: finish(0x34383a, 0.65, 0.4), steel: finish(0x8f9396, 0.45, 0.3), grille: finish(0x111315, 0.7, 0.2), rubber: finish(0x121314, 0.9), rust: finish(0x4a3428, 0.8, 0.2), rail: finish(0xb9bdbd, 0.35, 0.3),
  lining: finish(0xcbccc8, 0.55, 0, 0.4), floor: finish(0x4a4e54, 0.8, 0, 0.5), seat: finish(0x3a3f47, 0.7, 0, 0.6), rest: finish(0xc79a1c, 0.6, 0, 0.6),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3), lens: finish(0x2a2d30, 0.12),
};
type Point = [number, number];
const { cars: [LOCO, COACH], gap, floor: FLOOR } = TRAINS.corridor, SIDES = [-1, 1];
/** A flat patch of paint on the side at n, w from the middle. */
const paint = (f: Finish, n: number, w: number, line: Point[]) => {
  const s = new Shape().moveTo(...line[0]);
  for (const p of line.slice(1)) s.lineTo(...p);
  part(flat(s.closePath() as Shape, n * w), f);
};

// ---- The front ----
const NOSE = 2.5, PLAN = 2.5, BROW = 3.85, SILL = 2.5, HOOD = 1.38;
/** The front of a body: its hull, half its width, its cant rail, its crown and its tip. */
interface Front { body: ReturnType<typeof hull>; w: number; foot: number; cant: number; crown: number; bend: number; tip: number }
/** A tall front that curves back into the roof. */
function front({ body, w, foot, cant, crown, bend, tip }: Front) {
  const cab = tip - NOSE, face = (y: number) => tip - (y > 1.2 ? 1.85 * ((y - 1.2) / 3) ** 2 : 0.12 * (1.2 - y) ** 2);
  const { wrap, spot, onFace, share, ahead } = body.nose(cab, face, PLAN);
  const mix = (a: number, b: number, y0: number, y1: number) => (y: number) => a + (b - a) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  /** One band on both sides of the front, between two distances from the middle. */
  const both = (ys: number[], f: Finish | null, outer: (y: number) => number, inner: (y: number) => number, lift = 0) => {
    const a = (y: number) => share(outer(y), y), b = (y: number) => share(inner(y), y);
    wrap(ys, f, a, b, lift);
    wrap(ys, f, y => 1 - b(y), y => 1 - a(y), lift);
  };
  /** One band across the middle. */
  const mid = (ys: number[], f: Finish | null, half: (y: number) => number, lift = 0) => wrap(ys, f, y => share(half(y), y), y => 1 - share(half(y), y), lift);
  const edge = () => 9, hood = mix(0.74, 0.98, HOOD, SILL), screen = mix(1.0, 0.86, SILL, BROW), stripe = mix(1.4, 1.3, SILL, BROW);
  const low = steps(foot, HOOD, 3), nose = steps(HOOD, SILL, 7), high = [...steps(SILL, cant, 6), BROW];
  both(low, P.silver, edge, () => 0.74);
  mid(low, P.under, () => 0.76, -0.16);
  both(nose, P.silver, edge, hood);
  mid(nose, P.hood, hood);
  both(high, P.silver, edge, stripe);
  both(high, P.yellow, stripe, screen);
  // The windscreen: two panes in a black field.
  const pane0 = 2.8, pane1 = 3.64, glass = mix(0.88, 0.77, pane0, pane1), bar = () => 0.035, rows = steps(pane0, pane1, 5);
  mid([SILL, 2.6, 2.7, pane0], P.black, screen);
  mid([pane1, cant, BROW], P.black, screen);
  both(rows, P.black, screen, glass);
  both(rows, null, glass, bar);
  mid(rows, P.black, bar);
  // The roof runs back from the brow. A line on it keeps its distance from the middle.
  const edges = body.wide(BROW), top = (z: number) => cant + (crown - cant) * Math.max(0, 1 - Math.min(1, Math.abs(z) / w) ** bend) ** (1 / bend);
  const hoodOf = (f: Finish, z0: number, z1: number) => {
    const cols = Math.max(4, Math.round(Math.abs(z1 - z0) / 0.09));
    part(skin(7, cols, (r, c) => {
      const z = z0 + (z1 - z0) * c / cols, k = r / 7, [x, y] = spot(Math.PI * share(z, BROW), BROW, 0);
      return [x + (cab - x) * k, y + (top(z) - y) * Math.sin(k * Math.PI / 2), z];
    }, new Vector3(0.4, 1, 0)), f);
  };
  hoodOf(P.hood, -0.86, 0.86);
  for (const n of SIDES) { hoodOf(P.yellow, n * 0.86, n * 1.3); hoodOf(P.silver, n * 1.3, n * edges); }
  const dot = (z: number, y: number, r: number, f: Finish, lift: number) => part(patch(z - r, z + r, y - r, y + r, r * 0.98, onFace(lift), ahead), f);
  // Three lamps stand in a triangle under the glass.
  for (const [z, y] of [[-0.2, 2.64], [0.2, 2.64], [0, 2.3]]) { dot(z, y, 0.125, P.lens, 0.012); dot(z, y, 0.085, P.head, 0.022); }
  for (const n of SIDES) {
    // The lamps at the side stand under one leaning cover.
    const ys = steps(1.62, 2.46, 7), cover = (y: number) => 0.84 + 0.54 * Math.sin(Math.min(1, (y - 1.62) / 0.62) * Math.PI / 2);
    const a = (y: number) => share(cover(y), y), b = (y: number) => share(hood(y) + 0.015, y);
    if (n > 0) wrap(ys, P.lens, a, b, 0.012); else wrap(ys, P.lens, y => 1 - b(y), y => 1 - a(y), 0.012);
    dot(n * 1.13, 2.27, 0.1, P.head, 0.045);
    dot(n * 1.04, 2.02, 0.085, P.tail, 0.035);
    // A wiper on each pane.
    const [p, q] = [onFace(0.05)(n * 0.3, 2.72), onFace(0.06)(n * 0.12, 3.5)];
    rod(p, q, 0.014, P.rubber);
    rod(onFace(0.06)(n * 0.24, 3.12), onFace(0.06)(n * 0.08, 3.0), 0.01, P.rubber);
    // The mirror, and the rails by the steps.
    box(P.rail, cab - 0.72, cab - 0.56, 2.72, 3.42, n * (w + 0.1), n * (w + 0.2));
    for (const y of [1.3, 1.95]) rod([cab - 0.1, y, n * (w + 0.05)], [cab - 0.62, y, n * (w + 0.05)], 0.014, P.rail);
    // The side window lies in a black arch.
    paint(P.black, n, w + 0.008, [[cab, SILL], [cab, 2.78], [cab - 0.3, 3.2], [cab - 0.7, 3.5], [cab - 1.2, 3.64], [cab - 1.95, 3.68], [cab - 1.95, SILL]]);
    pane(flat(round(new Shape(), cab - 1.42, cab - 0.5, 2.7, 3.4, 0.09), n * (w + 0.014)));
    // A pale stroke leans back from the grey of the front.
    paint(P.silver, n, w + 0.006, [[cab + 0.01, 1.2], [cab - 0.35, 1.32], [cab - 0.8, 1.52], [cab - 1.9, 2.05], [cab - 2.6, 2.5], [cab - 3.0, 2.85], [cab - 3.85, 3.7], [cab - 3.62, 3.7], [cab - 2.85, 2.93], [cab - 2.5, 2.66], [cab - 2.1, SILL], [cab + 0.01, SILL]]);
    paint(P.black, n, w + 0.008, [[cab - 2.02, SILL + 0.02], [cab - 2.02, 3.68], [cab - 3.6, 3.68], [cab - 2.83, 2.92], [cab - 2.48, 2.66]]);
    box(P.grille, cab - 1.995, cab - 1.975, foot, 3.68, n * (w - 0.01), n * (w + 0.007));
  }
  // The coupler hangs in the opening.
  box(P.rust, tip - 0.6, tip + 0.02, 0.8, 1.04, -0.12, 0.12);
  box(P.rust, tip - 0.02, tip + 0.2, 0.74, 1.12, -0.21, 0.21);
  rod([tip - 0.1, 1.33, -0.72], [tip - 0.1, 1.33, 0.72], 0.022, P.rail);
  // The apron, and the steel plough under it.
  both([0.66, 0.84, foot], P.slate, edge, () => 0.62, -0.04);
  wrap([0.4, 0.53, 0.66], P.slate, 0, 1, -0.04);
  mid([0.17, 0.42], P.steel, () => 1.12, -0.02);
  box(P.under, cab, tip - 0.2, 0.5, 0.9, -0.7, 0.7);
  // The cab behind the glass.
  box(P.under, cab, tip - 1.1, 1.42, 1.5, -1.1, 1.1);
  box(P.hood, tip - 1.15, tip - 0.62, 1.5, 2.5, -1.0, 1.0);
  for (const n of SIDES) { box(P.seat, tip - 2.05, tip - 1.6, 1.95, 2.05, n * 0.35, n * 0.85); box(P.seat, tip - 2.12, tip - 2.02, 2.05, 2.8, n * 0.35, n * 0.85); }
  box(P.lining, cab - 0.02, cab + 0.02, 1.5, cant, 0.1 - w, w - 0.1);
}

// ---- The coach ----
// Its floor is over the bogies. One door stands at each end.
const HALF = COACH.long / 2, W = 1.6, FOOT = 1.0, CANT = 3.75, CROWN = 4.27, BEND = 2.3, DOOR = 0.45, LINTEL = 3.42;
const BODY = hull(W, FOOT, CANT, CROWN, BEND, 0.15);
const SIDE: Wall = { w: W, foot: FOOT, sill: 2.05, head: 3.12, cant: CANT, floor: FLOOR, low: P.silver, band: P.dark, high: P.yellow, lining: P.lining };
const PITCH = 1.74, pane0 = (x: number): Window => [x, 0.6, 2.22, 3.0];
/** One leaf with a narrow window at x. It slides to the car's middle. */
function door(n: number, x: number) {
  const a = x - DOOR + 0.012, b = x + DOOR - 0.012, leaf: Leaf = [-Math.sign(x), 0, 0], hole = [x - 0.09, x + 0.09, 2.12, 3.12, 0.05] as const;
  const slab = (f: Finish, y0: number, y1: number) => part(new BoxGeometry(b - a, y1 - y0, 0.04).translate(x, (y0 + y1) / 2, n * (W - 0.012)), f, leaf);
  slab(P.silver, FOOT, 2.0);
  slab(P.yellow, 2.0, 2.05);
  const s = new Shape().moveTo(a, 2.05).lineTo(b, 2.05).lineTo(b, 3.12).lineTo(a, 3.12).closePath() as Shape;
  s.holes.push(round(new Path(), hole[0], hole[1], hole[2], 3.05, hole[4]));
  part(push(s, n > 0 ? W - 0.032 : -W - 0.008, 0.04), P.dark, leaf);
  pane(flat(round(new Shape(), hole[0], hole[1], hole[2], 3.05, hole[4]), n * (W - 0.005)), leaf);
  slab(P.yellow, 3.12, LINTEL);
  for (const d of SIDES) box(P.black, x + d * DOOR, x + d * (DOOR + 0.025), FOOT, LINTEL + 0.02, n * (W - 0.04), n * (W + 0.004));
  box(P.black, x - DOOR, x + DOOR, LINTEL, LINTEL + 0.025, n * (W - 0.04), n * (W + 0.004));
  box(P.yellow, x - DOOR, x + DOOR, LINTEL + 0.02, CANT, n * (W - 0.05), n * W);
  box(P.frame, x - DOOR, x + DOOR, FOOT - 0.34, FOOT - 0.3, n * (W - 0.3), n * (W - 0.02));
}
/** The coach from x0 to x1. ends: the ends that meet a car. */
function shell(x0: number, x1: number, doors: number[], panes: Window[], ends: number[]) {
  BODY.vault(x0, x1, P.roof);
  for (const n of SIDES) {
    wall(n, x0, x1, SIDE, doors, DOOR, panes);
    for (const o of panes) rubber(n, W, o);
    for (const x of doors) door(n, x);
    // A thin yellow line runs under the dark band.
    const stops = [x1, ...[...doors].sort((a, b) => b - a).flatMap(x => [x + DOOR, x - DOOR]), x0];
    for (let i = 0; i < stops.length; i += 2) box(P.yellow, stops[i + 1], stops[i], 2.0, 2.05, n * (W - 0.02), n * (W + 0.004));
    box(P.roof, x0, x1, CANT - 0.02, CANT + 0.035, n * (W - 0.03), n * (W + 0.015));
    // Ribs run along the roof.
    for (const z of [0.35, 0.7, 1.02]) { const y = CANT + (CROWN - CANT) * (1 - (z / W) ** BEND) ** (1 / BEND); box(P.rib, x0 + 2.4, x1 - 2.4, y - 0.02, y + 0.022, n * (z - 0.025), n * (z + 0.025)); }
    box(P.strip, x0 + 2, x1 - 1.6, 3.4, 3.42, n * 0.38, n * 0.5);
    // The racks for bags.
    box(P.lining, x0 + 2.2, x1 - 1.8, 3.12, 3.16, n * 1.0, n * (W - 0.06));
    for (const [a, b, f] of [[-6.6, -4.2, P.frame], [-3.9, -1.0, P.under], [-0.7, 2.4, P.under], [2.7, 6.5, P.frame]] as const) box(f, a, b, 0.42, FOOT, n * 0.5, n * (W - 0.16));
  }
  box(P.under, x0 + 0.05, x1, FOOT - 0.06, FLOOR - 0.04, 0.05 - W, W - 0.05);
  box(P.floor, x0 + 0.05, x1, FLOOR - 0.04, FLOOR, 0.05 - W, W - 0.05);
  box(P.lining, x0 + 0.05, x1, 3.44, 3.47, 0.1 - W, W - 0.1);
  // Rows of two and two seats, with yellow head rests.
  for (let x = -10.1; x < x1 - 3; x += 0.99) for (const n of SIDES) {
    box(P.seat, x, x + 0.46, FLOOR + 0.36, FLOOR + 0.47, n * 0.34, n * 1.42);
    box(P.seat, x - 0.08, x + 0.03, FLOOR + 0.42, FLOOR + 1.02, n * 0.34, n * 1.42);
    for (const z of [0.6, 1.16]) box(P.rest, x - 0.09, x + 0.04, FLOOR + 1.02, FLOOR + 1.22, n * (z - 0.17), n * (z + 0.17));
  }
  for (const d of ends) {
    const wide = d * (HALF - 1.95);
    for (const n of SIDES) box(P.lining, wide - 0.03, wide + 0.03, FLOOR, 3.44, n * 0.5, n * (W - 0.05));
    bellows(BODY.outline(), [0.55, FLOOR, 3.4], [1.12, 1.0, 3.72], d * HALF, d, gap / 2, 3, P.dark, P.rubber);
    // A yellow edge stands on both sides of the joint.
    for (const n of SIDES) box(P.yellow, d * (HALF - 0.05), d * (HALF + 0.05), 3.12, CANT, n * (W - 0.12), n * (W - 0.004));
    box(P.floor, d * HALF, d * (HALF + gap / 2), FLOOR - 0.06, FLOOR, -0.55, 0.55);
    pod(d * 9.6 - 1.5, d * 9.6 + 1.5, 0.95, CROWN - 0.1, 0.12, P.rib);
    for (const u of [-0.7, 0.7]) box(P.grille, d * 9.6 + u - 0.5, d * 9.6 + u + 0.5, CROWN + 0.02, CROWN + 0.028, -0.6, 0.6);
  }
  under(() => { for (const x of COACH.bogies!) truck(x, { axle: 1.25, r: 0.457, top: 0.94 }); });
}
/** A coach. Both of its ends are the same. */
export function corridorCoach() {
  shell(-HALF, HALF, COACH.doors, Array.from({ length: 11 }, (_, i) => pane0((i - 5) * PITCH)), SIDES);
}
/** The last coach, with a cab at +x. */
export function corridorCab() {
  const cab = HALF - NOSE;
  shell(-HALF, cab, [-Math.abs(COACH.doors[0])], Array.from({ length: 9 }, (_, i) => pane0((i - 5) * PITCH)), [-1]);
  // The dark paint of the front ends in a slope.
  for (const n of SIDES) {
    paint(P.slate, n, W + 0.005, [[cab, FOOT], [cab, 2.05], [1.95, 2.05], [2.55, FOOT]]);
    paint(P.slate, n, W + 0.005, [[cab, 3.12], [cab, CANT - 0.02], [1.0, CANT - 0.02], [1.36, 3.12]]);
  }
  front({ body: BODY, w: W, foot: FOOT, cant: CANT, crown: CROWN, bend: BEND, tip: HALF });
}

// ---- The locomotive ----
const L = LOCO.long / 2, LW = 1.524, TOP = 4.36;
const HULL = hull(LW, FOOT, CANT, TOP, BEND, 0.15);
export function corridorLoco() {
  const cab = L - NOSE, rear = -L;
  HULL.vault(rear, cab, P.roof);
  for (const n of SIDES) {
    box(P.slate, rear, cab, FOOT, CANT, n * (LW - 0.05), n * LW);
    box(P.roof, rear, cab, CANT - 0.02, CANT + 0.035, n * (LW - 0.03), n * (LW + 0.015));
    // The rear end is grey, with a yellow corner.
    paint(P.silver, n, LW + 0.005, [[rear, 1.16], [-7.2, 1.16], [-8.45, 3.12], [rear, 3.12]]);
    paint(P.yellow, n, LW + 0.005, [[rear, 3.12], [-8.45, 3.12], [-8.82, CANT - 0.02], [rear, CANT - 0.02]]);
    // Air for the engine: black panels with bars.
    const vent = (a: number, b: number, y0: number, y1: number, bars: number) => {
      box(P.grille, a, b, y0, y1, n * (LW - 0.01), n * (LW + 0.01));
      for (let i = 1; i < bars; i++) { const y = y0 + (y1 - y0) * i / bars; box(P.frame, a + 0.04, b - 0.04, y - 0.018, y + 0.018, n * LW, n * (LW + 0.022)); }
    };
    vent(1.5, 2.75, 1.6, 3.4, 9);
    vent(-3.5, -2.8, 1.6, 3.4, 9);
    vent(-5.2, -3.75, 1.5, 3.5, 0);
    for (const s of SIDES) rod([-4.475 - 0.62, 2.5 + s * 0.9, n * (LW + 0.015)], [-4.475 + 0.62, 2.5 - s * 0.9, n * (LW + 0.015)], 0.03, P.slate);
    vent(-7.0, -6.0, 2.5, 3.3, 4);
    // Panels show as their joints.
    for (const x of [3.6, 1.0, -1.0, -2.4, -5.6, -7.6]) box(P.grille, x - 0.007, x + 0.007, 1.2, 3.66, n * (LW - 0.01), n * (LW + 0.004));
    // The cab's door, its rails and its steps.
    const at = cab - 1.6;
    for (const u of [-0.36, 0.36]) { rod([at + u, 1.15, n * (LW + 0.06)], [at + u, 3.35, n * (LW + 0.06)], 0.02, P.rail); }
    box(P.grille, at - 0.3, at - 0.288, 1.15, 3.6, n * (LW - 0.01), n * (LW + 0.011));
    for (const y of [0.45, 0.75]) box(P.frame, at - 0.34, at + 0.34, y, y + 0.05, n * (LW - 0.3), n * LW);
    // The tank hangs between the bogies.
    box(P.slate, -3.7, 3.3, 0.42, FOOT, n * 0.3, n * (LW - 0.1));
    box(P.under, -8.9, cab, FOOT - 0.1, FOOT, n * 0.3, n * (LW - 0.05));
  }
  box(P.under, rear, cab, 0.86, FOOT + 0.1, -1.1, 1.1);
  across(HULL.outline(), rear, 0.06, P.slate);
  box(P.rubber, rear - 0.2, rear, FLOOR - 0.1, 3.5, -0.62, 0.62);
  box(P.rust, rear - 0.24, rear + 0.4, 0.8, 1.04, -0.12, 0.12);
  // The roof: hatches, fans and the exhaust.
  for (const [a, b] of [[4.2, 6.6], [0.6, 3.6], [-3.2, 0.2]]) pod(a, b, 0.95, TOP - 0.1, 0.12, P.rib);
  for (const x of [-4.7, -6.4, -8.1]) { part(new CylinderGeometry(0.7, 0.74, 0.12, 22).translate(x, TOP, 0), P.frame); part(new CylinderGeometry(0.58, 0.58, 0.012, 20).translate(x, TOP + 0.066, 0), P.grille); }
  box(P.frame, 1.5, 2.6, TOP, TOP + 0.09, -0.3, 0.3);
  front({ body: HULL, w: LW, foot: FOOT, cant: CANT, crown: TOP, bend: BEND, tip: L });
  under(() => { for (const x of LOCO.bogies!) truck(x, { axle: 1.5, r: 0.56, top: 0.96 }); });
}
