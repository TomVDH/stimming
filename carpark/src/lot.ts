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
// Slow TV's share of cars that only come in, and of those that only leave. A swap is the rest.
const COMES = 0.4, GOES = 0.4;
// The cars that stood in the garage when a rush hour began, or null. A car that comes in later does not leave in that rush.
let there: Set<number> | null = null;
/** A rush hour begins or ends. */
export const crowd = (on: boolean) => { there = on ? new Set(carOn) : null; };
// In a rush hour, this share of the cars comes in on an empty pallet, while there is one.
const FILLS = 0.4;
/**
 * The next pallet of these for Slow TV, or -1. Most cars come or go on their own.
 * With no free pallet a car must leave before one comes in, so half of the fetches are swaps.
 * In a rush hour a car comes in each time.
 */
export function some(ps: number[]): number {
  const u = Math.random(), full = ps.filter(p => carOn[p] >= 0), empty = ps.filter(p => carOn[p] < 0);
  if (there) { const old = full.filter(p => there!.has(carOn[p])); return any(empty.length && (u < FILLS || !old.length) ? empty : old.length ? old : full); }
  if (empty.length && (u < COMES || !full.length)) return any(empty);
  const p = any(full);
  if (p >= 0 && u > (empty.length ? 1 - GOES : 0.5)) alone.add(p);
  return p;
}
/** The cars that stand on no pallet. */
export const outside = () => { const on = new Set(carOn); return Array.from({ length: site.cars }, (_, c) => c).filter(c => !on.has(c)); };
