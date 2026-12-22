// The cards that open on the Albedo scene: Film and Lens, Grade, and Bokeh (scenes/through.ts).
// Their other scenes stay in filmbench.js, gradebench.js and bokehbench.js.
import { makeSceneCard } from './scenes/card.js';
import { throughBokeh, throughFilm, throughGrade } from './scenes/through.js';

// The page rewrites its query later, so ?gl is read at load.
const SEARCH = location.search;
/** The scene's knobs that these cards show. */
const sceneKeys = ['hour', 'plane'];
/** @param {any} opts @returns {{ make: (canvas: HTMLCanvasElement, ctx: import('./frame.js').CardCtx) => Promise<any> }} */
const card = opts => ({ make: (canvas, ctx) => makeSceneCard(canvas, ctx, { scene: 'albedo', off: {}, sceneKeys, ...opts }) });

export const filmed = card({ through: throughFilm });
export const graded = card({ through: throughGrade });
export const blurred = card({ through: throughBokeh, search: SEARCH });
