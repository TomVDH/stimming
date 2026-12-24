// The shunter at true size: a diesel locomotive of 9 m with three axles, after the Belgian green and yellow ones.
// x runs along it, y is height over the rails. The long bonnet is at +x, and the cab stands behind the middle.
import { CylinderGeometry, Path, Shape, ShapeGeometry } from 'three';
import { buffers } from './carriage.js';
import { across, hull, steps } from './hull.js';
import { box, finish, flat, pane, part, push, round, under } from './kit.js';
import { rod } from './panto.js';
import { GAUGE, TRAINS } from './sizes.js';

const P = {
  green: finish(0x17392c, 0.36), yellow: finish(0xd49c08, 0.36), black: finish(0x101213, 0.5), roof: finish(0x20302a, 0.55), deck: finish(0x3a3f40, 0.8, 0.2), frame: finish(0x1b1e1f, 0.7, 0.25),
  steel: finish(0x8b8782, 0.35, 0.8), wheel: finish(0x3a3836, 0.55, 0.5), grille: finish(0x0d1311, 0.7, 0.2), stack: finish(0x4a4744, 0.6, 0.5),
  lining: finish(0xb5b8a8, 0.6, 0, 0.35), floor: finish(0x3f4243, 0.8, 0, 0.4), seat: finish(0x23282b, 0.7), head: finish(0xfff6e6, 0.4, 0, 0, 2), tail: finish(0xd01a10, 0.4, 0, 0, 3),
};
const SIDES = [-1, 1], { floor: FLOOR, cars: [{ long: LONG }] } = TRAINS.shunter;
// The buffers stand 0.24 m out of the beam.
const END = LONG / 2 - 0.24, DECK = 1.3, W = 1.38;
const AXLES = [-1.75, 0, 1.75], WHEEL = 0.5;

/** A bonnet from a to b, half wide and as high as top. out is the way to its free end. */
function bonnet(a: number, b: number, half: number, top: number, out: 1 | -1, bands: number[]) {
  const tip = out > 0 ? b : a, long = b - a;
  across(round(new Shape(), -half, half, DECK - 0.1, top, 0.14), (a + b) / 2, long, P.green);
  // The yellow bands run round the free end, each one longer than the one over it.
  bands.forEach((y, i) => {
    const back = out > 0 ? a + 0.5 + i * 0.35 : b - 0.12 - i * 0.12;
    for (const n of SIDES) box(P.yellow, back, tip + out * 0.006, y, y + 0.12, n * (half - 0.01), n * (half + 0.006));
    box(P.yellow, tip - out * 0.02, tip + out * 0.006, y, y + 0.12, -half, half);
  });
  for (const n of SIDES) {
    // The lamps: white over red, on the free end.
    for (const [y, r, f] of [[top - 0.24, 0.1, P.head], [DECK + 0.22, 0.065, P.tail]] as const) {
      part(new CylinderGeometry(r + 0.03, r + 0.03, 0.06, 14).rotateZ(Math.PI / 2).translate(tip + out * 0.03, y, n * (half - 0.2)), P.black);
      // At the rear the white lamps lead when the shunter backs, so the two colours change places.
      part(new CylinderGeometry(r, r, 0.02, 14).rotateZ(Math.PI / 2).translate(tip + out * 0.065, y, n * (half - 0.2)), out > 0 ? f : f === P.head ? P.black : P.tail);
    }
    // Doors to the engine, drawn as their joints.
    for (let x = a + 0.55; x < b - 0.3; x += 0.62) box(P.black, x - 0.006, x + 0.006, DECK + 0.05, top - 0.12, n * (half - 0.01), n * (half + 0.008));
  }
}

// The cab: its ends, and its section.
const REAR = -2.35, FRONT = -0.4, SILL = 2.35, HEAD = 3.22, CANT = 3.36, CROWN = 3.78;
const HULL = hull(W, DECK, CANT, CROWN, 2.2, 0);
function cab() {
  for (const n of SIDES) {
    const wall = new Shape().moveTo(REAR, DECK).lineTo(FRONT, DECK).lineTo(FRONT, CANT).lineTo(REAR, CANT).closePath() as Shape;
    for (const [a, b] of [[REAR + 0.14, REAR + 0.86], [REAR + 1.05, FRONT - 0.14]]) {
      const hole = [a, b, SILL, HEAD, 0.07] as const;
      wall.holes.push(round(new Path(), ...hole));
      pane(flat(round(new Shape(), ...hole), n * (W - 0.02)));
    }
    part(push(wall, n > 0 ? W - 0.04 : -W, 0.04), P.green);
    box(P.yellow, REAR, FRONT, 1.7, 1.82, n * (W - 0.01), n * (W + 0.005));
    box(P.lining, REAR + 0.05, FRONT - 0.05, FLOOR, SILL - 0.04, n * (W - 0.07), n * (W - 0.05));
    // The door with its two rails.
    for (const x of [REAR + 0.08, REAR + 0.94]) {
      box(P.black, x - 0.007, x + 0.007, DECK + 0.03, HEAD + 0.06, n * (W - 0.01), n * (W + 0.004));
      part(new CylinderGeometry(0.018, 0.018, 1.2, 6).translate(x, 1.95, n * (W + 0.05)), P.yellow);
    }
  }
  // The end walls have a window on each side of the bonnet.
  for (const [x, d] of [[REAR + 0.02, -1], [FRONT - 0.02, 1]]) {
    const wall = HULL.outline();
    for (const n of SIDES) {
      const hole = [n > 0 ? 0.12 : -1.2, n > 0 ? 1.2 : -0.12, d > 0 ? 2.72 : 2.4, HEAD, 0.07] as const;
      wall.holes.push(round(new Path(), ...hole));
      pane(new ShapeGeometry(round(new Shape(), ...hole), 2).rotateY(d * Math.PI / 2).translate(x, 0, 0));
    }
    across(wall, x, 0.04, P.green);
  }
  HULL.vault(REAR - 0.16, FRONT + 0.16, P.roof);
  box(P.lining, REAR + 0.04, FRONT - 0.04, CANT - 0.03, CANT, 0.05 - W, W - 0.05);
  box(P.floor, REAR + 0.04, FRONT - 0.04, FLOOR - 0.04, FLOOR, 0.05 - W, W - 0.05);
  box(P.black, FRONT - 0.5, FRONT - 0.08, FLOOR, 2.3, -0.9, 0.9);
  box(P.seat, REAR + 0.55, REAR + 0.63, 1.95, 2.55, 0.25, 0.75);
}

/** The shunter. */
export function shunter() {
  bonnet(FRONT - 0.02, END - 0.35, 0.86, 2.68, 1, [2.2, 1.95, 1.7]);
  bonnet(0.35 - END, REAR + 0.02, 0.86, 2.3, -1, [1.95, 1.7]);
  cab();
  for (const n of SIDES) {
    // Air for the engine, high on the long bonnet.
    box(P.grille, 2.45, 3.6, 2.36, 2.56, n * 0.84, n * 0.866);
    for (const y of steps(2.38, 2.52, 3)) box(P.green, 2.45, 3.6, y, y + 0.02, n * 0.86, n * 0.88);
    // The deck's edge, and the rail along it.
    box(P.yellow, -END, END, DECK - 0.09, DECK, n * (W + 0.005), n * (W + 0.02));
    for (const [a, b] of [[FRONT + 0.12, END - 0.06], [0.06 - END, REAR - 0.12]]) {
      const count = Math.max(1, Math.round((b - a) / 1.3));
      for (const x of steps(a, b, count)) rod([x, DECK, n * 1.33], [x, 2.25, n * 1.33], 0.016, P.yellow);
      rod([a, 2.25, n * 1.33], [b, 2.25, n * 1.33], 0.018, P.yellow);
    }
    // Two steps at each corner, between two plates.
    for (const d of SIDES) for (const u of [0.3, 0.72]) box(P.frame, d * (END - u) - 0.012, d * (END - u) + 0.012, 0.4, DECK - 0.1, n * (W - 0.3), n * (W - 0.02));
    for (const d of SIDES) for (const y of [0.42, 0.82]) {
      box(P.frame, d * (END - 0.72), d * (END - 0.3), y, y + 0.04, n * (W - 0.32), n * (W + 0.02));
      box(P.yellow, d * (END - 0.72), d * (END - 0.3), y, y + 0.04, n * (W + 0.02), n * (W + 0.03));
    }
    // A tank hangs between the wheels.
    box(P.green, -1.2, 1.2, 0.96, DECK - 0.1, n * 0.9, n * (W - 0.06));
  }
  box(P.deck, -END, END, DECK - 0.1, DECK, -W, W);
  box(P.frame, -END + 0.1, END - 0.1, 0.78, DECK - 0.1, -0.62, 0.62);
  part(new CylinderGeometry(0.1, 0.12, 0.5, 14).translate(0.55, 2.86, 0.3), P.stack);
  for (const d of SIDES) {
    // The beam has warning stripes.
    box(P.black, d * (END - 0.14), d * END, 0.72, DECK - 0.02, -1.32, 1.32);
    for (let i = -3; i <= 3; i++) {
      const z = i * 0.38, stripe = new Shape().moveTo(z - 0.17, 0.74).lineTo(z + 0.02, 0.74).lineTo(z + 0.17, 1.26).lineTo(z - 0.02, 1.26).closePath() as Shape;
      across(stripe, d * (END + 0.002), 0.008, P.yellow);
    }
    buffers(d * END, d);
  }
  under(() => {
    for (const x of AXLES) {
      part(new CylinderGeometry(0.08, 0.08, 1.7, 8).rotateX(Math.PI / 2).translate(x, WHEEL, 0), P.steel);
      for (const n of SIDES) {
        const z = n * (GAUGE / 2 + 0.03);
        part(new CylinderGeometry(WHEEL, WHEEL, 0.13, 28).rotateX(Math.PI / 2).translate(x, WHEEL, z), P.steel);
        part(new CylinderGeometry(WHEEL - 0.07, WHEEL - 0.07, 0.15, 20).rotateX(Math.PI / 2).translate(x, WHEEL, z), P.wheel);
        part(new CylinderGeometry(0.09, 0.09, 0.34, 10).rotateX(Math.PI / 2).translate(x, WHEEL - 0.2, n * 0.88), P.steel);
      }
    }
    // A rod joins the three wheels on each side.
    for (const n of SIDES) box(P.steel, AXLES[0] - 0.12, AXLES[2] + 0.12, WHEEL - 0.27, WHEEL - 0.13, n * 0.96, n * 1.02);
  });
}
