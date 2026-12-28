// The shared Film look over the finished frame (shared/film-gl.ts).
// The Look setting picks it; the intro always plays in Film.
import { filmClock } from '../shared/film.js';
import { makeFilm } from '../shared/film-gl.js';
import { reduced } from '../shared/stim.js';

const TOY = 'volcano';
let picked = false, intro = true, film = null, tail = 0;
try { picked = localStorage.getItem(`stimming.${TOY}.look`) === 'film'; } catch { /* storage is optional */ }
const beat = filmClock(30);

export const filmNow = () => film;
export const introOver = () => { intro = false; };
/** Makes the Film. A restored context needs a new one. */
export function makeLook(renderer) {
  try { film?.dispose(); } catch { /* the context is gone */ }
  film = makeFilm(renderer.getContext(), { look: null, toy: TOY });
  renderer.resetState();
}
/** True while Film draws. Reduced motion draws no Film. */
export function filmLive() {
  if (!film) return false;
  const on = (picked || intro) && !reduced();
  if (on !== film.on) { film.set(on ? film.look : null); beat.reset(); }
  return on;
}
/** The time between two film frames in seconds, or 0 with Film off. */
export const filmGap = () => (filmLive() ? 1 / film.look.fps : 0);
/** True when Film holds this screen frame back. now is in ms. */
export function filmHolds(now) {
  if (!filmLive()) return false;
  beat.fps = film.look.fps;
  return !beat.due(now);
}
/** Three still frames clear the blend's trail. */
export function filmOwes(moves) {
  if (moves) tail = 3; else if (tail > 0) tail--;
  return filmLive() && tail > 0;
}
/** Filters the frame on the canvas, in the same task as its draw. */
export function drawFilm(renderer, camera) {
  if (!filmLive()) return;
  film.render(performance.now(), {
    proj: camera.projectionMatrix.elements, projInv: camera.projectionMatrixInverse.elements,
    view: camera.matrixWorldInverse.elements, world: camera.matrixWorld.elements,
  });
  renderer.resetState();
}
/** The Look setting. */
export const lookRow = onChange => ({
  type: 'choice', id: 'look', label: 'Look', hint: 'Film: 30 frames a second, with a light blend and grain.',
  value: picked ? 'film' : 'lively', persist: true,
  options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }],
  onPick: v => { picked = v === 'film'; onChange(); },
});
