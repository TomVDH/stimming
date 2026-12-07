// Values that more than one module writes.
export interface State {
  // The frame loop: page visible, the pending frame, the last frame time, the first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
  // The pointer holds the hand.
  pressed: boolean;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false, pressed: false };
