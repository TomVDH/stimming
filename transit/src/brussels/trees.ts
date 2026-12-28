// The street trees: how tall and how wide each one is. Pure: no three.js here.
// The place, the kind, the step of height and the girth come from the map. The size within a step follows the girth, which is a guess.
import type { Shape } from '../../../shared/diorama/trees.js';
import type { Point } from '../lines.ts';
import { STREET } from './dims.ts';
import { offRoads } from './lamps.ts';
import { TREES } from './map.ts';
import type { TreeKind } from './map.ts';

/** How a kind grows: its shape, its width for its height, how thick its leaves stand, and their colour against the leaf tone. */
export interface Look { shape: Shape; wide: number; lush: number; tint: [r: number, g: number, b: number] }
/** The honey locust is light and airy, the pear and the alder are narrow and dark, and the silver linden is pale. */
export const LOOKS: Record<TreeKind, Look> = {
  locust: { shape: 'spread', wide: 0.84, lush: 1.15, tint: [1.2, 1.22, 0.6] },
  oak: { shape: 'round', wide: 0.56, lush: 0.95, tint: [0.92, 1.05, 0.7] },
  pear: { shape: 'round', wide: 0.45, lush: 0.8, tint: [0.75, 0.92, 0.72] },
  ash: { shape: 'round', wide: 0.6, lush: 0.8, tint: [1, 1.12, 0.8] },
  linden: { shape: 'round', wide: 0.56, lush: 0.8, tint: [1.02, 1.08, 1] },
  alder: { shape: 'round', wide: 0.46, lush: 0.8, tint: [0.72, 0.86, 0.66] },
  hazel: { shape: 'round', wide: 0.5, lush: 0.8, tint: [0.98, 1.1, 0.76] },
  maple: { shape: 'round', wide: 0.66, lush: 0.8, tint: [0.95, 1.08, 0.68] },
};
export interface Plant { at: Point; kind: TreeKind; foot: number; high: number; wide: number }
/** The height in metres: a thick trunk stands under a taller tree. */
const tall = (step: number, girth: number) => step < 7 ? 5 + 1.5 * Math.min(1, girth / 0.6) : step - 2.6 + 4 * Math.min(1, Math.max(0, (girth - 0.35) / 0.35));
export const PLANTS: Plant[] = TREES.map(({ at, kind, high, girth }) => { const h = tall(high, girth); return { at, kind, foot: offRoads(at) > 0 ? STREET.walk : STREET.road, high: h, wide: h * LOOKS[kind].wide }; });
/** Half the open bed round a trunk. */
export const BED = 0.65;
