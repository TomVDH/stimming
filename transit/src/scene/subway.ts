// The subway car at true size: 17.2 m long, 2.7 m wide, 3.6 m high, its floor 1.05 m over the rails.
// x runs along the car, y is height over the rails, the platform is at +z.
import { CylinderGeometry, Path, Shape, Vector2, Vector3 } from 'three';
import { GAUGE } from '../dims.ts';
import { STOCK } from '../rail.ts';
import { box, finish, flat, pane, part, patch, push, round, skin } from './kit.ts';

const P = {
  metal: finish(0xb4b9bb, 0.36, 0.7), roof: finish(0x7d8386, 0.6, 0.3), teal: finish(0x17565d, 0.3), mask: finish(0x07090a, 0.08),
  under: finish(0x25282a, 0.75, 0.3), unit: finish(0x3a3e41, 0.65, 0.4), wheel: finish(0x6d6a66, 0.4, 0.8), rubber: finish(0x101112, 0.9),
  lining: finish(0xc3c6c3, 0.6, 0, 0.4), floor: finish(0x4b5357, 0.7, 0, 0.6), seat: finish(0x1d6a70, 0.65, 0, 0.6), pole: finish(0xc9a23a, 0.35, 0.2, 0.7),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3), sign: finish(0xd98a1e, 0.5, 0, 0, 0.5),
};
const HALF = STOCK.sub.long / 2, DOORS = STOCK.sub.doors, W = 1.35, FLOOR = 1.05, SIDES = [-1, 1];
// The side wall runs from its foot to the cant rail; the roof bends in over it.
const FOOT = 0.95, CANT = 3.02, CROWN = 3.45, BEND = 2.6;
// The cab starts here. Its face is full at the bumper and leans back over the waist.
const CAB = 7.5, WAIST = 1.7, BOXY = 5;
const DOOR = { half: 0.65, y0: 1.05, y1: 2.95 }, PANE = { y0: 1.82, y1: 2.74, r: 0.12 };

/** Half the width at a height. */
const wide = (y: number) => y > CANT ? W * Math.max(0, 1 - ((y - CANT) / (CROWN - CANT)) ** BEND) ** (1 / BEND) : y < FOOT ? W - 0.25 * (FOOT - y) : W;
/** The cab's face at the middle, at a height. */
const face = (y: number) => HALF - (y > WAIST ? 0.55 * ((y - WAIST) / (CROWN - WAIST)) ** 1.7 : 0.18 * Math.max(0, 1 - y) ** 1.5);
// The cab's plan is a box with round corners.
const plan = (t: number) => Math.max(0, 1 - Math.abs(t) ** BOXY) ** (1 / BOXY);
const onFace = (lift: number) => (z: number, y: number): [number, number, number] => [CAB + (face(y) - CAB) * plan(z / wide(y)) + lift, y, z];
const onCheek = (n: number) => (x: number, y: number): [number, number, number] => [x, y, n * (wide(y) * plan((x - CAB) / (face(y) - CAB)) + 0.012)];
const AHEAD = new Vector3(1, 0, 0), UP = new Vector3(0, 1, 0);

/** The heights of the roof's bend, from the cant rail to the crown. */
const bend = (n: number) => Array.from({ length: n + 1 }, (_, i) => CANT + (CROWN - CANT) * Math.sin(Math.PI / 2 * i / n) ** (2 / BEND));

function nose() {
  const wrap = (ys: number[], f: typeof P.teal) => part(skin(ys.length - 1, 48, (r, c) => {
    const a = Math.PI * c / 48, y = ys[r], z = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / BOXY);
    return [CAB + (face(y) - CAB) * Math.sin(a) ** (2 / BOXY), y, z * wide(y)];
  }, AHEAD), f);
  wrap([0.5, 0.65, 0.8, FOOT], P.under);
  wrap([FOOT, 1.2, 1.45, WAIST, 1.9, 2.1, 2.3, 2.5, 2.7, 2.86, CANT], P.teal);
  wrap(bend(10), P.roof);
  part(patch(-1.08, 1.08, 1.76, 3.04, 0.26, onFace(0.012), AHEAD), P.mask);
  part(patch(-0.5, 0.5, 2.8, 2.94, 0.03, onFace(0.02), AHEAD), P.sign);
  for (const n of SIDES) {
    const [a, b] = n > 0 ? [0.72, 1.1] : [-1.1, -0.72];
    part(patch(a - 0.04, b + 0.04, 1.16, 1.5, 0.06, onFace(0.012), AHEAD), P.mask);
    part(patch(a, b, 1.2, 1.33, 0.05, onFace(0.02), AHEAD), P.head);
    part(patch(a, b, 1.38, 1.45, 0.03, onFace(0.02), AHEAD), P.tail);
    part(patch(7.62, 8.12, 1.84, 2.72, 0.1, onCheek(n), new Vector3(0, 0, n)), P.mask);
  }
  // The coupler, and the wall behind the driver.
  box(P.under, HALF - 0.4, HALF + 0.12, 0.62, 0.86, -0.13, 0.13);
  box(P.unit, HALF + 0.12, HALF + 0.2, 0.56, 0.92, -0.2, 0.2);
  box(P.lining, CAB - 0.12, CAB - 0.06, FLOOR, CANT, -1.28, 1.28);
}

// The end of a car: a wall, an open gangway and half of its bellows.
function rear(d: number) {
  const line = new Shape();
  line.moveTo(-W, FOOT);
  line.lineTo(W, FOOT);
  const ys = bend(10);
  for (const y of ys) line.lineTo(wide(y), y);
  for (const y of [...ys].reverse()) line.lineTo(-wide(y), y);
  line.closePath();
  const way = (p: Path) => round(p, -0.6, 0.6, FLOOR, 3, 0.12);
  line.holes.push(way(new Path()));
  // The turn puts the outline's x along z.
  const put = (s: Shape, x: number, t: number, f: typeof P.metal) => part(push(s, -t / 2, t).rotateY(Math.PI / 2).translate(d * x, 0, 0), f);
  put(line, HALF - 0.03, 0.06, P.metal);
  for (let i = 0; i < 4; i++) {
    const o = i % 2 * 0.05, fold = round(new Shape(), -0.8 + o, 0.8 - o, 0.9 + o, 3.14 - o, 0.14);
    fold.holes.push(way(new Path()));
    put(fold, HALF + 0.035 + i * 0.06, 0.06, P.rubber);
  }
}

/** One bogie, its middle at x. */
function bogie(x: number) {
  for (const a of SIDES) {
    const at = x + a * 1.05;
    part(new CylinderGeometry(0.08, 0.08, 1.7, 10).rotateX(Math.PI / 2).translate(at, 0.425, 0), P.wheel);
    for (const n of SIDES) {
      const z = n * (GAUGE / 2 + 0.03);
      part(new CylinderGeometry(0.425, 0.425, 0.13, 28).rotateX(Math.PI / 2).translate(at, 0.425, z), P.wheel);
      part(new CylinderGeometry(0.3, 0.3, 0.15, 20).rotateX(Math.PI / 2).translate(at, 0.425, z), P.under);
      box(P.unit, at - 0.16, at + 0.16, 0.29, 0.57, n * 0.86, n * 1.06);
    }
    box(P.unit, at - 0.5, at - a * 0.28, 0.3, 0.62, -0.45, 0.45);
  }
  for (const n of SIDES) {
    box(P.under, x - 1.35, x + 1.35, 0.5, 0.68, n * 0.88, n * 1.04);
    // The air spring, and the shoe for the third rail.
    part(new CylinderGeometry(0.26, 0.26, 0.2, 18).translate(x, 0.76, n * 0.92), P.rubber);
    box(P.unit, x - 0.22, x + 0.22, 0.2, 0.28, n * 1.06, n * 1.24);
  }
  box(P.under, x - 0.25, x + 0.25, 0.42, 0.7, -1, 1);
}

// The long side at n: a panel with holes, the glass, and two leaves a door.
function side(n: number, x0: number, x1: number, panes: [number, number][]) {
  const wall = new Shape([[x0, FOOT], [x1, FOOT], [x1, CANT], [x0, CANT]].map(([x, y]) => new Vector2(x, y)));
  for (const x of DOORS) wall.holes.push(round(new Path(), x - DOOR.half, x + DOOR.half, DOOR.y0, DOOR.y1, 0.08));
  for (const [a, b] of panes) {
    wall.holes.push(round(new Path(), a, b, PANE.y0, PANE.y1, PANE.r));
    pane(flat(round(new Shape(), a - 0.01, b + 0.01, PANE.y0 - 0.01, PANE.y1 + 0.01, PANE.r), n * (W - 0.015)));
  }
  part(push(wall, n > 0 ? W - 0.03 : -W, 0.03), P.metal);
  part(push(wall, n > 0 ? W - 0.07 : 0.04 - W, 0.03), P.lining);
  for (const x of DOORS) for (const d of SIDES) {
    const a = d < 0 ? x - DOOR.half + 0.01 : x + 0.008, b = d < 0 ? x - 0.008 : x + DOOR.half - 0.01;
    const leaf = round(new Shape(), a, b, DOOR.y0 + 0.02, DOOR.y1 - 0.015, 0.05), hole = [a + 0.11, b - 0.11, 1.55, 2.74, 0.09] as const;
    leaf.holes.push(round(new Path(), ...hole));
    part(push(leaf, n > 0 ? W - 0.045 : 0.005 - W, 0.04), P.teal, d);
    pane(flat(round(new Shape(), ...hole), n * (W - 0.02)), d);
  }
  // The sill and the gutter.
  box(P.under, x0, x1, 0.8, FOOT, n * 1.05, n * (W - 0.03));
  box(P.roof, x0, x1, CANT - 0.02, CANT + 0.025, n * (W - 0.02), n * (W + 0.02));
}

function shell(x0: number, x1: number) {
  const ys = bend(10), line = [...ys.map(y => [y, 1]), ...ys.slice(0, -1).reverse().map(y => [y, -1])];
  part(skin(1, line.length - 1, (r, c) => [r ? x1 : x0, line[c][0], line[c][1] * wide(line[c][0])], UP), P.roof);
  box(P.lining, x0, x1, 2.98, CANT, -1.28, 1.28);
  box(P.floor, x0, x1, FOOT, FLOOR, -1.3, 1.3);
  box(P.under, x0, x1, 0.82, FOOT, -1.05, 1.05);
  for (const n of SIDES) box(P.strip, x0 + 0.5, x1 - 0.5, 2.95, 2.98, n * 0.5, n * 0.64);
  // Two cooling units stand on the roof.
  for (const x of [-3.9, 3.9]) {
    box(P.roof, x - 1.3, x + 1.3, 3.36, 3.6, -0.72, 0.72);
    for (const n of SIDES) box(P.under, x + n * 0.62 - 0.42, x + n * 0.62 + 0.42, 3.6, 3.606, -0.42, 0.42);
  }
  // Benches stand under the windows, poles stand by the doors.
  for (const x of [-4.3, 0, 4.3]) for (const n of SIDES) {
    box(P.seat, x - 1.35, x + 1.35, 1.38, 1.48, n * 0.84, n * 1.26);
    box(P.seat, x - 1.35, x + 1.35, 1.48, 1.8, n * 1.18, n * 1.27);
    box(P.floor, x - 1.3, x + 1.3, FLOOR, 1.38, n * 1.0, n * 1.26);
    for (const d of SIDES) part(new CylinderGeometry(0.022, 0.022, 1.93, 8).translate(x + d * 1.38, 2.015, n * 0.86), P.pole);
  }
  for (const x of DOORS) part(new CylinderGeometry(0.022, 0.022, 1.93, 8).translate(x, 2.015, 0), P.pole);
  // The boxes under the floor.
  for (const [a, b, n, f] of [[-3.7, -1.5, 1, P.unit], [-1.2, 0.9, 1, P.under], [1.2, 3.6, 1, P.unit], [-3.5, -0.4, -1, P.under], [0, 1.6, -1, P.unit], [1.9, 3.7, -1, P.under]] as const) box(f, a, b, 0.36, 0.82, n * 0.35, n * 1.2);
  bogie(-5.6);
  bogie(5.6);
}

// Two panes stand between each two doors.
const PANES = [-4.3, 0, 4.3].flatMap((x): [number, number][] => [[x - 1.27, x - 0.04], [x + 0.04, x + 1.27]]);
const TAIL: [number, number] = [-8.38, -7.3];
/** The car at each end of the train. Its cab is at +x. */
export function cabCar() {
  for (const n of SIDES) side(n, -HALF, CAB, [TAIL, ...PANES]);
  shell(-HALF, CAB);
  rear(-1);
  nose();
}
/** The car in the middle. */
export function midCar() {
  for (const n of SIDES) side(n, -HALF, HALF, [TAIL, ...PANES, [7.3, 8.38]]);
  shell(-HALF, HALF);
  rear(-1);
  rear(1);
}
