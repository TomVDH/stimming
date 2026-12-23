// Film: the shared film look over the finished frame.
// The intro always plays in Film. After it, the Look setting decides.
import { makeFilm } from '../../shared/film-gl.js';
import { filmClock } from '../../shared/film.js';
import { reduced } from '../../shared/stim.js';
import { held, renderer, TOY } from './setup.ts';
import { depthMap } from './scene/haze.ts';
import { camera } from './scene/world.ts';

let picked = false;
try { picked = localStorage.getItem(`stimming.${TOY}.look`) === 'film'; } catch { /* storage is off */ }

export const film = makeFilm(renderer.getContext() as WebGL2RenderingContext, { toy: TOY, look: null });
renderer.resetState();
const beat = filmClock(30);

// Reduced motion draws no Film.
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
  if (moves) tail = TAIL;
  else if (tail > 0) tail--;
  return live() && tail > 0;
}

/** Filters the frame on the screen. cut: this frame does not follow the last one. */
export function drawFilm(cut: boolean) {
  if (!live()) return;
  if (cut) film.reset();
  film.render(performance.now(), {
    proj: camera.projectionMatrix.elements, projInv: camera.projectionMatrixInverse.elements,
    view: camera.matrixWorldInverse.elements, world: camera.matrixWorld.elements, depth: depthMap(),
  });
  renderer.resetState();
}

/** The Look setting. onChange draws the new look. */
export const lookRow = (onChange: () => void) => ({
  type: 'choice' as const, id: 'look', label: 'Look', hint: 'Film: 30 frames a second, with a light blend and grain.',
  value: picked ? 'film' : 'lively', persist: true,
  options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }],
  onPick: (v: string) => { picked = v === 'film'; onChange(); },
});
