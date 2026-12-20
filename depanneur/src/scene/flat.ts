// The flat above the shop, as numbers: its windows, its rooms and what hangs in the glass. Pure.
import { HOUSE } from '../measures.ts';

type Span = [number, number];
const F = HOUSE.floor2;
/** The glass stands this far in from the wall's face, in metres. */
export const GLASS = 0.2;
/** One opening upstairs. On the side street, x runs to -z. */
export interface Opening { wall: 'front' | 'side'; x: number; w: number; y: Span; door?: boolean }
/** Every opening; the rooms keep this order. */
export const OPENINGS: Opening[] = [
  { wall: 'front', x: -1.5, w: 1, y: [4.5, 6.25] },
  { wall: 'front', x: -4, w: 1, y: [4.5, 6.25] },
  { wall: 'front', x: -6.5, w: 1, y: [4.5, 6.25] },
  { wall: 'front', x: -8.65, w: 0.95, y: [F + 0.1, 5.95], door: true },
  { wall: 'side', x: 1.5, w: 1, y: [4.5, 6.25] },
  { wall: 'side', x: 5.1, w: 1, y: [4.5, 6.25] },
  { wall: 'side', x: 7.9, w: 1, y: [4.5, 6.25] },
];

/** Ceiling and furniture fit a storey this high, and a sill this high, in metres. */
export const FLOOR = 3, SILL = 0.9;
/** Walls in x and z, what each room is, its light (0 dark, 1 warm, 2 cool, 3 a TV) and its level. */
const IN = -GLASS;
export const HOMES: { name: string; rect: [number, number, number, number]; kind: number; level: number }[] = [
  // This room stands in the corner: one box behind three windows on two streets.
  { name: 'LIV', rect: [-5.25, -3.9, IN, IN], kind: 1, level: 0.8 },
  { name: 'LIV', rect: [-7.55, -4.4, -5.25, IN], kind: 3, level: 0.9 },
  { name: 'DEN', rect: [-9.3, -4.4, -7.55, IN], kind: 1, level: 0.3 },
  { name: 'BED', rect: [-4.2, -6.5, IN, -3.9], kind: 0, level: 0 },
  { name: 'KIT', rect: [-4.2, -9.3, IN, -6.5], kind: 2, level: 0.45 },
];
/** What hangs in each window, in the order of OPENINGS: a blind from the top, curtains from the sides. */
export const COVER: { blind?: number; curtain?: number }[] = [{ curtain: 0.42 }, { curtain: 0.5 }, { curtain: 0.36 }, {}, { curtain: 0.46 }, { curtain: 0.8 }, { blind: 0.4 }];
