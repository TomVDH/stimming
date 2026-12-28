// Trains and cars as plain boxes, to show their size. Nothing moves yet.
import { beside, path } from '../../lines.ts';
import { BLOCK, BOXES, hill, layer, METRO, RAIL, ROAD, RUNS } from '../dims.ts';
import { METRO as LINES, ROADS } from '../map.ts';
import { bar, cars as train, PARTS } from './grey.ts';
import type { Tone } from './grey.ts';

/** Builds the trains: at the platforms, on the viaduct and in the metro's tunnel. */
export function trains() {
  const { rem, coach, tall, metro } = BOXES, far = (id: string, x: number) => { const l = RUNS[id]; let s = 0; for (let i = 1; i < l.length && l[i][0] <= x; i++) s += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); const i = l.findIndex(p => p[0] > x), a = l[i - 1], b = l[i]; return s + (x - a[0]) * Math.hypot(b[0] - a[0], b[1] - a[1]) / (b[0] - a[0]); };
  // The track, the x where its foot end stands, the cars, and their kind.
  for (const [id, x, count, size, tone] of [['REM 0', -30, 4, rem, 'white'], ['REM 20', -262, 4, rem, 'white'], ['13', 10, 6, coach, 'zinc'], ['16', -40, 6, coach, 'zinc'], ['15', -270, 6, coach, 'zinc'], ['18', 60, 5, coach, 'steel'], ['21', 20, 6, tall, 'blue']] as const) train(tone, RUNS[id], far(id, x), count, size, RAIL);
  train('blue', LINES[1], 8, 9, metro, METRO.rail);
}
const PAINT: Tone[] = ['blue', 'white', 'steel', 'zinc', 'red'];
/** Puts cars on the streets. Those on the strip of soil sink with it. */
export function cars() {
  const { long, wide: across, high } = BOXES.car;
  for (const [i, { wide, line }] of ROADS.entries()) for (const lane of wide > 9 ? [-3.3, 0, 3.3] : wide > 5 ? [-1.7, 1.7] : [0]) {
    const way = path(beside(line, lane));
    for (let s = 5 + (i * 5 + Math.abs(lane) * 7) % 13; s < way.long - long; s += 19 + (i * 7 + Math.abs(lane) * 3) % 17) {
      const a = way.at(s), b = way.at(s + long), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
      if (x < BLOCK.x0 + 4 || x > BLOCK.x1 - 4 || z < BLOCK.back + 3 || z > BLOCK.front - 3 || layer(x, z) === 'pit') continue;
      PARTS.into(layer(x, z) === 'strip' ? 'earth' : 'solid', () => bar(PAINT[(i + Math.round(s)) % 5], [a.x, a.z], [b.x, b.z], hill(a.x, a.z) + ROAD + high, hill(b.x, b.z) + ROAD + high, across, high - 0.25));
    }
  }
}
