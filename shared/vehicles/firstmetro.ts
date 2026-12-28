// The first driverless metro car, of 1985, at true size.
// It is 12.7 m long with its couplers, 2.5 m wide, 3.12 m high.
// x runs along the car, y is height over the rails.
// Its face is at +x.
// Its mate couples at -x.
import { CylinderGeometry, Path, Shape, Vector2, Vector3 } from 'three';
import { rubber, truck } from './carriage.js';
import type { Window } from './carriage.js';
import { across, clear, hull, pod } from './hull.js';
import { box, finish, flat, pane, part, patch, push, round, skin, under } from './kit.js';
import type { Finish, Leaf } from './kit.js';
import { TRAINS } from './sizes.js';

const P = {
  white: finish(0xe4e5e1, 0.34, 0.1), roof: finish(0xcfd1cd, 0.5, 0.1), blue: finish(0x1c4f9c, 0.32), yellow: finish(0xe6ad1c, 0.38), red: finish(0xb5271f, 0.36), mask: finish(0x07090a, 0.08),
  under: finish(0x25282a, 0.75, 0.3), unit: finish(0x3a3e41, 0.65, 0.4), rubber: finish(0x101112, 0.9), steel: finish(0xb9bdbd, 0.35, 0.3),
  lining: finish(0xcfd0cb, 0.6, 0, 0.4), floor: finish(0x4b5357, 0.7, 0, 0.6), seat: finish(0x2c4a7a, 0.65, 0, 0.6), pole: finish(0xc9a23a, 0.35, 0.2, 0.7),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3),
};
const { cars: [{ long, doors: DOORS, bogies }], floor: FLOOR } = TRAINS.firstMetro, HALF = long / 2, W = 1.25, SIDES = [-1, 1];
// The side wall ends at the cant rail.
// The roof bends in over it.
const FOOT = 0.55, CANT = 2.82, CROWN = 3.12;
// The face is flat.
// Its corners start to turn here.
const CAB = HALF - 0.3;
const DOOR = { half: 0.65, y1: 2.7 }, PANE = { y0: 1.72, y1: 2.62 };
// Three wide windows, then a narrow one by the face.
// Each has a middle and half a width.
const PANES: [number, number][] = [[-4.8, 0.8], [-1.3, 0.9], [2.3, 0.9], [5.3, 0.2]];
const BODY = hull(W, FOOT, CANT, CROWN, 3.2, 0.1);
const face = (y: number) => HALF - (y > CANT ? 0.08 * ((y - CANT) / (CROWN - CANT)) ** 2 : 0);

const ease = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
/** A brush stroke under the windows.
 * It starts at x0, peaks at x1 and ends at x2. */
function stroke(f: Finish, [x0, y0]: number[], [x1, y1]: number[], [x2, y2]: number[], thick: number) {
  const mid = (x: number) => x < x1 ? y0 + (y1 - y0) * ease((x - x0) / (x1 - x0)) : y1 + (y2 - y1) * ease((x - x1) / (x2 - x1));
  const half = (x: number) => x < x0 || x > x2 ? 0 : thick * Math.sin(Math.PI * (x - x0) / (x2 - x0)) ** 0.7;
  const keep = (y: number) => Math.min(PANE.y0 - 0.08, Math.max(FOOT + 0.04, y));
  return [f, (x: number) => keep(mid(x) - half(x)), (x: number) => keep(mid(x) + half(x))] as const;
}
// The blue runs low from the rear and rises to the front.
// The yellow crosses it.
const SWEEP = [stroke(P.blue, [-6.1, 0.72], [2.2, 1.4], [5.2, 1.0], 0.11), stroke(P.yellow, [-1.4, 0.8], [3.3, 1.5], [5.6, 1.34], 0.06)];
/** The strokes from a to b on side n. */
function sweep(n: number, a: number, b: number, leaf?: Leaf) {
  const cols = Math.ceil((b - a) / 0.25), at = (i: number) => a + (b - a) * i / cols, out = new Vector3(0, 0, n);
  // Each stroke lies a little over the one before it.
  for (const [k, [f, lo, hi]] of SWEEP.entries()) {
    // A stroke that misses this piece adds nothing.
    let high = 0;
    for (let i = 0; i <= cols; i++) high = Math.max(high, hi(at(i)) - lo(at(i)));
    if (high > 0.004) part(skin(1, cols, (r, c) => [at(c), r ? hi(at(c)) : lo(at(c)), n * (W + 0.004 + 0.003 * k)], out), f, leaf);
  }
}

// The long side at n: a panel, its glass and its doors.
function side(n: number) {
  const wall = new Shape([[-HALF, FOOT], [CAB, FOOT], [CAB, CANT], [-HALF, CANT]].map(([x, y]) => new Vector2(x, y)));
  for (const x of DOORS) wall.holes.push(round(new Path(), x - DOOR.half, x + DOOR.half, FLOOR, DOOR.y1, 0.06));
  for (const [x, half] of PANES) {
    const o: Window = [x, half, PANE.y0, PANE.y1];
    wall.holes.push(round(new Path(), x - half, x + half, PANE.y0, PANE.y1, 0.09));
    pane(flat(round(new Shape(), x - half - 0.01, x + half + 0.01, PANE.y0 - 0.01, PANE.y1 + 0.01, 0.09), n * (W - 0.015)));
    rubber(n, W, o);
  }
  part(push(wall, n > 0 ? W - 0.03 : -W, 0.03), P.white);
  part(push(wall, n > 0 ? W - 0.07 : 0.04 - W, 0.03), P.lining);
  for (const [a, b] of clear(-HALF, CAB, DOORS, DOOR.half)) sweep(n, a, b);
  for (const x of DOORS) {
    for (const d of SIDES) {
      const a = d < 0 ? x - DOOR.half + 0.01 : x + 0.008, b = d < 0 ? x - 0.008 : x + DOOR.half - 0.01, slide: Leaf = [d, 0, 0];
      const leaf = round(new Shape(), a, b, FLOOR + 0.02, DOOR.y1 - 0.015, 0.04), hole = [a + 0.14, b - 0.14, 1.5, 2.56, 0.08] as const;
      leaf.holes.push(round(new Path(), ...hole));
      part(push(leaf, n > 0 ? W - 0.045 : 0.005 - W, 0.04), P.white, slide);
      pane(flat(round(new Shape(), ...hole), n * (W - 0.02)), slide);
      sweep(n, a, b, slide);
    }
    // Black rubber stands where the leaves meet.
    box(P.rubber, x - 0.012, x + 0.012, FLOOR + 0.02, DOOR.y1 - 0.015, n * (W - 0.02), n * (W + 0.002));
    box(P.under, x - DOOR.half, x + DOOR.half, FLOOR - 0.06, FLOOR, n * (W - 0.05), n * (W + 0.03));
  }
  // The gutter.
  box(P.roof, -HALF, CAB, CANT - 0.02, CANT + 0.02, n * (W - 0.02), n * (W + 0.015));
}

function shell() {
  BODY.vault(-HALF, CAB, P.roof);
  box(P.lining, -HALF, CAB, CANT - 0.04, CANT, 0.07 - W, W - 0.07);
  box(P.floor, -HALF, CAB, FLOOR - 0.04, FLOOR, 0.05 - W, W - 0.05);
  box(P.under, -HALF, CAB, FOOT, FLOOR - 0.04, 0.03 - W, W - 0.03);
  pod(-1.6, 1.6, 0.62, CROWN - 0.04, 0.09, P.roof);
  for (const n of SIDES) {
    box(P.strip, 0.5 - HALF, CAB - 0.5, CANT - 0.07, CANT - 0.04, n * 0.45, n * 0.58);
    // A bench stands under each wide window.
    for (const [x, half] of PANES.slice(0, 3)) {
      box(P.seat, x - half, x + half, FLOOR + 0.38, FLOOR + 0.46, n * (W - 0.5), n * (W - 0.08));
      box(P.seat, x - half, x + half, FLOOR + 0.46, FLOOR + 0.85, n * (W - 0.15), n * (W - 0.08));
    }
  }
  for (const x of DOORS) part(new CylinderGeometry(0.02, 0.02, CANT - 0.04 - FLOOR, 8).translate(x, (CANT - 0.04 + FLOOR) / 2, 0), P.pole);
  // The boxes under the floor.
  for (const [a, b, n, f] of [[-2.6, -0.9, 1, P.unit], [-0.6, 1.0, 1, P.under], [1.3, 2.6, 1, P.unit], [-2.5, -0.3, -1, P.under], [0, 1.4, -1, P.unit]] as const) box(f, a, b, 0.22, FOOT, n * 0.3, n * 1.1);
  under(() => {
    for (const x of bogies!) {
      truck(x, { axle: 0.85, r: 0.235, top: FOOT });
      // The flat motor hangs just over the plate between the rails.
      box(P.unit, x - 0.6, x + 0.6, 0.05, 0.18, -0.3, 0.3);
    }
  });
}

// The flat face has a door with a window.
// The lamps are low, the markers high.
function nose() {
  const { wrap, onFace, ahead } = BODY.nose(CAB, face, 7), on = (lift: number) => onFace(lift);
  wrap([FOOT - 0.1, FOOT, 0.78], P.red);
  wrap([0.78, 1.1, 1.5, 1.9, 2.3, 2.6, CANT], P.white);
  wrap(BODY.roof(), P.roof);
  // The door's seam, then the door, then its window.
  part(patch(-0.4, 0.4, 0.8, 2.72, 0.05, on(0.006), ahead), P.rubber);
  part(patch(-0.375, 0.375, 0.825, 2.695, 0.04, on(0.01), ahead), P.white);
  part(patch(-0.22, 0.22, 1.74, 2.52, 0.09, on(0.016), ahead), P.mask);
  for (const n of SIDES) {
    const spot = (z: number, y: number, r: number, f: Finish, lift: number) => part(patch(n * z - r, n * z + r, y - r, y + r, r * 0.98, on(lift), ahead), f);
    spot(0.9, 1.04, 0.12, P.mask, 0.008);
    spot(0.9, 1.04, 0.085, P.head, 0.016);
    spot(0.95, 2.64, 0.05, P.tail, 0.012);
    // A hand rail stands at each side of the door.
    part(new CylinderGeometry(0.014, 0.014, 0.9, 6).translate(HALF + 0.05, 1.65, n * 0.5), P.steel);
  }
  // The coupler.
  box(P.under, HALF - 0.4, HALF + 0.12, 0.36, 0.54, -0.1, 0.1);
  box(P.unit, HALF + 0.12, HALF + 0.2, 0.3, 0.6, -0.18, 0.18);
  // The wall behind the face shows through the window.
  box(P.lining, CAB - 0.06, CAB, FLOOR, CANT, 0.07 - W, W - 0.07);
}

// The end that meets the mate: a wall, a window and a bar.
function rear() {
  across(BODY.outline(), 0.02 - HALF, 0.04, P.white);
  box(P.mask, -HALF - 0.006, -HALF, 1.74, 2.52, -0.22, 0.22);
  box(P.under, -HALF - 0.12, 0.4 - HALF, 0.36, 0.54, -0.1, 0.1);
}

/** One car. Two cars couple back to back as a pair. */
export function firstMetroCar() {
  for (const n of SIDES) side(n);
  shell();
  rear();
  nose();
}
