// The big concrete block over the tracks: blind walls with ribs, offices under a hotel, towers for its stairs, and a garden on its roof.
import { ConeGeometry, IcosahedronGeometry } from 'three';
import { BED, BLOCK, FRONTS, hill, oblong, ROOFS } from '../dims.ts';
import { HOUSES } from '../map.ts';
import { GARDEN, PAVILIONS, POOL, ROOMS, TOWERS } from '../roof.ts';
import { ribs, windows } from './fronts.ts';
import { band, body, PARTS, shut } from './grey.ts';

const { front } = BLOCK, { garden } = ROOFS, boxed = ([a, b, c, d]: readonly number[]) => oblong(a, b, c, d);
/** Builds the block. It opens to the front, down to the tracks. */
export function concrete() {
  const line = HOUSES.bonaventure, down = (x: number, z: number) => Math.min(hill(x, z), BED) - 0.2;
  PARTS.into('front', () => {
    body('wall', line, down, garden);
    // Wide ribs go up the blind wall, and the windows of the offices stand between them.
    ribs(line, 'wall', 9.6, 1.5, 0.7, -1, garden, 8);
    windows(line, FRONTS.concrete, 'glass', 8);
    for (const r of ROOMS) { PARTS.box('wall', r[0], r[1], garden, r[4], r[2], r[3]); windows(boxed(r), FRONTS.ring); }
    for (const r of TOWERS) { PARTS.box('wall', r[0], r[1], garden, r[4], r[2], r[3]); ribs(boxed(r), 'wall', 6, 1, 0.4, garden, r[4]); }
    for (const r of PAVILIONS) { PARTS.box('pale', r[0], r[1], garden, r[4], r[2], r[3]); windows(boxed(r), { ...FRONTS.ring, to: r[4] - 1 }); }
    PARTS.box('grass', -153, -56, garden, garden + 0.3, -5, 93);
    PARTS.box('floor', -133, -107, garden + 0.3, garden + 0.42, 3, 23);
    body('blue', POOL, garden + 0.42, garden + 0.46);
    for (const [i, [x, z]] of GARDEN.entries()) {
      const tall = 4.5 + (i * 0.37) % 1 * 3.5, y = garden + 0.3;
      PARTS.add(i % 3 ? new IcosahedronGeometry(tall * 0.36, 1).scale(1, 1.05, 1).translate(x, y + tall * 0.55, z) : new ConeGeometry(tall * 0.24, tall * 1.2, 7).translate(x, y + tall * 0.6, z), 'leaf');
    }
  });
  // A low rim shows where it stands when it has sunk.
  band('wall', shut(line).filter(p => p[1] < front - 0.1), -0.3, 0.3, down, (x, z) => Math.min(hill(x, z), BED) + 0.35);
  PARTS.into('back', () => body('pale', HOUSES.annex, Math.min(...HOUSES.annex.map(p => down(...p))), 12.4));
}
