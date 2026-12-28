// The tram stations under the square and beside the train hall: two tunnels, one over the other, from north to south, and the tunnel that crosses them.
import { fine } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { strips } from '../../shapes.ts';
import { BLOCK, DOWN, EAST, eastX, EASTROOMS, floorOf, holeOver, ROOMS, STOPS, TUBE, tubeY, UNDER } from '../dims.ts';
import type { Hole } from '../../../../shared/diorama/flights.js';
import { ACROSS, TUBES } from '../map.ts';
import { band, body, column, PARTS } from './grey.ts';

const { x0, x1, front } = BLOCK, rect = (a: number, b: number, c: number, d: number): Point[] => [[a, c], [b, c], [b, d], [a, d]];
const steps = (a: number, b: number, n: number) => Array.from({ length: Math.ceil((b - a) / n) }, (_, i) => a + i * n);
/** The holes over the two stairs from the platforms of the trams from west to east. */
const WELLS = [-1, 1].map((s): Hole => { const x = eastX(DOWN.z1 + 3) + s * DOWN.off; return { a: x - DOWN.w / 2 - 0.05, b: x + DOWN.w / 2 + 0.05, c: DOWN.z1, d: DOWN.z1 + 4.4 }; });
/** How far a platform's edge lies from the middle of its track. */
const EDGE = 1.43;
/** Lays two rails along a line. */
export function rails(line: readonly Point[], y: number | ((x: number, z: number) => number)) {
  const at = typeof y === 'number' ? () => y : y;
  for (const s of [-1, 1]) band('rail', line, s * 0.75 - 0.05, s * 0.75 + 0.05, (x, z) => at(x, z) - 0.17, at, false);
}
/** Where the east wall of the stacked tunnels stands, at x. */
const wallAt = (x: number) => x < ROOMS.astrid.b ? ROOMS.astrid.c : x < ROOMS.diamant.a ? ROOMS.tubes.c : ROOMS.diamant.c;
/** Where the wall behind Astrid's upper track stands. Between it and the room's own wall a stair goes down to the lower platform. */
const SCREEN = 26.35;
/** The z of a line at x. */
const zAt = (line: readonly Point[], x: number) => { const i = Math.max(1, line.findIndex((p, k) => k > 0 && p[0] >= x)), [a, b] = [line[i - 1], line[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
/** Builds the two tunnels, open to the west face: a floor each, rails, the platforms of Astrid and Diamant, and Diamant's two halls. */
export function stacked() {
  const { a, b, rail, bed: thick } = TUBE, { astrid, diamant } = STOPS;
  for (const i of [0, 1]) {
    const bed = (x: number) => tubeY(i, x) - 0.25, cuts = [...new Set([...steps(x0, x1, 10), a, b, astrid[1], x1])].sort((p, q) => p - q);
    cuts.slice(1).forEach((to, k) => {
      const x = cuts[k], mid = (x + to) / 2, y = Math.min(bed(x), bed(to)), between = (u: number) => (zAt(TUBES[0], u) + zAt(TUBES[1], u)) / 2;
      // Where they change places each has its own half. The upper one is a narrow floor, so that the lower one shows, and it leaves room for the stairs beside it.
      const beside = mid > a && mid < b, near = (u: number) => beside && !i ? between(u) : i && mid < astrid[1] ? SCREEN - 0.3 : wallAt(mid), far = (u: number) => beside && i ? between(u) : tubeY(i, mid) > tubeY(1 - i, mid) || beside ? zAt(TUBES[i], u) + 2.4 : front;
      body('bed', [[x, near(x)], [to, near(to)], [to, far(to)], [x, far(x)]], u => bed(u) - thick, bed, [{ lo: [x, y - thick, near(mid)], hi: [to, y, far(mid)] }]);
    });
    rails(fine(TUBES[i], 5), x => tubeY(i, x));
  }
  // A wall parts the two where they change places.
  const mid = fine([[a, 0], [b, 0]], 6).map(([x]): Point => [x, (zAt(TUBES[0], x) + zAt(TUBES[1], x)) / 2]);
  band('wall', mid, -0.08, 0.08, x => Math.min(tubeY(0, x), tubeY(1, x)), x => Math.max(tubeY(0, x), tubeY(1, x)) - 0.2, false);
  const wells = UNDER.map(f => holeOver(f)), over = (y: number) => wells.filter((_, k) => UNDER[k].y1 > y - 0.5 && UNDER[k].y2 < y - 0.5);
  // The trams have doors on their right. So each platform lies to the east of the way north, and to the west of the way south. A yellow strip warns at its edge.
  const stop = ([from, to]: readonly [number, number], i: 0 | 1) => {
    const lo = Math.max(from, x0), s = i ? 1 : -1, y = floorOf(i, (from + to) / 2), wall = i ? front : wallAt((from + to) / 2), track = fine([[lo, 0], [to, 0]], 8).map(([x]): Point => [x, zAt(TUBES[i], x)]);
    const edge = (by: number) => track.map(([x, z]): Point => [x, z + s * by]), inner = edge(EDGE);
    body('floor', [...inner, [to, wall], [lo, wall]], y - 0.6, y, strips([...inner, [to, wall], [lo, wall]], y - 0.6, y, 8));
    band('yellow', edge(EDGE + 0.75), -0.2, 0.2, y, y + 0.012, false);
    band('pale', edge(EDGE + 0.07), -0.07, 0.07, y - 0.3, y + 0.014, false);
  };
  for (const s of [astrid, diamant]) for (const i of [0, 1] as const) stop(s, i);
  PARTS.box('wall', x0, astrid[1], floorOf(1, x0) - 0.9, -11.35, SCREEN - 0.3, SCREEN);
  // The two halls of Diamant over its platforms.
  const [upper, lower] = [-5, -10], { c } = ROOMS.diamant;
  PARTS.slab('floor', 46, 150, upper - 0.4, upper, c, front, over(upper));
  PARTS.slab('floor', 60, 200, lower - 0.4, lower, c, front, over(lower));
  // The way from the garage to Diamant runs over the tunnels.
  PARTS.box('floor', ROOMS.passage.a, ROOMS.passage.b, -5.4, -5, ROOMS.passage.c, front);
}
/** Builds the tunnel from west to east, its two platforms, and the ticket hall beside it. */
export function across() {
  const { bed, rail, platform, from, wide } = EAST, floor = 0.4;
  for (const r of EASTROOMS) PARTS.slab('bed', r.a, r.b, bed - floor, bed, r.c, r.d, WELLS);
  for (const line of ACROSS) rails(fine(line, 10), rail);
  for (const s of [-1, 1]) {
    const edge = (u: number): Point[] => [from, 0, front].map(z => [eastX(z) + s * u, z]);
    const [near, far] = [edge(2.15 + 1.35), edge(wide)];
    const w = WELLS[s < 0 ? 0 : 1];
    body('floor', [...near, ...far.reverse()], bed, platform, [], [rect(w.a, w.b, w.c, w.d)]);
    band('yellow', edge(2.15 + 1.35 + 0.75), -0.2, 0.2, platform, platform + 0.012, false);
  }
  const t = ROOMS.tickets;
  PARTS.box('floor', t.a, t.b, t.low, platform, t.c, t.d);
  for (let x = t.a + 12; x < t.b; x += 8) for (const z of [-4, 8]) column('pale', x, z, 0.35, platform, t.high);
  const { entry: e, below: u } = ROOMS;
  PARTS.box('floor', e.a, u.b, e.low, platform, e.c, e.d);
}
/** A stair that runs along z, with a solid side on each hand. */
function flight(x: number) {
  const { z1, z2, y1, y2, w } = DOWN, by = 0.95;
  PARTS.prism('steel', [[z1, y1 - by], [z2, y2 - by], [z2, y2], [z1, y1]], 'x', x - w / 2, x + w / 2);
  for (const s of [-1, 1]) PARTS.prism('pale', [[z1 - 1, y1], [z1, y1], [z2, y2], [z2 + 1, y2], [z2 + 1, y2 + by], [z2, y2 + by], [z1, y1 + by], [z1 - 1, y1 + by]], 'x', x + s * (w / 2 - 0.06) - 0.06, x + s * (w / 2 - 0.06) + 0.06);
}
/** A bench with a back, on a wall that looks to the west. */
const bench = (x: number, y: number, z: number) => { PARTS.box('wood', x - 1.1, x + 1.1, y + 0.4, y + 0.48, z, z + 0.5); for (const s of [-0.9, 0.9]) PARTS.box('steel', x + s - 0.05, x + s + 0.05, y, y + 0.4, z + 0.05, z + 0.45); };
/** Fields of tiles on a wall that looks to the west, from x a to b and from height y to top: pale panels with a dark foot. */
function tiles(a: number, b: number, y: number, top: number, z: number) {
  const n = Math.max(1, Math.round((b - a) / 5)), w = (b - a) / n;
  for (let i = 0; i < n; i++) PARTS.box('white', a + i * w + 0.12, a + (i + 1) * w - 0.12, y + 0.35, top, z, z + 0.07);
  PARTS.box('black', a, b, y, y + 0.3, z, z + 0.05);
}
/** Builds the hall of Astrid, all stairs of the two stations, and what stands on their platforms: tiles, benches and columns. */
export function halls() {
  for (const f of UNDER) PARTS.escalator(f);
  for (const x of [-1, 1]) flight(eastX(DOWN.z1 + 3) + x * DOWN.off);
  const { a, b, c, low, high } = ROOMS.halls, hall = DOWN.y2;
  // Its floor runs on over the upper track, with the heads of the two stairs in it.
  PARTS.slab('floor', a, b, hall - 0.35, hall, c, front, UNDER.map(f => holeOver(f)).filter((_, i) => UNDER[i].y1 === hall));
  for (const x of [a, b - 0.3]) PARTS.box('wall', x, x + 0.3, low, high, c, 20);
  PARTS.box('wall', a, b, low, high, c, c + 0.3);
  tiles(a + 0.3, b - 0.3, hall, high - 0.3, c + 0.3);
  for (const x of [a + 5, b - 5]) for (const z of [14, 37]) column('pale', x, z, 0.35, hall, high);
  for (const x of [a + 5, a + 11, b - 5]) column('pale', x, 37, 0.35, floorOf(1, x), hall - 0.35);
  // Astrid and Diamant: tiles on the wall behind each platform, and benches.
  const free = (x: number, y: number) => UNDER.every(f => f.z > 28 || x < Math.min(f.x1, f.x2) - 2 || x > Math.max(f.x1, f.x2) + 2 || y > f.y1 + 1 || y < f.y2 - 3);
  const at = (x: number) => [floorOf(0, x), floorOf(1, x)], [north, south] = at(STOPS.astrid[1]), [up, down] = at(STOPS.diamant[1]);
  for (const [[from, to], wallZ, ys] of [[STOPS.astrid, ROOMS.astrid.c + 0.3, [north]], [STOPS.astrid, SCREEN, [south]], [STOPS.diamant, ROOMS.diamant.c + 0.3, [-5, -10, up, down]]] as const) for (const y of ys) {
    const p = Math.max(from, x0);
    tiles(p, to, y, y + 2.9, wallZ);
    for (let x = p + 6; x < to - 2; x += 14) if (free(x, y) && y !== south && y !== down) bench(x, y, wallZ + 0.1);
  }
  // The two halls of Diamant stand on columns at the front.
  for (let x = 66; x < 200; x += 12) { if (x < 150) column('pale', x, 37, 0.35, -10, -5.4); if (x < 156 || x > 182) column('pale', x, 37, 0.35, x > STOPS.diamant[0] ? down : ROOMS.diamant.low, -10.4); if (x < 150) column('pale', x, 37, 0.35, -5, -1); }
}
