// The buses at true size: a city bus of 12 m, and the two bodies of a bendy bus of 18 m.
// x runs along the bus, y is height over the road, the doors are at +z. The front has x 0 between its axles.
import { CylinderGeometry, Path, Shape, TorusGeometry, Vector3 } from 'three';
import { bellows, clear, fans, hull, pod, steps } from './hull.js';
import { box, finish, flat, onRoad, pane, part, patch, push, round } from './kit.js';
import { BUS, LONG } from './sizes.js';
import type { Livery } from './sizes.js';

const FLEMISH = {
  paint: finish(0xdadbd8, 0.32), yellow: finish(0xcf8e00, 0.34), skirt: finish(0x55595b, 0.5), black: finish(0x0a0c0d, 0.15), roof: finish(0xc4c6c3, 0.55), unit: finish(0x7b7f7f, 0.65), under: finish(0x1c1e1f, 0.85),
  tyre: finish(0x121314, 0.92), rim: finish(0x9a9c9c, 0.4, 0.7), hub: finish(0x4a4c4d, 0.5, 0.6), rubber: finish(0x161718, 0.9),
  lining: finish(0xc3c6c3, 0.6, 0, 0.4), floor: finish(0x51575a, 0.75, 0, 0.5), seat: finish(0x2c4a5c, 0.7, 0, 0.6), pole: finish(0xc9a23a, 0.35, 0.2, 0.7),
  strip: finish(0xfff3dc, 0.5, 0, 0, 1), head: finish(0xfff6e6, 0.4, 0, 0, 1), tail: finish(0xd01a10, 0.4, 0, 0, 0.6), sign: finish(0xd98a1e, 0.5, 0, 0, 0.5), amber: finish(0xb3661a, 0.4),
};
const COPPER = finish(0x8c3812, 0.4);
// The builders read their paints here. brussels has a copper skirt and copper mirrors, and no yellow blocks.
let P = FLEMISH, brussels = false;
function wear(livery: Livery = 'flemish') {
  brussels = livery === 'brussels';
  P = brussels ? { ...FLEMISH, paint: finish(0x7e8286, 0.34, 0.25), yellow: COPPER, skirt: COPPER, roof: finish(0x969a9c, 0.5, 0.15), seat: finish(0x6b4a30, 0.7, 0, 0.6) } : FLEMISH;
}
const SIDES = [-1, 1], W = 1.275, FLOOR = BUS.floor, FOOT = 0.24, SILL = 1.1, BAND = 2.5, CANT = 2.62, CROWN = 2.86;
// The windscreen starts lower than the side windows.
const DASH = 0.98;
const SKIRT = 0.42, WHEEL = 0.48, ARCH = 0.54, DOOR = 0.62;
const BODY = hull(W, FOOT, CANT, CROWN, 2.4, 0.1);

// The front, from its corner to the bumper.
const FRONT = BUS.front, CORNER = FRONT - 0.63;
const face = (y: number) => FRONT - (y > DASH ? 0.22 * ((y - DASH) / (CROWN - DASH)) ** 1.6 : 0.08 * (DASH - y));
function front() {
  const { wrap, onFace, ahead } = BODY.nose(CORNER, face, 5), glass = steps(DASH, 2.36, 6);
  wrap(steps(FOOT, DASH, 5), P.paint);
  // The pillars stand at the corners, between the windscreen and the side glass.
  for (const [a, b] of [[0, 0.17], [0.215, 0.785], [0.83, 1]]) wrap(glass, null, a, b);
  for (const a of [0.17, 0.785]) wrap(glass, P.black, a, a + 0.045);
  wrap([2.36, 2.45, 2.54, CANT], P.black);
  wrap(BODY.roof(), P.roof);
  // A skirt, and a yellow block beside the middle.
  wrap(steps(FOOT, SKIRT, 2), P.skirt, 0, 1, 0.006);
  if (!brussels) part(patch(-0.62, -0.14, SKIRT + 0.02, DASH - 0.03, 0.02, onFace(0.012), ahead), P.yellow);
  part(patch(-0.85, 0.85, 2.4, 2.56, 0.03, onFace(0.015), ahead), P.sign);
  part(patch(-0.6, 0.6, 0.34, 0.5, 0.05, onFace(0.012), ahead), P.under);
  for (const n of SIDES) {
    const [a, b] = n > 0 ? [0.7, 1.08] : [-1.08, -0.7];
    part(patch(a - 0.04, b + 0.04, 0.52, 0.74, 0.07, onFace(0.012), ahead), P.black);
    part(patch(a, b, 0.6, 0.7, 0.045, onFace(0.02), ahead), P.head);
    part(patch(a, b, 0.55, 0.58, 0.012, onFace(0.02), ahead), P.amber);
    // A mirror hangs from an arm at each top corner.
    box(P.black, FRONT - 0.3, FRONT + 0.12, 2.3, 2.34, n * 1.2, n * 1.25);
    box(P.yellow, FRONT + 0.06, FRONT + 0.14, 1.82, 2.34, n * 1.2, n * 1.42);
  }
  // The driver's place: the dash, the wheel, the seat and the wall behind it.
  box(P.under, FRONT - 0.75, FRONT - 0.3, FLOOR, DASH + 0.02, -1.1, 1.1);
  part(new TorusGeometry(0.23, 0.018, 6, 24).rotateY(Math.PI / 2).rotateZ(-0.9).translate(FRONT - 0.85, 1.12, -0.7), P.black);
  box(P.seat, 4.05, 4.5, 0.7, 0.8, -0.95, -0.45);
  box(P.seat, 3.98, 4.08, 0.8, 1.45, -0.95, -0.45);
  box(P.lining, 3.72, 3.76, FLOOR, 1.5, -1.22, -0.3);
}

// The rear, with the engine behind its last wall. x is the bumper.
function rear(x: number) {
  const { wrap, onFace, ahead } = BODY.nose(x + 0.22, y => x + (y > SILL ? 0.05 * (y - SILL) : 0), 5);
  wrap(steps(FOOT, CANT, 6), P.paint);
  wrap(BODY.roof(), P.roof);
  wrap(steps(FOOT, SKIRT, 2), P.skirt, 0, 1, 0.006);
  part(patch(-0.95, 0.95, 1.4, 2.3, 0.1, onFace(0.012), ahead), P.black);
  part(patch(-0.35, 0.35, 2.36, 2.52, 0.03, onFace(0.015), ahead), P.sign);
  part(patch(-0.62, 0.62, 0.5, 1.15, 0.06, onFace(0.012), ahead), P.under);
  for (let y = 0.58; y < 1.1; y += 0.09) part(patch(-0.56, 0.56, y, y + 0.025, 0.01, onFace(0.02), ahead), P.hub);
  for (const n of SIDES) {
    const [a, b] = n > 0 ? [0.9, 1.06] : [-1.06, -0.9];
    part(patch(a - 0.03, b + 0.03, 0.66, 1.3, 0.06, onFace(0.012), ahead), P.black);
    part(patch(a, b, 0.96, 1.26, 0.04, onFace(0.02), ahead), P.tail);
    part(patch(a, b, 0.7, 0.9, 0.04, onFace(0.02), ahead), P.amber);
  }
  box(P.lining, x + 0.22, x + 0.95, FLOOR, 1.35, 0.4 - W, W - 0.4);
}

/** A yellow block that leans, x its middle and wide its width. */
function slash(n: number, x: number, wide: number, y0: number, y1: number) {
  const h = wide / 2, lean = 0.1;
  part(flat(new Shape().moveTo(x - h - lean, y0).lineTo(x + h - lean, y0).lineTo(x + h + lean, y1).lineTo(x - h + lean, y1).closePath() as Shape, n * (W + 0.005)), P.yellow);
}
// The long side at n: the painted panel with its wheel arches, the dark band with the windows, and the doors.
function side(n: number, x0: number, x1: number, axles: number[], doors: number[]) {
  // The skirt, and a yellow slanted block on the longest free panel. The copper skirt has a thin line over it.
  const gone = clear(x0, x1, doors, DOOR).flatMap(([a, b]) => clear(a, b, axles.filter(x => x > a && x < b), WHEEL + 0.01)), [a0, b0] = gone.reduce((m, q) => q[1] - q[0] > m[1] - m[0] ? q : m);
  for (const [a, b] of gone) box(P.skirt, a, b, FOOT, SKIRT, n * (W - 0.02), n * (W + 0.004));
  if (brussels) for (const [a, b] of gone) box(P.skirt, a, b, SKIRT + 0.05, SKIRT + 0.075, n * (W - 0.02), n * (W + 0.004));
  else slash(n, (a0 + b0) / 2, 0.62, SKIRT, SILL);
  // A skin outside and a lining inside.
  const both = (s: Shape, f: typeof P.paint, fine?: number) => { part(push(s, n > 0 ? W - 0.03 : -W, 0.03, fine), f); part(push(s, n > 0 ? W - 0.06 : 0.035 - W, 0.025, fine), P.lining); };
  const low = Math.asin((WHEEL - FOOT) / ARCH);
  for (const [a, b] of clear(x0, x1, doors, DOOR)) {
    const panel = new Shape();
    panel.moveTo(a, FOOT);
    for (const x of [...axles].sort((p, q) => p - q)) if (x > a && x < b) panel.lineTo(x - ARCH * Math.cos(low), FOOT).absarc(x, WHEEL, ARCH, Math.PI + low, -low, true);
    panel.lineTo(b, FOOT);
    panel.lineTo(b, SILL);
    panel.lineTo(a, SILL);
    panel.closePath();
    both(panel, P.paint, 5);
    const band = new Shape();
    band.moveTo(a, SILL);
    band.lineTo(b, SILL);
    band.lineTo(b, BAND);
    band.lineTo(a, BAND);
    band.closePath();
    const count = b - a < 0.4 ? 0 : Math.max(1, Math.round((b - a) / 1.55)), step = (b - a) / count;
    for (let i = 0; i < count; i++) {
      const hole = [a + i * step + 0.045, a + (i + 1) * step - 0.045, SILL + 0.06, BAND - 0.06, 0.07] as const;
      band.holes.push(round(new Path(), ...hole));
      pane(flat(round(new Shape(), ...hole), n * (W - 0.012)));
    }
    both(band, P.black);
  }
  box(P.paint, x0, x1, BAND, CANT, n * (W - 0.05), n * W);
  for (const x of doors) {
    box(P.under, x - DOOR, x + DOOR, FOOT, FLOOR + 0.01, n * (W - 0.06), n * W);
    for (const d of SIDES) {
      const a = d < 0 ? x - DOOR + 0.01 : x + 0.006, b = d < 0 ? x - 0.006 : x + DOOR - 0.01, z = n * (W - 0.012);
      const leaf = round(new Shape(), a, b, FLOOR + 0.03, BAND - 0.015, 0.03), hole = [a + 0.065, b - 0.065, FLOOR + 0.14, BAND - 0.1, 0.05] as const;
      leaf.holes.push(round(new Path(), ...hole));
      // Each leaf swings in round its outer edge.
      const hinge: [number, number, number] = [d * 2, x + d * DOOR, W];
      part(push(leaf, n > 0 ? W - 0.035 : -W, 0.035), P.black, hinge);
      pane(flat(round(new Shape(), ...hole), z), hinge);
      part(new CylinderGeometry(0.018, 0.018, 2.12, 8).translate(x + d * (DOOR + 0.08), 1.39, n * 0.6), P.pole);
    }
  }
}

function wheel(x: number, n: number, twin: boolean) {
  const turn = (r: number, w: number, z: number, f: typeof P.tyre) => part(new CylinderGeometry(r, r, w, 32).rotateX(Math.PI / 2).translate(x, WHEEL, n * z), f);
  onRoad(() => {
    turn(WHEEL, twin ? 0.58 : 0.28, twin ? 0.925 : 1.075, P.tyre);
    turn(0.3, 0.29, 1.077, P.rim);
    turn(0.21, 0.294, 1.077, P.hub);
    turn(0.11, 0.33, 1.077, P.rim);
  });
  // The arch over the wheel, and the wall behind it.
  const arch = new Shape();
  arch.absarc(0, 0, ARCH + 0.03, 0, Math.PI, false);
  arch.absarc(0, 0, ARCH, Math.PI, 0, true);
  part(push(arch, n > 0 ? 0.6 : 0.03 - W, W - 0.63, 5).translate(x, WHEEL, 0), P.under);
  box(P.under, x - ARCH, x + ARCH, FOOT, WHEEL + ARCH, n * 0.57, n * 0.6);
}

interface Plan { x0: number; x1: number; axles: number[]; twin: number[]; doors: number[]; rows: number[]; wide: number[] }
/** What each body has between its ends. rows holds seats on both sides; wide holds seats on the side with no doors. */
function shell({ x0, x1, axles, twin, doors, rows, wide }: Plan) {
  for (const n of SIDES) {
    side(n, x0, x1, axles, n > 0 ? doors : []);
    for (const x of axles) wheel(x, n, twin.includes(x));
    for (const [a, b] of clear(x0, x1, axles, ARCH)) box(P.floor, a, b, FOOT, FLOOR, n * 0.57, n * (W - 0.06));
    box(P.strip, x0 + 0.4, x1 - 0.4, 2.46, 2.48, n * 0.5, n * 0.62);
    part(new CylinderGeometry(0.016, 0.016, x1 - x0 - 0.8, 6).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, 2.12, n * 0.42), P.pole);
    for (const x of n > 0 ? rows : [...rows, ...wide]) {
      box(P.seat, x - 0.22, x + 0.22, 0.74, 0.82, n * 0.42, n * 1.18);
      box(P.seat, x - 0.28, x - 0.2, 0.82, 1.36, n * 0.42, n * 1.18);
      box(P.floor, x - 0.18, x + 0.1, FLOOR, 0.74, n * 0.6, n * 1.1);
    }
  }
  box(P.floor, x0, x1, 0.28, FLOOR, -0.57, 0.57);
  box(P.under, x0, x1, 0.2, 0.28, -0.57, 0.57);
  box(P.lining, x0, x1, 2.48, BAND, 0.05 - W, W - 0.05);
  BODY.vault(x0, x1, P.roof);
}
const unit = (x0: number, x1: number, half: number) => pod(x0, x1, half, 2.8, 0.2, P.unit);
/** The cooling unit, with its two fans. */
function cooler(x: number) {
  unit(x - 1.1, x + 1.1, 0.85);
  fans(x, 3.003, P.under);
}
/** Half of the bellows, from the end wall at x. d is the way to the joint. */
function joint(x: number, d: number) {
  bellows(BODY.outline(), [0.8, FLOOR, 2.4], [1.21, 0.3, 2.8], x, d, BUS.fold, 6, P.black, P.rubber);
  box(P.floor, x, x + d * BUS.fold, 0.28, FLOOR + 0.005, -0.8, 0.8);
}

const AXLES = [BUS.axle, -BUS.axle], doorsAt = (kind: 'bus' | 'bendy', mid: number) => BUS.doors[kind].map(d => mid - d);
/** The city bus. */
export function cityBus(_wire?: number, livery?: Livery) {
  wear(livery);
  const end = FRONT - LONG.bus;
  shell({ x0: end + 0.22, x1: CORNER, axles: AXLES, twin: [-BUS.axle], doors: doorsAt('bus', FRONT), rows: [2.6, 1.7, -1.6, -2.5, -3.3], wide: [0.9, -4.2, -5] });
  front();
  rear(end);
  unit(0.4, 4, 0.95);
  cooler(-2.6);
}
/** The front body of the bendy bus. */
export function bendyFront(_wire?: number, livery?: Livery) {
  wear(livery);
  const x0 = FRONT - BUS.joint + BUS.fold;
  shell({ x0, x1: CORNER, axles: AXLES, twin: [-BUS.axle], doors: doorsAt('bendy', FRONT).slice(0, 2), rows: [2.6, 1.7, -1.6, -2.5, -3.3], wide: [0.9] });
  front();
  joint(x0, -1);
  unit(0.4, 4, 0.95);
  cooler(-2.2);
}
/** The rear body of the bendy bus. Its x 0 is halfway from the joint to its axle. */
export function bendyRear(_wire?: number, livery?: Livery) {
  wear(livery);
  const mid = (BUS.joint + BUS.last) / 2, half = (BUS.last - BUS.joint) / 2, end = mid - LONG.bendy, x1 = half - BUS.fold;
  shell({ x0: end + 0.22, x1, axles: [-half], twin: [-half], doors: doorsAt('bendy', mid).slice(2), rows: [-1.2, -2.1, -4.8], wide: [0.9, -0.3, -3.4] });
  joint(x1, 1);
  rear(end);
  cooler(-1.4);
}
