// The year as eight diorama steps of the salmon's life.
// Each step holds a shot, a light and a weather; play/ and view/ read them.
// Pure logic with no three.js, so node tests can run it.
import type { ShotId } from './shots.ts';
import type { Season, YearState } from './year.ts';

export type StepId = 'summer' | 'return' | 'run' | 'spawn' | 'death' | 'eggs' | 'fry' | 'sea';
// from, to: the share of the season the step holds.
export interface Step { id: StepId; name: string; season: Season; from: number; to: number; shot: ShotId; hour: number; weather: number }

export const STEPS: readonly Step[] = [
  { id: 'summer', name: 'The creek in summer', season: 'summer', from: 0, to: 1, shot: 'plan', hour: 15.5, weather: 0 },
  // A misty morning: the run comes in from the sea.
  { id: 'return', name: 'Home from the sea', season: 'fall', from: 0, to: 0.25, shot: 'return', hour: 7.6, weather: 0.6 },
  { id: 'run', name: 'The run', season: 'fall', from: 0.25, to: 0.5, shot: 'follow', hour: 10, weather: 0.4 },
  { id: 'spawn', name: 'Spawning', season: 'fall', from: 0.5, to: 0.85, shot: 'redd', hour: 12.5, weather: 0.3 },
  // Rain at dusk: the spent die and the bear comes.
  { id: 'death', name: 'Death feeds the forest', season: 'fall', from: 0.85, to: 1, shot: 'forest', hour: 17.6, weather: 0.7 },
  { id: 'eggs', name: 'Eggs in the gravel', season: 'winter', from: 0, to: 1, shot: 'wide', hour: 17.2, weather: 0.85 },
  { id: 'fry', name: 'Alevins and fry', season: 'spring', from: 0, to: 0.5, shot: 'gravel', hour: 8.5, weather: 0.2 },
  { id: 'sea', name: 'Out to sea', season: 'spring', from: 0.5, to: 1, shot: 'shallows', hour: 10.5, weather: 0.1 },
];

// The step a moment of the year falls in.
export function stepAt(s: YearState): Step {
  const own = STEPS.filter(p => p.season === s.season);
  return own.find(p => s.t >= p.from && s.t < p.to) ?? own[own.length - 1];
}
