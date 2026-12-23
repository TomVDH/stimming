// The hull of a vehicle: a side wall with a roof that bends in, and a rounded nose. x runs along it, y is height.
import { Shape, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { pane, part, push, skin } from './kit.ts';
import type { Finish } from './kit.ts';

type Point = [number, number, number];
const UP = new Vector3(0, 1, 0);

/** The section: half width, foot, cant rail, crown, the bend's squareness, and how far the wall tucks in under the foot. */
export function hull(w: number, foot: number, cant: number, crown: number, bend: number, tuck = 0.25) {
  /** Half the width at a height. */
  const wide = (y: number) => y > cant ? w * Math.max(0, 1 - ((y - cant) / (crown - cant)) ** bend) ** (1 / bend) : y < foot ? w - tuck * (foot - y) : w;
  /** The heights of the bend, from the cant rail to the crown. */
  const roof = (n = 10) => Array.from({ length: n + 1 }, (_, i) => cant + (crown - cant) * Math.sin(Math.PI / 2 * i / n) ** (2 / bend));
  return {
    wide, roof,
    /** The whole section, with z as x. */
    outline() {
      const line = new Shape(), ys = roof();
      line.moveTo(-w, foot);
      line.lineTo(w, foot);
      for (const y of ys) line.lineTo(wide(y), y);
      for (const y of [...ys].reverse()) line.lineTo(-wide(y), y);
      line.closePath();
      return line;
    },
    /** The roof from x0 to x1. */
    vault(x0: number, x1: number, f: Finish) {
      const ys = roof(), line = [...ys.map(y => [y, 1]), ...ys.slice(0, -1).reverse().map(y => [y, -1])];
      part(skin(1, line.length - 1, (r, c) => [r ? x1 : x0, line[c][0], line[c][1] * wide(line[c][0])], UP), f);
    },
    /** An end that starts at x cab. face gives x at the middle for a height. boxy is the squareness of its plan. */
    nose(cab: number, face: (y: number) => number, boxy: number) {
      const out = Math.sign(face(foot) - cab), ahead = new Vector3(out, 0, 0);
      const plan = (t: number) => Math.max(0, 1 - Math.abs(t) ** boxy) ** (1 / boxy);
      return {
        ahead,
        /** A band round the nose at the given heights, as a paint or as glass. a0 and a1 are shares of the way round. */
        wrap(ys: number[], f: Finish | null, a0 = 0, a1 = 1) {
          const cols = Math.max(4, Math.round(48 * (a1 - a0)));
          const g: BufferGeometry = skin(ys.length - 1, cols, (r, c) => {
            const a = Math.PI * (a0 + (a1 - a0) * c / cols), y = ys[r], z = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / boxy);
            return [cab + (face(y) - cab) * Math.sin(a) ** (2 / boxy), y, z * wide(y)];
          }, ahead);
          if (f) part(g, f); else pane(g);
        },
        /** Maps z and height to the face, lifted off it. */
        onFace: (lift: number) => (z: number, y: number): Point => [cab + (face(y) - cab) * plan(z / wide(y)) + lift * out, y, z],
        /** Maps x and height to the nose's side at n. */
        onCheek: (n: number) => (x: number, y: number): Point => [x, y, n * (wide(y) * plan((x - cab) / (face(y) - cab)) + 0.012)],
      };
    },
  };
}
/** Stands a flat outline across the vehicle at x. */
export const across = (s: Shape, x: number, t: number, f: Finish) => part(push(s, -t / 2, t).rotateY(Math.PI / 2).translate(x, 0, 0), f);
