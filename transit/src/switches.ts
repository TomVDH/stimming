// The switches right of the platforms: a crossover and a siding. Pure: no three.js here.
import { FAR, STATION } from './dims.ts';
import { pen } from '../../shared/trafficsim.js';
import type { Chain, Pen } from '../../shared/trafficsim.js';

/** The radius of each switch. A real one needs 190 m. */
export const RADIUS = 80;
const [, , T3, T4, T5] = STATION.tracks;
/** A way off a track: a bend and a bend back, from x0 on track z0 to x1 on track z1. It runs on to end. half is the length of one bend along x. */
export interface Route { x0: number; x1: number; z0: number; z1: number; half: number; end: number; way: Chain }
/** Draws a bend and a bend back, over to a line dz away. Returns the length of one bend along x. */
export function swerve(p: Pen, dz: number): number {
  const side = Math.sign(dz) as 1 | -1, a = Math.acos(1 - Math.abs(dz) / 2 / RADIUS);
  p.bend(side, RADIUS, a);
  p.bend(-side as 1 | -1, RADIUS, a);
  p.square();
  return RADIUS * Math.sin(a);
}
function route(x0: number, z0: number, z1: number, end?: number): Route {
  const p = pen(x0, z0, 1, 0), half = swerve(p, z1 - z0);
  if (end) p.to(end);
  return { x0, x1: x0 + 2 * half, z0, z1, half, end: p.at.x, way: p.chain() };
}
export const ROUTES = {
  // Between track 4 and track 5. The two-floor IR comes in over it.
  cross: route(42, T4, T5),
  // Off track 3, then on in the middle between tracks 3 and 4.
  siding: route(44, T3, (T3 + T4) / 2, FAR),
};
/** Where the shunter's middle stands along the siding, clear of the tracks on both sides. */
export const PARK = 27.6;
/** The small signals: x, z, and the way along x that the driver goes. They stand on the driver's left where there is room. */
export const SIGNALS = {
  // Out of track 4, to the right.
  track4: { x: ROUTES.cross.x0 - 0.5, z: T4 - 2.1, dir: 1 },
  // Into track 5, or over the crossover into track 4.
  track5: { x: ROUTES.cross.x1 + 0.5, z: T5 + 2, dir: -1 },
  // Into track 3, over the siding's switch.
  track3: { x: 71, z: T3 + 2.1, dir: -1 },
  // Out of the siding.
  siding: { x: 66, z: T3 - 5, dir: -1 },
} as const;
export type SignalId = keyof typeof SIGNALS;
/** The depth of a route's middle line at x. */
export function zOn({ x0, x1, z0, z1, half }: Route, x: number): number {
  const off = (u: number) => RADIUS - Math.sqrt(RADIUS ** 2 - u ** 2);
  if (x <= x0) return z0;
  if (x >= x1) return z1;
  return x < x0 + half ? z0 + Math.sign(z1 - z0) * off(x - x0) : z1 - Math.sign(z1 - z0) * off(x1 - x);
}
/** One switch: the tip of its blades at x on track z, the way along x that it parts, and the side in z of the route that turns off. */
export interface Switch { x: number; z: number; dir: 1 | -1; side: 1 | -1 }
const { cross, siding } = ROUTES;
export const SWITCHES: Switch[] = [
  { x: cross.x0, z: cross.z0, dir: 1, side: -1 },
  { x: cross.x1, z: cross.z1, dir: -1, side: 1 },
  { x: siding.x0, z: siding.z0, dir: 1, side: -1 },
];
