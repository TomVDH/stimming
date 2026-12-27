// The corner of Broadway and the Drive: round kerbs, lane marks, crossings, and the lights over the far side.
import { BoxGeometry, CircleGeometry, Color, CylinderGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Shape, ShapeGeometry, Vector2 } from 'three';
import type { BufferGeometry } from 'three';
import { along, backOf, BROADWAY, CORNER, DRIVE, EAST, eastward, FAR, HALF, KERB, LANE, northward, PART, poleOf, southward, square, stopAt, WEST, westward, ZEBRA } from '../lanes.ts';
import type { Arm, Group } from '../lanes.ts';
import { beside, nearest, path, street } from '../dims.ts';
import type { Point } from '../map.ts';
import { lamp, LIGHTS } from '../traffic.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';
import { ROAD } from './land.ts';
import { band, bar, body, fine } from './shapes.ts';
import { scene } from './world.ts';

const under = (x: number, z: number) => street(x, z) + ROAD - 0.02, over = (x: number, z: number) => street(x, z) + ROAD + 0.02;
const strip = (tone: Tone, line: readonly Point[], wide: number) => band(tone, line, -wide / 2, wide / 2, under, over, false);
/** Rounds the four kerbs, and fills the wedge where Broadway parts. */
function kerbs() {
  const lay = (line: Point[]) => body('road', line, (x, z) => street(x, z) - 0.1, (x, z) => street(x, z) + ROAD, false), { drive, broadway, bend: r } = KERB;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const arc = Array.from({ length: 9 }, (_, i): Point => { const t = Math.PI / 2 * i / 8; return square(a * (drive + r - r * Math.sin(t)), b * (broadway + r - r * Math.cos(t))); });
    const line = [square(a * (drive - 0.2), b * (broadway - 0.2)), ...arc];
    lay(a * b > 0 ? line : line.reverse());
  }
  // edge is the half's own kerb line from its end at the split, and side the side of Broadway that it lies on.
  for (const [edge, end, side] of [[beside(EAST.slice(1, 3), 5.25), EAST[1], 1], [beside(WEST, 5.25).slice(-3, -1).reverse(), WEST[WEST.length - 2], -1]] as const) {
    const [r0, r1] = edge, u = [r1[0] - r0[0], r1[1] - r0[1]], long = Math.hypot(...u), off = side * broadway;
    const [m] = along(BROADWAY, [[PART + 8, side * 4], [PART + 14, side * 4]]), [p, q] = along(BROADWAY, [[PART + 2, off], [PART + 14, off]]), line = [m, p, q, [r0[0] + u[0] / long * 5, r0[1] + u[1] / long * 5] as Point, end];
    lay(side > 0 ? line : line.reverse());
  }
}
// Dashes are 3 m long, and 6 m lie between two.
const DASH = 3, EVERY = 9;
/** Marks a line with dashes. The last metres before the corner are one full line; zero is the end that lies there. */
function dashes(line: Point[], full = 0) {
  const way = path(line), cut = (a: number, b: number): Point[] => { const n = Math.max(1, Math.ceil((b - a) / 4)); return Array.from({ length: n + 1 }, (_, i) => { const p = way.at(a + (b - a) * i / n); return [p.x, p.z]; }); };
  if (full) strip('paint', cut(0, full), 0.12);
  for (let s = full + 6; s + DASH < way.long; s += EVERY) strip('paint', cut(s, s + DASH), 0.12);
}
const yellow = (line: Point[]) => { for (const o of [-0.13, 0.13]) strip('yellow', fine(beside(line, o), 8), 0.11); };
const away = (l: Point[]) => [...l].reverse(), { west, east, north, south } = Object.fromEntries((Object.keys(ZEBRA) as Arm[]).map(a => [a, stopAt(a)])) as Record<Arm, number>;
type Knots = Parameters<typeof along>[1];
const between = (knots: Knots, from: number, upTo: number): Knots => {
  const at = (s: number) => { const i = Math.max(1, knots.findIndex(k => k[0] >= s)), [a, b] = [knots[i - 1], knots[i]]; return [s, a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0])] as const; };
  return [at(from), ...knots.filter(k => k[0] > from && k[0] < upTo), at(upTo)];
};
// The red lies over the asphalt, and under the lines.
const red = (line: Point[]) => band('cycle', fine(line, 8), -1.55, 1.55, under, (x, z) => street(x, z) + ROAD + 0.01, false);
/** Paints the buses' own lanes red: to the west on Broadway as far as the corner, and to the north on the Drive's bridge. */
function busLanes() {
  red([...beside(WEST, 3.5).filter(p => p[0] > 20), ...along(BROADWAY, between([[0, -9.6], [FAR, -9.6]], east, PART)).reverse()]);
  red(along(DRIVE, between([[-124, -8], [-102, -6.4], [-88, -6.4], [0, -6.4]], -124, -86)));
}
/** Paints the lanes, the middle lines, the stop lines and the crossings. */
function marks() {
  const A = (knots: Knots, from: number, upTo: number) => along(BROADWAY, between(knots, from, upTo)), D = (knots: Knots, from: number, upTo: number) => along(DRIVE, between(knots, from, upTo)), END = 400;
  // Broadway to the west: the left lane opens beside the middle line.
  yellow(A([[-FAR, 0], [-90, 0], [-72, -LANE / 2], [0, -LANE / 2]], -END, -west));
  dashes(away(A([[-FAR, LANE / 2], [0, LANE / 2]], -56, -west)), 38);
  for (const k of [0.5, 1.5]) { dashes(away(A(eastward(k), -END, -west)), 20); dashes(away(A(westward(k), -END, -west))); }
  // Broadway to the east, as far as the split, then its two halves.
  yellow(A([[0, LANE / 2], [PART, LANE / 2], [FAR, LANE / 2]], east, PART + 6));
  dashes(A([[0, -LANE / 2], [FAR, -LANE / 2]], east, 40), 21);
  for (const k of [0.5, 1.5]) { dashes(A(westward(k), east, PART), 20); dashes(A(eastward(k), east, PART)); }
  for (const o of [-1.75, 1.75]) { dashes(beside(EAST.slice(1), o)); dashes(away(beside(WEST.filter(p => p[0] > 20), o))); }
  // The Drive. A full line parts the bus lane on the bridge from the cars.
  const middle = southward(-0.5);
  yellow(D(middle, -END, -north)); yellow(D(middle, south, END));
  dashes(away(D(southward(0.5), -END, -north)), 20); dashes(away(D(northward(0.5), -END, -north)));
  dashes(D(southward(0.5), south, END)); dashes(D(northward(0.5), south, END), 20);
  dashes(away(D([[-FAR, 6.4], [0, 6.4]], -44, -north)), 26); dashes(D([[0, -6.4], [FAR, -6.4]], south, 50), 32);
  strip('paint', fine(D(northward(1.5), -122, -82), 6), 0.2);
  // The stop lines, each across the lanes that come in.
  const line = (from: Point, to: Point) => strip('paint', [from, to], 0.45), e = 0.35, { drive, broadway } = KERB;
  line(square(-west, -LANE / 2 + e), square(-west, broadway - e)); line(square(east, LANE / 2 - e), square(east, e - broadway));
  line(square(-e, -north), square(e - drive, -north)); line(square(e, south), square(drive - e, south));
  // The crossings: bars along the way of the cars.
  for (const [arm, sign] of [['west', -1], ['east', 1], ['north', -1], ['south', 1]] as const) {
    const wide = arm === 'west' || arm === 'east', half = (wide ? broadway : drive) - 0.7, n = Math.round(2 * half / 1.2), m = sign * ZEBRA[arm];
    for (let i = 0; i <= n; i++) { const v = -half + 2 * half * i / n; strip('paint', wide ? [square(m - HALF, v), square(m + HALF, v)] : [square(v, m - HALF), square(v, m + HALF)], 0.6); }
  }
}

// The lights stand on the far side of the corner. An arm carries them over the lanes, over the buses' wires.
const ARM = 6.5, LOW = 3.3, R = 0.15, STEP = 0.37;
type Lit = 'red' | 'yellow' | 'green';
const COLOURS: Record<Lit, Color> = { red: new Color(0xe0432f), yellow: new Color(0xe8a531), green: new Color(0x3fbf7a) }, OFF = new Color(0x15171a);
const FACES = { round: new CircleGeometry(1, 20), left: new ShapeGeometry(new Shape([[-0.88, 0], [-0.1, 0.72], [-0.1, 0.24], [0.85, 0.24], [0.85, -0.24], [-0.1, -0.24], [-0.1, -0.72]].map(([x, y]) => new Vector2(x, y)))) };
interface Lens { at: Matrix4; lit: Lit; group: Group }
const LENSES: Record<keyof typeof FACES, Lens[]> = { round: [], left: [] };
/** A head at a point. turn is the way of the drivers who look at it. */
function head([x, z]: Point, y: number, turn: number, group: Group) {
  const m = new Matrix4().makeRotationY(-turn - Math.PI / 2).setPosition(x, y, z), put = (g: BufferGeometry, tone: Tone) => PARTS.add(g.applyMatrix4(m), tone);
  put(new BoxGeometry(0.66, 1.4, 0.03), 'yellow');
  put(new BoxGeometry(0.4, 1.14, 0.2).translate(0, 0, 0.1), 'black');
  (['red', 'yellow', 'green'] as const).forEach((lit, i) => {
    const up = (1 - i) * STEP;
    put(new CylinderGeometry(R * 1.12, R * 1.12, 0.2, 14, 1, true, Math.PI / 2 + 0.2, Math.PI - 0.4).rotateX(Math.PI / 2).translate(0, up, 0.3), 'black');
    LENSES[group === 'left' ? 'left' : 'round'].push({ at: new Matrix4().makeScale(R * 0.94, R * 0.94, 1).setPosition(0, up, 0.206).premultiply(m), lit, group });
  });
}
/** Each pole: its corner, the way of the drivers who look at it, where its arm ends, and the heads on the arm. across is true for the drivers on Broadway. */
const POLES: { u: 1 | -1; v: 1 | -1; across: boolean; heads: [off: number, group: Group][] }[] = [
  { u: 1, v: 1, across: true, heads: [[LANE * 2.5, 'broadway'], [LANE, 'broadway'], [0, 'left']] },
  { u: -1, v: -1, across: true, heads: [[LANE * 2.5, 'broadway'], [LANE, 'broadway'], [0, 'left']] },
  { u: -1, v: 1, across: false, heads: [[LANE * 1.5, 'drive'], [LANE / 2, 'drive']] },
  { u: 1, v: -1, across: false, heads: [[LANE * 1.5, 'drive'], [LANE / 2, 'drive']] },
];
const paint = new MeshBasicMaterial();
/** Sets how bright the signals are, so that they keep their colour in a long exposure. */
export const dimSignals = (k: number) => paint.color.setScalar(k);
const MESHES: { lenses: Lens[]; mesh: InstancedMesh }[] = [];
let shown = '';
function lights() {
  for (const { u, v, across, heads } of POLES) {
    const pole = poleOf(u, v), [d, b] = backOf(u, v), foot = street(...pole), rod = (r: number, y0: number, y1: number) => PARTS.add(new CylinderGeometry(r * 0.8, r, y1 - y0, 12).translate(pole[0], foot + (y0 + y1) / 2, pole[1]), 'steel');
    rod(0.13, 0, ARM + 0.3);
    rod(0.24, 0, 0.35);
    const [ahead] = [across ? square(u, 0) : square(0, v)], turn = Math.atan2(ahead[1] - CORNER[1], ahead[0] - CORNER[0]), end = heads[heads.length - 1][0] - 0.4;
    // Off metres from the middle line, on the drivers' right.
    const at = (off: number, back = 0): Point => across ? square(u * (KERB.drive + d - back), v * off) : square(u * off, v * (KERB.broadway + b - back));
    bar('steel', pole, at(end), foot + ARM + 0.08, foot + ARM + 0.08, 0.14, 0.16);
    for (const [off, group] of heads) head(at(off, 0.12), foot + ARM, turn, group);
    head(at(across ? KERB.broadway + b : KERB.drive + d, 0.18), foot + LOW, turn, heads[0][1]);
  }
  for (const face of ['round', 'left'] as const) {
    const lenses = LENSES[face], mesh = new InstancedMesh(FACES[face], paint, lenses.length);
    lenses.forEach((l, i) => mesh.setMatrixAt(i, l.at));
    MESHES.push({ lenses, mesh });
    scene.add(mesh);
  }
  shown = '';
  light(0);
}
/** Lights each lamp for time t in seconds. */
export function light(t: number) {
  const now = LIGHTS.turns.map(g => lamp(g, t)).join();
  if (now === shown) return;
  shown = now;
  for (const { lenses, mesh } of MESHES) {
    lenses.forEach((l, i) => mesh.setColorAt(i, lamp(l.group, t) === l.lit ? COLOURS[l.lit] : OFF));
    mesh.instanceColor!.needsUpdate = true;
  }
}
/** Builds the corner. Call it once, after the streets. */
export function corner() { kerbs(); busLanes(); marks(); lights(); }
