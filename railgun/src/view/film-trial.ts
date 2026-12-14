// Film trial: Look setting, 30 fps cap, frame blend, shutter blur (a trial; delete this file and the lines marked film-trial).
// The camera turns on the gun and does not travel: no depth, so far points blur by the turn only.
import { reduced } from '../../../shared/stim.js';
import { makeFilm, type FilmGl } from '../../../shared/film-gl.js';
import { filmClock } from '../../../shared/film.js';
import { FRAME, camera, renderer } from '../setup.ts';
import { wake } from '../loop.ts';

const saved = () => { try { return localStorage.getItem('stimming.railgun.look'); } catch { return null; } };
let film: FilmGl | null = null, filmOn = saved() === 'film', tail = 0;
const tick = filmClock(30);
export function filmNow() { return film; }
// Film is made on first use, so Lively never meets it. A new context needs a new Film.
export function filmMake() {
  try { film?.dispose(); } catch { /* the context is gone */ }
  film = makeFilm(renderer.getContext() as WebGL2RenderingContext, { look: null, toy: 'railgun' });
  film.set(filmOn ? film.look : null);
  renderer.resetState();
}
// A cut is not a camera move: the next frame has no blend and no blur.
export const filmCut = () => film?.reset();
export const filmRemake = () => { if (film) filmMake(); };
export const filmRow = () => ({ type: 'choice' as const, id: 'look', label: 'Look', hint: 'Film: a light blend between frames and a touch of shutter blur.', value: filmOn ? 'film' : 'lively', persist: true,
  options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: (v: string) => { filmOn = v === 'film'; if (film) film.set(filmOn ? film.look : null); else if (filmOn) filmMake(); tick.reset(); wake(); } });
// The frame gap in ms: Film holds its rate, else the toy's own. Reduced motion draws no Film.
export const frameMs = () => (film?.on && !reduced() ? 1000 / film.look.fps : FRAME);
// True when a new frame is due: Film's clock while it holds the rate, else the toy's own gap.
export function frameDue(now: number, lastDraw: number) {
  if (film?.on && !reduced()) { tick.fps = film.look.fps; return tick.due(now); }
  return now - lastDraw >= FRAME - 2;
}
export const filmHeld = () => !!film?.on && !reduced();
// Three settle frames clear the trail before the toy sleeps.
export const filmWake = () => { tail = 3; };
export const filmOwes = () => filmHeld() && tail > 0 && (tail--, true);
export function filmPass() {
  if (filmOn && !film) filmMake();
  if (!film?.on || reduced()) return;
  film.render(performance.now(), { proj: camera.projectionMatrix.elements, projInv: camera.projectionMatrixInverse.elements, view: camera.matrixWorldInverse.elements, world: camera.matrixWorld.elements });
  renderer.resetState();
}
