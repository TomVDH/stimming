// The Shader bench's Clouds card, model Cloud deck: shared/clouddeck-tsl.ts over the Albedo scene (scenes/albedo.ts).
// Both backends run the same file. The model Cloud light stays in bench.js.
import { makeSceneCard } from './scenes/card.js';

/** @param {HTMLCanvasElement} canvas @param {import('./frame.js').CardCtx} ctx */
export function make(canvas, ctx) {
  return makeSceneCard(canvas, ctx, { scene: 'albedo', off: { cover: 0, high: 0 } });
}
