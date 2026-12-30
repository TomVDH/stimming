// The tracks: the guideway with its columns, and the two tracks and the freight line in the trench.
import { beside, BLOCK, columns, full, ground, lowerRail, nearest, trench, WAY, within } from '../dims.ts';
import { rail } from '../freight.ts';
import { STATION, TRACKS } from '../map.ts';
import type { Point } from '../map.ts';
import { PARTS } from './grey.ts';
import { band, fine, post } from './shapes.ts';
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
    // The deck between the walls is brown with rust from the brakes.
    band('bed', way, -1.2, 1.2, WAY.deck - 0.05, WAY.deck + 0.02, false);
    band('steel', way, -0.18, 0.18, WAY.deck, WAY.rail - 0.05, false);
    track(way, 0, () => 0, () => WAY.rail);
    for (const s of [-1, 1]) {
      const side = beside(way, s * WAY.half);
      for (let i = 0; i + 1 < way.length; i++) if (!on(side[i]) && !on(side[i + 1])) band('pale', [side[i], side[i + 1]], -0.1, 0.1, WAY.deck - 0.3, WAY.deck + WAY.wall, false);
    }
    for (const { x, z, turn } of columns(line)) {
      const { floorNorth, north, ledge } = trench(x), bank = z < floorNorth && z > north;
      const stand = () => {
        // The north bank sinks too, so a column there goes down to the ledge.
        post('pale', x, z, turn, 1.3, 1.3, bank ? ledge - 0.5 : ground(x, z) - 1, WAY.under - 0.9);
        post('pale', x, z, turn, 1.6, 2.6, WAY.under - 0.9, WAY.under);
      };
      // A column on the strip behind the trench goes with it, or it would hang in the air.
      if (z < north && x > BLOCK.x0) PARTS.into('earth', stand); else stand();
    }
  }
}
/** Builds the tracks in the trench. */
export function tracks() {
  const low: Height = x => trench(x).floor - 0.6, ledge: Height = x => trench(x).ledge - 0.5;
  for (const line of [TRACKS.lowerNorth, TRACKS.lowerSouth]) track(fine(full(line), 10), 1.7, ledge, lowerRail);
  // The flat strip between the rails drives the trains.
  for (const line of [TRACKS.lowerNorth, TRACKS.lowerSouth]) band('steel', fine(full(line), 10), -0.18, 0.18, x => lowerRail(x) - 0.17, x => lowerRail(x) - 0.05, false);
  track(fine(full(TRACKS.freight), 10), 1.9, low, rail);
}
