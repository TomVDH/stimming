// Values that more than one module writes.
import { makeSim } from './pattern.ts';

export interface State {
  // The frame loop: page visible, the pending frame, the last frame time, the first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
  // The pointer is down on the stage.
  pressed: boolean;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false, pressed: false };
export const sim = makeSim();
