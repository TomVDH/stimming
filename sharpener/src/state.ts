// Values that more than one module writes.
import { newCurl, type Curl } from './curl.ts';

export interface State {
  // The frame loop: page visible, pending frame, last frame time, first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
  // The pointer holds the pencil.
  pressed: boolean;
  // Radians: where the hand has turned to, and where the pencil is.
  hand: number;
  spin: number;
  curl: Curl;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false, pressed: false, hand: 0, spin: 0, curl: newCurl() };
