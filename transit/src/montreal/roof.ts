// What stands on the roof of the big concrete block: hotel rooms round a garden with a pool. No three.js here.
import { within } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, oblong, ROOFS } from './dims.ts';

const { front } = BLOCK, { ring } = ROOFS;
/** The rows of hotel rooms round the garden, from the city's heights: x, x, z, z and the roof. */
export const ROOMS: [number, number, number, number, number][] = [[-173, -153, 8, front, ring], [-173, -40.5, -23.5, -5, ring], [-56, -40, -5, 100, 63.5], [-153, -34, 93, front, ring]];
/** The towers of its stairs and lifts, with their roofs. */
export const TOWERS: [number, number, number, number, number][] = [[-167, -153, 85, front, 71], [-163, -148, -14, 8, 72], [-55, -40.5, -20, -1, 72], [-59, -35, 99, front, 68], [-107, -94, 96, front, 68.5], [-107, -97, -21, -7, 66]];
/** The low rooms in the middle of the garden. */
export const PAVILIONS: [number, number, number, number, number][] = [[-134, -102, 24.5, 73, 61], [-102, -77, 27, 69, 62.5], [-107, -78, 2, 26, 60]];
/** The pool, from the air picture. */
export const POOL: Point[] = [[-129, 9], [-124, 9], [-124, 6], [-116, 6], [-116, 9], [-111, 9], [-111, 17], [-116, 17], [-116, 20], [-124, 20], [-124, 17], [-129, 17]];
const free = (p: Point) => [...ROOMS, ...TOWERS, ...PAVILIONS].every(r => !within(p, oblong(r[0] - 1.6, r[1] + 1.6, r[2] - 1.6, r[3] + 1.6))) && !within(p, oblong(-133, -107, 3, 23));
/** The trees of the garden: their places are made up, in an even spread. */
export const GARDEN: Point[] = Array.from({ length: 260 }, (_, i): Point => [-152 + (i * 0.6180339) % 1 * 95, -4 + (i * 0.7548777) % 1 * 96]).filter(free).filter((p, i, all) => all.slice(0, i).every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > 4.6));
