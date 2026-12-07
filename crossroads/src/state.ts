// Values that more than one module writes.
import type { Region } from './signal.ts';
export interface State {
  // The frame loop: page visible, the pending frame, the last frame time, the first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
  // The hour of the day, 0 to 24. The signal blinks from 00:00 to 06:00.
  hour: number;
  // A pointer is down on the stage.
  pressed: boolean;
  // The region whose light stands on the pole.
  region: Region;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false, hour: 23, pressed: false, region: 'be' };
