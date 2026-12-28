// The lower platform's roof and furniture: two wings from a low middle, timber under them, columns, screens, boards, and the walls beside the tracks. Pure: no three.js here.
// The shapes are read from photographs (2020 to 2024). The steps, the heights and the places along the platform are a guess.
import { CAR, DOWN, edges, HALL, LOWER, lower, street, trench } from './dims.ts';
import { TRACKS } from './map.ts';

const { mid, x0, x1 } = LOWER, clamp = (v: number) => Math.min(1, Math.max(0, v)), soft = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The roofs along x. The first comes down with the escalators, and laps over the second. Two short ones stand under the hall, with the lift between them. */
export const ROOFS = [{ from: HALL.x1 - 0.6, to: 9 }, { from: 7.6, to: x1 + 0.6 }, { from: x0 - 0.6, to: HALL.x0 + 0.4 }, { from: HALL.x0 + 4.8, to: HALL.x1 - 0.7 }] as const;
/** The roof over the platform at x. */
export const roofOver = (x: number) => x < HALL.x0 + 2.6 ? 2 : x < HALL.x1 - 0.7 ? 3 : x < 8.3 ? 0 : 1;
/** The room over the steps, the low middle over the platform, how much a wing rises to its edge, and how thick it is. */
export const ROOF = { over: 3.3, low: 3.75, rise: 1.25, thick: 0.16 };
/** The height of the escalators' step at x. */
export const step = (x: number) => DOWN.y1 + (DOWN.y2 - DOWN.y1) * clamp((x - DOWN.x1) / (DOWN.x2 - DOWN.x1));
/** The low middle's underside at x. Over the escalators it follows them down in one curve. */
export function middleAt(x: number, roof: number): number {
  const flat = lower(x) + ROOF.low;
  if (roof) return flat;
  // Two lines join in a soft bend, and the end lifts a little.
  const a = step(x) + ROOF.over, b = flat + 0.35, k = 1.6;
  return k * Math.log(Math.exp((a - b) / k) + 1) + b + 0.5 * soft(3, 9, x);
}
/** How far a wing goes from the middle at x: narrow at the hall, and out over the tracks at the platform. */
export const wide = (x: number) => x < HALL.x1 - 0.65 ? 6.3 : 3.6 + 2.7 * soft(-28, -10, x);
/** The underside of a roof at x, off metres from the middle. Each wing is round on top, and flat at its edge. */
export const roofAt = (x: number, off: number, roof: number = roofOver(x)) => { const u = Math.abs(off) / 6.3; return middleAt(x, roof) + ROOF.rise * u * (2.3 - 1.3 * u); };
/** Where a timber lies under the roof. */
export const TIMBERS = ROOFS.flatMap(({ from, to }, roof) => { const n = Math.round((to - from - 1) / 3); return Array.from({ length: n + 1 }, (_, i) => ({ x: from + 0.5 + (to - from - 1) * i / n, roof })); });

/** The round columns: one row in the middle of the platform, and a pair beside the escalators every 9 m. */
export const COLUMNS: readonly { x: number; z: number }[] = [
  ...[-27, -18.5, -10].flatMap(x => [-1, 1].map(s => ({ x, z: mid + s * 1.95 }))), ...[-51, -38, 3.6, 12.6, 21.6, 30.6].map(x => ({ x, z: mid })),
];
/** The columns' radius. */
export const COLUMN = 0.27;
/** The glass screens on the platform by their middles along x, with a bench at each side and a map. */
export const SCREENS = [17.1, 26.1], SCREEN = { long: 3.8, wing: 0.55, high: 2.2 };
/** The boards that hang from the beam and tell the next trains. */
export const BOARDS = [-40, 1.2, 10.4, 24];

/** The low wall between the south track and the freight line, and the blank boards on it: from one end to the other along x. */
export const WALL = { z: -55.1, from: -66, to: 48, high: 1.15 }, SIGNS = [-24, 6, 24];
/** The stepped concrete wall at the foot of the north bank: its ends along x, the rows, and the height of one. */
export const STEPS = { from: -70, to: 52, rows: 7, step: 1.05, beam: 0.36 };
/** The middle of the north track at x. */
function track(x: number): number { const l = TRACKS.lowerNorth, i = Math.max(1, l.findIndex((p, i) => i > 0 && (p[0] - x) * (l[i - 1][0] - x) <= 0)), [a, b] = [l[i - 1], l[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
/** The middle of a step at x, high metres over the floor. The plants cover the bank, so the upper steps stand out more. A step stays clear of a train. */
export function stepZ(x: number, high: number): number {
  const t = trench(x), face = t.floorNorth + (t.north - t.floorNorth) * high / (street(x, t.north) - t.floor);
  return Math.min(face + 0.45 + Math.min(0.75, high * 0.35), track(x) - CAR.wide / 2 - 0.55);
}
/** The platform's outline at both ends, for the rails. */
export const ENDS = [x0, x1].map(x => ({ x, ...edges(x) }));
