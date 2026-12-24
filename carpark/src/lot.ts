// Which car stands on which pallet.
import { site } from './site.ts';

/** The car on each pallet, or -1 for an empty pallet. */
export const carOn = new Int16Array(site.pallets).map((_, p) => p);
/** The pallet that carries car c, or -1. */
export const palletOf = (c: number) => carOn.indexOf(c);
/** Gives each pallet its own car. */
export const fillLot = () => { for (let p = 0; p < carOn.length; p++) carOn[p] = p; };
