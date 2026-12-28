// The station hall: the leaning steel with its band and its round tip, the wooden ceiling and wall under it, two feet, the glass fronts and the offices.
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { fine } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { GLASS, leanOf, STEEL } from '../dims.ts';
import { DOOR, DOORS } from '../floors.ts';
import { APEX, ceiling, CURVE, EAST, EAST_FOOT, EAVE_LOW, EAVE_TOP, HEART, INNER, onWall, PYRAMID, REACH, REACH_LOW, SCREEN, SKYLIGHTS, SLOTS, UNDER, underside, upside, WALL, WEST, WEST_FOOT } from '../hall.ts';
import type { Spot } from '../hall.ts';
import { layer } from '../layer.ts';
import { ROOFS } from '../map.ts';
import { band, body, lay, PARTS, post } from './grey.ts';
import type { Tone } from './grey.ts';

const CELL = 1.6;
type Box = Parameters<typeof PARTS.known>[2][number];
/** Boxes between the steel and what hangs under it, for the distance field. They lie inside both. */
function filling(): Box[] {
  const out: Box[] = [];
  for (let x = 113; x < 217; x += CELL) for (let z = 0; z < 162; z += CELL) {
    const at: Point[] = [[x, z], [x + CELL, z], [x, z + CELL], [x + CELL, z + CELL]], tops = at.map(upside);
    if (tops.some(t => t === null)) continue;
    const high = Math.min(...tops as number[]) - 0.05, low = Math.max(...at.map(underside)) + 0.05;
    if (high - low > 0.1) out.push({ lo: [x, low, z], hi: [x + CELL, high, z + CELL] });
  }
  return out;
}
/** Turns a face so that its front shows to a point. */
function front(face: Spot[], to: Spot): Spot[] {
  const [a, b, c] = face, u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  return n.reduce((s, w, i) => s + w * (to[i] - a[i]), 0) >= 0 ? face : [...face].reverse();
}
/** The faces between two rows of points. */
const between = (a: Spot[], b: Spot[]) => a.slice(1).flatMap((p, i): Spot[][] => [[a[i], p, b[i]], [p, b[i + 1], b[i]]]);
const along = (a: Spot, b: Spot, n: number) => Array.from({ length: n + 1 }, (_, i): Spot => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * i / n) as Spot);
/** A smooth sheet between two rows of points, in five steps from one to the other. */
function sheet(a: Spot[], b: Spot[]): BufferGeometry {
  const N = 5, at = a.flatMap((p, i) => Array.from({ length: N + 1 }, (_, k) => [0, 1, 2].map(j => p[j] + (b[i][j] - p[j]) * k / N)).flat()), index: number[] = [];
  for (let i = 0; i + 1 < a.length; i++) for (let k = 0; k < N; k++) { const q = i * (N + 1) + k; index.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const fan = (l: Spot[]) => l.slice(2).map((c, i): Spot[] => [l[0], l[i + 1], c]);
const SKY: Spot = [160, 400, 60], GROUND: Spot = [165, -400, 90], CITY: Spot = [165, 0, 500], EASTWARD: Spot = [600, 30, 60], WESTWARD: Spot = [-300, 5, 60];

/** Builds the steel: the flat roofs beside the hall, the top, the valley, the band under the edge, and the two feet. */
export function steel() {
  for (const name of ['strip', 'east'] as const) { const y = leanOf(name), { line } = ROOFS[name], boxes = layer([line]).flatMap(({ a, b, lo, hi }): Box[] => { const x = (a + b) / 2, z0 = Math.max(...lo), z1 = Math.min(...hi); return z1 - z0 < 0.5 ? [] : [{ lo: [a, Math.max(y(x, z0), y(x, z1)) - STEEL, z0], hi: [b, Math.min(y(x, z0), y(x, z1)) - 0.05, z1] }]; }); body('zinc', line, (x, z) => y(x, z) - STEEL, y, boxes); }
  PARTS.box('zinc', 238, GLASS.x1, 15.3, 16.3, 0, 29.5);
  const tip = CURVE.length >> 1, up = CURVE.slice(0, tip + 1), down = CURVE.slice(tip), end = CURVE[CURVE.length - 1], n = 24, m = 10;
  const quads: Spot[][] = [], add = (list: Spot[][], to: Spot) => { for (const f of list) quads.push(front(f, to)); };
  add(fan([APEX, WEST, ...up]), SKY);
  add(fan([[166.5, EAVE_TOP[0][1], 0], ...EAVE_TOP, APEX]), SKY);
  add([[APEX, EAST, REACH]], SKY);
  // The high edge falls to the valley as one wall.
  add(fan([APEX, ...down, EAST]), EASTWARD);
  // The band runs from the west foot round the tip to the east foot. It bends with no crease.
  PARTS.into('big', () => PARTS.add(sheet([...along(WEST, CURVE[0], n), ...CURVE.slice(1, -1), ...along(end, EAST, m)], [...along(WEST_FOOT, INNER, n), ...CURVE.slice(1, -1).map(() => INNER), ...along(INNER, EAST_FOOT, m)]), 'zinc'));
  add(between(EAVE_TOP, EAVE_LOW), WESTWARD);
  add(between([REACH, EAST], [REACH_LOW, EAST_FOOT]), EASTWARD);
  PARTS.known('zinc', faces(quads), filling());
  // The steel rests on two blocks of concrete.
  post('steel', WEST_FOOT[0] + 0.9, WEST_FOOT[2] - 0.6, 0.5, 3.2, 1.8, 0, ceiling(WEST_FOOT[0], WEST_FOOT[2]) + 0.1);
  post('steel', EAST_FOOT[0] - 0.4, EAST_FOOT[2] - 1.4, 1.3, 3.4, 1.8, 0, EAST_FOOT[1] + 0.1);
}
/** Builds the wood under the steel: the ceiling, the leaning wall with the screen, and the slots of light. */
export function wood() {
  const under = Object.entries(UNDER).flatMap(([name, l]) => fan(l).map(f => ({ f, tone: (name === 'valley' ? 'zinc' : 'wood') as Tone })));
  for (const tone of ['wood', 'zinc'] as const) PARTS.into('big', () => PARTS.add(faces([...under.filter(q => q.tone === tone).map(q => front(q.f, GROUND)), ...(tone === 'wood' ? [front(WALL, WESTWARD)] : [])]), tone));
  const { from, to, low, high } = SCREEN, off = ([x, y, z]: Spot): Spot => [x - 0.12, y - 0.03, z];
  PARTS.into('big', () => PARTS.add(faces([front([[from, low], [to, low], [to, high], [from, high]].map(([z, y]) => off(onWall(z, y))), WESTWARD)]), 'black'));
  const slots = SLOTS.map(([a, b]) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * 0.35, (b[0] - a[0]) / l * 0.35], at = (p: Point, k: number): Spot => { const u = p[0] + n[0] * k, v = p[1] + n[1] * k; return [u, ceiling(u, v) - 0.04, v]; };
    return front([at(a, 1), at(b, 1), at(b, -1), at(a, -1)], GROUND);
  });
  PARTS.into('big', () => PARTS.add(faces(slots), 'white'));
}
/** Builds the skylights on the steel: three sides of glass with white edges. */
export function skylights() {
  const y = leanOf('top');
  for (const [x, z] of SKYLIGHTS) {
    const peak: Spot = [x, y(x, z) + PYRAMID.high, z], feet = PYRAMID.feet.map(([a, b]): Spot => [x + a, y(x + a, z + b) - 0.02, z + b]);
    PARTS.add(faces(feet.map((p, i) => front([p, feet[(i + 1) % 3], peak], [2 * p[0] + 2 * feet[(i + 1) % 3][0] - 3 * x, peak[1] + 20, 2 * p[2] + 2 * feet[(i + 1) % 3][2] - 3 * z]))), 'glass');
    for (const [i, p] of feet.entries()) for (const [q, w] of [[feet[(i + 1) % 3], 0.3], [peak, 0.22]] as const) rod('zinc', p, q, w);
  }
}
/** A square bar between two spots at any lean. */
function rod(tone: Tone, a: Spot, b: Spot, w: number) {
  const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), u = d.map(v => v / l), side = Math.hypot(u[0], u[2]) || 1, s = [-u[2] / side, 0, u[0] / side], t = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]];
  const at = (p: Spot, i: number, k: number) => p.map((v, j) => v + (s[j] * i + t[j] * k) * w / 2) as Spot, ring = (p: Spot) => [at(p, -1, -1), at(p, 1, -1), at(p, 1, 1), at(p, -1, 1)], [p, q] = [ring(a), ring(b)];
  const mid = a.map((v, i) => (v + b[i]) / 2) as Spot;
  const far = (f: Spot[]): Spot => [0, 1, 2].map(j => mid[j] + (f.reduce((n, e) => n + e[j] / 4, 0) - mid[j]) * 9) as Spot;
  PARTS.add(faces(p.map((v, i): Spot[] => [v, p[(i + 1) % 4], q[(i + 1) % 4], q[i]]).map(f => front(f, far(f)))), tone);
}
/** Builds the glass fronts with their posts, from the ground to the wood. */
export function fronts() {
  const line: Point[] = [[124, 26.4], [124, 44.9], [129.9, 112.6], [194.8, 114.3], [205.7, 60.5], [238, 57.3], [238, 26.4]], way = fine(line, 2.7), top = (x: number, z: number) => underside([x, z]);
  // A door leaves the glass open up to its beam.
  const door = (a: Point, b: Point) => DOORS.some(({ at }) => Math.hypot((a[0] + b[0]) / 2 - at[0], (a[1] + b[1]) / 2 - at[1]) < 0.6);
  let from = 0;
  way.forEach((p, i) => {
    const open = i > 0 && door(way[i - 1], p);
    if (!open && i < way.length - 1) return;
    const upTo = open ? i - 1 : i;
    if (upTo > from) PARTS.into('pane', () => band('glass', way.slice(from, upTo + 1), -0.05, 0.05, 0, top, false));
    if (open) { PARTS.into('pane', () => band('glass', [way[i - 1], p], -0.05, 0.05, DOOR.high, top, false)); band('steel', [way[i - 1], p], -0.14, 0.14, DOOR.high, DOOR.high + 0.3, false); from = i; }
  });
  for (const p of way) post('steel', p[0], p[1], 0, 0.18, 0.18, 0, top(...p));
  for (const y of [4.2, 8.4, 12.6, 16.8]) way.slice(1).forEach((b, i) => { if (Math.min(top(...b), top(...way[i])) > y + 0.3) band('steel', [way[i], b], -0.09, 0.09, y, y + 0.18, false); });
}
/** Builds the shops and the two office floors on both sides of the hall. */
export function offices() {
  for (const l of [[[124.6, 26.6], [143, 26.6], [140, 45], [125.8, 45]], [[172, 26.6], [177.5, 45], [205.4, 56], [237.6, 53.4], [237.6, 26.6]]] as Point[][]) {
    const at = layer([l]);
    lay('pale', at, 0, 3.9);
    for (const y of [4, 8.4]) lay('floor', at, y, y + 0.45);
    PARTS.into('pane', () => band('glass', [...l, l[0]], -0.04, 0.04, 4.4, 12.2, false));
  }
}
