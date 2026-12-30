// The hull of a vehicle: a side wall with a roof that bends in, and a rounded nose. x runs along it, y is height.
import { CylinderGeometry, Path, Shape, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { pane, part, push, round, skin } from './kit.js';
import type { Finish } from './kit.js';

type Point = [number, number, number];
/** A share of the way round a nose, or that share for a height. */
type Share = number | ((y: number) => number);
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
      // The skin at the angle a and the height y, lifted off it.
      const spot = (a: number, y: number, lift: number): Point => {
        const s = Math.sin(a), c = Math.cos(a);
        return [cab + (face(y) - cab) * s ** (2 / boxy) + lift * s * out, y, Math.sign(c) * Math.abs(c) ** (2 / boxy) * (wide(y) + lift)];
      };
      const plan = (t: number) => Math.max(0, 1 - Math.abs(t) ** boxy) ** (1 / boxy);
      return {
        ahead,
        /** The point at an angle round the nose and a height, lifted off it. */
        spot,
        /** A band round the nose at the given heights, as a paint or as glass. a0 and a1 are shares of the way round. */
        wrap(ys: number[], f: Finish | null, a0: Share = 0, a1: Share = 1, lift = 0) {
          const from = ys.map(y => typeof a0 === 'number' ? a0 : a0(y)), to = ys.map(y => typeof a1 === 'number' ? a1 : a1(y));
          const cols = Math.max(4, Math.round(48 * Math.max(...to.map((t, i) => t - from[i]))));
          const g: BufferGeometry = skin(ys.length - 1, cols, (r, c) => spot(Math.PI * (from[r] + (to[r] - from[r]) * c / cols), ys[r], lift), ahead);
          if (f) part(g, f); else pane(g);
        },
        /** A band round the nose between two heights that change with the share of the way round. inside turns it to the cabin. */
        between(lo: (share: number) => number, hi: (share: number) => number, rows: number, f: Finish, a0 = 0, a1 = 1, { inside = false, lift = 0 } = {}) {
          const cols = Math.max(4, Math.round(48 * (a1 - a0)));
          part(skin(rows, cols, (r, c) => { const t = a0 + (a1 - a0) * c / cols; return spot(Math.PI * t, lo(t) + (hi(t) - lo(t)) * r / rows, lift); }, inside ? ahead.clone().negate() : ahead), f);
        },
        /** The share of the way round where the nose is z from its middle, at a height. */
        share: (z: number, y: number) => Math.acos(Math.sign(z) * Math.min(1, Math.abs(z) / wide(y)) ** (boxy / 2)) / Math.PI,
        /** A line round the nose. mid gives its height for each share of the way round. */
        line: (mid: (share: number) => number, high: number, f: Finish, lift = 0.012) => part(skin(1, 48, (r, c) => spot(Math.PI * c / 48, mid(c / 48) + (r - 0.5) * high, lift), ahead), f),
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
/** Points at even steps from a to b. */
export const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
/** The parts of a to b that stay clear of each middle in at by half. */
export function clear(a: number, b: number, at: number[], half: number) {
  const out: [number, number][] = [];
  for (const x of [...at].sort((p, q) => p - q)) { if (x - half > a) out.push([a, x - half]); a = Math.max(a, x + half); }
  if (b > a) out.push([a, b]);
  return out;
}
/** Half of a bellows: an end wall that starts at x, then folds to the joint. d is the way to the joint.
 * The sides and the roof stop at x, so no two faces share a place.
 * way is the opening and fold the bellows' outside, as half width, foot and top. */
export function bellows(wall: Shape, way: Point, fold: Point, x: number, d: number, long: number, folds: number, end: Finish, rubber: Finish) {
  const open = (s: Path) => round(s, -way[0], way[0], way[1], way[2], 0.1), [w, y0, y1] = fold;
  wall.holes.push(open(new Path()));
  const thick = 0.04, one = (long - thick) / folds;
  across(wall, x + d * thick / 2, thick, end);
  for (let i = 0; i < folds; i++) {
    const o = i % 2 * 0.07, s = round(new Shape(), o - w, w - o, y0 + o, y1 - o, 0.16);
    s.holes.push(open(new Path()));
    across(s, x + d * (thick + (i + 0.5) * one), one, rubber);
  }
}
/** A flat unit with round corners on a roof. */
export const pod = (x0: number, x1: number, half: number, y: number, high: number, f: Finish) =>
  part(push(round(new Shape(), x0, x1, -half, half, 0.14), 0, high).rotateX(-Math.PI / 2).translate(0, y, 0), f);
/** Two fans on top of a unit. */
export const fans = (x: number, y: number, f: Finish) => { for (const d of [-1, 1]) part(new CylinderGeometry(0.3, 0.3, 0.012, 24).translate(x + d * 0.5, y, 0), f); };
