// Load order: place runs first.
import './place.ts';
import { linFit } from '../../shared/stim.js';
import { PAINTS } from './bar.ts';
import { S0 } from './place.ts';

// The values that more than one module writes.
export const state = {
  // The phase: 'shot' waits for Proceed; 'run' is the wash, start to finish.
  phase: 'shot',
  // The run's clock, and the car's place one step before.
  time: 0, lastS: S0,
  // The glass map that the next sim step reads.
  si: 0,
  // The body paint in linear light, and its gloss.
  paint: linFit(...PAINTS.black), gloss: 1,
  // The dip to black, and the low beams: 1 is full.
  fade: 1, head: 1,
  // The loop: its frame request, the stage in view, the first frame drawn.
  raf: 0, visible: true, ready: false,
  // Seconds since the last input.
  stillFor: 0,
};
