// Trains and cars as plain boxes, to show their size. Nothing moves yet.
import { fine, path, beside, nearest } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { BLOCK, BOXES, CITY, RAIL, ROAD } from '../dims.ts';
import { CITY as LINES, ROADS, RUNS } from '../map.ts';
import { cars as train, post } from './grey.ts';
import type { Tone } from './grey.ts';

/** Where a run comes onto the block, in metres from its start. */
const gate = (line: readonly Point[]) => { const i = line.findIndex(p => p[1] < BLOCK.front), [a, b] = [line[i - 1], line[i]], t = (a[1] - BLOCK.front) / (a[1] - b[1]); return nearest(line, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]).s; };
/** Builds the trains: at the platforms, in the curve, and on the bridge. */
export function trains() {
  const { fast, tall, local, city } = BOXES;
  // The track, the metres past the block's edge where its first car starts, the cars, and their kind.
  for (const [n, from, count, size, tone] of [[1, 20, 5, tall, 'red'], [4, -10, 8, fast, 'white'], [6, 150, 8, fast, 'white'], [8, 5, 4, tall, 'red'], [10, 20, 8, local, 'red']] as const) {
    const line = fine(RUNS[n - 1], 4);
    train(tone, line, gate(line) + from, count, size, RAIL);
  }
  const west = [...LINES[7]].sort((a, b) => a[0] - b[0]);
  train('red', west, path(west).long - 62, 2, city, CITY.rail);
}
const PAINT: Tone[] = ['blue', 'white', 'steel', 'zinc', 'red'];
/** Puts cars on the wide streets. They keep right. */
export function cars() {
  const { car } = BOXES;
  for (const [i, { name, wide, line }] of ROADS.entries()) {
    if (wide < 7) continue;
    const way = path(beside(line, name.startsWith('Konrad') ? 0 : wide / 4));
    for (let s = 6 + i * 5 % 9; s < way.long - 4; s += 24 + i * 7 % 13) {
      const { x, z, turn } = way.at(s);
      if (x > BLOCK.x0 + 3 && x < BLOCK.x1 - 3 && z > BLOCK.back + 3 && z < BLOCK.front - 3) post(PAINT[(i + Math.round(s)) % 5], x, z, turn, car.long, car.wide, ROAD + 0.25, ROAD + car.high);
    }
  }
}
