// The overhead wires: their height, and where masts and beams hold them. Pure: no three.js here.
// The places are guesses. Under the roof the beams hang between the arches, at the low points.
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import { nearest, path } from '../lines.ts';
import type { Point } from '../lines.ts';
import { DECK, feet, from, middle, RAILS } from './dims.ts';
import { PLATFORMS } from './map.ts';

/** The contact wire's underside, which the trains touch, and the carrier's height over it at a support. */
export const WIRE = { y: DECK.rail + TRAINS.train.wire, rise: 1.1, sag: 0.75 };
/** The beams that hold the wires, from low to high: slim ones under the roof, and lattice ones outside. */
export const BEAM = { roof: [11.68, 11.88], open: [11.7, 12.4] } as const;
/** The x of the masts outside the roof, one row at each end. */
export const MASTS = [-122, 124] as const;
/** Every support along x, and whether the roof carries it. */
export const HOLDS = [...feet().map(x => ({ x, roof: true })), ...MASTS.map(x => ({ x, roof: false }))].sort((a, b) => a.x - b.x);
/** The z of the masts at x: one in the middle of each platform. A platform that ends before x gives its line. */
export const mastsAt = (x: number) => PLATFORMS.map(row => middle(row, x));
/** The foot of a mast: the platform, or the bed where that platform has ended. */
export const footAt = (i: number, x: number) => x < PLATFORMS[i].rows[0][0] ? DECK.top : DECK.platform;

/** One piece of wire along a track: its two ends, the carrier's height over the contact wire at each, and whether a dropper joins them. */
export interface Piece { a: Point; b: Point; ya: number; yb: number; drop: boolean }
const PIECE = 6.6;
/** The wires of a track, support by support. */
export function pieces(track: number): Piece[] {
  const line = from(RAILS[track]), way = path(line);
  /** The distance along the track at x. */
  const at = (x: number) => nearest(line, [x, trackZ(track, x)]).s;
  const ends = [0, ...HOLDS.map(h => at(h.x)), way.long];
  return ends.slice(1).flatMap((v, i) => {
    const u = ends[i], n = Math.max(1, Math.round((v - u) / PIECE)), deep = WIRE.sag * Math.min(1, (v - u) / 50), high = (t: number) => WIRE.rise - 4 * deep * t * (1 - t);
    return Array.from({ length: n }, (_, k): Piece => { const p = way.at(u + (v - u) * k / n), q = way.at(u + (v - u) * (k + 1) / n); return { a: [p.x, p.z], b: [q.x, q.z], ya: high(k / n), yb: high((k + 1) / n), drop: k > 0 }; });
  });
}
/** The z of a track's middle at x. */
export function trackZ(track: number, x: number): number {
  const l = RAILS[track], i = Math.max(1, l.findIndex(p => p[0] >= x)), [a, b] = [l[i - 1], l[i]];
  return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
}
