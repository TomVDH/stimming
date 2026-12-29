// Cloud deck and Storm base over the Albedo scene (scenes/albedo.ts).
// Both backends run the same file. The model Cloud light stays in bench.js.
import { makeSceneCard } from './scenes/card.js';

/** @param {HTMLCanvasElement} canvas @param {import('./frame.js').CardCtx} ctx */
export function make(canvas, ctx) {
  return makeSceneCard(canvas, ctx, { scene: 'albedo', off: { cover: 0, high: 0 } });
}

/** @param {HTMLCanvasElement} canvas @param {import('./frame.js').CardCtx} ctx */
export async function makeStorm(canvas, ctx) {
  const [{ makeAlbedo }, { makeStormBase }, { STORMBASE_FX }] = await Promise.all([
    import('./scenes/albedo.js'), import('../shared/stormbase-tsl.js'), import('../shared/clouds-fx.js'),
  ]);
  return makeSceneCard(canvas, ctx, {
    scene: 'albedo', off: STORMBASE_FX.neutral,
    make: renderer => makeAlbedo(renderer, { make: makeStormBase, defaults: STORMBASE_FX.defaults }),
  });
}
