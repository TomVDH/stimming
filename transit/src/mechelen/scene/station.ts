// The station under the roof: the deck on its columns, the tracks, the platforms with their stairs, the hall and the levels under it.
import { Color } from 'three';
import { path, spans } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { BLOCK, DECK, edges, flights, from, HALL, holeOver, LOW, MORE, outline, PARK, RACKS, RAILS, ROAD, ROADS, roadY, ROOMS, SHOPS, STAIR, STREET, WELL } from '../dims.ts';
import type { Hole } from '../../../../shared/diorama/flights.js';
import { faces } from '../../shapes.ts';
import { COLUMNS } from '../columns.ts';
import { PATHS, RAMP } from '../paths.ts';
import { PLATFORMS } from '../map.ts';
import { band, body, column, PARTS } from './grey.ts';

const { x0, x1 } = BLOCK, { ceiling, top, rail, platform } = DECK, FLIGHTS = flights(), HOLES = FLIGHTS.map(holeOver), GAUGE = 0.75;
const loop = ({ a, b, c, d }: Hole): Point[] => [[a, c], [b, c], [b, d], [a, d]];
/** The deck's outline: from the first platform's outer edge to the last one's. */
const DECKLINE: Point[] = [...from(PLATFORMS[0].rows.map((r): Point => [r[0], r[1] - 0.8])), ...from(PLATFORMS[7].rows.map((r): Point => [r[0], r[2] + 0.8])).reverse()].filter(p => p[0] < x1 + MORE + 4);
/** Boxes that fill the deck, but for the holes over the stairs. */
function deckBoxes() {
  const out = [], step = 2.5;
  for (let x = x0; x < x1 + MORE; x += step) for (const [a, b] of spans(DECKLINE, x + step / 2)) {
    let z = a;
    for (const h of HOLES.filter(q => q.a < x + step / 2 && q.b > x + step / 2).sort((p, q) => p.c - q.c)) { out.push({ lo: [x, ceiling, z], hi: [x + step, top, h.c] }); z = h.d; }
    out.push({ lo: [x, ceiling, z], hi: [x + step, top, b] });
  }
  return out as { lo: [number, number, number]; hi: [number, number, number] }[];
}
/** Builds the deck, the ground that holds it past the hall, and the low wall at its sides. */
export function deck() {
  body('pale', DECKLINE, ceiling, top, deckBoxes(), HOLES.map(loop));
  body('bed', DECKLINE, top, top + 0.04, [], HOLES.map(loop));
  // Boards of timber line the ceiling of the hall.
  PARTS.into('big', () => body('wood', DECKLINE.filter(p => p[0] <= HALL.x1 + 1), ceiling - 0.06, ceiling + 0.01, [], HOLES.map(loop)));
  const past = ROOMS.trench.c - 0.5;
  PARTS.box('wall', HALL.x1, x1, 0, ceiling, HALL.back + 0.5, past);
  // Past the hall the bypass stands on piers over the open road.
  for (let x = HALL.x1 + 8; x < x1; x += 14) for (const z of [56.6, 65.4]) if (z < edges(PLATFORMS[7], x).front) column('pale', x, z, 0.55, roadY(x), ceiling);
  for (const i of [0, 7]) band('pale', from(PLATFORMS[i].rows.map((r): Point => [r[0], i ? r[2] + 0.7 : r[1] - 0.7])), -0.15, 0.15, ceiling - 0.4, platform, false);
}
/** A sleeper: half its length, half its width, and the space from one to the next. TIE is pale concrete, darkened by the brakes' dust. */
const SLEEPER = { half: 1.25, wide: 0.13, step: 0.62 }, TIE = new Color(0.66, 0.62, 0.57);
/** Lays the sleepers under one track. */
function sleepers(line: readonly Point[]) {
  const way = path(line), quads: number[][][] = [], low = top + 0.04, high = rail - 0.17;
  for (let s = 0.3; s < way.long; s += SLEEPER.step) {
    const { x, z, turn } = way.at(s), c = Math.cos(turn), n = Math.sin(turn);
    const v = (u: number, w: number, y: number) => [x + c * u - n * w, y, z + n * u + c * w], { half: h, wide: d } = SLEEPER;
    quads.push([v(-d, -h, high), v(-d, h, high), v(d, h, high), v(d, -h, high)], [v(-d, -h, low), v(-d, h, low), v(-d, h, high), v(-d, -h, high)], [v(d, -h, low), v(d, -h, high), v(d, h, high), v(d, h, low)]);
  }
  PARTS.into('wire', () => PARTS.add(faces(quads), 'pale', undefined, TIE));
}
/** Lays the sleepers, and two rails on each track. */
export function tracks() {
  RAILS.map(from).forEach(sleepers);
  for (const line of RAILS.map(from)) for (const s of [-1, 1]) band('rail', line, s * GAUGE - 0.04, s * GAUGE + 0.04, rail - 0.17, rail, false);
}
/** Builds the platforms, and the stairs down to the hall. */
export function platforms() {
  PLATFORMS.forEach((row, i) => body('floor', outline(row), top, platform, [], HOLES.filter((_, k) => k >> 1 === i).map(loop)));
  // Each edge along a track has a white line, and a dark strip with ribs behind it.
  PLATFORMS.forEach((row, i) => { for (const s of [1, -1]) {
    // These platforms have a track on one side only.
    if (s > 0 ? i === 0 || i === 6 : i === 3 || i === 7) continue;
    const edge = from(row.rows.map((r): Point => [r[0], s > 0 ? r[1] : r[2]]));
    band('curb', edge, s > 0 ? 0.02 : -0.4, s > 0 ? 0.4 : -0.02, platform - 0.05, platform + 0.012, false);
    band('ribs', edge, s > 0 ? 0.8 : -1.4, s > 0 ? 1.4 : -0.8, platform - 0.05, platform + 0.012, false);
  } });
  for (const f of FLIGHTS) PARTS.escalator(f);
}
/** Builds the hall: the columns here and below, the rail round the well, and the glass on the city side. */
export function hall() {
  for (const { x, z, r, y } of COLUMNS) column(y < 0 ? 'pale' : 'white', x, z, r, y, y < 0 ? STREET.slab : ceiling);
  const { a, b, c, d } = WELL, [r, s] = [RAMP.x - RAMP.wide / 2, RAMP.x + RAMP.wide / 2];
  PARTS.into('pane', () => { for (const [p, q] of [[[a, c], [r, c]], [[s, c], [b, c]], [[a, d], [STAIR.x0, d]], [[STAIR.x1, d], [b, d]], [[a, c], [a, d]], [[b, c], [b, d]]] as [Point, Point][]) band('glass', [p, q], -0.04, 0.04, 0, 1.1, false); });
  // The travel centre and shops: two rooms with glass fronts, right of the slanted road.
  for (const [u, v, w, t] of SHOPS) { PARTS.into('pane', () => { for (const [p, q] of [[[u, w], [v, w]], [[u, t], [v, t]], [[u, w], [u, t]], [[v, w], [v, t]]] as [Point, Point][]) band('glass', [p, q], -0.05, 0.05, 0, ceiling, false); }); body('pale', [[u, w], [v, w], [v, t], [u, t]], ceiling - 0.5, ceiling - 0.02); }
}
/** Builds the level of the bicycles and the short stop, with the stairs down the well. */
export function lower() {
  const { bikes, stop, park } = ROOMS, floor = LOW.floor;
  PARTS.box('floor', x0, bikes.b, floor - LOW.slab, floor, bikes.c, bikes.d);
  PARTS.box('road', x0, stop.b, floor - LOW.slab, floor, stop.c, stop.d);
  PARTS.box('wall', x0, stop.b, floor, STREET.slab, bikes.d, stop.c);
  for (const [u, v, w, t] of RACKS) PARTS.box('zinc', u, v, floor, floor + 1.05, w, t);
  // The ramp for bicycles starts at the other end of the well. Glass stands at its open side.
  const [r, s] = [RAMP.x - RAMP.wide / 2, RAMP.x + RAMP.wide / 2], down = (_: number, z: number) => PATHS.park.y + (floor - PATHS.park.y) * Math.min(1, Math.max(0, (z - RAMP.top) / (RAMP.foot - RAMP.top)));
  body('cycle', [[r, RAMP.top - 0.1], [s, RAMP.top - 0.1], [s, RAMP.foot], [r, RAMP.foot]], (x, z) => Math.max(floor - 0.02, down(x, z) - 0.35), down);
  PARTS.into('pane', () => band('glass', [[s, RAMP.top], [s, RAMP.foot]], -0.03, 0.03, down, (x, z) => down(x, z) + 1.1, false));
  // Wide steps lead down the well.
  const { x0: left, x1: right, count: n } = STAIR;
  for (let i = 0; i < n; i++) PARTS.box('pale', left, right, -(i + 1) * 3.6 / n - 0.25, -(i + 1) * 3.6 / n, WELL.d - 0.5 - i * 0.32, WELL.d - 0.5 - (i + 1) * 0.32);
  PARTS.box('wall', x0, park.b, ROAD.floor, STREET.slab, stop.d, PARK.z0);
}
/** Builds the Tangent: its two roads, the wall between them, and the fill beside them. */
export function tangent() {
  const { half } = ROAD, [a, b] = ROADS, { c, d } = ROOMS.tunnel, y = (x: number) => roadY(x);
  for (const line of ROADS) band('road', line, -half, half, x => y(x) - 0.4, x => y(x), false);
  const roofY = (x: number) => x > HALL.x1 ? Math.max(ROAD.ceiling, y(x) + 1.1) : ROAD.ceiling;
  // The walls and the fill beside the roads. Past the hall they end a little over the road, and the trench shows.
  const inside = (l: Point[]) => l.filter(p => p[0] >= x0 && p[0] <= x1 + 0.5);
  const left = inside(a), right = inside(b);
  body('wall', [...left.map((p): Point => [p[0], p[1] - half - 0.2]), [x1, c], [x0, c]], ROAD.floor, roofY);
  body('wall', [...right.map((p): Point => [p[0], Math.min(d, p[1] + half + 0.2)]), [x1, d + 0.02], [x0, d + 0.02]], ROAD.floor, roofY);
  // A low kerb fills the gap between the two roads. The columns stand on it, as far as the hall.
  body('pale', [...left.map((p): Point => [p[0], p[1] + half]), ...right.map((p): Point => [p[0], p[1] - half]).reverse()], x => y(x) - 0.4, x => y(x) + 0.25);
  for (const x of left.map(p => p[0]).filter((x, i) => i % 2 && x < HALL.x1)) { const za = a[nearestAt(a, x)][1] + half, zb = b[nearestAt(b, x)][1] - half; if (zb - za > 0.2) PARTS.box('pale', x - 0.4, x + 0.4, y(x), roofY(x), za, zb); }
  // The ground under the climbing road.
  body('soil', [[ROAD.climb, c], [x1, c], [x1, d], [ROAD.climb, d]], ROAD.floor - 0.1, x => y(x) - 0.4);
}
const nearestAt = (l: Point[], x: number) => l.reduce((m, p, i) => Math.abs(p[0] - x) < Math.abs(l[m][0] - x) ? i : m, 0);
