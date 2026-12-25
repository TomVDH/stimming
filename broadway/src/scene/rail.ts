// The tracks: the guideway with its columns, the two tracks and the freight line in the trench, and the trains as plain boxes.
import { CAR, columns, ground, LOWER, lowerRail, nearest, trench, WAGON, WAY, within } from '../dims.ts';
import { STATION, TRACKS } from '../map.ts';
import type { Point } from '../map.ts';
import { band, beside, cars, fine, post } from './shapes.ts';
import type { Height } from './shapes.ts';

// Half the way between the two rails.
const GAUGE = 0.75;
/** Two rails and the bed under them. */
function track(line: Point[], half: number, low: Height, rail: Height) {
  if (half) band('bed', line, -half, half, low, (x, z) => rail(x, z) - 0.16);
  for (const s of [-1, 1]) band('rail', line, s * GAUGE - 0.04, s * GAUGE + 0.04, (x, z) => rail(x, z) - 0.17, rail, false);
}
/** Builds the guideway: one beam a track, a low wall at each side that is free, and the columns. */
export function guideway() {
  const platforms = [STATION.island, STATION.outer], on = (p: Point) => platforms.some(q => within(p, q) || nearest([...q, q[0]], p).d < 0.5);
  for (const line of [TRACKS.upperWest, TRACKS.upperEast]) {
    const way = fine(line, 6);
    band('pale', way, -WAY.half, WAY.half, WAY.under, WAY.deck);
    track(way, 0, () => 0, () => WAY.rail);
    for (const s of [-1, 1]) {
      const side = beside(way, s * WAY.half);
      for (let i = 0; i + 1 < way.length; i++) if (!on(side[i]) && !on(side[i + 1])) band('pale', [side[i], side[i + 1]], -0.1, 0.1, WAY.deck - 0.3, WAY.deck + WAY.wall, false);
    }
    for (const { x, z, turn } of columns(line)) {
      post('pale', x, z, turn, 1.3, 1.3, ground(x, z) - 1, WAY.under - 0.9);
      post('pale', x, z, turn, 1.6, 2.6, WAY.under - 0.9, WAY.under);
    }
  }
}
/** Builds the tracks in the trench. */
export function tracks() {
  const low: Height = x => trench(x).floor - 0.6;
  for (const line of [TRACKS.lowerNorth, TRACKS.lowerSouth]) track(fine(line, 10), 1.7, low, lowerRail);
  track(fine(TRACKS.freight, 10), 1.9, low, x => lowerRail(x) - 0.3);
}
/** Puts trains on the lines as plain boxes, to show their size. */
export function trains() {
  const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], long = (n: number) => n * CAR.long + (n - 1) * CAR.gap;
  const stand = (line: Point[], at: Point, n: number, rail: number | Height) => cars(line, nearest(line, at).s - long(n) / 2, n, CAR, rail, 'blue');
  stand(TRACKS.upperEast, mid(mid(...STATION.outer.slice(0, 2) as [Point, Point]), mid(...STATION.island.slice(2) as [Point, Point])), 4, WAY.rail);
  stand(TRACKS.upperWest, [-84, -58], 4, WAY.rail);
  stand(TRACKS.lowerSouth, [(LOWER.x0 + LOWER.x1) / 2, LOWER.mid + 6], 4, lowerRail);
  cars(TRACKS.freight, 30, 8, WAGON, x => lowerRail(x) - 0.3, 'sign');
}
