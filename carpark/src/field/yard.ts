// The puzzle of the field: which cars stand in front, and where a car can go.
// The cars of a row stand together, so a car goes to an end of the row, next to the last one.
// Pure: no three.js, no DOM.
import { DEEP } from './dims.ts';

/** One bank: true for each place that a car has, or that a car is on its way to. */
export type Bank = boolean[];
/** The places of a bank where the next car can go: next to the cars on both sides, or in the middle of an empty bank. */
export function ends(bank: Bank): { n: number; beside: number }[] {
  const a = bank.indexOf(true), b = bank.lastIndexOf(true), mid = DEEP / 2;
  if (a < 0) return [{ n: mid - 1, beside: -1 }, { n: mid, beside: -1 }];
  return [...(a > 0 ? [{ n: a - 1, beside: a }] : []), ...(b < DEEP - 1 ? [{ n: b + 1, beside: b }] : [])];
}
/** How many more cars a bank can take. */
export function room(bank: Bank): number {
  const a = bank.indexOf(true);
  return a < 0 ? DEEP : a + DEEP - 1 - bank.lastIndexOf(true);
}
/** The cars in front of place n, the outer one first, on the side with the fewest that no robot has yet. */
export function inFront(n: number, has: (n: number) => boolean, taken: (n: number) => boolean): number[] {
  const side = (from: number, by: number) => { const out = []; for (let i = from; i !== n; i += by) if (has(i)) out.push(i); return out; };
  const left = side(0, 1), right = side(DEEP - 1, -1), wait = (l: number[]) => l.filter(i => !taken(i)).length;
  return wait(right) < wait(left) ? right : left;
}
/**
 * Puts cars on a share of the places, bank by bank, each bank in one block. Returns the taken places.
 * most: the places that may have a car.
 */
export function spread(banks: number, most: number, share: number, rnd: () => number): number[] {
  const n = Math.round(share * most), each = new Array(banks).fill(0), out: number[] = [];
  // A car goes to a random bank with room, so some banks are full and some are short.
  for (let i = 0; i < n; i++) { let b; do b = Math.floor(rnd() * banks); while (each[b] >= DEEP); each[b]++; }
  for (const [b, k] of each.entries()) { const from = Math.floor(rnd() * (DEEP - k + 1)); for (let i = 0; i < k; i++) out.push(b * DEEP + from + i); }
  return out;
}
