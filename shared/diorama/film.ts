// The Look of a diorama: the shared Film over the finished frame, or none.
// The intro always plays in Film. After it, the Look setting decides.
import type { PerspectiveCamera, Vector3, WebGLRenderer } from 'three';
import { filmClock } from '../film.js';
import { makeFilm } from '../film-gl.js';
import type { FilmGl } from '../film-gl.js';
import { reduced } from '../stim.js';

// The blend needs these still frames to clear its trail.
const TAIL = 3;
/** Makes the look. look is the point in view. held() is true while the intro plays. */
export function makeLook({ toy, renderer, camera, look, held }: { toy: string; renderer: WebGLRenderer; camera: PerspectiveCamera; look: Vector3; held: () => boolean }) {
  let picked = false;
  try { picked = localStorage.getItem(`stimming.${toy}.look`) === 'film'; } catch { /* storage is off */ }

  const make = (): FilmGl => makeFilm(renderer.getContext() as WebGL2RenderingContext, { toy, look: null });
  let film = make();
  renderer.resetState();
  const beat = filmClock(30);
  /** Makes Film again after a lost context. */
  function again() {
    try { film.dispose(); } catch { /* the context is gone */ }
    film = make();
    renderer.resetState();
  }

  /** True while Film draws. Reduced motion draws no Film. */
  function live(): boolean {
    const on = (picked || held()) && !reduced();
    if (on !== film.on) { film.set(on ? film.look : null); beat.reset(); }
    return on;
  }
  /** The time between two film frames in seconds, or 0 with Film off. */
  const gap = () => (live() ? 1 / film.look.fps : 0);
  /** True when Film holds this screen frame back. now is in ms. */
  function holds(now: number): boolean {
    if (!live()) return false;
    beat.fps = film.look.fps;
    return !beat.due(now);
  }
  let tail = 0;
  /** Tells Film whether the picture moves. Returns true while a trail is left. */
  function owes(moves: boolean): boolean {
    if (moves) tail = TAIL; else if (tail > 0) tail--;
    return live() && tail > 0;
  }
  /** Puts Film over the frame on the screen. A cut keeps nothing of the last frame. */
  function over(cut = false) {
    if (!live()) return;
    if (cut) film.reset();
    film.render(performance.now(), { proj: camera.projectionMatrix.elements, projInv: camera.projectionMatrixInverse.elements, view: camera.matrixWorldInverse.elements, world: camera.matrixWorld.elements, dist: camera.position.distanceTo(look) });
    renderer.resetState();
  }
  /** The Look setting. onChange draws the new look. */
  const row = (onChange: () => void) => ({
    type: 'choice' as const, id: 'look', label: 'Look', hint: 'Film: 30 frames a second, with a light blend and grain.',
    value: picked ? 'film' : 'lively', persist: true,
    options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }],
    onPick: (v: string) => { picked = v === 'film'; onChange(); },
  });
  return { film: () => film, again, gap, holds, owes, over, row };
}
export type Look = ReturnType<typeof makeLook>;
