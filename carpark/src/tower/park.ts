// The live tower: the slot grid.
import { fillLot } from '../lot.ts';
import { B, F, R } from './dims.ts';
import { makeGrid } from './tower.ts';
import type { Grid } from './tower.ts';

export const park = { grid: makeGrid(B, F, R, 1) as Grid };

/** A fresh tower on a new seed, each pallet with its own car. */
export function fill(seed: number) {
  park.grid = makeGrid(B, F, R, seed);
  fillLot();
}
