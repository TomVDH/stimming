// The white frames of the upper station, after Street View: a truss on each side of the bridge, a lattice of crossed bars on the new hall, and hoops of tubes round the old platform.
import { Color, CylinderGeometry, Quaternion, Vector3 } from 'three';
import { UPPER } from '../dims.ts';
import { BRIDGE, HALL, HALL_LINE, HOOP, HOOPS, LATTICE, OLD, PLAIN, STEP, TRUSSES, TUBES, WALL, WEST_EDGE } from '../frames.ts';
import type { Point } from '../map.ts';
import { every } from './fronts.ts';
import type { Wall } from './fronts.ts';
import { PARTS } from './grey.ts';
import { bar, faces, onWall } from './shapes.ts';

const METAL = new Color(0.86, 0.88, 0.92), SEAM = new Color(0.6, 0.63, 0.67), TUBE = new Color(0.94, 0.95, 0.96), FROST = new Color(3.6, 3.7, 3.5);
/** A flat bar on a wall between two points. */
export function lean({ plate }: Wall, [s0, y0]: number[], [s1, y1]: number[], wide: number, d0: number, d1: number) {
  const l = Math.hypot(s1 - s0, y1 - y0), u = -(y1 - y0) / l * wide / 2, v = (s1 - s0) / l * wide / 2;
  plate('white', [[s0 - u, y0 - v], [s1 - u, y1 - v], [s1 + u, y1 + v], [s0 + u, y0 + v]], d0, d1);
}
/** Glass with white bars behind a frame. rows are the heights of the bars across. */
function glazing(w: Wall, y0: number, y1: number, step: number, rows: number[], d: number) {
  const { box, long } = w;
  PARTS.into('pane', () => box('glass', 0, long, y0, y1, d - 0.03, d + 0.01));
  for (const s of [0.04, ...every(0, long, step), long - 0.04]) box('white', s - 0.035, s + 0.035, y0, y1, d - 0.06, d + 0.05);
  for (const y of rows) box('white', 0, long, y - 0.04, y + 0.04, d - 0.05, d + 0.04);
}
/** A truss: two chords, and bars that lean by turns. */
function truss([a, b]: [Point, Point]) {
  const w = onWall(a, b, 0), { box, long } = w, { foot, roof } = BRIDGE, n = Math.max(1, Math.round(long / STEP)), step = long / n, low = foot + 0.42, high = roof - 0.16;
  box('white', -0.05, long + 0.05, foot, foot + 0.6, -0.1, 0.24);
  box('white', -0.05, long + 0.05, roof - 0.3, roof + 0.12, -0.1, 0.24);
  for (let i = 0; i < n; i++) { const m = (i + 0.5) * step; lean(w, [i * step + 0.08, low], [m, high], 0.2, 0, 0.2); lean(w, [m, high], [(i + 1) * step - 0.08, low], 0.2, 0, 0.2); }
  for (const s of [0, long]) box('white', s - 0.12, s + 0.12, foot, roof, -0.1, 0.22);
  glazing(w, BRIDGE.glass, roof - 0.2, step / 2, [UPPER + 2.15], -0.12);
}
/** A roof with round edges over a wall, deep metres deep. eave is the height where its edge begins. */
function rounded({ run, long }: Wall, eave: number, high: number, ridge: number, deep: number) {
  const r = high - eave, line = (k: number) => {
    const arc = Array.from({ length: 7 }, (_, i): number[] => { const t = Math.PI / 2 * i / 6; return [0.15 - r + (r + k) * Math.cos(t), eave + (r + k) * Math.sin(t)]; }), back = arc.map(([d, y]) => [-deep - d, y]).reverse();
    return [...arc, [-deep / 2, ridge + k], ...back];
  };
  const ring = (k0: number, k1: number) => [...line(k1), ...line(k0).reverse()];
  run('zinc', ring(-0.14, 0), -0.1, long + 0.1, METAL);
  for (const s of every(0, long, 1.3)) run('zinc', ring(-0.02, 0.035), s - 0.03, s + 0.03, SEAM);
}
/** One side of the bridge to the old platform. */
function plain([a, b]: [Point, Point]) {
  const w = onWall(a, b, 0);
  w.box('white', 0, w.long, BRIDGE.foot, UPPER + 0.12, -0.1, 0.1);
  glazing(w, UPPER + 0.12, 10.5, 1.95, [UPPER + 0.95], 0);
  w.box('white', 0, w.long, 10.4, 10.62, -0.1, 0.12);
}
/** The hall over the new platform: a lattice on its east side, a sloping glass roof on beams, and glass at both ends. */
function hall() {
  const w = onWall(LATTICE[0], LATTICE[1], 0), { box, long } = w, { foot, middle, east, west, step } = HALL;
  glazing(w, UPPER, east - 0.15, step * 2, [middle], -0.16);
  for (const [y0, y1] of [[foot, foot + 0.24], [middle - 0.12, middle + 0.12], [east - 0.28, east]]) box('white', -0.06, long + 0.06, y0, y1, -0.12, 0.2);
  const n = Math.round(long / step), k = long / n;
  for (const [y0, y1] of [[foot + 0.2, middle], [middle, east - 0.14]]) for (let i = 0; i <= n - 2; i++) {
    lean(w, [i * k, y0], [(i + 2) * k, y1], 0.13, 0.05, 0.13);
    lean(w, [i * k, y1], [(i + 2) * k, y0], 0.13, 0.11, 0.19);
  }
  for (const s of [0, long]) box('white', s - 0.14, s + 0.14, foot, east, -0.12, 0.22);
  // The roof: glass on white beams, down to posts on the old platform's edge.
  const [wn, en, es, ws] = HALL_LINE, up = (p: Point, y: number) => [p[0], y, p[1]];
  PARTS.into('pane', () => PARTS.add(faces([[up(wn, west), up(ws, west), up(es, east), up(en, east)], [up(wn, west - 0.05), up(en, east - 0.05), up(es, east - 0.05), up(ws, west - 0.05)]]), 'glass'));
  const mix = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], m = Math.round(long / 5.5);
  for (let i = 0; i <= m; i++) {
    const p = mix(en, es, i / m), q = mix(wn, ws, i / m), o = mix(q, p, 0.02), post = new CylinderGeometry(0.11, 0.11, west - UPPER, 10);
    bar('white', q, p, west - 0.05, east - 0.05, 0.2, 0.34);
    PARTS.add(post.translate(o[0], (west + UPPER) / 2, o[1]), 'white');
  }
  for (const t of [0.25, 0.5, 0.75]) bar('white', mix(wn, en, t), mix(ws, es, t), west + (east - west) * t - 0.03, west + (east - west) * t - 0.03, 0.1, 0.14);
  bar('white', WEST_EDGE[0], WEST_EDGE[1], west + 0.04, west + 0.04, 0.24, 0.4);
  // The ends: glass from the bridge's roof up at the north end, and from the floor up at the south end.
  for (const [p, q, y0, hp, hq] of [[en, wn, BRIDGE.roof + 0.1, east, west], [ws, es, UPPER, west, east]] as [Point, Point, number, number, number][]) {
    // The north end faces the street with its east end on the left.
    const e = onWall(p, q, 0), wide = e.long, h = (s: number) => hp + (hq - hp) * s / wide;
    // The track runs through a third of the end, beside the old platform.
    const track = wide * 0.35, [s0, s1] = p === en ? [0, wide - track] : [track, wide];
    PARTS.into('pane', () => e.plate('glass', [[s0, y0], [s1, y0], [s1, h(s1) - 0.1], [s0, h(s0) - 0.1]], -0.03, 0.01));
    for (const s of [s0 + 0.05, ...every(s0, s1, 1.5), s1 - 0.05]) e.box('white', s - 0.04, s + 0.04, y0, h(s) - 0.05, -0.05, 0.08);
    e.box('white', s0, s1, y0 - 0.05, y0 + 0.1, -0.06, 0.1);
    // Beside the bridge the glass goes down to the floor.
    if (p === en) glazing(onWall(en, mix(en, wn, 3 / wide), 0), UPPER, y0, 1.5, [], 0);
  }
}
/** A round bar between two points of a wall's frame. */
function tube({ put }: Wall, a: Vector3, b: Vector3, r: number) {
  const way = b.clone().sub(a), l = way.length();
  put(new CylinderGeometry(r, r, l, 6, 1, true).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), 'white', TUBE);
}
/** A hoop s metres along the wall: two tubes outside, one inside, and thin tubes to and fro. */
function hoop(w: Wall, s: number) {
  const n = HOOP.length, at = (i: number, k: number) => new Vector3(s + k * TUBES.apart / 2, HOOP[i][1], HOOP[i][0]);
  const inner = HOOP.map((p, i) => { const a = HOOP[Math.max(0, i - 1)], b = HOOP[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return new Vector3(s, p[1] + (b[0] - a[0]) / l * TUBES.deep, p[0] - (b[1] - a[1]) / l * TUBES.deep); });
  for (let i = 0; i < n; i++) {
    for (const k of [-1, 1]) {
      if (i + 1 < n) { tube(w, at(i, k), at(i + 1, k), 0.05); tube(w, at(i, k), inner[i + 1], 0.024); }
      tube(w, at(i, k), inner[i], 0.024);
    }
    tube(w, at(i, -1), at(i, 1), 0.024);
    if (i + 1 < n) tube(w, inner[i], inner[i + 1], 0.05);
  }
  // Plates hold its foot on the guideway's beam.
  w.box('steel', s - 0.45, s + 0.45, HOOP[0][1] - 0.12, HOOP[0][1] + 0.95, HOOP[0][0] - 0.12, HOOP[0][0] + 0.04);
}
/** The old platform: a wall of glass beside the west track, a metal roof with round edges, and the hoops. */
function old() {
  const w = onWall(WALL[0], WALL[1], 0), { box, long } = w, { sill, glass, roof, ridge, deep } = OLD;
  glazing(w, sill, glass, 1.95, [sill + 0.85], 0);
  box('white', 0, long, sill - 0.12, sill + 0.06, -0.12, 0.1);
  // Every fourth pane is white glass.
  const n = Math.round(long / 1.95), k = long / n;
  for (let i = 1; i < n; i += 4) box('glass', i * k + 0.05, (i + 1) * k - 0.05, sill + 0.9, glass - 0.05, -0.05, 0.02, FROST);
  rounded(w, glass, roof, ridge, deep);
  // A thin lattice goes along the roof's edge.
  for (const y of [glass + 0.05, roof + 0.05]) box('white', 0, long, y - 0.035, y + 0.035, 0.2, 0.27);
  const m = Math.round(long / 0.95), c = long / m;
  for (let i = 0; i < m; i++) lean(w, [i * c, i % 2 ? roof : glass + 0.1], [(i + 1) * c, i % 2 ? glass + 0.1 : roof], 0.05, 0.21, 0.26);
  for (const s of HOOPS) hoop(w, s);
}
/** Builds the frames. */
export function frames() {
  PARTS.into('wire', () => {
    for (const s of TRUSSES) truss(s);
    for (const s of PLAIN) plain(s);
    hall();
    old();
  });
  const [side] = PLAIN;
  rounded(onWall(side[0], side[1], 0), 10.55, 11.2, 11.35, 4.1);
}
