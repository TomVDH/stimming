// Which car stands on which pallet.
import { site } from './site.ts';

/** The car on each pallet, or -1 for an empty pallet. */
export const carOn = new Int16Array(site.pallets).map((_, p) => p);
/** Each car's weight in tonnes. */
export const tonnes = new Float32Array(site.cars).fill(1.5);
/** The pallet that carries car c, or -1. */
export const palletOf = (c: number) => carOn.indexOf(c);
/** Puts a car on each pallet but those in bare. The other cars are outside. */
export function fillLot(bare: Iterable<number> = []) {
  const none = new Set(bare);
  let c = 0;
  for (let p = 0; p < carOn.length; p++) carOn[p] = none.has(p) ? -1 : c++;
}
/** The cars that stand on no pallet. */
export const outside = () => { const on = new Set(carOn); return Array.from({ length: site.cars }, (_, c) => c).filter(c => !on.has(c)); };
