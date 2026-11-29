// The tally: from redds to fry to next year's run.
// Pure logic with no three.js, so node tests can run it.
import type { Redd } from './redds.ts';

export interface Tally { year: number; run: number; redds: number; winter: number; fry: number; next: number }

// Fry that come up from one redd that lived through winter: 20 % of 2500 eggs.
export const FRY_PER_REDD = 500;
// The share of fry that come back as adults.
export const MARINE = 0.015;
// The run never falls below or climbs above these.
const RUN_MIN = 40, RUN_MAX = 160;

export function nextRun(fry: number): number {
  return Math.min(RUN_MAX, Math.max(RUN_MIN, Math.round(fry * MARINE)));
}

// Flood water over 1.5 m/s for 4 s on end takes a redd.
const SCOUR_SPEED = 1.5;
const SCOUR_S = 4;
export function scourStep(r: Redd, speed: number, dt: number): void {
  if (!r.alive) return;
  r.scour = speed > SCOUR_SPEED ? r.scour + dt : 0;
  if (r.scour >= SCOUR_S) r.alive = false;
}
