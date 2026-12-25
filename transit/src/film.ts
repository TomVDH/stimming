// Film: the shared film look over the finished frame.
// The intro always plays in Film. After it, the Look setting decides.
import { filmClock } from '../../shared/film.js';
import { makeFilm } from '../../shared/film-gl.js';
import type { FilmGl } from '../../shared/film-gl.js';
import { reduced } from '../../shared/stim.js';
import { camera } from './scene/world.ts';
import { held, renderer, TOY } from './setup.ts';
import { look } from './view.ts';

let picked = false;
try { picked = localStorage.getItem(`stimming.${TOY}.look`) === 'film'; } catch { /* storage is off */ }

const make = (): FilmGl => makeFilm(renderer.getContext() as WebGL2RenderingContext, { toy: TOY, look: null });
export let film = make();
renderer.resetState();
const beat = filmClock(30);
/** Makes Film again after a lost context. */
export function refilm() {
  try { film.dispose(); } catch { /* the context is gone */ }
  film = make();
  renderer.resetState();
}

/** True while Film draws. Reduced motion draws no Film. */
function live(): boolean {
  const on = (picked || held) && !reduced();
  if (on !== film.on) { film.set(on ? film.look : null); beat.reset(); }
  return on;
}
/** The time between two film frames in seconds, or 0 with Film off. */
export const filmGap = () => (live() ? 1 / film.look.fps : 0);
/** True when Film holds this screen frame back. now is in ms. */
export function filmHolds(now: number): boolean {
  if (!live()) return false;
  beat.fps = film.look.fps;
  return !beat.due(now);
}
// The blend needs these still frames to clear its trail.
const TAIL = 3;
let tail = 0;
/** Tells Film whether the picture moves. Returns true while a trail is left. */
export function filmOwes(moves: boolean): boolean {
  if (moves) tail = TAIL; else if (tail > 0) tail--;
  return live() && tail > 0;
}
/** Puts Film over the frame on the screen. A cut keeps nothing of the last frame. */
export function filmOver(cut = false) {
  if (!live()) return;
  if (cut) film.reset();
  film.render(performance.now(), { proj: camera.projectionMatrix.elements, projInv: camera.projectionMatrixInverse.elements, view: camera.matrixWorldInverse.elements, world: camera.matrixWorld.elements, dist: camera.position.distanceTo(look) });
  renderer.resetState();
}
/** The Look setting. onChange draws the new look. */
export const lookRow = (onChange: () => void) => ({
  type: 'choice' as const, id: 'look', label: 'Look', hint: 'Film: 30 frames a second, with a light blend and grain.',
  value: picked ? 'film' : 'lively', persist: true,
  options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }],
  onPick: (v: string) => { picked = v === 'film'; onChange(); },
});
