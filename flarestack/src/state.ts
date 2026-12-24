// Values that more than one module writes.
import type { FilmGl } from '../../shared/film-gl.js';
export interface State {
  // The frame loop: page visible, the pending frame, the last frame time, the first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
  // Film, for the look and the lens: loop.ts makes it.
  film: FilmGl | null;
}
export const state: State = { visible: true, raf: 0, lastT: 0, ready: false, film: null };
