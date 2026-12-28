// Both stations as plain shapes: platforms, halls, footbridges, stairs and roofs.
import { DOWN, HALL, LEDGE, LOWER, street, trench, UPPER } from '../dims.ts';
import { EAST_BRIDGE, EAST_HALL } from '../frames.ts';
import { ROOF as LOWER_ROOF } from '../lower.ts';
import { STATION } from '../map.ts';
import type { Point } from '../map.ts';
import { RAMP, STAIRS, wellOf } from '../routes.ts';
import { PIERS } from '../south.ts';
import { LOW } from '../store.ts';
import { PARTS } from './grey.ts';
import { lean } from './frames.ts';
import { bar, body, glass, onWall, post } from './shapes.ts';
import { studs } from './studs.ts';

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The roofs of the new hall and its bridge over the street. Their walls stand in scene/frames.ts. */
const ROOF = 11;
/** The hall's round roof ends this far from the platform's middle. The bridge's flat roof begins there. */
const EAVE = LOWER_ROOF.wide - 0.2;

/** Builds the floors of the upper station: the old island, the new outer platform, the halls and the bridges. scene/frames.ts has the walls and the platforms' roofs. */
export function upper() {
  const { island, outer, houseEast, houseWest, overWest, canopy } = STATION, low = UPPER - 1.1;
  for (const [p, s] of [[island, [STAIRS.island, STAIRS.tenth]], [outer, [STAIRS.outer]]] as const) body('floor', p, low, UPPER, true, s.map(wellOf));
  // Yellow tiles with studs lie along each edge where a train stops.
  for (const [p, a, b] of [[island, 0, 1], [island, 2, 3], [outer, 0, 1]] as [Point[], number, number][]) studs([p[a], p[b]], mix(p[0], p[2], 0.5), () => UPPER);
  const [, , c, d] = outer, turn = Math.atan2(d[1] - c[1], d[0] - c[0]);
  // Two piers hold both platforms about every 20 m.
  for (const [x, z] of PIERS) post('pale', x, z, turn, 1.2, 1.2, street(x, z) - 0.5, low);

  // The two halls, and the bridges from them to the platforms. At street level only their ends at the trench are the station's: the store fills the rest.
  // The upper floors are open to the bridges.
  for (const [line, low, bare, doors, flight] of [[houseEast, LOW.east, [3, 4], { 1: 5.2 }, STAIRS.east], [houseWest, LOW.west, [3], { 1: 3.4 }, STAIRS.west]] as [Point[], Point[], number[], Record<number, number>, typeof STAIRS.east][]) {
    body('floor', low, street, (x, z) => street(x, z) + 0.12, false);
    body('floor', line === houseEast ? EAST_HALL : line, UPPER - 0.4, UPPER, true, [wellOf(flight)]);
    glass(low, street, UPPER - 0.4, bare, doors);
  }
  for (const line of [EAST_BRIDGE, overWest]) body('floor', line, UPPER - 0.6, UPPER);
  // The old hall and its bridge have round roofs (scene/roofs.ts and scene/frames.ts).
  for (const line of [EAST_HALL, EAST_BRIDGE]) body('zinc', line, ROOF, ROOF + 0.3);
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

/** Builds the hall over the lower platform and the glass bridge to it, at street level. scene/lower.ts has the platform, the round roof over the hall and the escalators. */
export function hall() {
  const { x0, x1, north, y, roof } = HALL, stair = DOWN.w / 2 + 0.1, z = LOWER.mid + EAVE;
  const floor: Point[] = [[x0, north], [x1, north], [x1, DOWN.z - stair], [x1, DOWN.z + stair], [x1, -40.9], [x1, -24.8], [x0, -24.2]];
  body('floor', floor, y - 0.8, y);
  // The bridge has a flat roof. It is open to the hall, in the big house and to the street. A ramp leads up to it.
  const bridge: Point[] = [[x0, z], [x1, z], [x1, -40.9], [x1, -24.8], [x0, -24.2]];
  body('zinc', bridge, roof, roof + 0.3);
  glass(bridge, y, roof, [0, 2], { 3: 3 });
  // White bars lean by turns behind the glass, as on the upper bridge.
  for (const [a, b] of [[[x0, z], [x0, -26.5]], [[x1, -40.9], [x1, z]]] as [Point, Point][]) {
    const w = onWall(a, b, y), n = Math.round(w.long / 3.3), wide = w.long / n, high = roof - y;
    for (const [low, top] of [[-0.75, 0.12], [high - 0.25, high + 0.32]]) w.box('white', 0, w.long, low, top, -0.12, 0.2);
    for (let i = 0; i < n; i++) { const m = (i + 0.5) * wide; lean(w, [i * wide + 0.06, 0.05], [m, high - 0.15], 0.16, 0.04, 0.18); lean(w, [m, high - 0.15], [(i + 1) * wide - 0.06, 0.05], 0.16, 0.04, 0.18); }
  }
  // Glass rails stand round the hall under its round roof, but for the lift and the escalators.
  const lift = 1.35;
  for (const [a, b] of [[[x0, LOWER.mid - lift], [x0, north]], [[x0, z], [x0, LOWER.mid + lift]], [[x0, north], [x1, north]], [[x1, north], [x1, DOWN.z - stair]], [[x1, DOWN.z + stair], [x1, z]]] as [Point, Point][]) {
    const w = onWall(a, b, y), n = Math.max(1, Math.round(w.long / 1.8));
    PARTS.into('pane', () => w.box('glass', 0, w.long, 0.1, 1.05, -0.02, 0.02));
    w.box('steel', 0, w.long, 1.05, 1.12, -0.04, 0.04);
    for (let i = 0; i <= n; i++) w.box('steel', w.long * i / n - 0.03, w.long * i / n + 0.03, 0, 1.05, -0.03, 0.03);
  }
  bar('pale', RAMP.a, [RAMP.b[0], -24.6], street(...RAMP.a), y, RAMP.w, 0.5);
  for (const x of [x0 + 1, x1 - 1]) for (const z of [LEDGE + 0.6, -46]) post('pale', x, z, 0, 0.9, 0.9, trench(x).floor - 0.5, y - 0.8);
}
