// The strip north of the trench, after Street View: bushes and a path at its edge, the road with its planted strip, hedges and fences, houses with pitched roofs, and tall trees. No names.
import { BoxGeometry, Color, CylinderGeometry, Vector3 } from 'three';
import { boxesIn } from '../../../../shared/diorama/field.js';
import type { Trees } from '../../../../shared/diorama/trees.js';
import { BLOCK, street, trench } from '../dims.ts';
import type { Plant } from '../green.ts';
import { BEHIND } from '../lanes.ts';
import { BOXES, BUSHES, EDGE, FRONT, GARDEN, HALF, HOUSES, ISLANDS, MIDDLE, NORTH_KERB, PATH, SOUTH_KERB, START, TURN_IN, TURN_OUT, WALK } from '../north.ts';
import type { House } from '../north.ts';
import type { Point } from '../map.ts';
import { every, pane } from './fronts.ts';
import type { Wall } from './fronts.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';
import { band, body, onWall } from './shapes.ts';

const { x0, x1, back } = BLOCK, CLEAR = new Color(1.5, 1.7, 1.8), LAWN = new Color(0.95, 1, 0.8), DRY = new Color(1.55, 0.98, 0.95), BARK = new Color(1.35, 1.05, 0.8), HEDGE = new Color(0.78, 0.98, 0.62), CLIPPED = new Color(1.05, 1.3, 0.55);
const over = (h: number) => (x: number, z: number) => street(x, z) + h;
/** A flat patch between two lines across z, from a to b along x. */
function patch(tone: Tone, a: number, b: number, south: (x: number) => number, north: (x: number) => number, h: number, tint?: Color) {
  const n = Math.max(1, Math.ceil((b - a) / 6)), xs = Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), line: Point[] = [...xs.map((x): Point => [x, south(x)]), ...xs.reverse().map((x): Point => [x, north(x)])];
  body(tone, line, over(-0.15), over(h), false, [], tint);
}
/** The pieces of x from a to b, n of them. */
const ends = (a: number, b: number, n = 10) => Array.from({ length: n }, (_, i): [number, number] => [a + (b - a) * i / n, a + (b - a) * (i + 1) / n]);
/** The ground: grass, the road, its planted strip and its lines. */
function ground() {
  const at = (z: number) => () => z;
  // Both ends are round, so their pieces are short, and the kerb cuts the path there.
  const south = (z: number) => (x: number) => Math.max(z, SOUTH_KERB(x)), pieces = [...ends(START, TURN_IN.x), ...ends(TURN_IN.x, TURN_OUT.x, 1), ...ends(TURN_OUT.x, x1)];
  for (const [a, b] of pieces) {
    patch('grass', a, b, x => trench(x).north, south(PATH[1]), 0.05, DRY);
    if (SOUTH_KERB((a + b) / 2) < PATH[0]) patch('grass', a, b, south(PATH[0]), SOUTH_KERB, 0.07, DRY);
  }
  // The path is the block's own pavement. The road covers it past the bend, beside the Drive.
  body('road', [[START, trench(START).north], [START, NORTH_KERB(x0)], [x0 - 3.4, NORTH_KERB(x0)], [-122.5, -83.2], [-117.6, trench(START).north]], over(-0.15), over(0.03), false);
  // The short bridge to Broadway lies past the block's end.
  body('road', [[x1, SOUTH_KERB(x1)], [x1, MIDDLE + HALF], [BEHIND.link + 1, MIDDLE + HALF], [BEHIND.link + 2.6, MIDDLE + HALF + 1.6], [BEHIND.link + 2.6, -74], [BEHIND.link - 2.4, -71], [BEHIND.link - 2.4, -77.5], [BEHIND.link - 4, SOUTH_KERB(x1)]], over(-0.5), over(0.04), false);
  body('pale', [[107, -75.9], [BEHIND.link - 2.4, -75.9], [BEHIND.link - 2.4, -77.5], [BEHIND.link - 4, SOUTH_KERB(x1)], [x1, SOUTH_KERB(x1)], [x1, -78.6]], over(-0.5), over(0.02), false);
  patch('road', x0, x1, SOUTH_KERB, NORTH_KERB, 0.03);
  patch('grass', x0, x1, NORTH_KERB, at(WALK[1]), 0.07, DRY);
  patch('grass', x0, x1, at(WALK[0]), at(back + 0.01), 0.03, LAWN);
  for (const [a, b] of ISLANDS) {
    patch('pale', a - 0.15, b + 0.1, at(MIDDLE + HALF + 0.15), at(MIDDLE - HALF - 0.15), 0.14);
    patch('soil', a, b, at(MIDDLE + HALF), at(MIDDLE - HALF), 0.2, BARK);
  }
  // Pale kerbs, and a double yellow line where the road is one.
  const kerb = (f: (x: number) => number, a = x0) => band('pale', Array.from({ length: 160 }, (_, i): Point => { const x = a + (x1 - a) * i / 159; return [x, f(x)]; }), -0.08, 0.08, over(-0.1), over(0.1), false);
  kerb(SOUTH_KERB, START); kerb(NORTH_KERB);
  for (const o of [-0.13, 0.13]) band('yellow', [[x0, MIDDLE + o], [ISLANDS[0][0] - 3, MIDDLE + o]], -0.055, 0.055, over(0), over(0.045), false);
}
/** The looks of the houses: walls, their tint, trim, roof, and its tint. */
const LOOKS: [Tone, Color, Tone, Color][] = [
  ['cream', new Color(1.1, 1.16, 1.28), 'road', new Color(0.55, 0.55, 0.6)], ['cream', new Color(0.72, 0.7, 0.72), 'road', new Color(0.5, 0.5, 0.56)], ['lilac', new Color(0.95, 1.02, 1.2), 'road', new Color(0.7, 0.62, 0.55)],
  ['cream', new Color(0.95, 0.9, 0.8), 'road', new Color(0.6, 0.6, 0.6)], ['lilac', new Color(0.62, 0.74, 0.95), 'road', new Color(0.5, 0.52, 0.58)], ['cream', new Color(1.02, 0.86, 0.72), 'road', new Color(0.6, 0.5, 0.45)], ['ochre', new Color(1.1, 1.1, 1), 'road', new Color(0.62, 0.6, 0.6)],
];
const TRIM = new Color(1, 1.02, 1.05);
/** A window with a white frame, a sill and a bar. */
function light(w: Wall, s: number, y: number, wide: number, high: number) {
  w.box('white', s - wide / 2 - 0.1, s + wide / 2 + 0.1, y - 0.1, y + high + 0.1, 0, 0.05, TRIM);
  pane(w, s - wide / 2, s + wide / 2, y, y + high, 0.08, 0.5, CLEAR);
  w.box('white', s - 0.025, s + 0.025, y, y + high, 0.02, 0.1, TRIM);
}
/** The windows of one wall, storey by storey. door leaves room for one in the middle. */
function windows(w: Wall, high: number, door: boolean) {
  const n = Math.max(1, Math.floor((w.long - 0.8) / 2.9)), floors = Math.max(1, Math.floor((high + 0.3) / 2.75));
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { const s = w.long * (i + 0.5) / n; if (door && !f && Math.abs(s - w.long / 2) < 1.4) continue; light(w, s, f * 2.75 + 0.95, i % 3 === 1 ? 1.5 : 1, 1.3); }
}
/** One house with a pitched roof along its longer side. */
function pitched({ line, foot, eaves, ridge, look }: House) {
  const [wall, paint, roof, slate] = LOOKS[look % LOOKS.length], w = [0, 1, 2, 3].map(i => onWall(line[i], line[(i + 1) % 4], foot)), [a, b] = [w[0].long, w[1].long], along = a >= b ? 0 : 1, m = w[along], half = w[1 - along].long / 2, out = 0.45, k = (ridge - eaves) / half;
  PARTS.known(wall, null, boxesIn(line, foot - 0.8, foot + eaves).blocks);
  m.run(wall, [[0, -0.8], [0, eaves], [-half, ridge - 0.12], [-2 * half, eaves], [-2 * half, -0.8]], 0, m.long, paint);
  m.run(roof, [[out, eaves - out * k], [-half, ridge], [-2 * half - out, eaves - out * k], [-2 * half - out, eaves - out * k + 0.2], [-half, ridge + 0.2], [out, eaves - out * k + 0.2]], -out, m.long + out, slate);
  // White boards under the eaves and along the gables.
  for (const [d0, d1] of [[out - 0.03, out + 0.03], [-2 * half - out - 0.03, -2 * half - out + 0.03]]) m.box('white', -out, m.long + out, eaves - out * k - 0.02, eaves - out * k + 0.17, d0, d1, TRIM);
  for (const s of [-out - 0.03, m.long + out - 0.03]) m.run('white', [[out, eaves - out * k], [-half, ridge], [-2 * half - out, eaves - out * k], [-2 * half - out, eaves - out * k + 0.2], [-half, ridge + 0.2], [out, eaves - out * k + 0.2]], s, s + 0.06, TRIM);
  w.forEach((v, i) => {
    windows(v, eaves, i === 0);
    for (const s of [0, v.long]) v.box('white', s - 0.07, s + 0.07, -0.6, eaves, -0.07, 0.04, TRIM);
    // A small window stands in each gable.
    if (i % 2 !== along && ridge - eaves > 1.6) light(v, v.long / 2, eaves + 0.15, 0.8, 0.9);
  });
  // The front door, under a small roof on two posts.
  const f = w[0], c = f.long / 2, slates = ridge > 6 ? 1.6 : 1.1;
  f.box('pale', c - 1.3, c + 1.3, -0.8, 0.3, 0, slates + 0.2);
  f.box('pale', c - 0.7, c + 0.7, -0.8, 0.12, slates + 0.2, slates + 0.6);
  f.box(look % 2 ? 'red' : 'teal', c - 0.48, c + 0.48, 0.3, 2.35, 0, 0.07, new Color(0.6, 0.55, 0.6));
  f.box('white', c - 0.6, c + 0.6, 0.3, 2.47, 0, 0.04, TRIM);
  f.run(roof, [[0, 3.05], [slates + 0.3, 2.65], [slates + 0.3, 2.78], [0, 3.2]], c - 1.45, c + 1.45, slate);
  for (const s of [c - 1.2, c + 1.2]) f.box('white', s - 0.07, s + 0.07, 0.3, 2.68, slates - 0.05, slates + 0.09, TRIM);
  // A chimney.
  if (look % 3 !== 1) m.box('brick', m.long * 0.3 - 0.35, m.long * 0.3 + 0.35, eaves, ridge + 0.95, -half - 0.9, -half - 0.35);
}
/** One house with a flat roof. */
function flat({ line, foot, ridge, look }: House) {
  const [wall, paint] = LOOKS[look % LOOKS.length], edge = ([x, z]: Point) => z < back + 0.3 || x > x1 - 0.3 || x < x0 + 0.3;
  // A tinted body with boxes of its own would leave the earth, and not sink with it.
  PARTS.known(wall, null, boxesIn(line, foot - 0.8, foot + ridge).blocks);
  body(wall, line, foot - 0.8, foot + ridge, false, [], paint);
  body('road', line, foot + ridge - 0.02, foot + ridge + 0.06, false);
  const area = line.reduce((s, p, i) => { const q = line[(i + 1) % line.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length], w = area > 0 ? onWall(q, p, foot) : onWall(p, q, foot);
    if (w.long < 2) return;
    w.box('white', -0.08, w.long + 0.08, ridge - 0.25, ridge + 0.18, -0.2, 0.08, TRIM);
    // A side on the block's cut stays bare.
    if (!edge([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])) windows(w, ridge - 0.3, false);
  });
}
/** A clipped hedge: a dark block of leaves with loose sprays on it. */
function hedge(T: Trees, [a, b]: readonly [number, number], z: number, half: number, high: number, tint: Color) {
  const n = Math.max(1, Math.round((b - a) / 4)), spots: { x: number; y: number; z: number; n: Vector3; size: number }[] = [];
  for (let i = 0; i < n; i++) { const u = a + (b - a) * i / n, v = a + (b - a) * (i + 1) / n, y = street((u + v) / 2, z); PARTS.add(new BoxGeometry(v - u + 0.02, high + 0.1, 2 * half).translate((u + v) / 2, y + high / 2 - 0.05, z), 'leaf', undefined, tint); }
  const each = (count: number, put: () => [number, number, number, Vector3]) => { for (let i = 0; i < count; i++) { const [x, y, w, m] = put(); spots.push({ x, y: street(x, w) + y, z: w, n: m, size: 0.13 + 0.1 * T.next() }); } };
  const along = () => a + (b - a) * T.next(), density = 3.4;
  each(Math.round((b - a) * 2 * half * density), () => [along(), high, z + half * (2 * T.next() - 1), new Vector3(0, 1, 0)]);
  each(Math.round((b - a) * high * density), () => [along(), high * T.next(), z + half, new Vector3(0, 0, 1)]);
  each(Math.round((b - a) * high * density * 0.4), () => [along(), high * T.next(), z - half, new Vector3(0, 0, -1)]);
  T.cover(spots, tint);
}
/** A fence of boards between posts. */
function boards(a: number, b: number, high: number, tone: Tone, tint: Color, gap = 0) {
  const n = Math.max(1, Math.round((b - a) / 2.4)), k = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const s = a + i * k, y = street(s + k / 2, EDGE), box = (u0: number, u1: number, y0: number, y1: number, d: number) => PARTS.add(new BoxGeometry(u1 - u0, y1 - y0, d).translate((u0 + u1) / 2, y + (y0 + y1) / 2, EDGE), tone, undefined, tint);
    box(s - 0.06, s + 0.06, -0.2, high + 0.1, 0.12);
    if (gap) { for (const y of [0.25, high - 0.12]) box(s, s + k, y, y + 0.08, 0.05); for (const u of every(s, s + k, gap)) box(u - 0.04, u + 0.04, 0, high, 0.03); } else { box(s, s + k, 0.06, high - 0.3, 0.04); box(s, s + k, high - 0.24, high, 0.04); }
  }
}
/** The wire fence on the trench's edge. */
function wire() {
  for (let x = START + 1.5; x < x1 - 3; x += 3) {
    const z = trench(x).north - 0.12, z1 = trench(x + 3).north - 0.12, y = street(x, z), y1 = street(x + 3, z1);
    PARTS.add(new CylinderGeometry(0.03, 0.03, 1.5, 6).translate(x, y + 0.7, z), 'zinc');
    for (const h of [0.15, 0.78, 1.42]) { const g = new BoxGeometry(3, 0.025, 0.025), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getX(i) / 3 + 0.5; p.setY(i, p.getY(i) + h + y + (y1 - y) * t); p.setZ(i, p.getZ(i) + z + (z1 - z) * t); } PARTS.add(g.translate(x + 1.5, 0, 0), 'zinc'); }
  }
}
/** Builds the strip. All of it sinks with the earth. T is the garden's own gardener, and grow plants one plant. */
export function north(T: Trees, grow: (p: Plant, lush: number) => void) {
  PARTS.into('earth', () => {
    ground();
    for (const h of HOUSES) if (h.flat) flat(h); else pitched(h);
    for (const { from, to, kind } of FRONT) {
      if (kind === 'hedge') hedge(T, [from, to], EDGE, 0.45, 1.9, HEDGE);
      else if (kind === 'red') boards(from, to, 1.7, 'wood', new Color(1.15, 0.6, 0.5));
      else if (kind === 'dark') boards(from, to, 1.7, 'wood', new Color(0.35, 0.36, 0.4));
      else if (kind === 'low') boards(from, to, 1, 'white', TRIM, 0.28);
    }
    for (const s of BOXES) hedge(T, s, MIDDLE, 0.8, 0.6, CLIPPED);
    wire();
    for (const p of GARDEN) grow(p, 0.3);
    for (const p of BUSHES) grow(p, 0.22);
  });
}
