// The live tower: the slot grid, and the car on each pallet.
import { makeGrid } from './tower.ts';
import type { Grid } from './tower.ts';

// Bays, floors and rows. Row 0 is the front.
export const B = 10, F = 8, R = 4;
// Each row keeps one gap on each floor under the top.
export const PALLETS = R * (B * F - (F - 1));
// The exits: bay 0 on the ground floor of the front row and of the back row.
export const EXITS = [0, (R - 1) * F * B];
// One car per pallet, and one that waits outside each door.
// A car that leaves comes back as the next arrival.
export const CARS = PALLETS + EXITS.length;

export const park = {
  grid: makeGrid(B, F, R, 1) as Grid,
  // The car on each pallet, or -1 for an empty pallet.
  carOn: new Int16Array(PALLETS),
};

/** A fresh tower on a new seed, each pallet with its own car. */
export function fill(seed: number) {
  park.grid = makeGrid(B, F, R, seed);
  for (let p = 0; p < PALLETS; p++) park.carOn[p] = p;
}
fill(1);

/** The pallet that carries car c, or -1. */
export const palletOf = (c: number) => park.carOn.indexOf(c);
