// The ferry's timetable: it comes in, stops in its dock, and leaves with its other end first. Pure: no three.js here.
import { SHIPS } from '../../../shared/vehicles/sizes.js';
import type { Point } from '../lines.ts';
import { BLOCK, moored, SLIPS } from './dims.ts';

const { long, wide } = SHIPS.ferry;
/** A ferry comes every 15 minutes by day, and stays 3 minutes and a half. */
export const PERIOD = 900, STAY = 210;
/** The speed far out in m/s, and how hard it slows down in m/s2. */
export const SPEED = 3, BRAKE = 0.07;
/** The dock that the ferry uses. A spare one rests in the other dock. */
export const HOME = 0;
/** The page opens this many seconds before a ferry lies in its dock. */
export const FIRST = 55;
/** The seconds that the doors take, and when each side opens and shuts, from the stop on. People leave on the outer side, and then others board from the middle. */
const SLIDE = 2.5, OUTER = [4, 75], MIDDLE = [40, STAY - 10];

/** The way from the dock after t seconds of a start. A stop is the same, backwards. */
export const run = (t: number) => { const s = Math.min(Math.max(0, t), SPEED / BRAKE); return BRAKE * s * s / 2 + SPEED * (Math.max(0, t) - s); };
/** Where the middle of a ferry is, off metres out of a dock. */
export function berth(slip: number, off = 0): Point { const [x, z] = moored(SLIPS[slip]), { way } = SLIPS[slip]; return [x + way[0] * off, z + way[1] * off]; }
/** True while a part of the ferry is over the block. */
export function onBlock(slip: number, off: number): boolean {
  const [x, z] = berth(slip, off), [u, v] = SLIPS[slip].way;
  // Its long side points out of the dock, so its inner corners leave last.
  return [-1, 1].some(n => { const p = [x - u * long / 2 - v * n * wide / 2, z - v * long / 2 + u * n * wide / 2]; return p[0] < BLOCK.x1 + 1 && p[1] > BLOCK.back - 1; });
}
const slide = (t: number, [a, b]: number[]) => Math.min(1, Math.max(0, Math.min((t - a) / SLIDE, (b - t) / SLIDE)));
/** The ferry at one moment: metres out of the dock, whether its outer end leads, and its doors at the middle and at the outer side. */
export interface Ferry { off: number; out: boolean; middle: number; outer: number; shown: boolean }
/** Reads the ferry t seconds after a stop in the dock. It repeats after PERIOD, and t under 0 is the way in. */
export function ferryAt(t: number): Ferry {
  const c = ((t % PERIOD) + PERIOD) % PERIOD, off = c <= STAY ? 0 : Math.min(run(c - STAY), run(PERIOD - c));
  // The lamps change ends while it lies in the dock.
  return { off, out: c > STAY / 2 && c < (PERIOD + STAY) / 2, middle: slide(c, MIDDLE), outer: slide(c, OUTER), shown: onBlock(HOME, off) };
}
/** How a ferry moves on the water at a time: metres up, then its lean along and across it. rough is 0 to 1. */
export function bob(t: number, rough: number) {
  const k = 0.25 + 1.75 * rough;
  return { y: 0.03 * k * Math.sin(t * 0.9), pitch: 0.0012 * k * Math.sin(t * 0.7 + 1), roll: 0.003 * k * Math.sin(t * 1.1 + 2) };
}
