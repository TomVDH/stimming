// How each kind of road vehicle moves, for both places. Pure: no three.js here.
import type { Moves } from '../../shared/trafficsim.js';
import type { BusKind, CarKind } from '../../shared/vehicles/sizes.js';

/** Top speed, pull-away, brakes and sideways pull in a turn, for each kind. */
export const MOVES = {
  sedan: { top: 13.9, a: 2.1, b: 2.4, side: 2.9 }, hatch: { top: 13.9, a: 2.1, b: 2.4, side: 2.9 }, small: { top: 13.9, a: 2, b: 2.4, side: 2.8 }, estate: { top: 13.9, a: 2, b: 2.4, side: 2.8 }, van: { top: 13, a: 1.7, b: 2.2, side: 2.4 },
  suv: { top: 13.9, a: 2, b: 2.3, side: 2.6 }, evhatch: { top: 13.9, a: 2.3, b: 2.4, side: 2.8 }, evsedan: { top: 13.9, a: 2.4, b: 2.4, side: 2.9 },
  compact: { top: 13.9, a: 2, b: 2.4, side: 2.8 }, pickup: { top: 13, a: 1.8, b: 2.2, side: 2.4 }, covered: { top: 13, a: 1.8, b: 2.2, side: 2.4 },
  trolley: { top: 12, a: 1.2, b: 1.5, side: 1.5 }, trolleyBendy: { top: 11.5, a: 1.1, b: 1.4, side: 1.4 }, rapid: { top: 12.5, a: 1.1, b: 1.4, side: 1.4 },
  bus: { top: 11.5, a: 1.1, b: 1.5, side: 1.5 }, bendy: { top: 11.5, a: 1, b: 1.4, side: 1.4 },
} as const satisfies Partial<Record<CarKind | BusKind, Moves>>;
