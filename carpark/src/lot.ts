// Which car stands on which pallet.
import { CAR, EMPTY, VAN } from './pace.ts';
import { site } from './site.ts';

/** The car on each pallet, or -1 for an empty pallet. */
export const carOn = new Int16Array(site.pallets).map((_, p) => p);
/** Each car's weight in tonnes. */
export const tonnes = new Float32Array(site.cars).fill(1.5);
// A car over this many tonnes is a van.
const HEAVY = 2;
/** How many times faster pallet p moves with its load. No pallet counts as empty. */
export const paceOf = (p: number) => (p < 0 || carOn[p] < 0 ? EMPTY : tonnes[carOn[p]] > HEAVY ? VAN : CAR);
/** The pallet that carries car c, or -1. */
export const palletOf = (c: number) => carOn.indexOf(c);
/** Puts cars on a share of the pallets, 0 to 1, at places from a seed. The pallets in bare stay empty. The other cars are outside. */
export function fillLot(share = 1, seed = 1, bare: number[] = []) {
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const free = [...carOn.keys()].filter(p => !bare.includes(p)), n = Math.round(share * free.length);
  carOn.fill(-1);
  alone.clear();
  // Each pallet takes a car with the share that is left for the pallets after it.
  let c = 0;
  for (const [i, p] of free.entries()) if (rnd() * (free.length - i) < n - c) carOn[p] = c++;
}
const any = (ps: number[]) => (ps.length ? ps[Math.floor(Math.random() * ps.length)] : -1);
/** A random pallet of these with a car, else a random empty one, or -1. */
export const pick = (ps: number[]) => { const full = ps.filter(p => carOn[p] >= 0); return any(full.length ? full : ps); };
/** The pallets whose car leaves with no new car after it. */
export const alone = new Set<number>();
/** Adds pallet p to the taps that wait, two at most. The last tap counts. A pallet that drops out leaves with a new car again. */
export function lineUp(queue: number[], p: number): number[] {
  if (queue.length > 1) alone.delete(queue[0]);
  return [...queue.slice(queue.length > 1 ? 1 : 0), p];
}
/** The next pallet of these for Slow TV, or -1. One time in four a car only comes in, and one time in four it only leaves. */
export function some(ps: number[]): number {
  const u = Math.random(), full = ps.filter(p => carOn[p] >= 0), empty = ps.filter(p => carOn[p] < 0);
  if (empty.length && (u < 0.25 || !full.length)) return any(empty);
  const p = any(full);
  if (p >= 0 && u > 0.75) alone.add(p);
  return p;
}
/** The cars that stand on no pallet. */
export const outside = () => { const on = new Set(carOn); return Array.from({ length: site.cars }, (_, c) => c).filter(c => !on.has(c)); };
