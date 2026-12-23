// The houses behind the block: plain brick, snow on flat roofs, few lit windows. Only a high camera sees them.
import { Group } from 'three/webgpu';
import { HOUSE } from '../measures.ts';
import { BRICK, layBrick } from './brick.ts';
import { M, bake, box } from './kit.ts';

/** Rows along the front street: the face's z, the depth, and where the row starts and ends in x. */
const ROWS = [
  { z: -.6, deep: 7, from: -84, to: -40.1 },
  { z: -15.5, deep: 8, from: -84, to: -9 },
  { z: -29, deep: 9, from: -84, to: -7.5 },
  { z: -46, deep: 9, from: -84, to: -.4 },
  { z: -62, deep: 9, from: -84, to: -.4 },
] as const;
/** The roofs stay under the shop's roof, so the city stands clear over them. */
const LOW = 5.1, HIGH = HOUSE.h - 1.1;
const WALLS = [BRICK.red, BRICK.tan, BRICK.brown, BRICK.red, BRICK.brown];

/** The same houses each time. */
const dice = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647;

export function backs(): Group {
  const g = new Group(), rnd = dice(417);
  for (const { z, deep, from, to } of ROWS) {
    for (let x1: number = to; x1 > from;) {
      const wide = 5.5 + 4 * rnd(), x0 = x1 - wide, h = LOW + (HIGH - LOW) * rnd(), wall = WALLS[Math.floor(rnd() * WALLS.length)], back = z - deep * (.8 + .2 * rnd());
      box(g, wall, [x0, x1], [0, h], [back, z]);
      // The parapet stands round the snow.
      box(g, M.snow, [x0 + .22, x1 - .22], [h, h + .05], [back + .22, z - .22]);
      for (const s of [[[x0, x1], [z - .22, z]], [[x0, x1], [back, back + .22]], [[x0, x0 + .22], [back, z]], [[x1 - .22, x1], [back, z]]] as [[number, number], [number, number]][]) {
        box(g, wall, s[0], [h, h + .28], s[1]);
        box(g, M.snow, s[0], [h + .28, h + .4], s[1]);
      }
      // A chimney, or the hut over the stair.
      const cx = x0 + 1 + (wide - 2.4) * rnd(), cz = z - 1.4 - 3 * rnd(), hut = rnd() < .3;
      const [w, up] = hut ? [1.7, .9] : [.6, .7 + .3 * rnd()];
      box(g, hut ? M.trim : wall, [cx, cx + w], [h, h + up], [cz - w, cz]);
      box(g, M.snow, [cx - .05, cx + w + .05], [h + up, h + up + .14], [cz - w - .05, cz + .05]);
      const n = Math.floor(wide / 2.1), bay = wide / n;
      for (let i = 0; i < n; i++) for (const y of [1, 3.7]) {
        const x = x0 + (i + .5) * bay, luck = rnd(), pane = luck < .1 ? M.warm : luck < .24 ? M.dim : M.dark;
        box(g, pane, [x - .45, x + .45], [y, y + 1.2], [z, z + .03]);
        box(g, M.snow, [x - .55, x + .55], [y - .1, y], [z, z + .12]);
      }
      x1 = x0 - (rnd() < .25 ? 1.2 : .05);
    }
  }
  bake(g);
  layBrick(g);
  return g;
}
