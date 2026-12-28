// Trains and cars as plain boxes, to show their size. Nothing moves yet.
import { beside, path } from '../../lines.ts';
import { BLOCK, BOXES, ground, LEVELS, ROAD, ROOMS, sinks, TRACKS } from '../dims.ts';
import type { Line } from '../dims.ts';
import { ROADS } from '../map.ts';
import { bar, cars as train, PARTS } from './grey.ts';
import type { Tone } from './grey.ts';

/** Which trains stand: the line, the track, and how far the train is from its place at the platform. */
export const TRAINS: { line: Line; track: 0 | 1; off: number }[] = [{ line: 'orange', track: 1, off: 0 }, { line: 'orange', track: 0, off: 70 }, { line: 'green', track: 1, off: 0 }, { line: 'green', track: 0, off: -62 }, { line: 'yellow', track: 0, off: 0 }];
/** Builds the trains, of nine cars each. A car that lies past the block is left out. */
export function trains() {
  for (const { line, track, off } of TRAINS) {
    const way = TRACKS.filter(t => t.line === line)[track].way, along = line === 'green', from = along ? ROOMS.green.z0 - BLOCK.back : ROOMS[line].x0 - BLOCK.x0;
    train(line === 'yellow' ? 'white' : 'blue', way, from + off, 9, BOXES.metro, LEVELS[line].rail);
  }
}
const PAINT: Tone[] = ['blue', 'white', 'steel', 'zinc', 'red'];
/** Puts cars on the streets. Those on soil that sinks go with it. */
export function cars() {
  const { long, wide: across, high } = BOXES.car;
  for (const [i, { wide, line }] of ROADS.entries()) for (const lane of wide > 9 ? [-3.3, 0, 3.3] : wide > 5 ? [-1.7, 1.7] : [0]) {
    const way = path(beside(line, lane));
    if (way.long < 30) continue;
    for (let s = 5 + (i * 5 + Math.abs(lane) * 7) % 13; s < way.long - long; s += 19 + (i * 7 + Math.abs(lane) * 3) % 17) {
      const a = way.at(s), b = way.at(s + long), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
      if (x < BLOCK.x0 + 4 || x > BLOCK.x1 - 4 || z < BLOCK.back + 3 || z > BLOCK.front - 3) continue;
      PARTS.into(sinks(x, z), () => bar(PAINT[(i + Math.round(s)) % 5], [a.x, a.z], [b.x, b.z], ground(a.x, a.z) + ROAD + high, ground(b.x, b.z) + ROAD + high, across, high - 0.25));
    }
  }
}
