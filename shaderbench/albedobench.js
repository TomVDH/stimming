// The cards that open on the Albedo scene (scenes/through.ts, scenes/throughgl.ts).
// Their other scenes stay in filmbench.js, gradebench.js, bokehbench.js, postbench.js and bench.js.
import { makeSceneCard } from './scenes/card.js';
import { throughBokeh, throughFilm, throughGrade, throughPicture, throughTitles } from './scenes/through.js';
import { throughBench, throughPost, throughSkyWeather, throughWetPane } from './scenes/throughgl.js';

// The page rewrites its query later, so ?gl is read at load.
const SEARCH = location.search;
/** The scene's knobs that these cards show. */
const sceneKeys = ['hour', 'plane'];
/** @param {any} opts @returns {{ make: (canvas: HTMLCanvasElement, ctx: import('./frame.js').CardCtx) => Promise<any> }} */
const card = opts => ({ make: (canvas, ctx) => makeSceneCard(canvas, ctx, { scene: 'albedo', off: {}, sceneKeys, ...opts }) });

export const filmed = card({ through: throughFilm });
export const graded = card({ through: throughGrade });
export const blurred = card({ through: throughBokeh, search: SEARCH });
export const titled = card({ through: throughTitles, search: SEARCH });
export const posted = card({ through: throughPost, gl: true });
/** The hour, the sky and the lamps, with no effect over them. */
export const timed = card({});
export const weathered = card({ sceneKeys: ['hour', 'summer', 'storm', 'fog'], search: SEARCH });
/** The Picture chain system: the scene's hour and weather, and the passes that join them. */
export const pictured = card({ through: throughPicture, sceneKeys: ['hour', 'summer', 'storm', 'fog'], search: SEARCH });
/** One card of bench.js. @param {string} id */
export const benched = id => ({ make: (/** @type {HTMLCanvasElement} */ canvas, /** @type {import('./frame.js').CardCtx} */ ctx) => card({ through: (/** @type {any} */ kit) => throughBench(kit, id, ctx.post), gl: true }).make(canvas, ctx) });
/** The Sky and weather system: the scene's hour and weather, and the modules that join them. */
export const skyWeather = { make: async (/** @type {HTMLCanvasElement} */ canvas, /** @type {import('./frame.js').CardCtx} */ ctx) => {
  const [{ makeAlbedo }, { bayConditions }, { SKY_TUNING }, { makeWaterTSL }, { wetSurface }] = await Promise.all([
    import('./scenes/albedo.js'), import('../shared/bay-light.js'), import('./sky-tuning.js'), import('../shared/water-tsl.js'), import('../shared/wetground.js'),
  ]);
  const weather = bayConditions(0.45, 0);
  return card({
    make: renderer => makeAlbedo(renderer, null, { weather, controls: SKY_TUNING, water: makeWaterTSL, wet: wetSurface }),
    through: kit => throughSkyWeather(kit, ctx.post, weather, SKY_TUNING), gl: true, sceneKeys: undefined,
  }).make(canvas, ctx);
} };
/** The Wet pane system: the scene's weather, and the pane that joins it. */
export const wetPaned = { make: (/** @type {HTMLCanvasElement} */ canvas, /** @type {import('./frame.js').CardCtx} */ ctx) => card({ through: (/** @type {any} */ kit) => throughWetPane(kit, ctx.post), gl: true, sceneKeys: ['hour', 'summer', 'storm', 'fog'], search: SEARCH }).make(canvas, ctx) };
