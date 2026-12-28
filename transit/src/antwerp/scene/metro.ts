// The tram stations under the square and beside the train hall: two tunnels, one over the other, from north to south, and the tunnel that crosses them.
import { fine } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { BLOCK, EAST, eastX, EASTROOMS, fall, ROOMS, STOPS, TUBE } from '../dims.ts';
import { ACROSS, TUBES } from '../map.ts';
import { band, body, column, PARTS } from './grey.ts';

const { x0, x1, front } = BLOCK, rect = (a: number, b: number, c: number, d: number): Point[] => [[a, c], [b, c], [b, d], [a, d]];
const steps = (a: number, b: number, n: number) => Array.from({ length: Math.ceil((b - a) / n) }, (_, i) => a + i * n);
/** Lays two rails along a line. */
export function rails(line: readonly Point[], y: number | ((x: number, z: number) => number)) {
  const at = typeof y === 'number' ? () => y : y;
  for (const s of [-1, 1]) band('rail', line, s * 0.75 - 0.05, s * 0.75 + 0.05, (x, z) => at(x, z) - 0.17, at, false);
}
/** Where the east wall of the stacked tunnels stands, at x. */
const wallAt = (x: number) => x < ROOMS.astrid.b ? ROOMS.astrid.c : x < ROOMS.diamant.a ? ROOMS.tubes.c : ROOMS.diamant.c;
/** Builds the two stacked tunnels, open to the west face: a floor each, rails, and the platforms of Astrid and Diamant. */
export function stacked() {
  for (const [i, top] of [TUBE.lower, TUBE.upper].entries()) {
    const bed = (x: number) => top + fall(x) - TUBE.rail - 0.25;
    for (const x of steps(x0, x1, 10)) {
      const b = Math.min(x1, x + 10), y = Math.min(bed(x), bed(b));
      body('bed', rect(x, b, wallAt(x + 0.1), front), u => bed(u) - TUBE.bed, bed, [{ lo: [x, y - TUBE.bed, wallAt(x + 0.1)], hi: [b, y, front] }]);
    }
    rails(fine(TUBES[i], 10), x => top + fall(x) - TUBE.rail);
  }
  // Each platform lies on the side where its track leaves room.
  const stop = ([a, b]: readonly [number, number], i: number, c: number, d: number) => {
    const y = (i ? TUBE.upper : TUBE.lower) + fall((a + b) / 2), lo = Math.max(a, x0);
    PARTS.box('floor', lo, b, y - 0.6, y, c, d);
  };
  const { astrid, diamant } = STOPS;
  stop(astrid, 0, 20, 28.2); stop(astrid, 1, 20, 26.7); stop(diamant, 0, 22.9, 30.2); stop(diamant, 1, 29.8, front);
  // The two halls of Diamant over its platforms, with flights down to the upper one.
  const [upper, lower] = [-5, -10], { c } = ROOMS.diamant;
  PARTS.slab('floor', 46, 150, upper - 0.4, upper, c, front, [{ a: 121, b: 131, c: 33, d: 36 }]);
  PARTS.slab('floor', 60, 200, lower - 0.4, lower, c, front, [{ a: 141, b: 153, c: 33, d: 36 }]);
  PARTS.escalator({ x1: 121, y1: upper, x2: 130, y2: lower, z: 34.5, w: 2.6 });
  PARTS.escalator({ x1: 142, y1: lower, x2: 152.4, y2: TUBE.upper + fall(150), z: 34.5, w: 2.6 });
  // The way from the garage to Diamant runs over the tunnels.
  PARTS.box('floor', ROOMS.passage.a, ROOMS.passage.b, -5.4, -5, ROOMS.passage.c, front);
}
/** Builds the tunnel from west to east, its two platforms, and the ticket hall beside it. */
export function across() {
  const { bed, rail, platform, from, wide } = EAST, floor = 0.4;
  for (const r of EASTROOMS) PARTS.box('bed', r.a, r.b, bed - floor, bed, r.c, r.d);
  for (const line of ACROSS) rails(fine(line, 10), rail);
  for (const s of [-1, 1]) {
    const edge = (u: number): Point[] => [from, 0, front].map(z => [eastX(z) + s * u, z]);
    const [near, far] = [edge(2.15 + 1.35), edge(wide)];
    body('floor', [...near, ...far.reverse()], bed, platform, []);
  }
  const t = ROOMS.tickets;
  PARTS.box('floor', t.a, t.b, t.low, platform, t.c, t.d);
  for (let x = t.a + 12; x < t.b; x += 8) for (const z of [-4, 8]) column('pale', x, z, 0.35, platform, t.high);
}
