// Values that more than one module writes.
import type { Flight, FoldId, Sample } from './glide.ts';

export interface State {
  // The frame loop: page visible, the pending frame, the last frame time, the first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
  fold: FoldId;
  // null means the plane is in the hand.
  flight: Flight | null;
  // The pointer samples of a drag, null with no drag.
  drag: Sample[] | null;
  // Metres a second for each stage length a second of flick.
  power: number;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false, fold: 'glider', flight: null, drag: null, power: 3.2 };
