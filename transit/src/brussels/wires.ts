// The overhead wires: their height, and the masts and cross wires that hold them. Pure: no three.js here.
// The front masts stand in the bays that the viaduct's wall has for them on the map. The back ones are read from two Street View pictures.
import { TRAINS } from '../../../shared/vehicles/sizes.js';
import { fine, spans } from '../lines.ts';
import type { Point } from '../lines.ts';
import { CANOPY, CLIMB, DECK, SHED } from './dims.ts';
import { POSTS } from './lamps.ts';
import { PLATFORMS, TRACKS, VIADUCT } from './map.ts';

/** The contact wire's underside, which the trains touch, the carrier's height over it at a support, and how deep the carrier sags. */
export const WIRE = { y: DECK.rail + TRAINS.train.wire, rise: 1.35, sag: 0.85 };
/** The rows of supports, by the x of the front mast. A row stands square to the tracks, so it leans by this much along x for each metre to the back. */
export const LEAN = 0.12, ROWS = { spans: [10.8, 40.3, 69.2, 101, 131, 176.4, 201.3], platforms: [-79, -49, -19] };
const FRONT = 26, ALL = [-109, ...ROWS.platforms, ...ROWS.spans, 231];
/** The place of a point among the rows, as the x of a front mast. */
export const rowAt = ([x, z]: Point) => x + LEAN * (z - FRONT);
/** The carrier's height over the contact wire at a point: high at a row, and low between two. */
export function riseAt(p: Point): number {
  const u = rowAt(p), i = Math.min(ALL.length - 1, Math.max(1, ALL.findIndex(r => r > u))), t = Math.min(1, Math.max(0, (u - ALL[i - 1]) / (ALL[i] - ALL[i - 1])));
  return WIRE.rise - 4 * WIRE.sag * t * (1 - t);
}

/** The tall red masts at both sides of the tracks. high is the top over the street. */
export const MAST = { high: 24.5, foot: 0.9, top: 0.5, red: 0.72 };
export interface Span { front: Point; back: Point }
/** The z of the viaduct's back edge at x. */
const backAt = (x: number) => Math.min(...[VIADUCT.deck, VIADUCT.bridge, VIADUCT.past].flatMap(l => spans(l, x)).map(s => s[0]));
/** The z of its front edge at x, with the bay that the mast stands before. */
const frontAt = (x: number) => Math.max(...[VIADUCT.deck, VIADUCT.bridge, VIADUCT.past].flatMap(l => [-0.5, 0, 0.5].flatMap(d => spans(l, x + d))).map(s => s[1]));
/** The pairs of masts. The back one stands just outside the viaduct's edge. */
export const SPANS: Span[] = ROWS.spans.map(x => {
  let bx = x, bz = 0;
  for (let i = 0; i < 6; i++) { bz = backAt(bx) - 0.9; bx = x - LEAN * (bz - FRONT); }
  return { front: [x, frontAt(x) + 0.7], back: [bx, bz] };
});
/** The height of the carrying wire of a span, at t from its front mast to its back one. It hangs from the tops, down to a little over the wires. */
export const hangAt = (t: number) => WIRE.y + 2.9 + (MAST.high - 0.8 - WIRE.y - 2.9) * (2 * t - 1) ** 2;
/** Where a span crosses the tracks, as t from its front mast. */
export function crossings({ front: [x0, z0], back: [x1, z1] }: Span): { t: number; at: Point }[] {
  const out: { t: number; at: Point }[] = [];
  for (const line of TRACKS) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], dx = b[0] - a[0], dz = b[1] - a[1], ux = x1 - x0, uz = z1 - z0, det = ux * dz - uz * dx;
    if (Math.abs(det) < 1e-6) continue;
    const t = ((a[0] - x0) * dz - (a[1] - z0) * dx) / det, s = ((a[0] - x0) * uz - (a[1] - z0) * ux) / det;
    if (t > 0 && t < 1 && s >= 0 && s < 1) out.push({ t, at: [x0 + ux * t, z0 + uz * t] });
  }
  // Two tracks that meet right here share one hanger.
  return out.sort((p, q) => p.t - q.t).filter((p, i, l) => !i || Math.hypot(p.at[0] - l[i - 1].at[0], p.at[1] - l[i - 1].at[1]) > 0.8);
}

/** The grey masts on the platforms, up through the roofs. to holds the tracks on both sides that its arms reach. */
export interface Pole { x: number; z: number; high: number; to: Point[] }
const trackNear = (x: number, z: number, side: number): Point | null => {
  const zs = TRACKS.flatMap(l => l.slice(1).flatMap((b, i) => { const a = l[i]; return (a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0] ? [a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])] : []; })).filter(v => (v - z) * side > 0 && Math.abs(v - z) < 8.5);
  return zs.length ? [x, zs.reduce((p, q) => Math.abs(q - z) < Math.abs(p - z) ? q : p)] : null;
};
export const POLES: Pole[] = ROWS.platforms.flatMap(row => PLATFORMS.flatMap(({ line }) => {
  const zs = line.map(p => p[1]), mid = (Math.min(...zs) + Math.max(...zs)) / 2, x0 = row - LEAN * (mid - FRONT);
  // A pole keeps clear of the lamps, the stairs and the posts of the roof.
  for (const d of [0, 1.5, -1.5, 3, -3, 4.5]) {
    const x = x0 + d, s = spans(line, x).sort((a, b) => b[1] - b[0] - a[1] + a[0])[0];
    if (!s || s[1] - s[0] < 2.6) continue;
    const z = (s[0] + s[1]) / 2, roofed = (x + 67) / 9, on = Math.abs(roofed - Math.round(roofed)) * 9;
    if (x > CLIMB.foot - 1 && x < CLIMB.top + 2 || x < CANOPY.end && on < 0.8 || POSTS.some(p => Math.hypot(p.x - x, p.z - z) < 1.4)) continue;
    const shed = x < SHED.x1 + 1 && z > SHED.back && z < SHED.front;
    return [{ x, z, high: shed ? SHED.y : WIRE.y + 2.6, to: [-1, 1].map(side => trackNear(x, z, side)).filter((p): p is Point => !!p) }];
  }
  return [];
}));

/** One piece of the wires over a track: its ends, and the carrier's height over the contact wire at each. */
export interface Piece { a: Point; b: Point; ya: number; yb: number }
export const PIECES: Piece[] = TRACKS.flatMap(line => { const way = fine(line, 6); return way.slice(1).map((b, i): Piece => ({ a: way[i], b, ya: riseAt(way[i]), yb: riseAt(b) })); });
