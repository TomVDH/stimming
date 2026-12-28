// The driverless metro at true size: cars of 16.6 m, 2.65 m wide, 3.28 m high, the floor 0.8 m over the rails.
// x runs along a car, y is height over the rails. An end car has its big window at +x.
import { CylinderGeometry, Path, Quaternion, Shape, Vector3 } from 'three';
import { rubber, truck, wall } from './carriage.js';
import type { Window } from './carriage.js';
import { bellows, clear, hull, pod, steps } from './hull.js';
import { box, finish, flat, pane, part, patch, push, round, skin, under } from './kit.js';
import type { Finish, Leaf } from './kit.js';
import { TRAINS } from './sizes.js';

const P = {
  dark: finish(0x2b2f33, 0.24, 0.25), grey: finish(0x5b6064, 0.4, 0.3), silver: finish(0xa3a8ab, 0.38, 0.35), blue: finish(0x0c3fa8, 0.3), yellow: finish(0xe0a100, 0.4), roof: finish(0x8b9092, 0.45, 0.3), black: finish(0x090a0b, 0.16),
  under: finish(0x212527, 0.78, 0.25), unit: finish(0x3a3e41, 0.65, 0.4), rubber: finish(0x121314, 0.9), plate: finish(0xb9bdbf, 0.35, 0.4),
  lining: finish(0xc9ccca, 0.6, 0, 0.4), floor: finish(0x59616a, 0.75, 0, 0.5), seat: finish(0x34393f, 0.75, 0, 0.6), pole: finish(0xe0a100, 0.35, 0, 0.7),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3), sign: finish(0xd98a1e, 0.5, 0, 0, 0.5),
};
const { cars: [{ long, doors: FRONT_DOORS }, { doors: MID_DOORS }], gap, floor: FLOOR } = TRAINS.metro, HALF = long / 2, SIDES = [-1, 1];
const W = 1.325, FOOT = 0.62, CANT = 2.86, CROWN = 3.28, HEAD = 2.7, DOOR = 0.69;
// A yellow line of 5 cm runs under the windows, on top of the blue.
const BELT = 1.45, LINE = BELT - 0.05;
// Each car turns on two bogies, this far from its middle.
const BOGIE = 5.2;
const BODY = hull(W, FOOT, CANT, CROWN, 2.4, 0.12);

const ease = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
/** A leaning brush stroke on the lower side: it starts at the foot at x0, meets the line at x1, and falls again to y2 at x2. */
function stroke(x0: number, x1: number, x2: number, y2: number, thick: number) {
  const top = LINE - 0.04;
  const mid = (x: number) => x > x1 ? FOOT + (top - FOOT) * ease((x0 - x) / (x0 - x1)) : top + (y2 - top) * ease((x1 - x) / (x1 - x2));
  const half = (x: number) => x > x0 || x < x2 ? 0 : thick * Math.sin(Math.PI * (x0 - x) / (x0 - x2)) ** 0.7;
  const keep = (y: number) => Math.min(LINE, Math.max(FOOT, y));
  return [(x: number) => keep(mid(x) - half(x)), (x: number) => keep(mid(x) + half(x))] as const;
}
// The lower side, from the foot up to the line. The front is blue, and two strokes cross the silver behind it.
const PAINT: [Finish, (x: number) => number, (x: number) => number][] = [
  [P.blue, ...stroke(-0.7, -3.4, -8.3, 0.95, 0.13)], [P.yellow, ...stroke(0.6, -1.7, -3.9, 1.3, 0.07)],
  [P.blue, x => FOOT + (LINE - FOOT) * ease((4 - x) / 2.6), () => LINE],
];
/** The painted skin of the lower side from a to b, in the plane at z. */
function lower(n: number, a: number, b: number, z: number, leaf?: Leaf) {
  const cols = Math.ceil((b - a) / 0.3), at = (i: number) => a + (b - a) * i / cols, out = new Vector3(0, 0, n);
  const put = (f: Finish, lo: (x: number) => number, hi: (x: number) => number) => {
    // A stroke that misses this piece adds nothing.
    let high = 0;
    for (let i = 0; i <= cols; i++) high = Math.max(high, hi(at(i)) - lo(at(i)));
    if (high > 0.004) part(skin(1, cols, (r, c) => [at(c), Math.max(lo(at(c)), r ? hi(at(c)) : 0), n * z], out), f, leaf);
  };
  let last = (_x: number) => FOOT;
  for (const [f, lo, hi] of PAINT) {
    // The strokes stand from low to high, so the silver fills what is between them.
    const from = last, up = (x: number) => Math.max(from(x), lo(x)), to = (x: number) => Math.max(up(x), hi(x));
    put(P.silver, from, up);
    put(f, up, to);
    last = to;
  }
  put(P.silver, last, () => LINE);
}
/** Two leaves of a door at x. They hang on the outside of the wall. */
function door(n: number, x: number) {
  for (const d of SIDES) {
    const a = d < 0 ? x - DOOR + 0.01 : x + 0.006, b = d < 0 ? x - 0.006 : x + DOOR - 0.01, leaf: Leaf = [d, 0, 0], hole = [a + 0.08, b - 0.08, BELT + 0.1, HEAD - 0.13, 0.07] as const;
    const s = round(new Shape(), a, b, BELT, HEAD - 0.01, 0.02);
    s.holes.push(round(new Path(), ...hole));
    part(push(s, n > 0 ? W - 0.045 : 0.005 - W, 0.04), P.dark, leaf);
    pane(flat(round(new Shape(), ...hole), n * (W - 0.02)), leaf);
    lower(n, a, b, W - 0.005, leaf);
    part(push(round(new Shape(), a, b, LINE, BELT, 0.01), n > 0 ? W - 0.045 : 0.005 - W, 0.04), P.yellow, leaf);
    part(push(round(new Shape(), a + 0.03, b - 0.03, FLOOR, LINE, 0.01), n > 0 ? W - 0.05 : 0.02 - W, 0.03), P.lining, leaf);
    // Black rubber stands where the leaves meet, and at each side of the door.
    if (d > 0) part(push(round(new Shape(), a - 0.012, a + 0.012, FOOT, HEAD - 0.01, 0.004), n > 0 ? W - 0.02 : -W, 0.02), P.black, leaf);
    box(P.black, x + d * DOOR, x + d * (DOOR + 0.045), FOOT, HEAD, n * (W - 0.03), n * (W + 0.006));
  }
}

const pole = (x: number, z: number) => part(new CylinderGeometry(0.02, 0.02, CANT - 0.05 - FLOOR, 8).translate(x, (CANT - 0.05 + FLOOR) / 2, z), P.pole);
/** The body from x0 to x1, with its doors. panes: the middle and half the width of each window. joints: the ends that meet a car. */
function shell(x0: number, x1: number, doors: number[], panes: [number, number][], joints: number[]) {
  BODY.vault(x0, x1, P.roof);
  const windows = panes.map(([x, half]): Window => [x, half, BELT + 0.08, HEAD - 0.1]);
  for (const n of SIDES) {
    wall(n, x0, x1, { w: W, foot: LINE, sill: BELT, head: HEAD, cant: CANT, floor: FLOOR, low: P.yellow, band: P.dark, high: P.dark, lining: P.lining }, doors, DOOR, windows);
    for (const [a, b] of clear(x0, x1, doors, DOOR)) lower(n, a, b, W);
    for (const o of windows) rubber(n, W, o);
    for (const x of doors) door(n, x);
    box(P.strip, x0 + 0.4, x1 - 0.4, CANT - 0.09, CANT - 0.07, n * 0.62, n * 0.76);
    box(P.pole, x0 + 0.4, x1 - 0.4, 2.42, 2.45, n * 0.6, n * 0.63);
    for (const x of doors) for (const d of SIDES) pole(x + d * (DOOR + 0.12), n * 0.72);
  }
  // Pairs of seats stand at one side, and a bench at the other.
  for (const [x, half] of panes) {
    for (const d of SIDES) {
      const at = x + d * (half - 0.35);
      box(P.seat, at - 0.22, at + 0.22, FLOOR + 0.38, FLOOR + 0.46, -0.3, 0.05 - W);
      box(P.seat, at + d * 0.2, at + d * 0.27, FLOOR + 0.4, FLOOR + 0.95, -0.3, 0.05 - W);
    }
    box(P.seat, x - half, x + half, FLOOR + 0.36, FLOOR + 0.46, W - 0.5, W - 0.06);
    box(P.seat, x - half, x + half, FLOOR + 0.46, FLOOR + 0.9, W - 0.13, W - 0.06);
  }
  for (const x of doors) pole(x, 0);
  box(P.lining, x0, x1, CANT - 0.07, CANT - 0.03, 0.04 - W, W - 0.04);
  box(P.floor, x0, x1, FLOOR - 0.03, FLOOR, 0.05 - W, W - 0.05);
  box(P.under, x0, x1, FOOT, FLOOR - 0.03, 0.03 - W, W - 0.03);
  pod(-2.2, 2.2, 0.72, CROWN - 0.05, 0.09, P.silver);
  for (const d of joints) {
    bellows(BODY.outline(), [0.72, FLOOR, 2.72], [1.17, 0.64, 3.09], d * HALF, d, gap / 2, 3, P.dark, P.rubber);
    box(P.floor, d * HALF, d * (HALF + gap / 2), FLOOR - 0.06, FLOOR, -0.72, 0.72);
  }
  // The boxes under the floor.
  for (const [a, b, n, f] of [[-3.4, -1.2, 1, P.unit], [-0.9, 1.1, 1, P.under], [1.4, 3.3, 1, P.unit], [-3.2, -0.6, -1, P.under], [-0.2, 1.5, -1, P.unit], [1.8, 3.4, -1, P.under]] as const) box(f, a, b, 0.24, FOOT, n * 0.35, n * 1.14);
  under(() => {
    for (const x of [-BOGIE, BOGIE]) {
      truck(x, { axle: 0.95, r: 0.29, top: FOOT });
      // The flat motor hangs just over the strip between the rails.
      box(P.unit, x - 0.62, x + 0.62, 0.05, 0.2, -0.3, 0.3);
    }
  });
}

// The nose: its corner, then the foot and the top of its window.
const CAB = 6.4, SILL = 1.52, TOP = 2.78, CHIN = 1.18;
const face = (y: number) => HALF - (y > CHIN ? 0.95 * ((y - CHIN) / (CROWN - CHIN)) ** 1.5 : 0.12 * ((CHIN - y) / 0.8) ** 2);
/** Half the width of the front window at a height. It is wide at the top. */
const wide = (y: number) => 0.66 + 0.4 * Math.min(1, Math.max(0, (y - SILL) / (TOP - SILL)));
function nose() {
  const { between, line, wrap, onFace, share, ahead } = BODY.nose(CAB, face, 3.2), at = (off: number) => (y: number) => share(wide(y) + off, y), other = (f: (y: number) => number) => (y: number) => 1 - f(y);
  // The yellow line dips to the middle.
  const dip = (t: number) => { const c = Math.abs(Math.cos(Math.PI * t)) ** (2 / 3.2); return LINE + 0.025 - 0.3 * (1 - Math.min(1, c / 0.86)); };
  // The blue goes down past the coupler at both sides.
  const foot = (t: number) => 0.38 + 0.26 * ease((Math.abs(Math.cos(Math.PI * t)) ** (2 / 3.2) - 0.78) / -0.06);
  between(foot, dip, 5, P.blue);
  for (const [f, a, b] of [[P.dark, 0, 0.3], [P.grey, 0.3, 0.7], [P.dark, 0.7, 1]] as const) between(dip, () => SILL, 2, f, a, b);
  line(dip, 0.05, P.yellow, 0.008);
  const screen = steps(SILL, TOP, 8), glass = at(0), frame = at(0.08), cheek = at(0.2);
  for (const [f, a, b] of [[P.dark, () => 0, cheek], [P.grey, cheek, frame], [P.black, frame, glass]] as const) { wrap(screen, f, a, b); wrap(screen, f, other(b), other(a)); }
  wrap(screen, null, glass, other(glass));
  wrap(steps(TOP, CANT, 1), P.black, 0.2, 0.8);
  wrap(steps(TOP, CANT, 1), P.dark, 0, 0.2);
  wrap(steps(TOP, CANT, 1), P.dark, 0.8, 1);
  wrap(BODY.roof(), P.roof);
  // The window's black top reaches up into the roof.
  between(() => CANT, t => CANT + 0.26 * Math.max(0, 1 - ((t - 0.5) / 0.3) ** 2), 4, P.black, 0.2, 0.8, { lift: 0.012 });
  // The inside of the nose shows through its window.
  for (const [a, b] of [[0, 0.24], [0.76, 1]]) between(() => FLOOR, () => CANT, 6, P.lining, a, b, { inside: true, lift: -0.05 });
  part(patch(-0.42, 0.42, 2.83, 2.97, 0.03, onFace(0.022), ahead), P.sign);
  for (const n of SIDES) {
    // A leaning plate holds two round lamps.
    const lean = (lift: number) => (z: number, y: number) => onFace(lift)(z + n * (y - 1.7) * 0.3, y);
    const spot = (z: number, y: number, r: number, f: Finish, lift: number) => part(patch(n * z - r, n * z + r, y - r, y + r, r * 0.98, lean(lift), ahead), f);
    const [a, b] = n > 0 ? [0.8, 1.02] : [-1.02, -0.8];
    part(patch(a, b, 1.44, 2, 0.05, lean(0.012), ahead), P.plate);
    spot(0.91, 1.58, 0.075, P.head, 0.02);
    spot(0.91, 1.8, 0.075, P.head, 0.02);
    part(patch(n * 0.66 - 0.055, n * 0.66 + 0.055, 2.83, 2.94, 0.054, onFace(0.022), ahead), P.tail);
  }
  // The wiper stands on the window.
  const [p, q] = [onFace(0.04)(0.16, 1.44), onFace(0.05)(-0.3, 2.3)].map(v => new Vector3(...v)), way = q.clone().sub(p);
  part(new CylinderGeometry(0.014, 0.022, way.length(), 6).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize())).translate(...p.add(q).multiplyScalar(0.5).toArray()), P.black);
  // The shelf behind the window, the lip and the coupler.
  box(P.lining, HALF - 0.9, HALF - 0.4, FLOOR, SILL - 0.08, -0.8, 0.8);
  box(P.seat, CAB - 0.2, CAB + 0.25, FLOOR + 0.38, FLOOR + 0.46, -1.1, -0.2);
  box(P.seat, CAB - 0.27, CAB - 0.2, FLOOR + 0.4, FLOOR + 0.95, -1.1, -0.2);
  box(P.floor, CAB, HALF - 0.6, FLOOR - 0.03, FLOOR, -1.0, 1.0);
  box(P.black, CAB, HALF - 0.05, 0.5, 0.66, -0.88, 0.88);
  box(P.under, HALF - 0.4, HALF + 0.12, 0.34, 0.5, -0.09, 0.09);
  box(P.unit, HALF + 0.08, HALF + 0.24, 0.28, 0.56, -0.2, 0.2);
}
/** The car at each end of the train. */
export function metroCab() {
  shell(-HALF, CAB, FRONT_DOORS, [[5.2, 0.84], [1.25, 1.02], [-2.85, 1.02], [-6.95, 1.05]], [-1]);
  nose();
}
/** A car in the middle. */
export function metroMid() {
  shell(-HALF, HALF, MID_DOORS, [[6.7, 1.15], [2.2, 1.15], [-2.2, 1.15], [-6.7, 1.15]], SIDES);
}
