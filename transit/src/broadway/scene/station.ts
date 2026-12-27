// Both stations as plain shapes: platforms, halls, footbridges, stairs and roofs.
import { DOWN, edges, HALL, LOWER, lower, street, trench, UPPER, WAY } from '../dims.ts';
import { STATION } from '../map.ts';
import type { Point } from '../map.ts';
import { lowerPosts, RAMP, STAIRS, wellOf } from '../routes.ts';
import { PIERS } from '../south.ts';
import { LOW } from '../store.ts';
import { PARTS } from './grey.ts';
import { band, bar, body, glass, post, vault } from './shapes.ts';

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The roofs of the halls and the bridges over the street. */
const ROOF = 11.6;

/** A strip of yellow tiles on a platform's edge, on the side of its middle. */
function studs(edge: Point[], [mx, mz]: Point, y: (x: number, z: number) => number) {
  const [a, b] = [edge[0], edge[edge.length - 1]], right = (b[0] - a[0]) * (mz - a[1]) - (b[1] - a[1]) * (mx - a[0]) > 0;
  band('yellow', edge, right ? 0.05 : -0.65, right ? 0.65 : -0.05, (x, z) => y(x, z) - 0.02, (x, z) => y(x, z) + 0.012, false);
}
/** Builds the upper station: an old island with an arched roof, and the new outer platform in its long hall. */
export function upper() {
  const { island, outer, houseEast, houseWest, overEast, overWest, arch, canopy } = STATION, low = UPPER - 1.1;
  for (const [p, s] of [[island, STAIRS.island], [outer, STAIRS.outer]] as const) body('floor', p, low, UPPER, true, [wellOf(s)]);
  // Yellow tiles with studs lie along each edge where a train stops.
  for (const [p, a, b] of [[island, 0, 1], [island, 2, 3], [outer, 0, 1]] as [Point[], number, number][]) studs([p[a], p[b]], mix(p[0], p[2], 0.5), () => UPPER);
  // The hall over the outer platform and its track: a glass side, a glass roof, and a frame about every 6 m.
  const [a, b, c, d] = outer, over = (p: Point, q: Point) => mix(p, q, 1.52), e = over(c, b), f = over(d, a);
  PARTS.into('pane', () => { body('glass', [d, c, e, f], ROOF + 1, ROOF + 1.1); band('glass', [c, d], -0.03, 0.03, UPPER, ROOF + 1, false); });
  const long = Math.hypot(d[0] - c[0], d[1] - c[1]), turn = Math.atan2(d[1] - c[1], d[0] - c[0]), n = Math.round(long / 6);
  for (let i = 0; i <= n; i++) {
    const p = mix(c, d, i / n), q = mix(e, f, i / n);
    post('white', ...p, turn, 0.25, 0.25, UPPER, ROOF + 1);
    bar('white', p, q, ROOF + 1, ROOF + 1, 0.25, 0.3);
    // The inner posts stand on the old island's edge.
    post('white', ...mix(p, q, 0.98), turn, 0.25, 0.25, UPPER, ROOF + 1);
  }
  // Two piers hold both platforms about every 20 m.
  for (const [x, z] of PIERS) post('pale', x, z, turn, 1.2, 1.2, street(x, z) - 0.5, low);
  // The old roof: round hoops over the island and its west track.
  const [h, i, j, k] = island, west = (p: Point, q: Point) => mix(p, q, -0.36);
  vault(mix(west(i, j), j, 0.5), mix(west(h, k), k, 0.5), 5.3, 3.2, UPPER + 1.6);
  // North of Broadway an arched roof covers both tracks. It stands clear of the brick house.
  vault(mix(arch[0], arch[1], 0.62), mix(arch[3], arch[2], 0.62), 6.5, 5, WAY.deck + 0.4);

  // The two halls, and the bridges from them to the platforms. At street level only their ends at the trench are the station's: the store fills the rest.
  // The upper floors are open to the bridges.
  for (const [line, low, open, bare, doors, flight] of [[houseEast, LOW.east, [0], [3, 4], { 1: 5.2 }, STAIRS.east], [houseWest, LOW.west, [3], [3], { 1: 3.4 }, STAIRS.west]] as [Point[], Point[], number[], number[], Record<number, number>, typeof STAIRS.east][]) {
    body('floor', low, street, (x, z) => street(x, z) + 0.12, false);
    body('floor', line, UPPER - 0.4, UPPER, true, [wellOf(flight)]);
    body('zinc', line, ROOF, ROOF + 0.35);
    glass(low, street, UPPER - 0.4, bare, doors);
    glass(line, UPPER, ROOF, open);
  }
  for (const line of [overEast, overWest]) {
    body('floor', line, UPPER - 0.6, UPPER);
    body('zinc', line, ROOF - 0.6, ROOF - 0.3);
    glass(line, UPPER, ROOF - 0.6, line === overEast ? [0, 2, 4] : [0, 2]);
  }
  // Stairs climb along each hall. A rail stands at each side, and round the hole over them.
  for (const [k, s] of Object.entries(STAIRS)) {
    const { foot: a, top: b, w } = s, y = k === 'east' ? HALL.y : street(...a) + (k === 'west' ? 0.12 : 0), long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / long * w / 2, (b[0] - a[0]) / long * w / 2], well = wellOf(s);
    bar('steel', a, b, y, UPPER, w, 0.5);
    for (const k of [-1, 1]) bar('pale', [a[0] + n[0] * k, a[1] + n[1] * k], [b[0] + n[0] * k, b[1] + n[1] * k], y + 0.95, UPPER + 0.95, 0.08, 0.95);
    for (const i of [0, 1, 2]) bar('pale', well[i], well[i + 1], UPPER + 0.95, UPPER + 0.95, 0.08, 0.95);
  }
  body('zinc', canopy, 4.6, 4.9);
  for (const t of [0.06, 0.35, 0.65, 0.94]) { const [x, z] = mix(mix(canopy[0], canopy[1], 0.5), mix(canopy[3], canopy[2], 0.5), t); post('steel', x, z, 0, 0.25, 0.25, street(x, z), 4.6); }
}

/** Builds the lower station: one island between two tracks, two curved roofs, and the hall over it at street level. */
export function below() {
  const { x0, x1, mid } = LOWER, xs = Array.from({ length: 13 }, (_, i) => x0 + (x1 - x0) * i / 12);
  // It bends with its tracks, piece by piece.
  for (const [i, x] of xs.slice(1).entries()) { const a = edges(xs[i]), b = edges(x); body('floor', [[xs[i], a.north], [x, b.north], [x, b.south], [xs[i], a.south]], q => trench(q).floor - 0.5, lower); }
  for (const k of ['north', 'south'] as const) studs(xs.map((x): Point => [x, edges(x)[k]]), [x0, mid], x => lower(x));
  // Each roof covers a track and half of the island. Its underside is wood.
  for (const z of [mid - 5.1, mid + 5.1]) {
    vault([x0, z], [x1, z], 4.4, 1.1, lower(-10) + 4.9, { skin: 'zinc', ribs: false });
    vault([x0 + 0.1, z], [x1 - 0.1, z], 4.18, 1.06, lower(-10) + 4.72, { skin: 'wood', ribs: false });
  }
  for (const x of lowerPosts()) {
    const y = lower(x), fork = lower(-10) + 4.9;
    post('steel', x, mid, 0, 0.35, 0.35, y, y + 3);
    for (const s of [-1, 1]) bar('steel', [x, mid], [x, mid + s * 4.2], y + 2.9, fork + 0.9, 0.25, 0.25);
  }
  // The hall at street level goes from the station house over the freight line to the island.
  const stair = DOWN.w / 2 + 0.1, floor: Point[] = [[HALL.x0, HALL.north], [HALL.x1, HALL.north], [HALL.x1, DOWN.z - stair], [HALL.x1, DOWN.z + stair], [HALL.x1, -40.9], [HALL.x1, -24.8], [HALL.x0, -24.2]];
  body('floor', floor, HALL.y - 0.8, HALL.y);
  body('zinc', floor, HALL.roof, HALL.roof + 0.3);
  // It is open at the stairs, in the big house, and to the street. A ramp leads up to it.
  glass(floor, HALL.y, HALL.roof, [4], { 2: 3, 5: 3 });
  bar('pale', RAMP.a, [RAMP.b[0], -24.6], street(...RAMP.a), HALL.y, RAMP.w, 0.5);
  for (const x of [HALL.x0 + 1, HALL.x1 - 1]) for (const z of [-55.1, -46]) post('pale', x, z, 0, 0.9, 0.9, trench(x).floor - 0.5, HALL.y - 0.8);
  // One long stair, and a lift in a glass tower.
  bar('steel', [DOWN.x1, DOWN.z], [DOWN.x2, DOWN.z], DOWN.y1, DOWN.y2, DOWN.w, 0.6);
  const lift: Point[] = [[HALL.x0 + 1, mid - 1.4], [HALL.x0 + 4, mid - 1.4], [HALL.x0 + 4, mid + 1.4], [HALL.x0 + 1, mid + 1.4]];
  glass(lift, lower(HALL.x0), HALL.y - 0.8);
}
