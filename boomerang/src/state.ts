// Values that more than one module writes.
import type { Body, Wind, WindKind } from './flight.ts';

export interface State {
  // The frame loop: page visible, the pending frame, the last frame time, the first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
  // hand: ready to throw. drag: wind-up. flight: air or skid. down: lies in the grass.
  phase: 'hand' | 'drag' | 'flight' | 'down';
  body: Body | null;
  // Seconds since the throw.
  age: number;
  // The wind-up pull: sideways and back, in stage heights.
  pull: { x: number, y: number };
  // The wind pick, and the wind of the next or current throw.
  kind: WindKind;
  wind: Wind;
  // Catches in a row, and the best run.
  streak: number;
  best: number;
  // The one try of this pass is used up.
  tried: boolean;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false, phase: 'hand', body: null, age: 0, pull: { x: 0, y: 0 }, kind: 'off', wind: { side: 1, level: 0 }, streak: 0, best: 0, tried: false };
