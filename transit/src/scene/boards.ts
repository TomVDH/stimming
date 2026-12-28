// Signs for any place: boards that hang, dark screens with lines of light, and road signs on posts.
// Each sign is flat paint on a thin box. No sign has a name or a logo. A place makes its own set with its parts.
import { BoxGeometry, Color, CylinderGeometry, Matrix4, Shape, ShapeGeometry, Vector2 } from 'three';
import type { BufferGeometry } from 'three';
import type { Parts, Tone } from '../../../shared/diorama/parts.js';
import type { Board, Mark, RoadSign, Screen } from '../boards.ts';
import type { Point } from '../lines.ts';

const rgb = (r: number, g: number, b: number) => new Color(r, g, b);
/** A number from 0 to 1 that stays the same for the same two numbers. */
const part = (a: number, b: number) => { const s = Math.sin(a * 12.99 + b * 78.23) * 43758.5; return s - Math.floor(s); };
/** The step between two layers of paint. */
const COAT = 0.012;
const round = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n: number): Point[] => Array.from({ length: n + 1 }, (_, i) => { const t = (from + (to - from) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
const rect = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Each digit as lines in a cell 0.6 wide and 1 high, round its middle. */
const DIGITS: Point[][][] = [
  [round(0, 0, 0.25, 0.43, 0, 360, 20)],
  [[[-0.17, 0.24], [0.04, 0.43], [0.04, -0.43]]],
  [[...round(0, 0.2, 0.23, 0.23, 165, -35, 10), [-0.24, -0.43], [0.27, -0.43]]],
  [[...round(-0.01, 0.21, 0.21, 0.22, 150, -90, 10), ...round(-0.01, -0.2, 0.25, 0.23, 90, -150, 10)]],
  [[[0.27, -0.2], [-0.28, -0.2], [0.12, 0.43], [0.12, -0.43]]],
  [[[0.22, 0.43], [-0.18, 0.43], [-0.21, 0.04], ...round(-0.01, -0.16, 0.25, 0.26, 125, -150, 12)]],
  [[[0.16, 0.43], [-0.16, 0.08], ...round(0, -0.18, 0.24, 0.25, 160, -200, 18)]],
  [[[-0.25, 0.43], [0.25, 0.43], [-0.06, -0.43]]],
  [round(0, 0.22, 0.19, 0.2, -90, 270, 16), round(0, -0.2, 0.24, 0.23, 90, 450, 18)],
  [[[-0.16, -0.43], [0.16, -0.08], ...round(0, 0.18, 0.24, 0.25, -20, 340, 18)]],
];
type Paint = (line: Point[], tone: Tone, coat: number, tint?: Color) => void;
/** Paints a line of this width. Each piece reaches a little into the next one. */
function stroke(paint: Paint, line: readonly Point[], wide: number, tone: Tone, coat: number) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], h = wide / 2, e = h * 0.6;
    paint([[a[0] - u[0] * e + u[1] * h, a[1] - u[1] * e - u[0] * h], [b[0] + u[0] * e + u[1] * h, b[1] + u[1] * e - u[0] * h], [b[0] + u[0] * e - u[1] * h, b[1] + u[1] * e + u[0] * h], [a[0] - u[0] * e - u[1] * h, a[1] - u[1] * e + u[0] * h]], tone, coat);
  }
}
/** The front of a train, a tram or a bus: a white body with dark windows and lamps. */
function cab(paint: Paint, kind: 'train' | 'tram' | 'bus') {
  const w = kind === 'bus' ? 0.36 : 0.3;
  paint([[-w, -0.3], [w, -0.3], [w, 0.28], [w - 0.09, 0.4], [-w + 0.09, 0.4], [-w, 0.28]], 'white', 2);
  paint(rect(-w + 0.07, w - 0.07, kind === 'bus' ? -0.02 : 0.02, 0.27), 'blue', 3);
  for (const s of [-1, 1]) paint(round(s * (w - 0.12), -0.17, 0.05, 0.05, 0, 324, 9), 'blue', 3);
  if (kind === 'bus') for (const s of [-1, 1]) paint(rect(s * 0.22 - 0.06, s * 0.22 + 0.06, -0.41, -0.3), 'white', 2);
  else for (const s of [-1, 1]) stroke(paint, [[s * 0.14, -0.3], [s * 0.3, -0.46]], 0.06, 'white', 2);
  if (kind === 'tram') stroke(paint, [[-0.14, 0.4], [0, 0.5], [0.14, 0.4]], 0.04, 'white', 2);
}
/** A bicycle from the side. */
function cycle(paint: Paint) {
  for (const s of [-1, 1]) stroke(paint, round(s * 0.31, -0.16, 0.2, 0.2, 0, 360, 18), 0.055, 'white', 2);
  for (const l of [[[-0.31, -0.16], [-0.15, 0.16], [0.18, 0.16], [0, -0.16], [-0.31, -0.16]], [[0, -0.16], [-0.18, 0.27]], [[-0.27, 0.27], [-0.09, 0.27]], [[0.31, -0.16], [0.16, 0.3], [0.29, 0.33]]] as Point[][]) stroke(paint, l, 0.055, 'white', 2);
}
const ARROWS = { left: 90, right: -90, up: 0, down: 180 } as const;
/** Paints one mark, round 0, 0, in a cell 1 high. */
function mark(paint: Paint, m: Exclude<Mark, number>) {
  if (m in ARROWS) {
    const a = ARROWS[m as keyof typeof ARROWS] * Math.PI / 180, turn = ([x, y]: Point): Point => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    stroke(paint, ([[0, -0.4], [0, 0.34]] as Point[]).map(turn), 0.12, 'white', 2);
    stroke(paint, ([[-0.28, 0.1], [0, 0.38], [0.28, 0.1]] as Point[]).map(turn), 0.12, 'white', 2);
  } else if (m === 'stairs') stroke(paint, [[-0.42, -0.36], [-0.21, -0.36], [-0.21, -0.12], [0, -0.12], [0, 0.12], [0.21, 0.12], [0.21, 0.36], [0.42, 0.36]], 0.1, 'white', 2);
  else if (m === 'bike') cycle(paint);
  else cab(paint, m as 'train' | 'tram' | 'bus');
}
/** Someone who walks, for the sign of a crossing. */
function walker(paint: Paint) {
  paint(round(0.02, 0.2, 0.045, 0.045, 0, 324, 9), 'black', 4);
  for (const l of [[[0.01, 0.13], [-0.01, -0.03]], [[-0.01, -0.03], [0.07, -0.2]], [[-0.01, -0.03], [-0.1, -0.19]], [[0.01, 0.11], [0.1, 0.0]], [[0.01, 0.11], [-0.09, 0.02]]] as Point[][]) stroke(paint, l, 0.04, 'black', 4);
  for (let i = 0; i < 4; i++) paint(rect(-0.2 + i * 0.11, -0.14 + i * 0.11, -0.27, -0.23), 'black', 4);
}

/** Makes the signs for one place. */
export function makeBoards(PARTS: Parts) {
  /** The frame of a sign: x runs to the right of its reader, y up, and z towards the reader. */
  function frame(x: number, y: number, z: number, dx: number, dz: number) {
    const m = new Matrix4().set(dz, 0, dx, x, 0, 1, 0, y, -dx, 0, dz, z, 0, 0, 0, 1);
    const put = (g: BufferGeometry, tone: Tone, tint?: Color) => PARTS.add(g.applyMatrix4(m), tone, undefined, tint);
    /** Paint in a cell of this size round u, v, on a face that lies out from the middle. */
    const paintAt = (u: number, v: number, size: number, out: number): Paint => (line, tone, coat, tint) => PARTS.into('wire', () => put(new ShapeGeometry(new Shape(line.map(([a, b]) => new Vector2(u + a * size, v + b * size)))).translate(0, 0, out + coat * COAT), tone, tint));
    return { put, paintAt };
  }
  /** Two rods from a board up to its ceiling. */
  const rods = (put: ReturnType<typeof frame>['put'], wide: number, from: number, to: number) => { if (to > from + 0.05) for (const s of [-1, 1]) put(new BoxGeometry(0.035, to - from, 0.035).translate(s * wide * 0.4, (from + to) / 2, 0), 'steel'); };
  const DEEP = 0.09;
  /** One side of a board: a white edge, the blue field and its marks, evenly over its width. */
  function side(x: number, y: number, z: number, dx: number, dz: number, wide: number, high: number, marks: readonly Mark[]) {
    const { paintAt } = frame(x, y, z, dx, dz), field = paintAt(0, 0, 1, DEEP / 2), w = wide / 2, h = high / 2, size = high * 0.68, digits = marks.map(m => typeof m === 'number' ? String(m).split('').map(Number) : null), wides = digits.map(d => size * (d ? 0.68 * d.length : 0.95));
    field(rect(-w, w, -h, h), 'white', 0.5);
    field(rect(-w + 0.03, w - 0.03, -h + 0.03, h - 0.03), 'blue', 1);
    // Every mark has the same room beside it, whatever its width.
    const all = wides.reduce((a, b) => a + b, 0), gap = Math.min(size * 0.75, (wide - 0.2 - all) / Math.max(1, marks.length - 1));
    let u = -(all + gap * (marks.length - 1)) / 2;
    marks.forEach((m, i) => {
      const middle = u + wides[i] / 2, own = digits[i];
      u += wides[i] + gap;
      if (own) own.forEach((d, k) => { const paint = paintAt(middle + (k - (own.length - 1) / 2) * size * 0.68, 0, size, DEEP / 2); for (const l of DIGITS[d]) stroke(paint, l, 0.13, 'white', 2); });
      else mark(paintAt(middle, 0, size, DEEP / 2), m as Exclude<Mark, number>);
    });
  }
  /** The post of a road sign. */
  const pole = (put: ReturnType<typeof frame>['put'], high: number) => put(new CylinderGeometry(0.035, 0.035, high, 8).translate(0, high / 2, -0.05), 'steel');
  /** Adds a board, with its other side when it has one. */
  function board({ x, y, z, dx, dz, wide, high, marks, back, hang }: Board) {
    const { put } = frame(x, y, z, dx, dz);
    put(new BoxGeometry(wide, high, DEEP), 'steel');
    rods(put, wide, high / 2, hang - y);
    side(x, y, z, dx, dz, wide, high, marks);
    if (back) side(x, y, z, -dx, -dz, wide, high, back);
  }
  const LIGHT = rgb(1, 1.05, 1.15), AMBER = rgb(1, 0.72, 0.3);
  /** Adds a screen. */
  function screen({ x, y, z, dx, dz, wide, high, rows, hang }: Screen) {
    const { put, paintAt } = frame(x, y, z, dx, dz), paint = paintAt(0, 0, 1, 0.06), step = (high - 0.16) / (rows + 0.4), big = wide > 3;
    put(new BoxGeometry(wide, high, 0.12), 'black');
    rods(put, wide, high / 2, hang - y);
    paint(rect(-wide / 2 + 0.05, wide / 2 - 0.05, high / 2 - 0.05 - step * 1.1, high / 2 - 0.05), 'blue', 1);
    // The lines of a timetable, too far away to read: a time, a place and a track.
    for (let r = 0; r < rows - 1; r++) for (let half = 0; half < (big ? 2 : 1); half++) {
      const v = high / 2 - 0.05 - step * (r + 1.75), w = (wide - 0.2) / (big ? 2 : 1), u = -wide / 2 + 0.1 + half * w, long = 0.25 + 0.4 * part(r + x, half + z), tone = big ? AMBER : LIGHT;
      for (const [a, b] of [[0, 0.12], [0.16, 0.16 + long], [0.88, 0.94]]) paint(rect(u + a * w, u + b * w, v - step * 0.24, v + step * 0.24), 'white', 1, tone);
    }
  }
  /** Adds a sign on its post. foot is the height of the ground, and rides is what stops at a stop. */
  function roadSign(s: RoadSign, foot: number, rides: 'tram' | 'bus' = 'bus') {
    const { put, paintAt } = frame(s.x, foot, s.z, s.dx, s.dz);
    if (s.kind === 'crossing') {
      const p = paintAt(0, 2.5, 1, 0);
      pole(put, 2.85);
      put(new BoxGeometry(0.62, 0.62, 0.02).translate(0, 2.5, -0.01), 'steel');
      p(rect(-0.31, 0.31, -0.31, 0.31), 'white', 0.5);
      p(rect(-0.295, 0.295, -0.295, 0.295), 'blue', 1);
      p([[-0.27, -0.245], [0.27, -0.245], [0, 0.255]], 'white', 2);
      walker(paintAt(0, 2.42, 0.62, 0));
    } else if (s.kind === 'closed') {
      const p = paintAt(0, 2.5, 1, 0);
      pole(put, 2.9);
      put(new CylinderGeometry(0.35, 0.35, 0.02, 28).rotateX(Math.PI / 2).translate(0, 2.5, -0.01), 'steel');
      p(round(0, 0, 0.35, 0.35, 0, 347, 27), 'white', 0.5);
      p(round(0, 0, 0.33, 0.33, 0, 347, 27), 'red', 1);
      p(rect(-0.24, 0.24, -0.055, 0.055), 'white', 2);
    } else if (s.kind === 'cycle') {
      const p = paintAt(0, 2.5, 1, 0);
      pole(put, 2.9);
      put(new CylinderGeometry(0.35, 0.35, 0.02, 28).rotateX(Math.PI / 2).translate(0, 2.5, -0.01), 'steel');
      p(round(0, 0, 0.35, 0.35, 0, 347, 27), 'white', 0.5);
      p(round(0, 0, 0.33, 0.33, 0, 347, 27), 'blue', 1);
      cycle(paintAt(0, 2.5, 0.52, 0));
    } else {
      // A stop has a slim pole with a flag on top and a timetable under it.
      pole(put, 2.9);
      put(new BoxGeometry(0.5, 0.5, 0.05).translate(0, 2.65, -0.05), 'steel');
      put(new BoxGeometry(0.42, 0.7, 0.05).translate(0, 1.45, -0.05), 'steel');
      for (const flip of [1, -1]) {
        const { paintAt: at } = frame(s.x - 0.05 * s.dx, foot, s.z - 0.05 * s.dz, flip * s.dx, flip * s.dz), p = at(0, 2.65, 1, 0.025);
        p(rect(-0.25, 0.25, -0.25, 0.25), 'white', 0.5);
        p(rect(-0.235, 0.235, -0.235, 0.235), 'blue', 1);
        cab(at(0, 2.66, 0.42, 0.025), rides);
        const q = at(0, 1.45, 1, 0.025);
        q(rect(-0.18, 0.18, -0.32, 0.32), 'white', 0.5);
        for (let i = 0; i < 7; i++) q(rect(-0.14, -0.14 + 0.16 + 0.12 * part(i, s.x), 0.2 - i * 0.075, 0.23 - i * 0.075), 'black', 1);
      }
    }
  }
  return { board, screen, roadSign };
}
