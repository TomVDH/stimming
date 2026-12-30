// Picture chain: one system for the passes between the scene and the screen.
// It draws nothing and it imports no effect: a toy joins only the modules it made.
// Standard: docs/standards/shared-fx.md, Systems. Guide: docs/reference/shader-bench.md.
//
//   const pic = makePicture({ from: env, camera });      // env: the scene's Sky and weather. Or day and weather.
//   pic.join({ film, lens: flares, post3: grade });      // any subset of PICTURE.modules
//   pic.to(seconds);                                     // each frame, after env.to() and before anything draws
//   flares.done();                                       // after the toy's own flares.put() calls
//
// The toy still builds the passes, in PICTURE.order.
import type { FxSystem } from './fx-spec.js';
import { makeSystem, type Adapters, type Drivers, type Taker } from './system.js';
import type { Signals, Triple } from './signals.js';

export const PICTURE = {
  id: 'picture', name: 'Picture chain',
  drivers: ['daytime', 'weather'],
  modules: ['daytime', 'weather', 'post3', 'colour', 'film', 'lens'],
  roots: ['daytime.hour'],
  // The system adds these itself.
  gives: ['exposure', 'filming'],
  // The passes from the scene to the screen. The tone curve stands between the grade and Film.
  order: ['bokeh', 'glow', 'post3', 'colour', 'film', 'lens'],
  use: {
    // A driver: its import, then its option of makePicture().
    daytime: ["import { dayClock } from '../shared/daytime.js';", 'day: dayClock({ hour: 18.3 })'],
    weather: ["import { makeConditions } from '../shared/conditions.js';", 'weather: makeConditions({ storm: 0.2, fog: 0 })'],
    post3: ['env.join({ post3: grade });                // grade: what filmGrade() returns'],
    colour: ['env.join({ colour: grade });               // with makePicture({ exposure: now => stops })'],
    film: ['env.join({ film });'],
    lens: ['env.join({ lens: flares });                // with makePicture({ camera }); call flares.done() after env.to()'],
  },
} as const satisfies FxSystem;

/** A toy's own exposure for the moment, in stops. */
export type ExposureRecipe = (now: Signals) => number;
/** A camera as three.js holds it. lenslights.ts reads the same two matrices. */
type Camera = { projectionMatrix: { elements: ArrayLike<number> }; matrixWorldInverse: { elements: ArrayLike<number> } };
type Film = { readonly live: boolean };
type Flares = { put(name: string, at: { x: number; y: number; z: number }, o: { camera: Camera; k: number; col?: ArrayLike<number> }): void };
type Grade = { set(next: { ev: number }): void };
type FilmGrade = { uniforms: { uGrain: { value: number } } };
export type Joined = { film?: Film | Taker; lens?: Flares | Taker; colour?: Grade | Taker; post3?: FilmGrade | Taker } & { [id: string]: object | Taker | undefined };

/** The key light is this far away: the camera's own place does not move it on the frame. */
const FAR = 1e6;
/** The name of the key light among a toy's lens lights. */
export const KEY_LIGHT = 'key';

/**
 * Joins the drivers a toy made to the picture passes it made.
 * @param o camera: the key light flares where this camera sees it. lensGain scales that light.
 * exposure: the toy's own exposure, in stops; the grade takes it.
 */
export function makePicture({ day, weather, from, camera, lensGain = 1, exposure }: Drivers & { camera?: Camera; lensGain?: number; exposure?: ExposureRecipe } = {}) {
  let film: Film | null = null;
  // The grain a grade had before Film took the grain over.
  const kept = new WeakMap<object, number>();
  const sent = new WeakMap<object, number>();
  const adapters: Adapters = {
    // Film takes no signal. The system reads whether it draws.
    film(m: Film) { film = m; },
    lens(m: Flares, now) {
      if (!camera || !now.key) return;
      const d: Triple = now.key, k = (now.keyLevel ?? 1) * (now.sunShare ?? 1) * lensGain;
      m.put(KEY_LIGHT, { x: d[0] * FAR, y: d[1] * FAR, z: d[2] * FAR }, { camera, k, col: now.keyColour });
    },
    colour(m: Grade, now) {
      if (now.exposure === undefined || sent.get(m) === now.exposure) return;
      sent.set(m, now.exposure);
      m.set({ ev: now.exposure });
    },
    // Film draws the grain while it runs: two grains would add up.
    post3(m: FilmGrade, now) {
      const u = m.uniforms.uGrain;
      if (now.filming) { if (u.value !== 0) { kept.set(m, u.value); u.value = 0; } }
      else if (u.value === 0 && kept.has(m)) { u.value = kept.get(m)!; kept.delete(m); }
    },
  };
  const sys = makeSystem<Joined>(PICTURE, adapters, { day, weather, from }, now => {
    now.filming = film?.live ? 1 : 0;
    if (exposure) now.exposure = exposure(now);
  });
  const leave = sys.leave;
  sys.leave = id => { if (id === 'film') film = null; leave(id); };
  return sys;
}
export type Picture = ReturnType<typeof makePicture>;
