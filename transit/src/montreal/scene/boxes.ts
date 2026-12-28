// Cars as plain boxes, to show their size. They stand still.
import { beside, path } from '../../lines.ts';
import { BLOCK, BOXES, hill, layer, ROAD } from '../dims.ts';
import { ROADS } from '../map.ts';
import { bar, PARTS } from './grey.ts';
import type { Tone } from './grey.ts';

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
