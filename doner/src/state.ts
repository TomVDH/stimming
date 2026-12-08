// Values that more than one module writes.
export interface State {
  // The frame loop: visible, pending frame, last frame time, first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
  // The spin in turns a second, now and at full speed.
  spin: number;
  rps: number;
  // The pointer holds the knife in the meat.
  pressed: boolean;
}
// One turn in 20 s: a real spit turns slowly.
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false, spin: 0, rps: 0.05, pressed: false };
