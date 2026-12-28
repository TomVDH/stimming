// A North American commuter train at true size: two-floor coaches of 25.91 m, a cab car, and a diesel locomotive of 17.86 m.
// x runs along a car, y is height over the rails. The cab car and the locomotive have their front at +x.
import { CylinderGeometry, Path, Shape, ShapeGeometry, Vector3 } from 'three';
import { leaves, rubber, truck, wall } from './carriage.js';
import type { Wall, Window } from './carriage.js';
import { across, clear, hull, steps } from './hull.js';
import { box, finish, pane, part, patch, push, round, skin, under } from './kit.js';
import type { Finish } from './kit.js';
import { rod } from './panto.js';
import { TRAINS } from './sizes.js';

const P = {
  white: finish(0xd3d5d6, 0.42, 0.05), violet: finish(0x30305f, 0.36), ochre: finish(0xd39a2a, 0.4), teal: finish(0x2b8a88, 0.4), black: finish(0x0c0e10, 0.2), roof: finish(0xb4b8ba, 0.55, 0.1),
  under: finish(0x1f2326, 0.8, 0.2), frame: finish(0x34383a, 0.65, 0.4), steel: finish(0x8b8782, 0.35, 0.8), rail: finish(0xc8c4ba, 0.45, 0.4), grille: finish(0x111315, 0.7, 0.2), rubber: finish(0x121314, 0.9),
  lining: finish(0xc9c8c0, 0.6, 0, 0.4), floor: finish(0x474d55, 0.75, 0, 0.5), seat: finish(0x2b3f6b, 0.75, 0, 0.6),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3), sign: finish(0xd98a1e, 0.5, 0, 0, 0.5),
};
type Point = [number, number, number];
const { cars: [{ long: CAR, doors: DOORS }, , , , { long: LOCO }], floor: ENTRY } = TRAINS.commuter, HALF = CAR / 2, SIDES = [-1, 1], UP = new Vector3(0, 1, 0);

// ---- The coach ----
// Its middle hangs low between the bogies. The upper floor leans in, and its roof falls to both ends.
const W = 1.49, DEEP = 0.3, FOOT = 0.98, SHOULDER = 3.2, DOOR = 0.65, LINTEL = 2.52, LOW = ENTRY, HIGH = 2.72, MIDDLE = 1.3, FALL = 9;
const IN = Math.abs(DOORS[0]) - DOOR, OUT = IN + 2 * DOOR;
const ends = (x: number) => Math.min(1, Math.max(0, (Math.abs(x) - FALL) / (HALF - FALL)));
/** The upper side's top at x: its height, and its half width. */
const top = (x: number) => ({ y: 4.5 - 0.62 * ends(x), z: 1.2 + 0.14 * ends(x) });
/** A point on the leaning upper side. t runs from the shoulder, 0, to the roof, 1. */
const lean = (n: number, x: number, t: number, lift = 0): Point => { const { y, z } = top(x); return [x, SHOULDER + (y - SHOULDER) * t, n * (W + (z - W) * t + lift)]; };
const paint = { w: W, low: P.white, band: P.white, high: P.white, lining: P.lining, cant: SHOULDER };
const DOWN: Wall = { ...paint, foot: DEEP, sill: 1.12, head: 1.92, floor: LOW }, OVER: Wall = { ...paint, foot: FOOT, sill: 1.98, head: 2.82, floor: MIDDLE };
/** The leaning side with its windows, from x0 to x1. */
function upper(n: number, x0: number, x1: number, panes: number[]) {
  const half = 0.42, a = 0.3, b = 0.86, out = new Vector3(0, 0.2, n);
  const sheet = (u0: number, u1: number, t0: number, t1: number, f: Finish | null, lift = 0): void => {
    // The roof starts to fall at a fixed place, so each sheet has a point there.
    for (const at of [-FALL, FALL]) if (u0 < at - 0.01 && u1 > at + 0.01) { sheet(u0, at, t0, t1, f, lift); return sheet(at, u1, t0, t1, f, lift); }
    const cols = Math.max(1, Math.ceil((u1 - u0) / 1.8)), g = skin(1, cols, (r, c) => lean(n, u0 + (u1 - u0) * c / cols, r ? t1 : t0, lift), out);
    if (f) part(g, f); else pane(g);
  };
  sheet(x0, x1, 0, a, P.violet);
  sheet(x0, x1, b, 1, P.violet);
  for (const [u, v] of clear(x0, x1, panes, half)) sheet(u, v, a, b, P.violet);
  for (const x of panes) {
    sheet(x - half, x + half, a, b, null, -0.02);
    // The rubber round the pane.
    for (const [u0, u1, t0, t1] of [[-half - 0.03, half + 0.03, a - 0.03, a + 0.02], [-half - 0.03, half + 0.03, b - 0.02, b + 0.03], [-half - 0.03, -half + 0.03, a, b], [half - 0.03, half + 0.03, a, b]]) sheet(x + u0, x + u1, t0, t1, P.rubber, 0.006);
  }
}
/** A pair of seat rows that face each other at x, on a floor at y. */
function seats(n: number, x: number, y: number, wide: number) {
  for (const d of SIDES) {
    const at = x + d * 0.82;
    box(P.seat, at, at - d * 0.45, y + 0.36, y + 0.47, n * 0.34, n * wide);
    box(P.seat, at + d * 0.03, at - d * 0.06, y + 0.45, y + 1.08, n * 0.34, n * wide);
  }
}
/** An end wall at x, with the door to the next car. d is the way out. */
function endWall(x: number, d: number, holes: Path[] = [], f = P.white) {
  const { y, z } = top(x), s = new Shape();
  s.moveTo(-W, FOOT);
  for (const [u, v] of [[W, FOOT], [W, SHOULDER], [z, y], [z * 0.6, y + 0.2], [-z * 0.6, y + 0.2], [-z, y], [-W, SHOULDER]]) s.lineTo(u, v);
  s.closePath();
  s.holes.push(...holes);
  across(s, x - d * 0.03, 0.06, f);
}
/** The coach's body. cab: its +x end is a driver's cab. */
function shell(cab: boolean) {
  const LINES: [Finish, number, number][] = [[P.teal, 1.0, 1.04], [P.ochre, 1.04, 1.16]];
  for (const n of SIDES) {
    for (const [p, q] of clear(-HALF, HALF, DOORS, DOOR)) {
      const inner = Math.abs(p + q) < 1, panes: Window[] = inner ? [-2.85, -0.95, 0.95, 2.85].map(x => [x, 0.72, 1.24, 1.86]) : [-1.75, 0, 1.75].map(u => [(p + q) / 2 + u + Math.sign(p) * 0.2, 0.62, 2.04, 2.76]);
      wall(n, p, q, inner ? DOWN : OVER, [], 0, panes);
      for (const o of panes) rubber(n, W, o);
      // The violet skirt climbs over the bogies.
      box(P.violet, p, q, inner ? DEEP : FOOT, 1.0, n * (W - 0.01), n * (W + 0.006));
      for (const [f, a, b] of LINES) box(f, p, q, a, b, n * (W - 0.01), n * (W + 0.008));
      if (!inner) {
        const d = Math.sign(p), s = new Shape().moveTo(d * OUT, FOOT).lineTo(d * (OUT + 1.35), FOOT).lineTo(d * OUT, DEEP).closePath() as Shape;
        part(push(s, n > 0 ? W - 0.05 : -W, 0.05), P.violet);
      }
    }
    for (const x of DOORS) {
      leaves(n, x, DOOR, W, ENTRY, LINTEL, 1.3, P.white);
      box(P.white, x - DOOR, x + DOOR, LINTEL, SHOULDER, n * (W - 0.05), n * W);
      box(P.under, x - DOOR, x + DOOR, DEEP, ENTRY - 0.16, n * (W - 0.06), n * (W - 0.01));
    }
    upper(n, -HALF, HALF, steps(-6.6, 6.6, 8));
    for (const x of [-1.9, 0, 1.9]) seats(n, x, LOW, 1.36);
    for (const x of steps(-6.4, 6.4, 7)) seats(n, x, HIGH, 1.26);
    for (const d of SIDES) for (const u of cab && d > 0 ? [8.4] : [8.4, 10.6]) seats(n, d * u, MIDDLE, 1.36);
    box(P.strip, -4, 4, 2.5, 2.52, n * 0.55, n * 0.7);
    box(P.strip, -8.6, 8.6, 4.36, 4.38, n * 0.4, n * 0.55);
    for (const d of SIDES) box(P.strip, d * 7.2, d * 12, 3.42, 3.44, n * 0.55, n * 0.7);
  }
  // The roof is one skin that falls at both ends. Its last part is ochre.
  const cap = (x0: number, x1: number, f: Finish) => part(skin(Math.max(1, Math.ceil(Math.abs(x1 - x0) / 1.5)), 10, (r, c) => {
    const x = x0 + (x1 - x0) * r / Math.max(1, Math.ceil(Math.abs(x1 - x0) / 1.5)), { y, z } = top(x), u = 1 - c / 5;
    return [x, y + 0.34 * (1 - Math.abs(u) ** 2.4), z * u];
  }, UP), f);
  cap(-FALL, FALL, P.roof);
  for (const d of SIDES) cap(d * FALL, d * HALF, P.ochre);
  // The floors: low between the doors, high over them, and one in the middle over each bogie.
  box(P.floor, -OUT, OUT, LOW - 0.04, LOW, 0.05 - W, W - 0.05);
  box(P.under, -OUT, OUT, DEEP - 0.04, LOW - 0.04, 0.04 - W, W - 0.04);
  box(P.floor, -7.4, 7.4, HIGH - 0.03, HIGH, 0.06 - W, W - 0.06);
  box(P.lining, -7.4, 7.4, HIGH - 0.14, HIGH - 0.03, 0.06 - W, W - 0.06);
  box(P.lining, -8.8, 8.8, 4.38, 4.42, -1.14, 1.14);
  for (const d of SIDES) {
    box(P.floor, d * OUT, d * (HALF - 0.08), MIDDLE - 0.03, MIDDLE, 0.05 - W, W - 0.05);
    box(P.under, d * OUT, d * (HALF - 0.08), FOOT - 0.02, MIDDLE - 0.03, 0.04 - W, W - 0.04);
    box(P.lining, d * 7.4, d * (HALF - 0.08), 3.44, 3.48, -1.3, 1.3);
    box(P.frame, d * (HALF - 0.4), d * (HALF + 0.24), 0.78, 0.98, -0.1, 0.1);
    if (d < 0 || !cab) {
      endWall(d * HALF, d);
      box(P.black, d * (HALF - 0.01), d * (HALF + 0.12), MIDDLE - 0.06, 3.3, -0.62, 0.62);
      box(P.rubber, d * (HALF + 0.1), d * (HALF + 0.2), MIDDLE - 0.02, 3.24, -0.56, 0.56);
    }
  }
  under(() => { for (const x of [-9.75, 9.75]) truck(x, { axle: 1.25, r: 0.42, top: 0.96 }); });
}
/** A coach. Both of its ends meet a car. */
export const commuterCoach = () => shell(false);
/** The coach with a driver's cab at +x. */
export function commuterCab() {
  shell(true);
  const x = HALF, hole = (z: number): [number, number, number, number, number] => [z - 0.42, z + 0.42, 2.12, 2.98, 0.1], ahead = new Vector3(1, 0, 0);
  endWall(x, 1, SIDES.map(n => round(new Path(), ...hole(n * 0.94))));
  for (const n of SIDES) {
    // A black mask lies round each windscreen. Across, z runs the other way in the shape.
    const mask = round(new Shape(), n * 0.94 - 0.5, n * 0.94 + 0.5, 1.98, 3.12, 0.12);
    mask.holes.push(round(new Path(), ...hole(n * 0.94)));
    across(mask, x + 0.006, 0.012, P.black);
    pane(new ShapeGeometry(round(new Shape(), ...hole(n * 0.94)), 3).rotateY(Math.PI / 2).translate(x - 0.02, 0, 0));
    for (const [y, r, f] of [[1.72, 0.1, P.head], [1.46, 0.08, P.tail]] as const) {
      part(new CylinderGeometry(r + 0.035, r + 0.035, 0.05, 16).rotateZ(Math.PI / 2).translate(x + 0.02, y, n * 1.16), P.frame);
      part(new CylinderGeometry(r, r, 0.02, 16).rotateZ(Math.PI / 2).translate(x + 0.055, y, n * 1.16), f);
    }
    for (const u of [0.52, 1.4]) rod([x + 0.07, 1.2, n * u], [x + 0.07, 2.0, n * u], 0.016, P.rail);
    box(P.violet, x, x + 0.012, FOOT, 1.0, n * 0.4, n * W);
    // The top lamps stand together over the door.
    part(new CylinderGeometry(0.085, 0.085, 0.05, 14).rotateZ(Math.PI / 2).translate(x + 0.04, 3.62, n * 0.13), P.head);
  }
  // The ochre door in the middle, with its window.
  box(P.ochre, x, x + 0.05, MIDDLE - 0.05, 3.2, -0.4, 0.4);
  box(P.violet, x + 0.045, x + 0.056, 1.5, 1.95, -0.3, 0.3);
  part(patch(-0.24, 0.24, 2.2, 2.9, 0.06, (a, y) => [x + 0.058, y, a], ahead), P.black);
  box(P.violet, x, x + 0.012, 3.22, 3.86, -1.3, 1.3);
  box(P.black, x + 0.01, x + 0.03, 3.48, 3.76, -0.32, 0.32);
  part(patch(-0.75, 0.75, 3.28, 3.42, 0.03, (a, y) => [x + 0.02, y, a], ahead), P.sign);
  // The plough.
  const plough = new Shape().moveTo(-1.4, 0.2).lineTo(1.4, 0.2).lineTo(1.46, 0.98).lineTo(-1.46, 0.98).closePath() as Shape;
  across(plough, x + 0.1, 0.08, P.white);
  box(P.lining, x - 2.1, x - 2.05, MIDDLE, 3.4, -1.4, 1.4);
  box(P.black, x - 0.6, x - 0.12, MIDDLE, 2.05, -1.35, -0.5);
  box(P.seat, x - 1.35, x - 1.25, 1.7, 2.5, -1.15, -0.65);
}

// ---- The locomotive ----
const L = LOCO / 2, BODY = hull(1.5, 1.12, 3.62, 4.6, 2.5, 0), CAB = L - 3.1;
/** The front at a height: a round nose, a hood that leans back, and a steep windscreen. */
const face = (y: number) => {
  const tip = L - 0.1;
  if (y < 2.3) return tip - 0.1 * ((2.3 - y) / 1.2) ** 2;
  if (y < 2.95) return tip - 0.62 * ((y - 2.3) / 0.65) ** 1.5;
  if (y < 3.95) return tip - 0.62 - 0.98 * (y - 2.95);
  return tip - 1.6 - 1.2 * ((y - 3.95) / 0.65) ** 1.4;
};
/** The wave between the white and the ochre: its height at x. */
const wave = (x: number) => 2.42 + 0.3 * Math.cos((x - CAB) * 0.52) * (x > -3 ? 1 : 0.6);
/** The locomotive. */
export function commuterLoco() {
  const rear = -L + 0.12, NOSE = BODY.nose(CAB, face, 2.7), cols = 40;
  for (const n of SIDES) {
    const out = new Vector3(0, 0, n), band = (lo: (x: number) => number, hi: (x: number) => number, f: Finish) => part(skin(1, cols, (r, c) => { const x = rear + (CAB - rear) * c / cols; return [x, r ? hi(x) : lo(x), n * 1.5]; }, out), f);
    band(() => 1.12, () => 1.3, P.ochre);
    band(() => 1.3, wave, P.white);
    band(wave, x => wave(x) + 0.3, P.violet);
    band(x => wave(x) + 0.3, x => wave(x) + 0.62, P.ochre);
    band(x => wave(x) + 0.62, () => 3.62, P.violet);
    // Air for the engine, and doors drawn as their joints.
    for (const x of [-7.6, -6.3, -5]) { box(P.grille, x, x + 1.15, 3.05, 3.56, n * 1.49, n * 1.512); for (const y of steps(3.12, 3.48, 3)) box(P.violet, x, x + 1.15, y, y + 0.03, n * 1.5, n * 1.52); }
    box(P.grille, 1.2, 2.1, 2.95, 3.5, n * 1.49, n * 1.512);
    for (let x = -8; x < 2.4; x += 1.3) box(P.grille, x - 0.007, x + 0.007, 1.36, 2.2, n * 1.49, n * 1.506);
    // The cab's side window, its door, and two rails.
    box(P.black, CAB - 1.15, CAB - 0.1, 2.98, 3.62, n * 1.49, n * 1.508);
    pane(new ShapeGeometry(round(new Shape(), CAB - 1.08, CAB - 0.17, 3.04, 3.57, 0.05), 2).translate(0, 0, n * 1.516).scale(1, 1, 1));
    for (const x of [CAB - 2.0, CAB - 1.3]) { rod([x, 1.2, n * 1.56], [x, 3.4, n * 1.56], 0.02, P.ochre); box(P.grille, x + 0.05, x + 0.064, 1.2, 3.55, n * 1.49, n * 1.507); }
    // The skirt over the tank, and the steps under the door.
    box(P.violet, -2.9, 2.3, 0.42, 1.1, n * 1.38, n * 1.46);
    for (const y of steps(0.52, 1, 5)) box(P.under, -2.8, 2.2, y, y + 0.02, n * 1.455, n * 1.47);
    for (const y of [0.42, 0.78]) box(P.rail, CAB - 2, CAB - 1.3, y, y + 0.04, n * 1.25, n * 1.5);
  }
  BODY.vault(rear, CAB, P.violet);
  across(BODY.outline(), rear, 0.06, P.violet);
  box(P.black, rear - 0.08, rear, 1.3, 3.3, -0.5, 0.5);
  for (const x of [-6.9, -5.2, -3.5]) { part(new CylinderGeometry(0.62, 0.66, 0.14, 22).translate(x, 4.62, 0), P.frame); part(new CylinderGeometry(0.5, 0.5, 0.012, 20).translate(x, 4.7, 0), P.grille); }
  box(P.frame, -0.9, 0.7, 4.55, 4.72, -0.3, 0.3);
  // The nose: the same bands, that dip to the middle.
  const { between, wrap, onFace, ahead } = NOSE, dip = (t: number) => wave(CAB) - 0.75 * Math.sin(Math.PI * t) ** 1.6;
  between(() => 1.12, () => 1.3, 1, P.ochre);
  between(() => 1.3, dip, 4, P.white);
  between(dip, t => dip(t) + 0.3, 2, P.violet);
  between(t => dip(t) + 0.3, () => 2.92, 6, P.ochre);
  const glass = steps(3.04, 3.86, 4);
  wrap(steps(2.92, 3.04, 1), P.violet);
  for (const [a, b] of [[0.1, 0.3], [0.33, 0.67], [0.7, 0.9]]) wrap(glass, null, a, b);
  for (const [a, b] of [[0, 0.1], [0.3, 0.33], [0.67, 0.7], [0.9, 1]]) wrap(glass, P.violet, a, b);
  wrap(steps(3.86, 4.04, 2), P.violet);
  wrap([4.04, ...BODY.roof().filter(y => y > 4.06)], P.violet);
  for (const n of SIDES) {
    const spot = (z: number, y: number, r: number, f: Finish, lift: number) => part(patch(n * z - r, n * z + r, y - r, y + r, r * 0.98, onFace(lift), ahead), f);
    spot(1.02, 1.52, 0.13, P.frame, 0.012);
    spot(1.02, 1.52, 0.1, P.head, 0.024);
    spot(0.72, 1.52, 0.1, P.frame, 0.012);
    spot(0.72, 1.52, 0.075, P.tail, 0.024);
  }
  part(patch(-0.24, 0.24, 2.62, 2.84, 0.08, onFace(0.014), ahead), P.black);
  for (const n of SIDES) part(patch(n * 0.11 - 0.07, n * 0.11 + 0.07, 2.66, 2.8, 0.068, onFace(0.026), ahead), P.head);
  // Under the nose: the apron, the plough and the coupler.
  between(() => 0.72, () => 1.12, 1, P.violet);
  const plough = new Shape().moveTo(-1.3, 0.16).lineTo(1.3, 0.16).lineTo(1.4, 1).lineTo(-1.4, 1).closePath() as Shape;
  across(plough, L - 0.06, 0.08, P.violet);
  for (const d of SIDES) { box(P.frame, d * (L - 0.4), d * (L + 0.14), 0.76, 0.98, -0.1, 0.1); box(P.steel, d * (L + 0.08), d * (L + 0.26), 0.7, 1.04, -0.16, 0.16); }
  // What shows through the windscreen: the desk, two seats and the wall behind them.
  box(P.under, CAB - 1.4, L - 1.7, 2.2, 2.26, -1.35, 1.35);
  box(P.black, L - 1.9, L - 1.45, 2.26, 2.9, -0.85, 0.85);
  for (const n of SIDES) box(P.seat, L - 2.6, L - 2.5, 2.5, 3.4, n * 0.4, n * 0.9);
  box(P.lining, CAB - 1.4, CAB - 1.36, 2.26, 4, -1.4, 1.4);
  box(P.frame, rear, CAB + 1.8, 0.96, 1.14, -1.1, 1.1);
  across(round(new Shape(), -1.2, 1.2, 0.4, 1.0, 0.2), -0.3, 5, P.under);
  under(() => { for (const x of [-5.6, 5.4]) truck(x, { axle: 1.38, r: 0.5, top: 1.1 }); });
}
