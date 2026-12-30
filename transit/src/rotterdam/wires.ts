// The overhead wires: their height, and the beams that hold them. Pure: no three.js here.
// A slim beam runs from column to column across the tracks, as in the architects' section. The rest is a guess.
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import { BLOCK, DAM, STAIRS_Z, zOf } from './dims.ts';
import { columnsAt } from './glass.ts';
import { TRACKS } from './map.ts';

/** The contact wire's underside, which the trains touch, and the carrier's height over it at a support. */
export const WIRE = { y: DAM.rail + TRAINS.double.wire, rise: 1.1, sag: 0.6 };
/** The beam that holds the wires, from low to high. */
export const BEAM = [11.66, 11.84] as const;
/** The x of every beam: the rows of columns. */
export const HOLDS = columnsAt().map(c => c.x);
/** The z of the columns across the tracks, from the back, and the end of the beam at the north wall. */
export const ENDS = { posts: [...STAIRS_Z].reverse(), wall: -127.2 };
/** The tracks with wires: all of them. x from and to. */
export const LIVE = TRACKS.map(l => ({ line: l, from: Math.max(BLOCK.x0, l[0][0]), to: Math.min(BLOCK.x1, l[l.length - 1][0]) }));

/** One piece of wire along a track: x and z at its two ends, the carrier's height over the contact wire at each, and whether a dropper joins them. */
export interface Piece { a: [number, number]; b: [number, number]; ya: number; yb: number; drop: boolean }
const PIECE = 6.6;
/** The wires of a track, beam by beam. */
export function pieces(track: number): Piece[] {
  const { line, from, to } = LIVE[track], ends = [from, ...HOLDS.filter(x => x > from + 1 && x < to - 1), to];
  return ends.slice(1).flatMap((v, i) => {
    const u = ends[i], n = Math.max(1, Math.round((v - u) / PIECE)), deep = WIRE.sag * Math.min(1, (v - u) / 32), high = (t: number) => WIRE.rise - 4 * deep * t * (1 - t), at = (t: number): [number, number] => { const x = u + (v - u) * t; return [x, zOf(line, x)]; };
    return Array.from({ length: n }, (_, k): Piece => ({ a: at(k / n), b: at((k + 1) / n), ya: high(k / n), yb: high((k + 1) / n), drop: k > 0 }));
  });
}
