// Values that more than one module writes.
import { makeWorld } from './belts.ts';
import type { PaceId, World } from './belts.ts';

export interface State {
  // The frame loop: page visible, the pending frame, the last frame time, the first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
  world: World;
  pace: PaceId;
  // The most parcels sorted in a row, kept per browser.
  best: number;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false, world: makeWorld(), pace: 'calm', best: 0 };
