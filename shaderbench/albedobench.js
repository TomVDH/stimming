// The cards that open on the Albedo scene (scenes/through.ts, scenes/throughgl.ts).
// Their other scenes stay in filmbench.js, gradebench.js, bokehbench.js and bench.js.
import { makeSceneCard } from './scenes/card.js';
import { throughBokeh, throughFilm, throughGrade, throughPicture, throughTitles } from './scenes/through.js';
import { throughBench, throughSkyWeather, throughWetPane } from './scenes/throughgl.js';
import { throughPane } from './scenes/throughpane.js';
import { throughPrecip } from './scenes/throughprecip.js';
import { canWebGPU, forceGL } from '../shared/backend.js';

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
/** The hour, the sky and the lamps, with no effect over them. */
export const timed = card({});
export const weathered = card({ sceneKeys: ['hour', 'summer', 'storm', 'fog'], search: SEARCH });
/** The Picture chain system: the scene's hour and weather, and the passes that join them. */
export const pictured = card({ through: throughPicture, sceneKeys: ['hour', 'summer', 'storm', 'fog'], search: SEARCH });
/** The finish that WebGPU shows: the scene's tone curve, with no glow, vignette or grain. @param {import('./frame.js').CardCtx['post']} post */
const plainPost = post => (/** @type {string} */ id, /** @type {Record<string, any>} */ v) => ({ ...post(id, v), glow: false, grade: false, vig: 0, grain: 0, curve: 'ouFilmAces' });
/** One card of bench.js. plain: a card with a WebGPU side takes that side's finish. @param {string} id @param {boolean} [plain] */
export const benched = (id, plain = false) => ({ make: (/** @type {HTMLCanvasElement} */ canvas, /** @type {import('./frame.js').CardCtx} */ ctx) => card({ through: (/** @type {any} */ kit) => throughBench(kit, id, plain ? plainPost(ctx.post) : ctx.post), gl: true }).make(canvas, ctx) });
/** World precipitation: precipfield-tsl.ts on WebGPU; precipfield.js where the card or the page asks for WebGL2, or WebGPU is absent. */
export const rained = { make: async (/** @type {HTMLCanvasElement} */ canvas, /** @type {import('./frame.js').CardCtx} */ ctx) => {
  const gpu = ctx.backend !== 'webgl2' && !forceGL(SEARCH, navigator.userAgent) && await canWebGPU();
  return (gpu ? card({ through: throughPrecip, search: SEARCH }) : benched('precip', true)).make(canvas, { ...ctx, backend: gpu ? 'webgpu' : 'webgl2' });
} };
/**
 * Pane drops: the Simulated pane draws from wetglass-tsl.ts on WebGPU.
 * The Analytic pane goes through bench.js, and so does WebGL2.
 * @param {boolean} simulated
 */
export const paned = simulated => ({ make: async (/** @type {HTMLCanvasElement} */ canvas, /** @type {import('./frame.js').CardCtx} */ ctx) => {
  const gpu = simulated && ctx.backend !== 'webgl2' && !forceGL(SEARCH, navigator.userAgent) && await canWebGPU();
  if (gpu) return card({ through: throughPane, search: SEARCH }).make(canvas, { ...ctx, backend: 'webgpu' });
  const inst = await benched('glass', simulated).make(canvas, ctx);
  // The Analytic pane has one backend, so it names none.
  return simulated ? inst : { ...inst, backend: undefined };
} });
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
