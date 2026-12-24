// The parts that railway carriages share: bogies, buffers, and side walls with windows and door leaves.
// x runs along a car, y is height over the rails, z is across it.
import { CylinderGeometry, Path, Shape, ShapeGeometry } from 'three';
import { clear } from './hull.js';
import { box, finish, flat, pane, part, push, round, turnOver } from './kit.js';
import type { Finish } from './kit.js';
import { GAUGE } from './sizes.js';

const SIDES = [-1, 1];
const STEEL = finish(0x6d6a66, 0.4, 0.8), DARK = finish(0x212527, 0.78, 0.25), FRAME = finish(0x34383a, 0.65, 0.4), RUBBER = finish(0x121314, 0.9), POLE = finish(0xb9bdbd, 0.35, 0.3, 0.6);

/** Two axles in a frame, the middle at x. axle is half the wheelbase, r the wheel's radius, and top the foot of the car over it. */
export function truck(x: number, { axle, r, top }: { axle: number; r: number; top: number }) {
  const beam = r + 0.17;
  for (const a of SIDES) {
    const at = x + a * axle;
    part(new CylinderGeometry(0.08, 0.08, 1.7, 8).rotateX(Math.PI / 2).translate(at, r, 0), STEEL);
    for (const n of SIDES) {
      const z = n * (GAUGE / 2 + 0.03);
      part(new CylinderGeometry(r, r, 0.13, 24).rotateX(Math.PI / 2).translate(at, r, z), STEEL);
      part(new CylinderGeometry(r * 0.67, r * 0.67, 0.15, 16).rotateX(Math.PI / 2).translate(at, r, z), DARK);
      box(FRAME, at - 0.18, at + 0.18, r - 0.16, beam, n * 0.9, n * 1.13);
      // A coil spring on each side of the axle box.
      for (const d of SIDES) part(new CylinderGeometry(0.07, 0.07, beam - r + 0.08, 8).translate(at + d * 0.3, r + 0.04, n * 1.01), RUBBER);
    }
  }
  for (const n of SIDES) {
    box(DARK, x - axle - 0.42, x + axle + 0.42, beam, beam + 0.15, n * 0.92, n * 1.1);
    box(DARK, x - 0.45, x + 0.45, r - 0.05, beam, n * 0.92, n * 1.1);
    if (top > beam + 0.17) part(new CylinderGeometry(0.24, 0.24, top - beam - 0.15, 14).translate(x, (top + beam + 0.15) / 2, n * 0.95), RUBBER);
  }
  box(DARK, x - 0.28, x + 0.28, r, beam + 0.15, -0.95, 0.95);
}
/** Two buffers and a hook on the end wall at x. d is the way out. */
export function buffers(x: number, d: number) {
  for (const n of SIDES) {
    part(new CylinderGeometry(0.1, 0.13, 0.16, 12).rotateZ(-d * Math.PI / 2).translate(x + d * 0.08, 1.06, n * 0.875), DARK);
    part(new CylinderGeometry(0.24, 0.24, 0.04, 20).rotateZ(Math.PI / 2).translate(x + d * 0.22, 1.06, n * 0.875), FRAME);
    part(new CylinderGeometry(0.07, 0.07, 0.1, 10).rotateZ(Math.PI / 2).translate(x + d * 0.17, 1.06, n * 0.875), STEEL);
  }
  box(DARK, x, x + d * 0.2, 0.92, 1.12, -0.06, 0.06);
}

/** A side wall: half the car's width, the wall's foot, the sill and the head of its windows, the cant rail,
 * the inner floor, and the paints under, round and over the windows. */
export interface Wall { w: number; foot: number; sill: number; head: number; cant: number; floor: number; low: Finish; band: Finish; high: Finish; lining: Finish }
/** A pane in the wall: its middle, half its width, its foot and its top. */
export type Window = [x: number, half: number, y0: number, y1: number];
const plain = (a: number, b: number, y0: number, y1: number) => new Shape().moveTo(a, y0).lineTo(b, y0).lineTo(b, y1).lineTo(a, y1).closePath() as Shape;
/** The wall at side n from x0 to x1, clear of the doors by half. */
export function wall(n: number, x0: number, x1: number, o: Wall, doors: number[], half: number, windows: Window[]) {
  const { w } = o, inner = (s: Shape) => {
    const g = new ShapeGeometry(s, 2);
    if (n > 0) turnOver(g);
    part(g.translate(0, 0, n * (w - 0.05)), o.lining);
  };
  for (const [a, b] of clear(x0, x1, doors, half)) {
    box(o.low, a, b, o.foot, o.sill, n * (w - 0.04), n * w);
    inner(plain(a, b, o.floor, o.sill));
    const band = plain(a, b, o.sill, o.head);
    for (const [x, h, y0, y1] of windows) if (x - h > a && x + h < b) {
      const hole = [x - h, x + h, y0, y1, 0.09] as const;
      band.holes.push(round(new Path(), ...hole));
      pane(flat(round(new Shape(), ...hole), n * (w - 0.012)));
    }
    part(push(band, n > 0 ? w - 0.04 : -w, 0.04), o.band);
    inner(band);
  }
  box(o.high, x0, x1, o.head, o.cant, n * (w - 0.05), n * w);
}
/** The black rubber round a window at side n. w is half the car's width. */
export function rubber(n: number, w: number, [x, h, y0, y1]: Window) {
  const ring = round(new Shape(), x - h - 0.045, x + h + 0.045, y0 - 0.045, y1 + 0.045, 0.12);
  ring.holes.push(round(new Path(), x - h, x + h, y0, y1, 0.09));
  const g = new ShapeGeometry(ring, 2);
  if (n < 0) turnOver(g);
  part(g.translate(0, 0, n * (w + 0.004)), RUBBER);
}
/** Two sliding leaves with glass at x, from the step at y0 to the head at y1. sill is the foot of the glass. */
export function leaves(n: number, x: number, half: number, w: number, y0: number, y1: number, sill: number, f: Finish) {
  box(DARK, x - half, x + half, y0 - 0.16, y0, n * (w - 0.06), n * (w + 0.05));
  for (const d of SIDES) {
    const a = d < 0 ? x - half + 0.01 : x + 0.007, b = d < 0 ? x - 0.007 : x + half - 0.01, hole = [a + 0.1, b - 0.1, sill, y1 - 0.16, 0.07] as const;
    const leaf = round(new Shape(), a, b, y0 + 0.02, y1 - 0.01, 0.05);
    leaf.holes.push(round(new Path(), ...hole));
    part(push(leaf, n > 0 ? w - 0.045 : 0.005 - w, 0.04), f, [d, 0, 0]);
    pane(flat(round(new Shape(), ...hole), n * (w - 0.02)), [d, 0, 0]);
    part(new CylinderGeometry(0.018, 0.018, 1.2, 6).translate(x + d * (half + 0.06), y0 + 1, n * (w + 0.03)), POLE);
  }
}
