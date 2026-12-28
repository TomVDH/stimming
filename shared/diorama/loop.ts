// A diorama's frame loop: it runs while the traffic drives, the view turns, the light changes or a wall moves.
import { slowTV } from '../slowtv.js';
import { reduced } from '../stim.js';
import type { Cut } from './cut.js';
import type { Day } from './day.js';
import type { Look } from './film.js';
import type { Rain } from './rain.js';
import type { Rays } from './rays.js';
import type { Stage } from './stage.js';
import type { View } from './view.js';
import type { Weather } from './weather.js';
import type { World } from './world.js';

/** What the loop needs. The host moves its own things: drive() moves them on by dt seconds and gives false while nothing moves, still() puts them in place for a still view,
 * people() draws the people for a camera bearing in degrees, and before() runs before each picture. */
export interface LoopPlace {
  toy: string; stage: Stage; world: World; view: View; cut: Cut; film: Look; rays: Rays; rain: Rain; weather: Weather; day: Day;
  drive: (dt: number) => void | boolean; still: () => void; people: (bearing: number) => void; before?: () => void;
}
/** Makes the loop. draw() draws a still view, and wake() starts the loop. */
export function makeLoop({ toy, stage: { renderer, state, held }, world: { scene, camera }, view, cut, film, rays, rain, weather, day, ...host }: LoopPlace) {
  const { cam, look, D } = view, air = () => weather.conditions.air.air;
  /** Left alone, all of it runs down to a stop and the loop ends. An input wakes it. */
  const tv = slowTV({ toy, calmMs: 0, notice: false, onWake: () => wake() });
  // Moves the scene on by dt seconds. True while it drives.
  function drive(dt: number): boolean {
    if (reduced() || !tv.running()) return false;
    const moves = host.drive(dt * tv.level) !== false;
    weather.run(dt * tv.level);
    rain.step(dt * tv.level, air(), weather.wind());
    // A scene where nothing moves rests, but for its rain.
    return moves || air() > 0.01;
  }
  /** Draws the frame: first the small pictures that the materials read, then the scene. */
  function paint(still = false) {
    host.before?.();
    rays.draw(still);
    renderer.render(scene, camera);
    // A still view mirrors itself, not the frame before it.
    if (rays.screen.keep() && still) { rays.draw(still); renderer.render(scene, camera); rays.screen.keep(); }
    film.over(still);
  }
  /** Draws a still view, with each wall where it belongs. */
  function draw() {
    host.still();
    host.people(cam.az);
    cut.step(cam.az, look.y, 0, !state.raf);
    renderer.shadowMap.needsUpdate = true;
    rain.step(0, reduced() ? 0 : air(), weather.wind());
    paint(true);
  }
  function loop(now: number) {
    state.raf = 0;
    if (!state.visible) return;
    if (film.holds(now)) { state.raf = requestAnimationFrame(loop); return; }
    const gap = (now - (state.lastT || now)) / 1000;
    state.lastT = now;
    // A frame that Film holds back is not a slow one.
    const slot = film.gap();
    D.frame(slot ? Math.max(0, gap - slot) + 1 / 60 : gap);
    let moving = false;
    try {
      const dt = Math.min(0.05, gap), driving = drive(Math.min(0.1, gap)), turning = view.step(dt), lit = day.step(dt, tv.running() ? tv.level : 0);
      moving = cut.step(cam.az, look.y, dt, reduced()) || turning || driving || lit;
      if (moving) host.people(cam.az);
      renderer.shadowMap.needsUpdate = moving;
    } finally { paint(); }
    if (film.owes(moving) || moving || held()) state.raf = requestAnimationFrame(loop);
  }
  function wake() {
    if (state.ready && state.visible && !state.raf) { state.lastT = performance.now(); state.raf = requestAnimationFrame(loop); }
  }
  return { tv, draw, wake };
}
export type Loop = ReturnType<typeof makeLoop>;
