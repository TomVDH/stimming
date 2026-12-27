// The viaduct: the deck on its walls and columns, the tracks, and the platforms with their roofs.
import { beside, fine, nearest, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces, strips } from '../../shapes.ts';
import type { Hole } from '../../../../shared/diorama/flights.js';
import { BLOCK, canopies, CANOPY, CLIMB, COLUMNS, DECK, FACE, freePost, HALL_FRONT, REFUGE, SHED, STREET, UPS } from '../dims.ts';
import { HALTS, PLATFORMS, TRACKS, TRAM_WAYS, TRAMS, VIADUCT } from '../map.ts';
import { DARK, makeFront, part, rgb } from './front.ts';
import { band, body, column, PARTS, post, vault } from './grey.ts';

// Half the way between the two rails.
const GAUGE = 0.75;
/** The brown-grey tiles of the platforms, the grey sheet on their roofs, and the sleepers. */
const WORN = rgb(0.72, 0.7, 0.7), SHEET = rgb(0.4, 0.42, 0.45), TIE = rgb(0.62, 0.55, 0.48);
const { x0, x1 } = BLOCK, { ceiling, top, rail, platform, wall } = DECK;
const corners = ({ a, b, c, d }: Hole): Point[] => [[a, c], [b, c], [b, d], [a, d]];
/** A box of the deck for the distance field, without the holes of the stairs. */
function around(box: ReturnType<typeof strips>[number]): ReturnType<typeof strips> {
  const mid = (box.lo[0] + box.hi[0]) / 2, holes = UPS.map(u => u.hole).filter(h => mid > h.a && mid < h.b).sort((p, q) => p.c - q.c), out: ReturnType<typeof strips> = [];
  let z = box.lo[2];
  for (const { c, d } of holes) { if (c <= z || d >= box.hi[2]) continue; out.push({ lo: [box.lo[0], box.lo[1], z], hi: [box.hi[0], box.hi[1], c] }); z = d; }
  return [...out, { lo: [box.lo[0], box.lo[1], z], hi: box.hi }];
}
/** Builds the stairs from the hall up to the platforms, with a rail round each hole. */
export function climbs() {
  const { top: x1, foot, w } = CLIMB, n = Math.round((platform - STREET.walk) / 0.17), run = (x1 - foot) / n, rise = (platform - STREET.walk) / n;
  for (const { z, hole } of UPS) {
    for (let i = 0; i < n; i++) PARTS.box('pale', foot + i * run, foot + (i + 1) * run, STREET.walk + (i + 1) * rise - 0.3, STREET.walk + (i + 1) * rise, z - w / 2, z + w / 2);
    for (const s of [-1, 1]) {
      const at = z + s * (w / 2 + 0.06);
      PARTS.prism('steel', [[foot, STREET.walk], [foot, STREET.walk + 1], [x1, platform + 1], [x1, platform - 0.4], [foot + 0.8, STREET.walk]], 'z', at - 0.04, at + 0.04);
      PARTS.box('steel', hole.a, x1, platform, platform + 1, at - 0.04, at + 0.04);
    }
    PARTS.box('steel', hole.a - 0.08, hole.a, platform, platform + 1, z - w / 2 - 0.1, z + w / 2 + 0.1);
  }
}
/** Builds the deck, what holds it, and the low wall at its two sides. */
export function viaduct() {
  for (const line of [VIADUCT.deck, VIADUCT.bridge, VIADUCT.past]) {
    // The stairs to the platforms come up through the deck of the station.
    const cuts = line === VIADUCT.deck ? UPS.map(u => corners(u.hole)) : [];
    body('pale', line, ceiling, top, strips(line, ceiling, top, 2).flatMap(b => cuts.length ? around(b) : [b]), cuts);
    body('bed', line, top, top + 0.04, [], cuts);
    // The wall stands along the sides, and not where the deck goes on or a track runs.
    line.forEach((b, i) => {
      const a = line[(i || line.length) - 1], along = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), ends = Math.abs(a[0] - b[0]) < 0.1 && (a[0] < x0 || a[0] > x1);
      const free = () => fine([a, b], 1).every(p => TRACKS.every(t => nearest(t, p).d > 2));
      // The tall brick face has the place of the wall over the covered street.
      if (!along || ends || !free() || (a[1] > 20 && b[1] > 20 && Math.max(a[0], b[0]) < FACE.stub[1][0] + 0.1 && Math.min(a[0], b[0]) > FACE.a[0] - 0.1)) return;
      // On the side of the avenue the wall is buff brick down to the street, under a concrete edge. At the back it is grey metal.
      const brick = line === VIADUCT.deck && a[1] > 18 && b[1] > 18;
      band(brick ? 'brick' : line === VIADUCT.deck ? 'steel' : 'pale', [a, b], -0.15, 0.15, brick ? ceiling : top - 0.1, wall - 0.12, false);
      band('pale', [a, b], -0.22, 0.22, wall - 0.12, wall + 0.04, false);
    });
  }
  // The strips for the distance field are thin, or the wall by the trams lies inside one and turns black.
  for (const line of [VIADUCT.east, VIADUCT.pastFoot]) body('wall', line, 0, ceiling, strips(line, 0, ceiling, 1));
  // Under the station the hall is open: columns, a floor, and a wall on the north side.
  body('floor', VIADUCT.west, 0, STREET.walk, []);
  const line = VIADUCT.west, north = line.slice(-2);
  band('wall', north, -0.3, 0.3, STREET.walk, ceiling);
  for (let x = x0 + 6; x < -38; x += 8) for (let z = -112; z < 22; z += 8) if (freePost(x, z)) post('pale', x, z, 0, 0.8, 0.8, STREET.walk, ceiling);
  // The covered street: round columns on both sides of the trams and the buses, and a row along the hall. None stands where the trams turn into their tunnel.
  for (let z = -84; z < 22; z += 8) {
    for (const x of COLUMNS(z)) column('pale', x, z, 0.55, STREET.walk, ceiling);
    post('pale', -35.8, z, 0, 0.8, 0.8, STREET.walk, ceiling);
  }
  // The bridge over the second street stands on two rows: beside the trams, and on the strip between the two roads for cars.
  for (let z = -33; z < 24; z += 7) { column('pale', 151.5, z, 0.5, 0, ceiling); column('pale', 161.7 - 0.017 * z, z, 0.5, 0, ceiling); }
}
/** Builds the tall brick face over the covered street, with its concrete ledge, and the block where it ends. The 3D map has the two ends of it, and Street View its height. */
export function face() {
  const { a, b, low, ledge, high, stub } = FACE;
  body('brick', beside([a, b], 0.3).concat(beside([b, a], 0.3)), low, high, strips(beside([a, b], 0.3).concat(beside([b, a], 0.3)), low, high, 3));
  body('brick', stub, 0, high, strips(stub, 0, high, 2));
  band('pale', [a, b], -0.45, 0.45, high, high + 0.16, false);
  body('pale', stub, high, high + 0.16);
  band('pale', [a, b], -0.32, 0.75, ledge, ledge + 0.3, false);
  band('pale', [a, b], -0.36, 0.36, low - 0.08, low + 0.25, false);
}
/** Dresses the wall of the viaduct on the square: concrete posts with doors between them, and a hall with a concrete grid over its doors. */
export function doors() {
  const line = VIADUCT.east, { x0: from, x1: to, z } = HALL_FRONT;
  PARTS.into('wire', () => {
    line.forEach((b, i) => {
      const a = line[(i || line.length) - 1], [p, q] = a[0] < b[0] ? [a, b] : [b, a];
      if (q[0] - p[0] < 6 || Math.min(p[1], q[1]) < 20 || (p[0] > from - 1 && q[0] < to + 1)) return;
      const f = makeFront(p, q, [0, 1]), n = Math.round(f.long / 3.6), w = f.long / n;
      for (let k = 0; k < n; k++) {
        f.box('pale', k * w - 0.18, k * w + 0.18, 0.1, 3.45, 0.14);
        const h = part(k + p[0], 7);
        if (h < 0.6) f.box('zinc', k * w + 0.3, (k + 1) * w - 0.3, 0.2, 3.2, 0.05, h < 0.3 ? rgb(1, 1, 1) : rgb(0.6, 0.66, 0.72)); else f.flat('black', k * w + 0.3, (k + 1) * w - 0.3, 0.2, 3.2, 0.03);
      }
      f.box('pale', 0, f.long, 3.45, 3.65, 0.28);
    });
    const f = makeFront([from, z], [to, z], [0, 1]), n = 8, w = f.long / n, m = 26, g = (f.long - 1.6) / m;
    for (let k = 0; k <= n; k++) f.box('pale', Math.max(0, k * w - 0.22), Math.min(f.long, k * w + 0.22), 0.1, 3.9, 0.2);
    for (let k = 0; k < n; k++) f.flat(k % 3 === 1 ? 'black' : 'cream', k * w + 0.3, (k + 1) * w - 0.3, 0.15, 3.7, 0.03);
    f.box('pale', -0.3, f.long + 0.3, 3.9, 4.25, 0.3);
    f.box('pale', 0.7, f.long - 0.7, 4.35, 5.85, 0.16);
    for (let k = 0; k < m; k++) for (const y of [4.45, 5.15]) f.flat('glass', 0.8 + k * g + 0.1, 0.8 + (k + 1) * g - 0.1, y, y + 0.58, 0.175, DARK);
  });
}
/** Two rails on a line. */
function rails(line: readonly Point[], high: number, deep = 0.17) {
  for (const s of [-1, 1]) band('rail', line, s * GAUGE - 0.04, s * GAUGE + 0.04, high - deep, high, false);
}
/** Lays the sleepers under the train tracks. Where two tracks join, they lie in one another. */
function sleepers() {
  const quads: number[][][] = [], y = top + 0.1, laid: { lo: Point; hi: Point; line: Point[] }[] = [];
  for (const line of TRACKS) {
    const xs = line.map(p => p[0]), zs = line.map(p => p[1]), lo: Point = [Math.min(...xs) - 2, Math.min(...zs) - 2], hi: Point = [Math.max(...xs) + 2, Math.max(...zs) + 2];
    const near = laid.filter(o => o.lo[0] < hi[0] && o.hi[0] > lo[0] && o.lo[1] < hi[1] && o.hi[1] > lo[1]), way = fine(line, 0.62);
    for (let i = 0; i + 1 < way.length; i++) {
      const [p, q] = [way[i], way[i + 1]], long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / long * 0.13, (q[1] - p[1]) / long * 0.13], v = [-u[1] * 10, u[0] * 10];
      if (p[0] < x0 - 6 || p[0] > x1 + 6 || near.some(o => nearest(o.line, p).d < 0.4)) continue;
      quads.push([[p[0] - u[0] - v[0], y, p[1] - u[1] - v[1]], [p[0] - u[0] + v[0], y, p[1] - u[1] + v[1]], [p[0] + u[0] + v[0], y, p[1] + u[1] + v[1]], [p[0] + u[0] - v[0], y, p[1] + u[1] - v[1]]]);
    }
    laid.push({ lo, hi, line });
  }
  PARTS.into('wire', () => PARTS.add(faces(quads), 'pale', undefined, TIE));
}
/** Lays the train tracks on the deck, and the tram tracks in the street. */
export function tracks() {
  sleepers();
  for (const line of TRACKS) rails(line, rail);
  for (const line of TRAMS) rails(line, STREET.road + 0.02, 0.1);
  // The bed runs on into the tunnel's mouth, which ends in the dark.
  for (const way of [TRAM_WAYS.in, TRAM_WAYS.out]) band('road', way.filter(p => p[0] > 1 && p[0] < 24), -1.8, 1.8, -0.1, STREET.road, false);
  band('black', [[21.1, -70.4], [19.6, -78.3]], -0.1, 0.1, 0, ceiling, false);
}
/** Builds the platforms of the trains with their long low roofs, the arched roof on the west side, and the two platforms of the trams. */
export function platforms() {
  for (const line of HALTS) body('floor', line, 0, STREET.halt);
  body('floor', REFUGE, 0, STREET.walk);
  // A platform is too low for the distance field: its shadow comes from the shadow map.
  PLATFORMS.forEach(({ line }, i) => {
    body('floor', line, top, platform, [], UPS.filter(u => u.i === i).map(u => corners(u.hole)), WORN);
    // Along each track lies an edge of pale stone, and a yellow line behind it.
    line.forEach((b, k) => {
      const a = line[(k || line.length) - 1], inward = [0.5, -0.5].map(d => beside([a, b], d)).findIndex(([p, q]) => within([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], line)), s = inward ? -1 : 1, y = platform + 0.025;
      if (Math.abs(b[0] - a[0]) < 2 * Math.abs(b[1] - a[1]) || Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.4) return;
      const strip = (tone: 'pale' | 'yellow', from: number, to: number) => band(tone, [a, b], Math.min(s * from, s * to), Math.max(s * from, s * to), platform - 0.1, y, false);
      strip('pale', 0, 0.32);
      strip('yellow', 0.85, 0.97);
    });
  });
  for (const line of canopies()) {
    // The distance field makes a thin roof thicker. Its boxes lie lower, or the top would stand in its own shade.
    body('steel', line, CANOPY.y, CANOPY.y + CANOPY.thick, strips(line, CANOPY.y - 0.45, CANOPY.y - 0.1, 2.5));
    body('zinc', line, CANOPY.y + CANOPY.thick, CANOPY.y + CANOPY.thick + 0.04, [], [], SHEET);
    // One row of posts stands along the middle.
    for (let x = x0 + 5; x < CANOPY.end - 2; x += 9) {
      const zs = Array.from({ length: 200 }, (_, i) => -125 + i).filter(z => within([x, z], line));
      if (zs.length > 1 && !(x > CLIMB.foot && x < CLIMB.top + 1.5)) post('steel', x, (zs[0] + zs[zs.length - 1]) / 2, 0, 0.3, 0.3, platform, CANOPY.y);
    }
  }
  const { y, x1: end, back, front, every } = SHED;
  PARTS.box('pale', x0 - 40, end, y, y + 0.4, back, front);
  for (let x = end - 4; x > x0 - 40; x -= every) {
    vault('zinc', [x, back + 1], [x, front - 0.3], 1.9, 1.2, y + 0.35);
    for (const z of [back + 0.6, -103, front - 0.6]) {
      const on = PLATFORMS.some(p => within([x, z], p.line)) || TRACKS.every(t => nearest(t, [x, z]).d > 2.2);
      if (on && x > x0) post('pale', x, z, 0, 0.6, 0.6, top, y);
    }
  }
}
