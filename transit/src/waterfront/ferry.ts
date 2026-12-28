// The ferry's timetable: it comes in, stops in its dock, and leaves with its other end first. Pure: no three.js here.
import type { Trace } from '../../../shared/diorama/wake.js';
import { SHIPS } from '../../../shared/vehicles/sizes.js';
import { BLOCK, moored, SLIPS } from './dims.ts';

const { long, wide } = SHIPS.ferry;
/** A ferry comes every 15 minutes by day, and stays 3 minutes and a half. */
export const PERIOD = 900, STAY = 210;
/** The speed far out in m/s, and how hard it slows down in m/s2. The real ferry cruises at 5.9 m/s. */
export const SPEED = 5, BRAKE = 0.07;
/** The dock that the ferry uses. A spare one rests in the other dock. */
export const HOME = 0;
/** The page opens this many seconds before a ferry lies in its dock. */
export const FIRST = 84;
/** The seconds that the doors take, and when each side opens and shuts, from the stop on. People leave on the outer side, and then others board from the middle. */
const SLIDE = 2.5, OUTER = [4, 75], MIDDLE = [40, STAY - 10];
/** The seconds that the doors of each side are still open: those where people leave, and those where they board. */
export function openFor(t: number): { off: number; on: number } {
  const c = ((t % PERIOD) + PERIOD) % PERIOD, left = ([a, b]: number[]) => c > a + SLIDE && c < b ? b - c : 0;
  return { off: left(OUTER), on: left(MIDDLE) };
}
/** The share of the places on the ferry that are taken, 0 to 1. */
export function aboard(t: number): number {
  const c = ((t % PERIOD) + PERIOD) % PERIOD, soft = (a: number, b: number) => Math.min(1, Math.max(0, (c - a) / (b - a)));
  return c < STAY ? Math.max(1 - soft(OUTER[0] + SLIDE, OUTER[1] - 10), soft(MIDDLE[0] + 20, MIDDLE[1])) : 1;
}

/** The way from the dock after t seconds of a start. A stop is the same, backwards. */
export const run = (t: number) => { const s = Math.min(Math.max(0, t), SPEED / BRAKE); return BRAKE * s * s / 2 + SPEED * (Math.max(0, t) - s); };
// Out of the dock it goes straight for some metres, then turns left on a wide bend. The far shore lies 9.5 degrees to the right of the block's own back.
// The last heading is a little less, so the ferry leaves by the back.
const STRAIGHT = 32, BEND = 90, LAST = 5 * Math.PI / 180;
/** Where the middle of a ferry is, off metres out of a dock, and the unit vector of the way out there. */
export function berth(slip: number, off = 0): { x: number; z: number; u: number; v: number } {
  const [mx, mz] = moored(SLIPS[slip]), { way: [u, v] } = SLIPS[slip], first = Math.atan2(u, -v), a = Math.min(off, STRAIGHT), turn = Math.min(first - LAST, Math.max(0, off - STRAIGHT) / BEND), h = first - turn;
  const rest = Math.max(0, off - STRAIGHT - (first - LAST) * BEND), s = Math.sin(h), c = Math.cos(h);
  return { x: mx + u * a + BEND * (c - Math.cos(first)) + s * rest, z: mz + v * a - BEND * (Math.sin(first) - s) - c * rest, u: s, v: -c };
}
/** True while a part of the ferry is over the block. */
export function onBlock(slip: number, off: number): boolean {
  const { x, z, u, v } = berth(slip, off);
  // Its inner corners leave last.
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
/** The ages at which the wake knows where the ferry was: each second at first, then each two. */
const AGES = [...Array.from({ length: 41 }, (_, i) => i), ...Array.from({ length: 24 }, (_, i) => 42 + 2 * i)];
/** Where the ferry was in the last minute and a half, for its wake. The list is empty while none of it lies on the block. */
export function trailAt(t: number): Trace[] {
  const list = AGES.map((age): Trace & { on: boolean } => {
    const now = ferryAt(t - age).off, was = ferryAt(t - age - 0.2).off, { x, z, u, v } = berth(HOME, now), speed = Math.abs(now - was) / 0.2, d = now > was ? 1 : -1;
    // The propellers work hardest at a start and at a stop.
    return { x, z, u: d * u, v: d * v, speed, age, push: speed > 0.05 ? 0.7 * Math.max(0, 1 - speed / 2.5) : 0, on: onBlock(HOME, now) };
  });
  return list.some(p => p.on && p.speed > 0.05) ? list : [];
}
/** How a ferry moves on the water at a time: metres up, then its lean along and across it. rough is 0 to 1. */
export function bob(t: number, rough: number) {
  const k = 0.25 + 1.75 * rough;
  return { y: 0.03 * k * Math.sin(t * 0.9), pitch: 0.0012 * k * Math.sin(t * 0.7 + 1), roll: 0.003 * k * Math.sin(t * 1.1 + 2) };
}
