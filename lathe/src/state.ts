// Values that more than one module writes.
export interface State {
  // The frame loop: page visible, the pending frame, the last frame time, the first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
  // The spin in turns a second, now and at full speed.
  spin: number;
  rps: number;
  // The pointer holds the chisel to the wood.
  pressed: boolean;
  // The motor switch; the lathe starts off.
  motor: boolean;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false, spin: 0, rps: 3, pressed: false, motor: false };
