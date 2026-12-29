// The streets: paint and kerbs, the slope with its lawns, the beds, the racks, the bus station, the tram stop, its wires, and the signs.
import { BoxGeometry } from 'three';
import { TRAINS } from '../../../../shared/vehicles/sizes.js';
import { fine, path, spans, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { makeBoards } from '../../scene/boards.ts';
import { faces } from '../../shapes.ts';
import { STREET, tubeY } from '../dims.ts';
import { layer } from '../layer.ts';
import { BOLLARDS, CANOPIES, PAVED, STANDS, TRAMS } from '../map.ts';
import { along, ARROWS, BAR, BED, BEDS, BLOCKS, BLOCK_STEP, BUS_ROOFS, BUS_STOPS, CROSSINGS, dashes, groundY, GUIDES, holdsOf, KERB, KERBS, LAWNS, LINES, paintY, PLACE, PLANTERS, POLE, RACKS, ROAD_SIGNS, SLOPE, SPANS, STAIR_WALL, strip, strokes, TEETH, TOOTH, TRAM_STOPS, WORDS } from '../streets.ts';
import { band, bar, body, lay, PARTS, post } from './grey.ts';
import type { Tone } from './grey.ts';

/** Paint is this thick. */
const COAT = 0.02;
/** Paints an outline on the ground, or on the road of a ramp. */
function paint(line: Point[], ramp = false) {
  const y = (p: Point) => ramp ? tubeY(p[0]) + COAT : Math.max(...line.map(paintY)) + groundY(p);
  PARTS.into('wire', () => body('paint', line, (x, z) => y([x, z]) - COAT, (x, z) => y([x, z])));
}
const stroke = (line: Point[], wide: number, ramp = false) => { for (let i = 1; i < line.length; i++) paint(strip([line[i - 1], line[i]], wide), ramp); };
/** True in the tunnel's ramps. Their road lies low. */
const low = ([x, z]: Point) => x < 106 && z > 198.5 && z < 224 && (z < 205.6 || z > 214.4 && z < 220.9 + x * 0.03);

/** Paints the crossings, the lines, the teeth, the words and the arrows. */
export function markings() {
  for (const { bars } of CROSSINGS) for (const l of bars) stroke(l, BAR);
  for (const l of LINES) for (const d of dashes(l)) stroke(l.dash ? d : fine(d, 12), l.wide, d.every(low));
  for (const { line, to: [dx, dz] } of TEETH) for (const { x, z } of along(line, TOOTH.step)) { const w = TOOTH.wide / 2, h = TOOTH.long / 2; paint([[x - w, z - dz * h], [x + w, z - dz * h], [x + dx * h, z + dz * h]]); }
  for (const line of BLOCKS) for (const { x, z, turn } of along(line, BLOCK_STEP)) { const u: Point = [Math.cos(turn) * 0.24, Math.sin(turn) * 0.24]; paint(strip([[x - u[0], z - u[1]], [x + u[0], z + u[1]]], 0.48)); }
  for (const w of WORDS) for (const l of strokes(w)) stroke(l, w.high > 1.2 ? 0.15 : 0.11, low(w.at));
  for (const [x, z] of ARROWS) {
    stroke([[x, z], [x + 3.2, z]], 0.16, true);
    paint([[x + 3.1, z - 0.4], [x + 3.1, z + 0.4], [x + 4.4, z]], true);
    stroke([[x + 1, z], [x + 1.9, z + 0.7]], 0.2, true);
    paint([[x + 1.5, z + 0.95], [x + 2.3, z + 0.5], [x + 2.5, z + 1.25]], true);
  }
  for (const l of GUIDES) PARTS.into('wire', () => band('white', l, -0.15, 0.15, -0.02, 0.02, false));
}
/** Lays the kerbs. */
export function kerbs() { for (const l of KERBS) band('curb', l, -KERB.wide / 2, KERB.wide / 2, -0.05, KERB.high, false); }

/** Lays a cover on the slope inside an outline: cells of two metres that follow the ground. */
function drape(tone: Tone, line: readonly Point[], lift: number) {
  const xs = line.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), n = Math.ceil((x1 - x0) / 3), quads: number[][][] = [], v = (x: number, z: number, y = groundY([x, z]) + lift) => [x, y, z];
  const cut = (x: number) => { const s = spans(line, Math.min(x1 - 1e-3, Math.max(x0 + 1e-3, x)))[0] ?? [0, 0]; return s; };
  for (let i = 0; i < n; i++) {
    const [a, b] = [x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n], [p, q] = [cut(a), cut(b)], m = Math.max(1, Math.ceil((p[1] - p[0]) / 2)), at = (s: [number, number], k: number) => s[0] + (s[1] - s[0]) * k / m;
    for (let k = 0; k < m; k++) quads.push([v(a, at(p, k)), v(a, at(p, k + 1)), v(b, at(q, k + 1)), v(b, at(q, k))]);
    quads.push([v(a, p[1]), v(a, p[1], -0.1), v(b, q[1], -0.1), v(b, q[1])], [v(b, q[0]), v(b, q[0], -0.1), v(a, p[0], -0.1), v(a, p[0])]);
  }
  for (const [x, s] of [[x0, 1], [x1, -1]] as const) { const p = cut(x), m = 8; for (let k = 0; k < m; k++) { const [c, d] = [p[0] + (p[1] - p[0]) * k / m, p[0] + (p[1] - p[0]) * (k + 1) / m], face = [v(x, c, -0.1), v(x, d, -0.1), v(x, d), v(x, c)]; quads.push(s > 0 ? face : face.reverse()); } }
  PARTS.known(tone, faces(quads), []);
}
/** Builds the slope beside the station with its lawns, the beds and the boxes with plants. */
export function green() {
  const { x0, x1, back, front } = SLOPE;
  drape('floor', [[x0, back], [x1, back], [x1, front], [x0, front]], 0.02);
  for (const i of LAWNS) { drape('grass', PAVED[i].line, 0.12); const l = PAVED[i].line, wall = fine([...l, l[0]], 3).filter(p => p[0] > x0 + 0.1); band('pale', wall, -0.15, 0.15, 0, (x, z) => groundY([x, z]) + 0.2, false); }
  for (const i of BEDS) { const l = PAVED[i].line; lay('grass', layer([l]), 0, BED.grass, false); band('pale', [...l, l[0]], -BED.wide / 2, BED.wide / 2, 0, BED.wall, false); }
  for (const [a, b, c, d] of PLANTERS) { PARTS.box('pale', a, b, 0, 0.7, c, d); PARTS.box('leaf', a + 0.4, b - 0.4, 0.6, 1.5, c + 0.4, d - 0.4); }
}
/** Builds the racks: a bar along the line, and a hoop for each place. */
export function racks() {
  PARTS.into('wire', () => {
    for (const [a, b] of RACKS) {
      const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
      bar('zinc', a, b, groundY(a) + 0.12, groundY(b) + 0.12, 0.08, 0.06);
      for (const { x, z } of along([a, b], PLACE)) PARTS.add(new BoxGeometry(0.04, 0.42, 0.7).rotateY(-turn).translate(x, groundY([x, z]) + 0.27, z), 'zinc');
    }
  });
}
/** Builds the bollards. */
export function bollards() { for (const [x, z] of BOLLARDS) post('steel', x, z, 0, 0.14, 0.14, 0, 0.95); }

const { roadSign, screen } = makeBoards(PARTS);
/** Builds the roofs of the bus station with their glass, the wall round the metro's stairs, and the poles of the stops. */
export function busStation() {
  for (const { box: [a, b, c, d], lean: [k, u, w] } of BUS_ROOFS) {
    const y = (x: number, z: number) => k + u * x + w * z, m = (c + d) / 2;
    body('white', [[a, c], [b, c], [b, d], [a, d]], (x, z) => y(x, z) - 0.28, y, [{ lo: [a, y(a, m) - 0.28, c], hi: [b, y(b, m), d] }]);
    for (const x of [a + 1, b - 1]) for (const z of [m - 1.2, m + 1.2]) post('steel', x, z, 0, 0.14, 0.14, 0, y(x, z) - 0.2);
    PARTS.into('pane', () => PARTS.box('glass', a + 1, b - 1, 0.25, 2.3, m - 0.03, m + 0.03));
    for (const s of [-1, 1]) PARTS.box('wood', a + 2, b - 2, 0.42, 0.5, m + s * 0.45 - 0.2, m + s * 0.45 + 0.2);
  }
  band('pale', STAIR_WALL, -0.15, 0.15, 0, 1.1, false);
  for (const s of BUS_STOPS) roadSign(s, 0, 'bus');
}
/** Builds what stands on the tram platforms: glass, benches, screens, poles, and a white line along each edge. */
export function tramStop() {
  const FLOOR = 0.28;
  for (const l of CANOPIES) {
    // The long middle line of the roof.
    const [p, q] = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) < 5 ? [[0, 1], [2, 3]] : [[0, 3], [1, 2]], mid = ([i, j]: number[]): Point => [(l[i][0] + l[j][0]) / 2, (l[i][1] + l[j][1]) / 2], way = path([mid(p), mid(q)]), at = (s: number): Point => { const { x, z } = way.at(s); return [x, z]; }, t = way.at(0).turn;
    PARTS.into('pane', () => band('glass', [at(3), at(way.long - 3)], -0.03, 0.03, FLOOR + 0.2, 2.5, false));
    band('wood', [at(4.5), at(way.long - 4.5)], 0.2, 0.6, FLOOR + 0.42, FLOOR + 0.5, false);
    const [x, z] = at(1.6);
    screen({ x, y: 2.7, z, dx: Math.cos(t), dz: Math.sin(t), wide: 1.5, high: 0.45, rows: 3, hang: 3.1 });
  }
  for (const l of STANDS) l.forEach((b, i) => {
    const a = l[(i || l.length) - 1], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long < 8) return;
    const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n: Point = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long], s = within([m[0] + n[0] * 0.5, m[1] + n[1] * 0.5], l) ? 1 : -1;
    band('white', [a, b], Math.min(s * 0.1, s * 0.3), Math.max(s * 0.1, s * 0.3), FLOOR - 0.02, FLOOR + 0.02, false);
  });
  for (const s of TRAM_STOPS) roadSign(s, FLOOR, 'tram');
}
/** Hangs the wires of the trams: poles, a cross wire between each pair, and one wire over each track. */
export function tramWires() {
  const wire = STREET.tram + 0.05 + TRAINS.tram.wire, cross = wire + POLE.cross, FINE = 0.035;
  for (const s of SPANS) for (const [x, z] of s) post('steel', x, z, 0, 0.2, 0.2, 0, POLE.high);
  PARTS.into('wire', () => {
    for (const s of SPANS) {
      bar('black', s[0], s[1], cross, cross, FINE, FINE);
      for (const [x, z] of holdsOf(s)) PARTS.box('black', x - 0.02, x + 0.02, wire, cross, z - 0.02, z + 0.02);
    }
    for (const l of TRAMS) for (let i = 1; i < l.length; i++) bar('black', l[i - 1], l[i], wire + FINE, wire + FINE, FINE, FINE);
  });
}
/** Puts up the road signs. */
export function signs() { for (const s of ROAD_SIGNS) roadSign(s, 0); }
