// The live tower: the slots of each row.
import { fillLot } from '../lot.ts';
import { B, ENTRY, F, R } from './dims.ts';
import { fillRow } from './tower.ts';
import type { Grid } from './tower.ts';

/** All slots of the tower, and each row as its own grid on a part of them. */
export const slot = new Int16Array(B * F * R);
export const rows: Grid[] = Array.from({ length: R }, (_, r) => ({ B, F, slot: slot.subarray(r * B * F, (r + 1) * B * F) }));

/** A fresh tower on a new seed. Cars stand on a share of the pallets, 0 to 1, but never at the ways in. Then call halt(). */
export function fill(seed: number, share = 1) {
  let p = 0;
  for (const [r, row] of rows.entries()) p = fillRow(row, seed + r * 7919, p);
  fillLot(share, seed, rows.map(row => row.slot[ENTRY]));
}
fill(1);
