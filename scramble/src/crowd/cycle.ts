// The signal cycle: all walkers cross at once, then each road axis gets a green.
import type { Crowd } from './crowd.ts';

// Seconds. The walk light flashes for its last 6 s. Shibuya's walk runs about 45 s.
// After the walk: all red, axis 0 green then amber, all red, axis 1 green then amber, all red.
// An all red of 3 s lets a car that ran the amber clear the junction.
export const CYCLE = { walk: 40, flash: 6, clear: 3, green: 10, amber: 3 };
export const WAIT = 3 * CYCLE.clear + 2 * (CYCLE.green + CYCLE.amber);

export type Walk = 'green' | 'flash' | 'red';
export type Car = 'green' | 'amber' | 'red';
export interface Lights {
  walk: Walk;
  // The flashing walk light is lit in this half second.
  lit: boolean;
  cars: [Car, Car];
}

// The lights at time t into the phase.
export function lightsAt(phase: 'wait' | 'walk', t: number): Lights {
  const { walk, flash, clear, green, amber } = CYCLE;
  if (phase === 'walk') {
    const fl = t >= walk - flash;
    return { walk: fl ? 'flash' : 'green', lit: !fl || Math.floor(t * 2) % 2 === 0, cars: ['red', 'red'] };
  }
  const car = (from: number): Car => t < from ? 'red' : t < from + green ? 'green' : t < from + green + amber ? 'amber' : 'red';
  return { walk: 'red', lit: true, cars: [car(clear), car(2 * clear + green + amber)] };
}

export class Cycle {
  phase: 'wait' | 'walk' = 'wait';
  t = 0;
  private crowd: Pick<Crowd, 'gather' | 'go' | 'step' | 'hurry'>;
  constructor(crowd: Pick<Crowd, 'gather' | 'go' | 'step' | 'hurry'>) { this.crowd = crowd; crowd.gather(WAIT * 0.8); }
  step(dt: number) {
    this.t += dt;
    if (this.phase === 'wait' && this.t >= WAIT) { this.phase = 'walk'; this.t = 0; this.crowd.go(); }
    else if (this.phase === 'walk' && this.t >= CYCLE.walk) { this.phase = 'wait'; this.t = 0; this.crowd.gather(WAIT * 0.8); }
    this.crowd.hurry = this.phase === 'wait' || this.t >= CYCLE.walk - CYCLE.flash;
    this.crowd.step(dt);
  }
  get lights() { return lightsAt(this.phase, this.t); }
}
