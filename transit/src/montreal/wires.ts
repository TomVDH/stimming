// The overhead wires of the light trains: their height, and what holds them. Pure: no three.js here. All but the voltage is a guess.
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import { nearest } from '../lines.ts';
import type { Point } from '../lines.ts';
import { BLOCK, RAIL, ROOM, RUNS, steps } from './dims.ts';

/** The contact wire's underside, and the carrier over it on the viaduct. Under the hill one stiff rail hangs from the ceiling. */
export const WIRE = { y: RAIL + TRAINS.lightTrain.wire, carrier: 1.1, sag: 0.55 };
/** The tracks with wires: the two that the light trains use. */
export const LIVE = [RUNS['REM 0'], RUNS['REM 20']];
/** The portals on the viaduct: where they stand along it, and the height of their beams. They pass under the house over rue Saint-Antoine. */
export const PORTALS = { x: steps(-268, ROOM.x - 9, 29), beam: [WIRE.y + 0.35, WIRE.y + 0.55] as const, tall: WIRE.y + 0.55 };
/** Where a line lies across the block at x. */
export const zAt = (line: readonly Point[], x: number) => { for (let i = 1; i < line.length; i++) if (line[i][0] >= x) { const [a, b] = [line[i - 1], line[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return line[line.length - 1][1]; };
/** The two posts of a portal: beside the outer track or siding, and between the second track and its neighbour. */
export const posts = (x: number): [number, number] => {
  const a = Math.min(...Object.entries(RUNS).filter(([k]) => k.startsWith('REM')).map(([, l]) => zAt(l, x))), b = zAt(LIVE[1], x), other = zAt(RUNS['13'], x);
  return [a - 2.5, (b + other) / 2];
};
/** The x of the hangers in the room. */
export const HANGERS = steps(ROOM.x + 3, BLOCK.x1 - 2, 9);
export const nearLive = (p: Point) => Math.min(...LIVE.map(l => nearest(l, p).d));
