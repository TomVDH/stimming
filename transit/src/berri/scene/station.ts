// The station: the walls of its rooms, the platforms, the tracks, the columns under the two streets, and the bench in the hall.
import { CylinderGeometry } from 'three';
import { strips } from '../../shapes.ts';
import { COLUMNS, HALL, LEVELS, PLATFORMS, ROOMS, TRACKS } from '../dims.ts';
import { band, body, PARTS } from './grey.ts';
import type { Tone } from './grey.ts';

// The quiet colour of each line, on the edge of its platforms.
export const COLOUR = { orange: 'ochre', green: 'green', yellow: 'yellow' } as const satisfies Record<string, Tone>;
/** Builds the walls that stand between a room and soil that sinks. They sink too. */
export function walls() {
  const { orange: o, green: g } = ROOMS, { orange: O, green: G } = LEVELS, w = 0.3, top = HALL.ceiling;
  const across = (kind: 'front' | 'back', a: number, b: number, low: number, high: number, z: number) => PARTS.into(kind, () => PARTS.box('wall', a, b, low, high, z, z + (kind === 'front' ? w : -w)));
  for (const [a, b] of [[o.x0, g.x0], [g.x1, o.x1]]) { across('front', a, b, O.bed, top, o.z1); across('back', a, b, O.bed, top, o.z0); }
  across('back', HALL.x0, HALL.x1, HALL.floor, top, HALL.z0);
  across('front', HALL.x0, HALL.x1, HALL.floor, top, HALL.z1);
  for (const x of [g.x0, g.x1 - w]) {
    PARTS.into('front', () => PARTS.box('wall', x, x + w, G.bed, top, HALL.z1, g.z1));
    PARTS.into('back', () => PARTS.box('wall', x, x + w, G.bed, top, g.z0, HALL.z0));
  }
}
/** Builds the six platforms, with an edge in the colour of the line. */
export function platforms() {
  for (const { line, outline } of PLATFORMS) {
    const { bed, platform: y } = LEVELS[line], edge = outline.slice(0, -2);
    body('floor', outline, bed, y, strips(outline, bed, y, 6));
    band(COLOUR[line], edge, -0.25, 0.25, y - 0.1, y + 0.012, false);
  }
}
/** Lays the tracks: two rails, a strip outside each for the tyres, and a guide bar beside them. */
export function tracks() {
  for (const { line, way } of TRACKS) {
    const { bed, rail } = LEVELS[line];
    for (const s of [-1, 1]) {
      band('rail', way, s * 0.75 - 0.04, s * 0.75 + 0.04, bed, rail, false);
      band('pale', way, s * 1 - 0.13, s * 1 + 0.13, bed, rail, false);
      band('steel', way, s * 1.36 - 0.05, s * 1.36 + 0.05, rail + 0.1, rail + 0.25, false);
    }
  }
}
/** Builds the columns that hold the two streets, and the round bench in the middle of the hall. */
export function columns() {
  for (const { x, z, low, high } of COLUMNS) PARTS.box('pale', x - 0.6, x + 0.6, low, high, z - 0.6, z + 0.6);
  PARTS.add(new CylinderGeometry(2.2, 2.2, 0.45, 40).translate((HALL.x0 + HALL.x1) / 2, HALL.floor + 0.225, (HALL.z0 + HALL.z1) / 2), 'black');
}
