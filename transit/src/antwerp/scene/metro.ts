// The tram stations under the square and beside the train hall: two tunnels, one over the other, from north to south, and the tunnel that crosses them.
import { fine } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { BLOCK, DOWN, EAST, eastX, EASTROOMS, fall, holeOver, ROOMS, STOPS, TUBE, UNDER } from '../dims.ts';
import type { Hole } from '../../../../shared/diorama/flights.js';
import { ACROSS, TUBES } from '../map.ts';
import { band, body, column, PARTS } from './grey.ts';

const { x0, x1, front } = BLOCK, rect = (a: number, b: number, c: number, d: number): Point[] => [[a, c], [b, c], [b, d], [a, d]];
const steps = (a: number, b: number, n: number) => Array.from({ length: Math.ceil((b - a) / n) }, (_, i) => a + i * n);
/** The holes over the two stairs from the platforms of the trams from west to east. */
const WELLS = [-1, 1].map((s): Hole => { const x = eastX(DOWN.z1 + 3) + s * DOWN.off; return { a: x - DOWN.w / 2 - 0.05, b: x + DOWN.w / 2 + 0.05, c: DOWN.z1, d: DOWN.z1 + 4.4 }; });
/** Lays two rails along a line. */
export function rails(line: readonly Point[], y: number | ((x: number, z: number) => number)) {
  const at = typeof y === 'number' ? () => y : y;
  for (const s of [-1, 1]) band('rail', line, s * 0.75 - 0.05, s * 0.75 + 0.05, (x, z) => at(x, z) - 0.17, at, false);
}
/** Where the east wall of the stacked tunnels stands, at x. */
const wallAt = (x: number) => x < ROOMS.astrid.b ? ROOMS.astrid.c : x < ROOMS.diamant.a ? ROOMS.tubes.c : ROOMS.diamant.c;
/** Builds the two stacked tunnels, open to the west face: a floor each, rails, the platforms of Astrid and Diamant, and Diamant's two halls. */
export function stacked() {
  for (const [i, top] of [TUBE.lower, TUBE.upper].entries()) {
    const bed = (x: number) => top + fall(x) - TUBE.rail - 0.25;
    for (const x of steps(x0, x1, 10)) {
      // Under a platform with a stair in it the platform is the floor.
      const b = Math.min(x1, x + 10), y = Math.min(bed(x), bed(b)), c = i && UNDER.some(f => f.y1 > top - 3 && f.y2 < top - 3 && Math.min(f.x1, f.x2) < b + 1 && Math.max(f.x1, f.x2) > x - 1) ? (x < 0 ? 23.4 : 25.6) : wallAt(x + 0.1);
      body('bed', rect(x, b, c, front), u => bed(u) - TUBE.bed, bed, [{ lo: [x, y - TUBE.bed, c], hi: [b, y, front] }]);
    }
    rails(fine(TUBES[i], 10), x => top + fall(x) - TUBE.rail);
  }
  const { astrid, diamant } = STOPS, wells = UNDER.map(f => holeOver(f)), over = (y: number) => wells.filter((_, k) => UNDER[k].y1 > y - 0.5 && UNDER[k].y2 < y - 0.5);
  // Each platform lies on the side where its track leaves room. A pale strip warns at its edge.
  const stop = ([a, b]: readonly [number, number], i: number, c: number, d: number, edge: 1 | -1) => {
    const y = (i ? TUBE.upper : TUBE.lower) + fall((a + b) / 2), lo = Math.max(a, x0), e = edge > 0 ? d : c;
    PARTS.slab('floor', lo, b, y - 0.6, y, c, d, over(y));
    PARTS.box('yellow', lo, b, y, y + 0.012, e - edge * 0.55, e - edge * 0.95);
    PARTS.box('pale', lo, b, y - 0.3, y + 0.014, e - edge * 0.12, e + edge * 0.01);
  };
  stop(astrid, 0, 20, 28.2, 1); stop(astrid, 1, 20, 26.7, 1); stop(diamant, 0, 22.9, 30.2, 1); stop(diamant, 1, 29.8, front, -1);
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
  const { a, b, c, d, low, high } = ROOMS.halls, hall = DOWN.y2;
  PARTS.box('floor', a, b, low, hall, c, ROOMS.astrid.c);
  // The balcony over the platform, with the head of the stair in it.
  PARTS.slab('floor', a, b, low, hall, ROOMS.astrid.c, d, UNDER.map(f => holeOver(f)).filter((_, i) => UNDER[i].y1 === hall));
  PARTS.into('pane', () => PARTS.box('glass', a, b, hall, hall + 1.1, d - 0.06, d - 0.02));
  PARTS.box('steel', a, b, hall + 1.06, hall + 1.14, d - 0.1, d);
  for (const x of [a, b - 0.3]) PARTS.box('wall', x, x + 0.3, low, high, c, 20);
  PARTS.box('wall', a, b, low, high, c, c + 0.3);
  tiles(a + 0.3, b - 0.3, hall, high - 0.3, c + 0.3);
  for (const x of [a + 5, a + 13, b - 5]) column('pale', x, 14, 0.4, hall, high);
  // Astrid and Diamant: tiles on the wall behind each platform, and benches.
  const free = (x: number, y: number) => UNDER.every(f => f.z > 28 || x < Math.min(f.x1, f.x2) - 2 || x > Math.max(f.x1, f.x2) + 2 || y > f.y1 + 1 || y < f.y2 - 3);
  for (const [[from, to], wallZ, ys] of [[STOPS.astrid, ROOMS.astrid.c + 0.3, [TUBE.upper, TUBE.lower]], [STOPS.diamant, ROOMS.diamant.c + 0.3, [-5, -10, TUBE.lower - 1]]] as const) for (const y of ys) {
    const p = Math.max(from, x0);
    tiles(p, to, y, y + 2.9, wallZ);
    for (let x = p + 6; x < to - 2; x += 14) if (free(x, y)) bench(x, y, wallZ + 0.1);
  }
  // The two halls of Diamant stand on columns at the front.
  for (let x = 66; x < 200; x += 12) { if (x < 150) column('pale', x, 37, 0.35, -10, -5.4); column('pale', x, 37, 0.35, TUBE.upper - 1, -10.4); if (x < 150) column('pale', x, 37, 0.35, -5, -1); }
}
