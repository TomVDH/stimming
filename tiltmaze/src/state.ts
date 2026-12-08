// Values that more than one module writes.
export interface State {
  // Page visible, pending frame, last frame time, first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false };
