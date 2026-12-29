// The iron fence of the Drive's bridge and of the trench's edge, and the short wall beside the drugstore.
import { BoxGeometry } from 'three';
import { street } from '../dims.ts';
import { bays, FENCE, FENCES, SHORT } from '../fence.ts';
import type { Point } from '../map.ts';
import { PARTS } from './grey.ts';
import { band, bar, fine, post } from './shapes.ts';

/** Builds them. */
export function fences() {
  const { wide, bars, step, boards, board, out, low, high } = FENCE;
  let seed = 11;
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const { line, street: side } of FENCES) {
    // A low kerb carries the fence.
    band('slab', fine(line, 12), -0.18, 0.18, (x, z) => street(x, z) - 0.4, (x, z) => street(x, z) + 0.16, false);
    const all = bays(line), end = all[all.length - 1][1];
    for (const [a, b] of all) {
      const dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz), turn = Math.atan2(dz, dx), ya = street(...a), yb = street(...b), at = (t: number, off = 0): Point => [a[0] + dx * t - dz / long * off * side, a[1] + dz * t + dx / long * off * side];
      post('black', ...a, turn, wide, wide, ya, ya + FENCE.post);
      for (const y of boards) bar('black', at(0, out), at(1, out), ya + y + board, yb + y + board, 0.05, board);
      // The rail goes up in a soft wave.
      const up = (t: number) => ya + (yb - ya) * t + low + (high - low) * t * t * (3 - 2 * t), n = 8;
      for (let i = 0; i < n; i++) bar('black', at(i / n), at((i + 1) / n), up(i / n), up((i + 1) / n), 0.07, 0.09);
      PARTS.into('wire', () => {
        for (let s = step; s < long - 0.1; s += step * (0.7 + 0.6 * next())) {
          const [x, z] = at(s / long), foot = ya + (yb - ya) * s / long, top = bars[0] + (bars[1] - bars[0]) * next();
          PARTS.add(new BoxGeometry(0.024, top - 0.16, 0.024).rotateY(-turn).translate(x, foot + 0.16 + (top - 0.16) / 2, z), 'black');
        }
      });
    }
    post('black', ...end, 0, wide, wide, street(...end), street(...end) + FENCE.post);
  }
  band('slab', fine(SHORT, 12), -0.15, 0.15, (x, z) => street(x, z) - 0.6, (x, z) => street(x, z) + 1.1, false);
}
