// Values that more than one module writes.
import type { Flight, StoneId } from './skip.ts';

export interface State {
  // The frame loop: page visible, the pending frame, the last frame time, the first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
  // Seconds of play; rings and ripples run on this clock.
  clock: number;
  // The pointer holds the stone.
  pressed: boolean;
  // The stone in the air, if any.
  flight: Flight | null;
  // The stone the hand picks up.
  stone: StoneId;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false, clock: 0, pressed: false, flight: null, stone: 'flat' };
