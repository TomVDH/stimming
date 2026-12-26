// A North American freight train at true size: a diesel locomotive of 22 m, a well car for containers, a grain hopper and a tank car.
// x runs along a car, y is height over the rails. The locomotive has its cab at +x.
import { BoxGeometry, CylinderGeometry, Shape, SphereGeometry, Vector3 } from 'three';
import { truck } from './carriage.js';
import { across, steps } from './hull.js';
import { box, finish, flat, pane, part, push, round, skin, under } from './kit.js';
import type { Finish } from './kit.js';
import { rod } from './panto.js';
import { BOX, GAUGE, TRAINS } from './sizes.js';

const P = {
  red: finish(0xa52f16, 0.4), black: finish(0x15171a, 0.45), hood: finish(0x1b1d20, 0.5), grille: finish(0x0b0c0d, 0.75, 0.2), fan: finish(0x3c4043, 0.6, 0.4), deck: finish(0x2b2e30, 0.8, 0.2), frame: finish(0x1d1f21, 0.75, 0.2),
  rail: finish(0xc8c4ba, 0.5), stripe: finish(0xc9c5bb, 0.5), steel: finish(0x8b8782, 0.35, 0.8), wheel: finish(0x3a3430, 0.6, 0.4), tank: finish(0x24272a, 0.6), seat: finish(0x23282b, 0.7), lining: finish(0x8f938c, 0.6, 0, 0.35),
  // A toy tints these with a car's own paint.
  pale: finish(0xd8d6cf, 0.55), dim: finish(0x8c8a84, 0.7), box: finish(0xe2e0da, 0.5), seam: finish(0x6d6b67, 0.7),
  head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3),
};
const SIDES = [-1, 1], [LOCO, WELL, HOPPER, TANK] = TRAINS.freight.cars.map(c => c.long / 2);
/** A coupler on the end at x. d is the way out. */
function coupler(x: number, d: number) {
  box(P.frame, x - d * 0.5, x + d * 0.12, 0.78, 0.98, -0.09, 0.09);
  box(P.wheel, x + d * 0.08, x + d * 0.28, 0.7, 1.04, -0.15, 0.15);
}
/** An outline seen from the side, half metres to each side of the middle. */
const slab = (points: [number, number][], half: number, f: Finish) => {
  const s = new Shape();
  points.forEach(([x, y], i) => { if (i) s.lineTo(x, y); else s.moveTo(x, y); });
  s.closePath();
  part(push(s, -half, 2 * half), f);
};

// ---- The locomotive ----
const DECK = 1.68, CAB = 1.52, HOOD = 0.98, BACK = 6.5;
/** Three axles in one frame, the middle at x. */
function bogie(x: number) {
  for (const a of [-2.05, 0, 2.05]) for (const n of SIDES) {
    const z = n * (GAUGE / 2 + 0.03);
    part(new CylinderGeometry(0.53, 0.53, 0.13, 26).rotateX(Math.PI / 2).translate(x + a, 0.53, z), P.steel);
    part(new CylinderGeometry(0.4, 0.4, 0.15, 18).rotateX(Math.PI / 2).translate(x + a, 0.53, z), P.wheel);
    box(P.frame, x + a - 0.24, x + a + 0.24, 0.34, 0.86, n * 0.92, n * 1.2);
  }
  for (const n of SIDES) {
    box(P.frame, x - 2.65, x + 2.65, 0.8, 1.06, n * 0.94, n * 1.16);
    for (const u of [-1.03, 1.03]) { part(new CylinderGeometry(0.15, 0.15, 0.42, 10).translate(x + u, 0.72, n * 1.08), P.wheel); box(P.frame, x + u - 0.3, x + u + 0.3, 0.42, 0.56, n * 0.96, n * 1.14); }
  }
}
function cab() {
  // The nose and the cab are one outline, with a windscreen that leans back.
  slab([[BACK, DECK], [10.18, DECK], [10.24, 2.3], [9.98, 2.86], [9.12, 3.18], [8.78, 4.2], [8.5, 4.46], [BACK, 4.5]], CAB, P.red);
  slab([[BACK - 0.05, 4.47], [8.52, 4.44], [8.5, 4.53], [BACK - 0.05, 4.57]], CAB + 0.03, P.black);
  // Two panes in the windscreen, a little out of the cab.
  const lean = (y: number) => 9.12 - (y - 3.18) / 3;
  for (const n of SIDES) {
    const [a, b] = n > 0 ? [0.06, 1.36] : [-1.36, -0.06];
    const sheet = (out: number, w: number) => skin(1, 1, (r, c) => { const y = r ? 4.08 + w : 3.27 - w; return [lean(y) + out, y, c ? b + w : a - w]; }, new Vector3(1, 0.3, 0));
    part(sheet(0.012, 0.06), P.black);
    pane(sheet(0.022, 0));
    // The side windows, with a door behind them.
    box(P.black, 7.0, 8.62, 3.22, 4.12, n * (CAB - 0.01), n * (CAB + 0.006));
    for (const [u, v] of [[7.06, 7.78], [7.86, 8.56]]) pane(flat(round(new Shape(), u, v, 3.28, 4.06, 0.06), n * (CAB + 0.014)));
    for (const u of [9.3, 9.42]) box(P.black, u, u + 0.012, DECK, 2.7, n * (CAB - 0.01), n * (CAB + 0.004));
    // Two lamps on the nose, and two low ones by the rails.
    part(new CylinderGeometry(0.1, 0.1, 0.05, 14).rotateZ(Math.PI / 2).translate(10.2, 2.52, n * 0.14), P.head);
    part(new CylinderGeometry(0.11, 0.11, 0.08, 14).rotateZ(Math.PI / 2).translate(10.72, 1.36, n * 1.05), P.head);
    box(P.red, BACK - 1.2, BACK, DECK, 3.1, n * (HOOD - 0.02), n * (HOOD + 0.006));
  }
  box(P.black, 8.6, 8.8, 4.26, 4.44, -0.75, 0.75);
  box(P.seat, 7.5, 8, 2.9, 3.6, -1.1, -0.6);
  box(P.seat, 7.5, 8, 2.9, 3.6, 0.6, 1.1);
}
function hood() {
  const top = 4.06, rear = -10.1;
  across(new Shape().moveTo(-HOOD, DECK).lineTo(HOOD, DECK).lineTo(HOOD, top - 0.22).lineTo(HOOD - 0.24, top).lineTo(0.24 - HOOD, top).lineTo(-HOOD, top - 0.22).closePath() as Shape, (rear + BACK) / 2, BACK - rear, P.hood);
  // The radiators spread out over the rear, and the brake's blower stands behind the cab.
  const wing = (half: number, foot: number, high: number) => new Shape().moveTo(-HOOD, foot - 0.45).lineTo(-half, foot).lineTo(-half, high).lineTo(half, high).lineTo(half, foot).lineTo(HOOD, foot - 0.45).closePath() as Shape;
  across(wing(1.5, 3.62, 4.42), -7.7, 4.5, P.hood);
  across(wing(1.26, 3.4, 4.32), 5.05, 2.3, P.hood);
  for (const n of SIDES) {
    for (const u of [-9.75, -8.3, -6.85]) box(P.grille, u, u + 1.3, 3.7, 4.34, n * 1.49, n * 1.512);
    box(P.grille, 4.1, 6, 3.5, 4.22, n * 1.25, n * 1.272);
    for (const y of steps(1.85, 3.0, 4)) box(P.grille, 3.05, 3.85, y, y + 0.16, n * (HOOD - 0.01), n * (HOOD + 0.012));
    // Doors to the engine, drawn as their joints.
    for (let x = -9.6; x < 2.9; x += 0.72) box(P.grille, x - 0.008, x + 0.008, DECK + 0.08, 3.16, n * (HOOD - 0.01), n * (HOOD + 0.01));
    part(new CylinderGeometry(0.07, 0.07, 0.03, 12).rotateZ(Math.PI / 2).translate(rear - 0.02, 3.4, n * 0.13), P.tail);
  }
  box(P.red, rear - 0.012, rear, DECK, 3.1, -HOOD, HOOD);
  for (const x of [-9.1, -7.7, -6.3]) { part(new CylinderGeometry(0.62, 0.66, 0.16, 22).translate(x, 4.48, 0), P.fan); part(new CylinderGeometry(0.5, 0.5, 0.012, 20).translate(x, 4.57, 0), P.grille); }
  for (const x of [4.6, 5.5]) part(new CylinderGeometry(0.4, 0.44, 0.14, 18).translate(x, 4.38, 0), P.fan);
  box(P.fan, 0.3, 1.5, 4.04, 4.24, -0.22, 0.22);
}
/** The locomotive. */
export function dieselLoco() {
  cab();
  hood();
  const end = LOCO - 0.3;
  box(P.deck, -end, end, DECK - 0.06, DECK, -1.56, 1.56);
  box(P.frame, -end, end, 1.14, DECK - 0.06, -0.95, 0.95);
  for (const n of SIDES) {
    box(P.stripe, -end, end, DECK - 0.16, DECK - 0.02, n * 1.55, n * 1.572);
    box(P.frame, -end + 1.1, end - 1.1, 1.3, DECK - 0.06, n * 0.95, n * 1.5);
    // The rail along the walkway, from the cab to the rear.
    const posts = steps(-end + 0.12, BACK - 0.3, 11);
    for (const x of posts) rod([x, DECK, n * 1.5], [x, DECK + 1, n * 1.5], 0.017, P.rail);
    for (const y of [DECK + 0.52, DECK + 1]) rod([posts[0], y, n * 1.5], [posts[posts.length - 1], y, n * 1.5], 0.017, P.rail);
    for (const d of SIDES) {
      // Steps at each corner, with a rail that leans over them.
      for (const y of [0.45, 0.8, 1.15]) box(P.stripe, d * (end - 0.75), d * (end - 0.15), y, y + 0.04, n * 1.2, n * 1.5);
      for (const u of [0.13, 0.77]) box(P.frame, d * (end - u) - 0.015, d * (end - u) + 0.015, 0.42, DECK - 0.06, n * 1.18, n * 1.52);
      rod([d * (end - 0.1), 0.7, n * 1.53], [d * (end - 0.1), DECK + 1, n * 1.5], 0.018, P.rail);
      rod([d * (end - 0.04), DECK + 1, n * 0.45], [d * (end - 0.04), DECK + 1, n * 1.5], 0.018, P.rail);
      rod([d * (end - 0.04), DECK, n * 0.45], [d * (end - 0.04), DECK + 1, n * 0.45], 0.018, P.rail);
    }
  }
  for (const d of SIDES) {
    // The plough under the end sheet.
    box(P.black, d * (end - 0.06), d * end, 0.95, DECK, -1.5, 1.5);
    slab([[d * (end - 0.1), 0.16], [d * (end + 0.1), 0.16], [d * end, 1.05], [d * (end - 0.1), 1.05]], 1.4, P.black);
    coupler(d * LOCO, d);
  }
  across(round(new Shape(), -1.35, 1.35, 0.34, 1.32, 0.3), 0, 6.4, P.tank);
  under(() => { for (const x of [-7.4, 7.4]) bogie(x); });
}

// ---- The wagons ----
const bogies = (at: number, top: number) => under(() => { for (const d of SIDES) truck(d * at, { axle: 0.88, r: 0.46, top }); });
/** The well car, with no load. Its floor lies low between its two bogies. */
export function wellCar() {
  const well = BOX.long / 2 + 0.14, half = BOX.wide / 2 + 0.06;
  for (const n of SIDES) {
    box(P.pale, -well, well, 0.36, 1.32, n * half, n * (half + 0.1));
    box(P.dim, -well, well, 1.26, 1.36, n * (half - 0.02), n * (half + 0.2));
    for (const x of steps(-well + 0.3, well - 0.3, 9)) box(P.dim, x - 0.05, x + 0.05, 0.38, 1.28, n * (half + 0.1), n * (half + 0.17));
  }
  box(P.dim, -well, well, 0.3, BOX.floor, -half, half);
  for (const d of SIDES) {
    box(P.pale, d * well, d * (well + 0.12), 0.36, 1.32, -half, half);
    slab([[d * (well + 0.1), 0.98], [d * (WELL - 0.08), 0.98], [d * (WELL - 0.08), 1.2], [d * (well + 0.1), 1.32]], 1.2, P.pale);
    box(P.dim, d * (WELL - 0.5), d * (WELL - 0.42), 1.2, 2.1, -0.9, -0.84);
    coupler(d * WELL, d);
  }
  bogies(WELL - 1.05, 0.98);
}
/** One container, with its foot at height 0. */
export function container() {
  const { long, wide, high } = BOX, x = long / 2, z = wide / 2;
  box(P.box, 0.06 - x, x - 0.06, 0.04, high - 0.03, 0.045 - z, z - 0.045);
  for (const n of SIDES) {
    // The folds of the steel wall.
    for (let u = 0.36 - x; u < x - 0.3; u += 0.42) box(P.box, u, u + 0.21, 0.17, high - 0.13, n * (z - 0.05), n * (z - 0.012));
    for (const [a, b] of [[0, 0.16], [high - 0.12, high]]) box(P.dim, -x, x, a, b, n * (z - 0.08), n * z);
    for (const d of SIDES) box(P.dim, d * (x - 0.12), d * x, 0, high, n * (z - 0.12), n * z);
    // Two doors with their bars close the rear.
    for (const u of [0.28, 0.82]) rod([-x - 0.012, 0.12, n * u], [-x - 0.012, high - 0.12, n * u], 0.02, P.seam);
  }
  for (const d of SIDES) for (const [a, b] of [[0, 0.16], [high - 0.12, high]]) box(P.dim, d * (x - 0.1), d * x, a, b, 0.1 - z, z - 0.1);
  box(P.seam, -x - 0.004, -x + 0.06, 0.14, high - 0.12, -0.012, 0.012);
}
/** The grain hopper: slopes at both ends, ribs, and three spouts under it. */
export function hopper() {
  const end = HOPPER - 0.35, half = 1.5;
  slab([[-5.4, 1.28], [5.4, 1.28], [end, 3.02], [end, 4.42], [-end, 4.42], [-end, 3.02]], half, P.pale);
  slab([[-end - 0.06, 4.4], [end + 0.06, 4.4], [end + 0.06, 4.5], [-end - 0.06, 4.5]], half + 0.05, P.dim);
  part(new BoxGeometry(2 * end - 0.8, 0.14, 0.72).translate(0, 4.56, 0), P.dim);
  for (const n of SIDES) {
    for (const x of steps(-end + 0.1, end - 0.1, 17)) { const low = Math.max(1.3, 1.28 + (Math.abs(x) - 5.4) * 0.62); box(P.pale, x - 0.04, x + 0.04, low, 4.4, n * (half - 0.01), n * (half + 0.09)); }
    box(P.dim, -HOPPER + 0.1, HOPPER - 0.1, 1.12, 1.34, n * (half - 0.16), n * (half + 0.06));
    for (const d of SIDES) for (const y of steps(1.5, 4.2, 7)) rod([d * (HOPPER - 0.16), y, n * 0.95], [d * (HOPPER - 0.16), y, n * 1.4], 0.014, P.dim);
    for (const d of SIDES) for (const z of [0.95, 1.4]) rod([d * (HOPPER - 0.16), 1.2, n * z], [d * (HOPPER - 0.16), 4.42, n * z], 0.018, P.dim);
  }
  for (const x of [-3.5, 0, 3.5]) {
    slab([[x - 1.6, 1.3], [x + 1.6, 1.3], [x + 0.34, 0.52], [x - 0.34, 0.52]], 1.05, P.pale);
    box(P.wheel, x - 0.4, x + 0.4, 0.4, 0.54, -0.9, 0.9);
  }
  box(P.dim, 0.1 - HOPPER, HOPPER - 0.1, 0.98, 1.2, -0.3, 0.3);
  for (const d of SIDES) { box(P.dim, d * (HOPPER - 0.3), d * (HOPPER - 0.1), 1, 1.2, -1.5, 1.5); coupler(d * HOPPER, d); }
  bogies(HOPPER - 2.15, 0.98);
}
/** The tank car: one round tank on a frame, with its valves under a dome. */
export function tankCar() {
  const r = 1.48, y = 2.62, half = TANK - 1.35;
  part(new CylinderGeometry(r, r, 2 * half, 32, 1, true).rotateZ(Math.PI / 2).translate(0, y, 0), P.pale);
  for (const d of SIDES) {
    part(new SphereGeometry(r, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 1).rotateZ(-d * Math.PI / 2).translate(d * half, y, 0), P.pale);
    slab([[d * (half - 1.1), 1.0], [d * (half + 0.35), 1.0], [d * (half + 0.35), 1.7], [d * (half - 1.1), 1.4]], 1.05, P.dim);
    box(P.dim, d * (half - 0.4), d * (TANK - 0.1), 0.98, 1.2, -0.35, 0.35);
    box(P.dim, d * (TANK - 0.24), d * (TANK - 0.1), 1, 1.2, -1.45, 1.45);
    for (const n of SIDES) { rod([d * (TANK - 0.17), 1.2, n * 1.4], [d * (TANK - 0.17), 2.2, n * 1.4], 0.02, P.dim); rod([d * (TANK - 0.17), 2.2, -1.4], [d * (TANK - 0.17), 2.2, 1.4], 0.02, P.dim); }
    coupler(d * TANK, d);
  }
  for (const x of [-half * 0.5, half * 0.5]) part(new CylinderGeometry(r + 0.012, r + 0.012, 0.09, 32, 1, true).rotateZ(Math.PI / 2).translate(x, y, 0), P.dim);
  part(new CylinderGeometry(0.42, 0.46, 0.5, 20).translate(0, y + r + 0.1, 0), P.dim);
  for (const n of SIDES) {
    // A ladder and a small deck lead to the dome.
    for (const x of [-0.95, 0.95]) rod([x, y + r + 0.02, n * 0.75], [x, y + r + 0.9, n * 0.75], 0.018, P.dim);
    rod([-0.95, y + r + 0.9, n * 0.75], [0.95, y + r + 0.9, n * 0.75], 0.018, P.dim);
    box(P.dim, -1, 1, y + r - 0.3, y + r - 0.26, n * 0.5, n * 0.95);
    for (const x of [-0.24, 0.24]) rod([x, 1.05, n * 1.56], [x, y + 1.15, n * 1.56], 0.02, P.dim);
    for (const h of steps(1.3, y + 1, 7)) rod([-0.24, h, n * 1.56], [0.24, h, n * 1.56], 0.014, P.dim);
  }
  bogies(TANK - 2.1, 0.98);
}
