// A plain timer for the walk light, until the signals land in step 4.
import { Crowd } from './crowd.ts';

// Seconds: the crowd gathers, then crosses. Shibuya's walk runs about 45 s.
export const CYCLE = { wait: 18, walk: 40 };

export class Cycle {
  phase: 'wait' | 'walk' = 'wait';
  t = 0;
  constructor(private crowd: Crowd) { crowd.gather(CYCLE.wait * 0.8); }
  step(dt: number) {
    this.t += dt;
    if (this.phase === 'wait' && this.t >= CYCLE.wait) { this.phase = 'walk'; this.t = 0; this.crowd.go(); }
    else if (this.phase === 'walk' && this.t >= CYCLE.walk) { this.phase = 'wait'; this.t = 0; this.crowd.gather(CYCLE.wait * 0.8); }
    this.crowd.step(dt);
  }
}
