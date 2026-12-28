// The entrance hall, the houses round the square, the museum, the theatre tent, and the trees.
import { CylinderGeometry, IcosahedronGeometry } from 'three';
import type { Point } from '../../lines.ts';
import { ground, QUAY } from '../dims.ts';
import { ENTRANCE, HOUSES, SHEDS, TREES } from '../map.ts';
import { band, blocksIn, body, PARTS, post, vault } from './grey.ts';

/** Builds the houses. The tent, the museum and the houses on the west side sink when the view comes over them. */
export function houses() {
  for (const { line, low, high, kind, tone } of HOUSES) {
    if (kind === 'solid') body(tone, line, low, high, blocksIn(line, low, high));
    else PARTS.into(kind, () => body(tone, line, low, high));
  }
  for (const l of SHEDS) body('pale', l, QUAY.y, QUAY.y + 3.4, blocksIn(l, QUAY.y, QUAY.y + 3.4));
}
/** Builds the entrance hall: a glass front to the square under six shells. Its roof reaches 18 m on the map. */
export function entrance() {
  const [a] = ENTRANCE, b: Point = [51.1, -8.9], long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], v = [u[1], -u[0]], DEEP = 32, SHELLS = 6, wide = long / SHELLS, eaves = 14.2;
  const at = (s: number, d: number): Point => [a[0] + u[0] * s + v[0] * d, a[1] + u[1] * s + v[1] * d], turn = Math.atan2(u[1], u[0]);
  for (let i = 0; i < SHELLS; i++) vault('zinc', at(wide * (i + 0.5), -1.8), at(wide * (i + 0.5), DEEP), wide / 2 - 0.15, 18 - eaves, eaves);
  PARTS.into('pane', () => band('glass', [at(0, 0), at(long, 0)], -0.05, 0.05, 0, eaves, false));
  for (let i = 0; i <= SHELLS * 2; i++) post('steel', ...at(wide * i / 2, 0), turn, 0.22, 0.4, 0, eaves);
  for (const y of [4.2, 9]) band('steel', [at(0, 0), at(long, 0)], -0.12, 0.12, y, y + 0.35, false);
  for (const s of [0, long]) band('wall', [at(s, 0), at(s, DEEP)], -0.25, 0.25, 0, eaves);
  band('wall', [at(0, DEEP), at(long, DEEP)], -0.25, 0.25, 0, eaves);
}
/** Plants the trees of the map as plain shapes. */
export function trees() {
  for (const [x, z] of TREES) {
    const y = ground([x, z]), tall = 7 + Math.abs(x * 7.3 + z * 3.1) % 2.5;
    PARTS.add(new CylinderGeometry(0.13, 0.2, tall * 0.5, 6).translate(x, y + tall * 0.25, z), 'bark');
    PARTS.add(new IcosahedronGeometry(tall * 0.3, 2).scale(1, 1.15, 1).translate(x, y + tall * 0.68, z), 'leaf');
  }
}
