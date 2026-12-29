// The lower platform's roof and furniture: two wings from a low middle, timber under them, columns, a lift, screens, boards, and the walls beside the tracks. Pure: no three.js here.
// The shapes are read from photographs (2020 to 2024). The steps, the heights and the places along the platform are a guess.
import { BLOCK, CAR, DOWN, edges, HALL, LOWER, lower, street, trench } from './dims.ts';
import { TRACKS } from './map.ts';

const { mid, x0, x1 } = LOWER, clamp = (v: number) => Math.min(1, Math.max(0, v));
/** The roofs along x: a high one over the hall and the upper part of the escalators, and one over the platform. */
export const ROOFS = [{ from: HALL.x0 - 0.9, to: DOWN.x2 - 0.6 }, { from: DOWN.x2 - 1.9, to: x1 + 0.6 }] as const;
/** The roof over the platform and the escalators at x. */
export const roofOver = (x: number) => x < ROOFS[1].from ? 0 : 1;
/** The low middle over the hall and over the platform, how much a wing rises to its edge, how thick it is, and how far it goes out. */
export const ROOF = { high: 3.9, low: 3.75, rise: 1.25, thick: 0.16, wide: 6.3 };
/** The height of the escalators' step at x. */
export const step = (x: number) => DOWN.y1 + (DOWN.y2 - DOWN.y1) * clamp((x - DOWN.x1) / (DOWN.x2 - DOWN.x1));
/** The low middle's underside at x. */
export const middleAt = (x: number, roof: number) => roof ? lower(x) + ROOF.low : HALL.y + ROOF.high;
/** The underside of a roof at x, off metres from the middle. Each wing is round on top, and flat at its edge. */
export const roofAt = (x: number, off: number, roof: number = roofOver(x)) => { const u = Math.abs(off) / ROOF.wide; return middleAt(x, roof) + ROOF.rise * u * (2.3 - 1.3 * u); };
/** Where a timber lies under the roof. */
export const TIMBERS = ROOFS.flatMap(({ from, to }, roof) => { const n = Math.round((to - from - 1) / 3); return Array.from({ length: n + 1 }, (_, i) => ({ x: from + 0.5 + (to - from - 1) * i / n, roof })); });

/** The round columns, and what they hold: the roof over the hall from its floor, the same roof from beside the escalators, the hall's floor, and the platform's roof in one row. */
export const COLUMNS: readonly { x: number; z: number; foot: 'hall' | 'platform'; holds: 'roof' | 'hall' }[] = [
  ...[-45.6, -37].map(x => ({ x, z: mid, foot: 'hall', holds: 'roof' } as const)), ...[-1, 1].map(s => ({ x: -26.5, z: mid + s * 1.95, foot: 'platform', holds: 'roof' } as const)),
  ...[-45.6, -37].map(x => ({ x, z: mid, foot: 'platform', holds: 'hall' } as const)), ...[-14.4, -5.4, 3.6, 12.6, 21.6, 30.6].map(x => ({ x, z: mid, foot: 'platform', holds: 'roof' } as const)),
];
/** The columns' radius. */
export const COLUMN = 0.27;
/** The glass screens on the platform by their middles along x, with a bench at each side and a map. */
export const SCREENS = [-0.9, 17.1, 26.1], SCREEN = { long: 3.8, wing: 0.55, high: 2.2 };
/** The boards that hang from the beam and tell the next trains. */
export const BOARDS = [-9.5, 9.6, 24];
/** The glass tower of the lift beside the hall: from the platform to the hall's height. */
export const LIFT = { x0: HALL.x0 - 3.6, x1: HALL.x0 - 0.9, half: 1.35, top: HALL.y + 3.6 };

/** The low wall on the ledge's edge, over the freight line, and the blank boards on it: from one end to the other along x. */
export const WALL = { from: BLOCK.x0, to: BLOCK.x1, high: 1.65, bay: 5.9 }, SIGNS = [-24, 6, 24];
/** The stepped concrete wall at the foot of the north bank: its ends along x, the rows, and the height of one. */
export const STEPS = { from: -70, to: 52, rows: 7, step: 1.05, beam: 0.36 };
/** The middle of the north track at x. */
function track(x: number): number { const l = TRACKS.lowerNorth, i = Math.max(1, l.findIndex((p, i) => i > 0 && (p[0] - x) * (l[i - 1][0] - x) <= 0)), [a, b] = [l[i - 1], l[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
/** The middle of a step at x, high metres over the ledge. The plants cover the bank, so the upper steps stand out more. A step stays clear of a train. */
export function stepZ(x: number, high: number): number {
  const t = trench(x), face = t.floorNorth + (t.north - t.floorNorth) * high / (street(x, t.north) - t.ledge);
  return Math.min(face + 0.45 + Math.min(0.75, high * 0.35), track(x) - CAR.wide / 2 - 0.55);
}
/** The platform's outline at both ends, for the rails. */
export const ENDS = [x0, x1].map(x => ({ x, ...edges(x) }));
