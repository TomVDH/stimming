// Values that more than one module writes.
export interface State {
  // The frame loop: page visible, the pending frame, the last frame time, the first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
  // The wheel speed in turns a second, now and at full speed.
  spin: number;
  rps: number;
  // The hand is on the clay.
  pressed: boolean;
  // The clay changed since the last mesh build.
  dirty: boolean;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false, spin: 0, rps: 1.6, pressed: false, dirty: true };
