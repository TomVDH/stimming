// The subway car at true size: 17.2 m long, 2.7 m wide, 3.6 m high, its floor 1.05 m over the rails.
// x runs along the car, y is height over the rails, the platform is at +z.
import { CylinderGeometry, Path, Shape, Vector2, Vector3 } from 'three';
import { across, hull, steps } from './hull.js';
import { box, finish, flat, pane, part, patch, push, round, skin, under } from './kit.js';
import { GAUGE, TRAINS } from './sizes.js';
import type { Finish } from './kit.js';
import type { Livery } from './sizes.js';

const PLAIN = {
  metal: finish(0xb4b9bb, 0.36, 0.7), roof: finish(0x7d8386, 0.6, 0.3), nose: finish(0x17565d, 0.3), door: finish(0x17565d, 0.3), mask: finish(0x07090a, 0.08),
  under: finish(0x25282a, 0.75, 0.3), unit: finish(0x3a3e41, 0.65, 0.4), wheel: finish(0x6d6a66, 0.4, 0.8), rubber: finish(0x101112, 0.9),
  lining: finish(0xc3c6c3, 0.6, 0, 0.4), floor: finish(0x4b5357, 0.7, 0, 0.6), seat: finish(0x1d6a70, 0.65, 0, 0.6), pole: finish(0xc9a23a, 0.35, 0.2, 0.7),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3), sign: finish(0xd98a1e, 0.5, 0, 0, 0.5),
};
const BAND = finish(0x0b0c0d, 0.4);
// The builders read their paints here. brussels has a silver nose, copper doors and a black band between the windows.
// rotterdam is silver with grey doors, and a grey and red block.
// It has a front of its own.
const SILVER = finish(0x8b8f94, 0.36, 0.35), SLATE = finish(0x34403f, 0.36), RED = finish(0x9c1722, 0.36);
let P = PLAIN, brussels = false, rotterdam = false;
function wear(livery?: Livery) {
  brussels = livery === 'brussels';
  rotterdam = livery === 'rotterdam';
  P = rotterdam ? { ...PLAIN, metal: SILVER, nose: SILVER, door: finish(0x4b5351, 0.38, 0.15), roof: finish(0x3b3f42, 0.55, 0.2), seat: finish(0x24405e, 0.7, 0, 0.6), pole: finish(0xb9bdbd, 0.35, 0.3, 0.6) } : brussels ? { ...PLAIN, metal: finish(0x7b7f83, 0.36, 0.35), nose: finish(0x7b7f83, 0.34, 0.3), door: finish(0x74401a, 0.36, 0.15), roof: finish(0x6c7073, 0.55, 0.3), seat: finish(0x7a3a1c, 0.65, 0, 0.6) } : PLAIN;
}
const { cars: [{ long, doors: DOORS }], floor: FLOOR } = TRAINS.subway, HALF = long / 2, W = 1.35, SIDES = [-1, 1];
// The side wall runs from its foot to the cant rail; the roof bends in over it.
const FOOT = 0.95, CANT = 3.02, CROWN = 3.45;
// The cab starts here. Its face is full at the bumper and leans back over the waist.
const CAB = 7.5, WAIST = 1.7;
const DOOR = { half: 0.65, y0: 1.05, y1: 2.95 }, PANE = { y0: 1.82, y1: 2.74, r: 0.12 };

const BODY = hull(W, FOOT, CANT, CROWN, 2.6);
/** The cab's face at the middle, at a height. */
const face = (y: number) => HALF - (y > WAIST ? 0.55 * ((y - WAIST) / (CROWN - WAIST)) ** 1.7 : 0.18 * Math.max(0, 1 - y) ** 1.5);

// Rotterdam's face leans back in one line from the bumper.
const GLASS = 1.74, lean = (y: number) => HALF - 0.68 * (Math.max(0, y - 1.1) / (CROWN - 1.1)) ** 1.15;
function slope() {
  const { wrap, onFace, ahead, share } = BODY.nose(CAB, lean, 5);
  // The windscreen is a little narrower at its top.
  const edge = (y: number) => share(1.2 - 0.08 * (Math.min(y, CANT) - GLASS), Math.min(y, CANT)), other = (y: number) => 1 - edge(y);
  // The skirt has an opening for the coupler.
  const gap = (y: number) => share(0.6 + (0.8 - y) * 0.9, y), end = (y: number) => 1 - gap(y), skirt = [0.5, 0.58, 0.68, 0.8];
  wrap(skirt, P.nose, 0, gap);
  wrap(skirt, P.nose, end, 1);
  wrap(skirt, P.under, gap, end, -0.12);
  wrap(steps(0.8, GLASS, 8), P.nose);
  const sill = [GLASS, 1.86], pane = steps(1.86, 2.62, 6), head = steps(2.62, CANT, 3);
  for (const ys of [sill, pane, head]) {
    wrap(ys, P.nose, 0, edge);
    wrap(ys, P.nose, other, 1);
    wrap(ys, ys === pane ? null : P.mask, edge, other);
  }
  wrap(BODY.roof(), P.roof);
  part(patch(-0.55, 0.55, 2.72, 2.92, 0.03, onFace(0.015), ahead), P.sign);
  const dot = (z: number, y: number, r: number, f: Finish, lift: number) => part(patch(z - r, z + r, y - r, y + r, r * 0.98, onFace(lift), ahead), f);
  // The grille over the windscreen, with a lamp in its middle.
  dot(0, 3.17, 0.075, P.mask, 0.012);
  dot(0, 3.17, 0.05, P.head, 0.022);
  for (const n of SIDES) {
    for (let i = 0; i < 7; i++) part(patch(n * (0.17 + i * 0.075) - 0.018, n * (0.17 + i * 0.075) + 0.018, 3.08, 3.26, 0.015, onFace(0.014), ahead), P.mask);
    dot(n * 0.98, 1.22, 0.1, P.mask, 0.01);
    dot(n * 0.98, 1.22, 0.082, P.head, 0.02);
    dot(n * 0.82, 1.17, 0.045, P.tail, 0.016);
    dot(n * 0.68, 1.15, 0.065, P.tail, 0.016);
    // The cab's side window: a straight front edge, and a round back.
    const [y0, y1, rows, cols] = [1.2, 2.94, 18, 10];
    part(skin(rows, cols, (r, c) => {
      const y = y0 + (y1 - y0) * (1 - Math.cos(Math.PI * r / rows)) / 2, bow = Math.max(0, 1 - Math.abs(2 * (y - y0) / (y1 - y0) - 1) ** 2.4) ** (1 / 2.4);
      const front = lean(y) - 0.24, x = front - (front - 7.2) * bow * (1 - c / cols), t = Math.max(0, (x - CAB) / (lean(y) - CAB));
      return [x, y, n * (W * (1 - t ** 5) ** 0.2 + 0.012)];
    }, new Vector3(0, 0, n)), P.mask);
  }
  // The wiper leans across the glass.
  part(patch(-0.014, 0.014, 1.6, 2.5, 0.012, (z, y) => onFace(0.024)(z + 0.2 - (y - 1.6) * 0.6, y), ahead), P.rubber);
  // The driver's floor, desk and seat.
  box(P.floor, CAB - 0.06, 8.2, FOOT, FLOOR, -1.15, 1.15);
  box(P.under, 7.98, 8.2, FLOOR, 1.78, -1, 1);
  box(P.seat, 7.58, 7.66, 1.5, 2.25, -0.24, 0.24);
}
function nose() {
  if (rotterdam) slope(); else upright();
  // The coupler, and the wall behind the driver.
  box(P.under, HALF - 0.4, HALF + 0.12, 0.62, 0.86, -0.13, 0.13);
  box(P.unit, HALF + 0.12, HALF + 0.2, 0.56, 0.92, -0.2, 0.2);
  box(P.lining, CAB - 0.12, CAB - 0.06, FLOOR, CANT, -1.28, 1.28);
}
// The other liveries' front: a full face with a dark mask.
function upright() {
  const { wrap, onFace, onCheek, ahead } = BODY.nose(CAB, face, 5);
  wrap([0.5, 0.65, 0.8, FOOT], P.under);
  wrap([FOOT, 1.2, 1.45, WAIST, 1.9, 2.1, 2.3, 2.5, 2.7, 2.86, CANT], P.nose);
  wrap(BODY.roof(), P.roof);
  part(patch(-1.08, 1.08, 1.76, 3.04, 0.26, onFace(0.012), ahead), P.mask);
  part(patch(-0.5, 0.5, 2.8, 2.94, 0.03, onFace(0.02), ahead), P.sign);
  for (const n of SIDES) {
    const [a, b] = n > 0 ? [0.72, 1.1] : [-1.1, -0.72];
    part(patch(a - 0.04, b + 0.04, 1.16, 1.5, 0.06, onFace(0.012), ahead), P.mask);
    part(patch(a, b, 1.2, 1.33, 0.05, onFace(0.02), ahead), P.head);
    part(patch(a, b, 1.38, 1.45, 0.03, onFace(0.02), ahead), P.tail);
    part(patch(7.62, 8.12, 1.84, 2.72, 0.1, onCheek(n), new Vector3(0, 0, n)), P.mask);
  }
}

// The end of a car: a wall, an open gangway and half of its bellows.
function rear(d: number) {
  const line = BODY.outline();
  const way = (p: Path) => round(p, -0.6, 0.6, FLOOR, 3, 0.12);
  line.holes.push(way(new Path()));
  across(line, d * (HALF + 0.02), 0.04, P.metal);
  for (let i = 0; i < 4; i++) {
    const o = i % 2 * 0.05, fold = round(new Shape(), -0.8 + o, 0.8 - o, 0.9 + o, 3.14 - o, 0.14);
    fold.holes.push(way(new Path()));
    across(fold, d * (HALF + 0.065 + i * 0.05), 0.05, P.rubber);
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
  if (brussels || rotterdam) {
    // The band runs from door to door, and leaves the panes and the doors free.
    const ends = [x0, ...[...DOORS].sort((a, b) => a - b).flatMap(x => [x - DOOR.half - 0.03, x + DOOR.half + 0.03]), x1];
    for (let i = 0; i < ends.length; i += 2) {
      const [a, b] = [ends[i], ends[i + 1]], band = new Shape([[a, 1.74], [b, 1.74], [b, 2.84], [a, 2.84]].map(([x, y]) => new Vector2(x, y)));
      for (const [p, q] of panes) if (p > a && q < b) band.holes.push(round(new Path(), p, q, PANE.y0, PANE.y1, PANE.r));
      part(flat(band, n * (W + 0.005)), BAND);
    }
  }
  // A grey and red block leans under the windows, and goes on over them.
  // Red is on the right for a person beside the train.
  if (rotterdam) for (const [y0, y1] of [[FOOT, 1.74], [2.84, CANT - 0.02]]) for (const [a, b, f] of [[-0.62, 0.02, SLATE], [0.1, 0.27, RED]] as const) {
    const at = (u: number, y: number) => 4.3 + n * (u + 0.2 * (y - 1.74)), block = new Shape([[at(a, y0), y0], [at(b, y0), y0], [at(b, y1), y1], [at(a, y1), y1]].map(([x, y]) => new Vector2(x, y)));
    part(flat(block, n * (W + 0.007)), f);
  }
  part(push(wall, n > 0 ? W - 0.07 : 0.04 - W, 0.03), P.lining);
  for (const x of DOORS) for (const d of SIDES) {
    const a = d < 0 ? x - DOOR.half + 0.01 : x + 0.008, b = d < 0 ? x - 0.008 : x + DOOR.half - 0.01;
    const leaf = round(new Shape(), a, b, DOOR.y0 + 0.02, DOOR.y1 - 0.015, 0.05), rim = rotterdam ? 0.14 : 0.11, hole = [a + rim, b - rim, rotterdam ? 1.72 : 1.55, 2.74, rotterdam ? 0.05 : 0.09] as const;
    leaf.holes.push(round(new Path(), ...hole));
    part(push(leaf, n > 0 ? W - 0.045 : 0.005 - W, 0.04), P.door, [d, 0, 0]);
    pane(flat(round(new Shape(), ...hole), n * (W - 0.02)), [d, 0, 0]);
  }
  // The sill and the gutter.
  box(rotterdam ? P.metal : P.under, x0, x1, 0.8, FOOT, n * 1.05, n * (rotterdam ? W : W - 0.03));
  box(P.roof, x0, x1, CANT - 0.02, CANT + 0.025, n * (W - 0.02), n * (W + 0.02));
}

function shell(x0: number, x1: number) {
  BODY.vault(x0, x1, P.roof);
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
  under(() => { for (const x of [-5.6, 5.6]) bogie(x); });
}

// Two panes stand between each two doors.
const PANES = [-4.3, 0, 4.3].flatMap((x): [number, number][] => [[x - 1.27, x - 0.04], [x + 0.04, x + 1.27]]);
const TAIL: [number, number] = [-8.38, -7.3];
/** The car at each end of the train. Its cab is at +x. */
export function subCab(_wire?: number, livery?: Livery) {
  wear(livery);
  for (const n of SIDES) side(n, -HALF, CAB, [TAIL, ...PANES]);
  shell(-HALF, CAB);
  rear(-1);
  nose();
}
/** The car in the middle. */
export function subMid(_wire?: number, livery?: Livery) {
  wear(livery);
  for (const n of SIDES) side(n, -HALF, HALF, [TAIL, ...PANES, [7.3, 8.38]]);
  shell(-HALF, HALF);
  rear(-1);
  rear(1);
}
