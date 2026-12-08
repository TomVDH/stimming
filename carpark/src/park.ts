// The live tower: the slot grid, and the car on each pallet.
import { makeGrid } from './tower.ts';
import type { Grid } from './tower.ts';

export const B = 6, F = 5;
// Floors under the top keep one gap each.
export const PALLETS = B * F - (F - 1);
// One car per pallet. A car that leaves comes back as the next arrival.
export const CARS = PALLETS;
// The exit is bay 0 on the ground floor.
export const EXIT = 0;

export const park = {
  grid: makeGrid(B, F, 1) as Grid,
  // The car on each pallet, or -1 for an empty pallet.
  carOn: new Int16Array(PALLETS),
};

/** A fresh tower on a new seed, each pallet with its own car. */
export function fill(seed: number) {
  park.grid = makeGrid(B, F, seed);
  for (let p = 0; p < PALLETS; p++) park.carOn[p] = p;
}
fill(1);

/** The pallet that carries car c, or -1. */
export const palletOf = (c: number) => park.carOn.indexOf(c);
