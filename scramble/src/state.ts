// Values that more than one module writes.
export interface State {
  // The page is visible, the pending frame, the last frame time, the first frame is drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false };
